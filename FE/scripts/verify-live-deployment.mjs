// Manual production smoke check. Creates two short-lived test identities and
// removes them, their room, and relay messages before exiting.
import { randomBytes, randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import WebSocket from 'ws';
import { config } from '../backend/config.js';
import { Canvas, RoomSignal, Session, User } from '../backend/models/index.js';
import { hashToken } from '../backend/security.js';
import { makeFrame } from '../frontend/js/frames/frameManager.js';
import { serialise } from '../frontend/js/core/project.js';

const site = 'https://pixelverse-gilt.vercel.app';
const sockets = [];
const users = [];
let room;

function waitMessage(socket, type) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { cleanup(); reject(new Error(`${type} timed out`)); }, 20_000);
    function cleanup() { clearTimeout(timer); socket.off('message', receive); socket.off('close', closed); }
    function receive(raw) {
      const value = JSON.parse(String(raw));
      if (value.type === type) { cleanup(); resolve(value); }
    }
    function closed() { cleanup(); reject(new Error(`Socket closed before ${type}`)); }
    socket.on('message', receive);
    socket.on('close', closed);
  });
}

try {
  const database = new URL(config.mongoUri);
  if (database.hostname !== 'cluster0.z9taw2a.mongodb.net' || database.pathname !== '/pixelverse')
    throw new Error('This check is configured only for the PixelVerse Atlas database');
  await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 10_000 });
  const suffix = randomUUID().slice(0, 12);
  const tokens = [];
  for (const name of ['one', 'two']) {
    const user = await User.create({ displayName: `Live check ${name}`,
      email: `live-check-${suffix}-${name}@example.test`, emailVerifiedAt: new Date() });
    users.push(user);
    const token = randomBytes(32).toString('base64url');
    await Session.create({ userId: user.id, tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + 120_000) });
    tokens.push(token);
  }
  const project = serialise({ frames: [makeFrame(32)], gridSize: 32 });
  room = await Canvas.create({ title: `Live smoke ${suffix}`, ownerId: users[0].id,
    gridSize: 32, frameIds: [project.frames[0].id], checkpoint: project,
    initialProject: project, checkpointSeq: 0, latestSeq: 0, collaborative: true,
    visibility: 'private', members: [{ userId: users[0].id, role: 'owner' },
      { userId: users[1].id, role: 'editor' }] });
  for (const token of tokens) {
    const socket = new WebSocket(`${site.replace('https:', 'wss:')}/api/auth/live`, {
      headers: { Origin: site, Cookie: `pv_refresh=${token}` },
    });
    sockets.push(socket);
    await new Promise((resolve, reject) => {
      socket.once('open', resolve);
      socket.once('unexpected-response', (_request, response) => reject(new Error(`Upgrade returned ${response.statusCode}`)));
      socket.once('error', reject);
    });
    const ready = waitMessage(socket, 'ready');
    socket.send(JSON.stringify({ type: 'join', roomId: String(room.id) }));
    await ready;
  }
  const preview = waitMessage(sockets[1], 'preview');
  const started = performance.now();
  sockets[0].send(JSON.stringify({ type: 'preview', frameId: project.frames[0].id,
    strokeId: `smoke-${suffix}`, cells: [{ x: 2, y: 3, to: '#ff2e88' }] }));
  const result = await preview;
  if (result.cells[0]?.to !== '#ff2e88') throw new Error('Live preview was incorrect');
  console.log(`Live preview reached the second Vercel connection in ${Math.round(performance.now() - started)} ms`);
  if (process.argv.includes('--stream')) {
    const sent = new Map();
    const delays = [];
    const count = 50;
    let finish;
    const complete = new Promise(resolve => { finish = resolve; });
    const receive = raw => {
      const message = JSON.parse(String(raw));
      const at = sent.get(message.strokeId);
      if (message.type !== 'preview' || at === undefined) return;
      sent.delete(message.strokeId);
      delays.push(performance.now() - at);
      if (delays.length === count) finish();
    };
    sockets[1].on('message', receive);
    try {
      for (let i = 0; i < count; i++) {
        const strokeId = `stream-${suffix}-${i}`;
        sent.set(strokeId, performance.now());
        sockets[0].send(JSON.stringify({ type: 'preview', frameId: project.frames[0].id,
          strokeId, cells: [{ x: i % 32, y: Math.floor(i / 32), to: '#ff2e88' }] }));
        await new Promise(resolve => setTimeout(resolve, 80));
      }
      await Promise.race([complete, new Promise((_, reject) =>
        setTimeout(() => reject(new Error(`${sent.size} of ${count} stream previews timed out`)), 15_000))]);
      delays.sort((a, b) => a - b);
      console.log(`Stream ${count} previews: median ${Math.round(delays[24])} ms, p95 ${Math.round(delays[47])} ms, max ${Math.round(delays[49])} ms`);
    } finally { sockets[1].off('message', receive); }
  }
} finally {
  for (const socket of sockets) socket.terminate();
  if (room) {
    await RoomSignal.deleteMany({ canvasId: room.id });
    await Canvas.deleteOne({ _id: room.id });
  }
  if (users.length) {
    const ids = users.map(user => user.id);
    await Session.deleteMany({ userId: { $in: ids } });
    await User.deleteMany({ _id: { $in: ids } });
  }
  await mongoose.disconnect();
  console.log('Temporary live check data removed');
}
