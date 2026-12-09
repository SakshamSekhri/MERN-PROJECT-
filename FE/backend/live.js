import { createHash, randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import { WebSocketServer } from 'ws';
import { config } from './config.js';
import { Canvas, RoomSignal, Session, User } from './models/index.js';

const HEX = /^#[0-9a-f]{6}$/i;
const ROOM_ID = /^[a-f0-9]{24}$/i;
const STROKE_ID = /^[a-zA-Z0-9_-]{8,100}$/;
const sockets = new Set();
let stream;
let streamPromise;

function reject(socket, status) {
  socket.end(`HTTP/1.1 ${status}\r\nConnection: close\r\n\r\n`);
}

function refreshCookie(header = '') {
  const value = header.split(';').map(part => part.trim()).find(part => part.startsWith('pv_refresh='));
  return value?.slice('pv_refresh='.length) || null;
}

async function authenticatedUser(request) {
  const token = refreshCookie(request.headers.cookie);
  if (!token) return null;
  const tokenHash = createHash('sha256').update(token).digest('hex');
  const session = await Session.findOne({ tokenHash, revokedAt: null, expiresAt: { $gt: new Date() } });
  if (!session) return null;
  const user = await User.findById(session.userId);
  return user?.emailVerifiedAt ? user : null;
}

function send(ws, message) {
  if (ws.readyState === 1) ws.send(JSON.stringify(message));
}

async function ensureStream() {
  if (stream) return;
  if (!streamPromise) streamPromise = (async () => {
    await RoomSignal.createIndexes();
    const watch = RoomSignal.watch([{ $match: { operationType: 'insert' } }]);
    watch.on('change', change => {
      const signal = change.fullDocument;
      if (!signal) return;
      // Previews from a socket on this instance were already sent to its peers.
      if (signal.type === 'preview' && [...sockets].some(ws => ws.source === signal.source)) return;
      const message = { type: signal.type, source: signal.source, frameId: signal.frameId,
        strokeId: signal.strokeId, clearEpoch: signal.clearEpoch, cells: signal.cells };
      for (const ws of sockets) if (ws.roomId === String(signal.canvasId)) send(ws, message);
    });
    watch.on('error', error => {
      console.warn('[live] MongoDB change stream ended:', error.message);
      stream = null;
      streamPromise = null;
      for (const ws of sockets) ws.close(1013, 'Live updates interrupted');
    });
    stream = watch;
  })().catch(error => { streamPromise = null; throw error; });
  await streamPromise;
}

export async function publishRoomSignal(canvasId, type, details = {}) {
  if (type === 'preview') {
    const message = { type, source: details.source, frameId: details.frameId,
      strokeId: details.strokeId, clearEpoch: details.clearEpoch, cells: details.cells };
    for (const ws of sockets) if (ws.roomId === String(canvasId) && ws.source !== details.source)
      send(ws, message);
  }
  await RoomSignal.create({ canvasId, type, source: details.source || 'server',
    frameId: details.frameId, strokeId: details.strokeId, clearEpoch: details.clearEpoch, cells: details.cells,
    expiresAt: new Date(Date.now() + 60_000) });
}

function validPreview(message, size, frameIds) {
  return Number.isSafeInteger(message.frameId) && frameIds.includes(message.frameId) &&
    Number.isSafeInteger(message.clearEpoch ?? 0) && (message.clearEpoch ?? 0) >= 0 &&
    typeof message.strokeId === 'string' && STROKE_ID.test(message.strokeId) &&
    Array.isArray(message.cells) && message.cells.length > 0 && message.cells.length <= 512 &&
    message.cells.every(cell => Number.isSafeInteger(cell?.x) && cell.x >= 0 && cell.x < size &&
      Number.isSafeInteger(cell?.y) && cell.y >= 0 && cell.y < size &&
      (cell.to === null || (typeof cell.to === 'string' && HEX.test(cell.to))));
}

export function attachLiveServer(server, { connectDatabase = async () => {} } = {}) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 48_000 });
  server.on('upgrade', async (request, socket, head) => {
    if (!['/api/auth/live', '/api/live'].includes(new URL(request.url, 'http://localhost').pathname)) return reject(socket, '404 Not Found');
    if (!request.headers.origin || !config.clientOrigins.includes(request.headers.origin)) return reject(socket, '403 Forbidden');
    try {
      await connectDatabase();
      if (mongoose.connection.readyState !== 1) return reject(socket, '503 Service Unavailable');
      const user = await authenticatedUser(request);
      if (!user) return reject(socket, '401 Unauthorized');
      wss.handleUpgrade(request, socket, head, ws => {
        ws.userId = String(user.id);
        ws.source = randomUUID();
        sockets.add(ws);
        wss.emit('connection', ws);
      });
    } catch (error) {
      console.warn('[live] upgrade failed:', error.message);
      reject(socket, '503 Service Unavailable');
    }
  });
  wss.on('connection', ws => {
    ws.on('close', () => sockets.delete(ws));
    ws.on('message', data => {
      ws.messageQueue = (ws.messageQueue || Promise.resolve()).then(async () => {
      let message;
      try { message = JSON.parse(String(data)); }
      catch { return ws.close(1003, 'Invalid message'); }
      try {
        if (message.type === 'join' && !ws.roomId) {
          if (typeof message.roomId !== 'string' || !ROOM_ID.test(message.roomId)) return ws.close(1008, 'Invalid room');
          const room = await Canvas.findOne({ _id: message.roomId, collaborative: true, dismissedAt: null,
            'members.userId': ws.userId }).select('gridSize frameIds members');
          if (!room) return ws.close(1008, 'Room unavailable');
          await ensureStream();
          ws.roomId = String(room.id);
          ws.gridSize = room.gridSize;
          ws.frameIds = room.frameIds;
          ws.role = room.members.find(member => String(member.userId) === ws.userId)?.role;
          send(ws, { type: 'ready', source: ws.source });
          return;
        }
        if (message.type !== 'preview' || !ws.roomId || ws.role === 'viewer' ||
            !validPreview(message, ws.gridSize, ws.frameIds)) return ws.close(1008, 'Invalid preview');
        await publishRoomSignal(ws.roomId, 'preview', { source: ws.source,
          frameId: message.frameId, strokeId: message.strokeId,
          clearEpoch: message.clearEpoch ?? 0, cells: message.cells });
      } catch (error) {
        console.warn('[live] message failed:', error.message);
        ws.close(1013, 'Live updates unavailable');
      }
      });
    });
  });
  return wss;
}

export async function closeLiveServer() {
  for (const ws of sockets) ws.terminate();
  sockets.clear();
  if (stream) await stream.close();
  stream = null;
  streamPromise = null;
}
