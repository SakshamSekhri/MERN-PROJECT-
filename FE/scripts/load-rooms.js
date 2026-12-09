import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';

const baseUri = process.env.MONGO_TEST_URI;
if (!baseUri || new URL(baseUri).pathname !== '/pixelverse_m2_integration_test')
  throw new Error('MONGO_TEST_URI must select the disposable pixelverse_m2_integration_test database');
process.env.JWT_SECRET = 'test-only-secret-with-at-least-thirty-two-characters';
process.env.CLIENT_ORIGINS = 'http://localhost:5173';
const mongoose = (await import('mongoose')).default;
const { app } = await import('../backend/app.js');
const { indexedModels, User, Session, Canvas } = await import('../backend/models/index.js');
const { signAccess, newToken, hashToken } = await import('../backend/security.js');
const { serialise } = await import('../frontend/js/core/project.js');
const { makeFrame } = await import('../frontend/js/frames/frameManager.js');
const { Journal } = await import('../frontend/js/core/journal.js');

const clients = 8;
const rounds = 15;
const uri = baseUri.replace('/pixelverse_m2_integration_test', '/pixelverse_m7_load_test');
let server;
try {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  await mongoose.connection.db.dropDatabase();
  await Promise.all(indexedModels.map(model => model.init()));
  const users = await User.create(Array.from({ length: clients }, (_, index) => ({
    displayName: `Load user ${index}`, email: `load${index}@example.test`, emailVerifiedAt: new Date(),
  })));
  const tokens = [];
  for (const user of users) {
    const session = await Session.create({ userId: user.id, tokenHash: hashToken(newToken()),
      expiresAt: new Date(Date.now() + 3600000) });
    tokens.push(await signAccess(user.id, session.id));
  }
  const project = serialise({ frames: [makeFrame(32)], journal: new Journal(), gridSize: 32 });
  const room = await Canvas.create({ title: 'M7 load test', ownerId: users[0].id, gridSize: 32,
    frameIds: [project.frames[0].id], checkpoint: project, initialProject: project,
    members: users.map((user, index) => ({ userId: user.id, role: index ? 'editor' : 'owner' })), collaborative: true });
  server = await new Promise(resolve => {
    const instance = app.listen(0, '127.0.0.1', () => resolve(instance));
  });
  const base = `http://127.0.0.1:${server.address().port}/api/canvases/${room.id}`;
  const cursors = Array(clients).fill(0);
  const samples = [];
  const started = performance.now();
  for (let round = 0; round < rounds; round++) {
    await Promise.all(tokens.map(async (token, index) => {
      const before = performance.now();
      const response = await fetch(`${base}/history?after=${cursors[index]}`, {
        headers: { Origin: 'http://localhost:5173', Authorization: `Bearer ${token}` },
      });
      samples.push(performance.now() - before);
      assert.equal(response.status, 200);
      const body = await response.json();
      if (body.events.length) {
        assert.equal(body.events[0].seq, cursors[index] + 1);
        cursors[index] = body.events.at(-1).seq;
      }
    }));
    const writer = round % clients;
    const response = await fetch(`${base}/pixel`, { method: 'POST', headers: {
      Origin: 'http://localhost:5173', Authorization: `Bearer ${tokens[writer]}`,
      'Content-Type': 'application/json',
    }, body: JSON.stringify({ requestId: `load-stroke-${round.toString().padStart(5, '0')}`,
      strokeId: `load-stroke-${round.toString().padStart(5, '0')}`, frameId: project.frames[0].id,
      cells: [{ x: round, y: writer, to: '#ff2e88' }] }) });
    assert.equal(response.status, 200);
  }
  const durationMs = performance.now() - started;
  samples.sort((a, b) => a - b);
  const p95 = samples[Math.ceil(samples.length * .95) - 1];
  console.log(JSON.stringify({ clients, rounds, polls: samples.length, writes: rounds,
    durationMs: Math.round(durationMs), pollP95Ms: Math.round(p95),
    requestsPerSecond: Math.round((samples.length + rounds) / durationMs * 1000) }));
} finally {
  if (server) await new Promise(resolve => server.close(resolve));
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.db.dropDatabase();
    await mongoose.disconnect();
  }
}
