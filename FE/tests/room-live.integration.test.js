import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import WebSocket from 'ws';

const baseUri = process.env.MONGO_TEST_URI;
if (baseUri) assert.equal(new URL(baseUri).pathname, '/pixelverse_m2_integration_test');

function nextMessage(socket, type) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { cleanup(); reject(new Error(`Timed out waiting for ${type}`)); }, 8000);
    function cleanup() { clearTimeout(timer); socket.off('message', receive); socket.off('close', closed); }
    function receive(data) {
      const message = JSON.parse(String(data));
      if (message.type === type) { cleanup(); resolve(message); }
    }
    function closed() { cleanup(); reject(new Error('Socket closed before message arrived')); }
    socket.on('message', receive);
    socket.on('close', closed);
  });
}

test('two artists see a live preview before the saved stroke and receive a sync signal', { skip: !baseUri }, async t => {
  process.env.CLIENT_ORIGINS = 'http://localhost:5173';
  process.env.JWT_SECRET = 'room-live-test-secret-with-at-least-thirty-two-characters';
  const mongoose = (await import('mongoose')).default;
  const { app } = await import('../backend/app.js');
  const { attachLiveServer, closeLiveServer } = await import('../backend/live.js');
  const { Canvas, Session, User, indexedModels } = await import('../backend/models/index.js');
  const { hashToken, signAccess } = await import('../backend/security.js');
  const { makeFrame } = await import('../frontend/js/frames/frameManager.js');
  const { serialise } = await import('../frontend/js/core/project.js');
  const uri = baseUri.replace('/pixelverse_m2_integration_test', '/pixelverse_live_integration_test');
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  await Promise.all(indexedModels.map(model => model.init()));
  const server = createServer(app);
  const wss = attachLiveServer(server);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const sockets = [];
  try {
    const [first, second] = await User.create([
      { displayName: 'First artist', email: 'first@example.test', emailVerifiedAt: new Date() },
      { displayName: 'Second artist', email: 'second@example.test', emailVerifiedAt: new Date() },
    ]);
    const tokens = [];
    for (const user of [first, second]) {
      const raw = randomBytes(32).toString('base64url');
      const session = await Session.create({ userId: user.id, tokenHash: hashToken(raw),
        expiresAt: new Date(Date.now() + 60_000) });
      tokens.push({ raw, access: await signAccess(user.id, session.id) });
    }
    const project = serialise({ frames: [makeFrame(32)], gridSize: 32 });
    const frameId = project.frames[0].id;
    const room = await Canvas.create({ title: 'Live test', ownerId: first.id,
      gridSize: 32, frameIds: [frameId], checkpoint: project, initialProject: project,
      checkpointSeq: 0, latestSeq: 0, collaborative: true, visibility: 'private',
      members: [{ userId: first.id, role: 'owner' }, { userId: second.id, role: 'editor' }] });
    for (const token of tokens) {
      const socket = new WebSocket(`${base.replace('http:', 'ws:')}/api/auth/live`, {
        headers: { Origin: 'http://localhost:5173', Cookie: `pv_refresh=${token.raw}` },
      });
      sockets.push(socket);
      await new Promise((resolve, reject) => { socket.once('open', resolve); socket.once('error', reject); });
      const ready = nextMessage(socket, 'ready');
      socket.send(JSON.stringify({ type: 'join', roomId: String(room.id) }));
      await ready;
    }
    const preview = nextMessage(sockets[1], 'preview');
    const started = performance.now();
    sockets[0].send(JSON.stringify({ type: 'preview', frameId, strokeId: 'live-stroke-001',
      cells: [{ x: 3, y: 4, to: '#ff0000' }] }));
    const message = await preview;
    assert.deepEqual(message.cells.map(cell => ({ x: cell.x, y: cell.y, to: cell.to })),
      [{ x: 3, y: 4, to: '#ff0000' }]);
    t.diagnostic(`preview delivered in ${Math.round(performance.now() - started)}ms`);
    const sync = nextMessage(sockets[1], 'sync');
    const response = await fetch(`${base}/api/canvases/${room.id}/pixel`, { method: 'POST', headers: {
      Origin: 'http://localhost:5173', Authorization: `Bearer ${tokens[0].access}`,
      'Content-Type': 'application/json',
    }, body: JSON.stringify({ requestId: 'live-stroke-001', strokeId: 'live-stroke-001', frameId,
      cells: [{ x: 3, y: 4, to: '#ff0000' }] }) });
    assert.equal(response.status, 200);
    await sync;
    const history = await fetch(`${base}/api/canvases/${room.id}/history?after=0`, {
      headers: { Authorization: `Bearer ${tokens[1].access}` },
    }).then(result => result.json());
    assert.equal(history.events[0].to, '#ff0000');
    const clearSync = nextMessage(sockets[1], 'sync');
    const clearResponse = await fetch(`${base}/api/canvases/${room.id}/clear`, { method: 'POST', headers: {
      Origin: 'http://localhost:5173', Authorization: `Bearer ${tokens[0].access}`,
      'Content-Type': 'application/json',
    }, body: JSON.stringify({ requestId: 'live-clear-001', frameId }) });
    assert.equal(clearResponse.status, 200);
    const clearMessage = await clearSync;
    assert.equal(clearMessage.frameId, frameId);
    assert.equal(clearMessage.clearEpoch, 1);
    assert.equal(clearMessage.strokeId, 'live-clear-001');
    const cleared = await fetch(`${base}/api/canvases/${room.id}`, {
      headers: { Authorization: `Bearer ${tokens[1].access}` },
    }).then(result => result.json());
    assert.equal(cleared.room.latestSeq, 2);
  } finally {
    for (const socket of sockets) socket.terminate();
    await closeLiveServer();
    await new Promise(resolve => wss.close(resolve));
    await new Promise(resolve => server.close(resolve));
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
});
