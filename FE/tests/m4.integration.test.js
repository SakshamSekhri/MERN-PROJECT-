import test from 'node:test';
import assert from 'node:assert/strict';

const baseUri = process.env.MONGO_TEST_URI;
if (baseUri) assert.equal(new URL(baseUri).pathname, '/pixelverse_m2_integration_test',
  'MONGO_TEST_URI must select the disposable pixelverse_m2_integration_test database');

test('contributions, partial undo, multi-frame replay, and restore remain reproducible from the event stream', { skip: !baseUri }, async () => {
  process.env.JWT_SECRET = 'test-only-secret-with-at-least-thirty-two-characters';
  process.env.CLIENT_ORIGINS = 'http://localhost:5173';
  const mongoose = (await import('mongoose')).default;
  const { app } = await import('../backend/app.js');
  const { indexedModels, User, Canvas, CanvasVersion, PixelDelta } = await import('../backend/models/index.js');
  const { hashPassword } = await import('../backend/security.js');
  const { makeFrame } = await import('../frontend/js/frames/frameManager.js');
  const { Journal } = await import('../frontend/js/core/journal.js');
  const { serialise } = await import('../frontend/js/core/project.js');
  const { decodeGrid } = await import('../frontend/js/core/codec.js');
  const { auditRoom } = await import('../backend/roomAudit.js');
  const uri = baseUri.replace('/pixelverse_m2_integration_test', '/pixelverse_m4_integration_test');
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  await Promise.all(indexedModels.map(model => model.init()));
  const server = await new Promise(resolve => {
    const instance = app.listen(0, '127.0.0.1', () => resolve(instance));
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = async (path, { method = 'GET', token, body } = {}) => {
    const response = await fetch(base + path, { method, headers: {
      Origin: 'http://localhost:5173',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    }, body: body ? JSON.stringify(body) : undefined });
    return { status: response.status, body: response.status === 204 ? null : await response.json() };
  };
  try {
    const passwordHash = await hashPassword('a-long-test-password');
    const users = await User.create(['owner', 'alice', 'bob', 'outsider'].map(name => ({
      displayName: name, email: `${name}-m4@example.test`, passwordHash, emailVerifiedAt: new Date(),
    })));
    const ids = Object.fromEntries(users.map(user => [user.displayName, String(user.id)]));
    const tokens = {};
    for (const name of Object.keys(ids)) {
      const login = await call('/api/auth/login', { method: 'POST', body: {
        email: `${name}-m4@example.test`, password: 'a-long-test-password',
      } });
      assert.equal(login.status, 200);
      tokens[name] = login.body.accessToken;
    }
    const frames = [makeFrame(16), makeFrame(16)];
    frames[0].grid[0][0] = '#ffffff';
    const project = serialise({ frames, journal: new Journal(), gridSize: 16 });
    const [first, second] = frames.map(frame => frame.id);
    const created = await call('/api/canvases', { method: 'POST', token: tokens.owner,
      body: { title: 'M4 room', project } });
    assert.equal(created.status, 201);
    const id = created.body.room.id;
    assert.ok(!(await call('/api/projects', { token: tokens.owner })).body.projects.some(item => item.id === id));
    assert.equal((await call(`/api/projects/${id}`, { token: tokens.owner })).status, 404);
    assert.equal((await call(`/api/projects/${id}`, { method: 'PUT', token: tokens.owner,
      body: { title: 'Attempted overwrite', project } })).status, 404);
    assert.equal((await call(`/api/projects/${id}`, { method: 'DELETE', token: tokens.owner })).status, 404);
    const join = async name => {
      const invite = await call(`/api/canvases/${id}/invitations`, { method: 'POST', token: tokens.owner,
        body: { role: 'editor' } });
      assert.equal((await call('/api/canvases/join', { method: 'POST', token: tokens[name],
        body: { code: invite.body.code } })).status, 200);
    };
    await join('alice');
    await join('bob');
    const stroke = (name, requestId, frameId, cells) => call(`/api/canvases/${id}/pixel`, {
      method: 'POST', token: tokens[name], body: { requestId, strokeId: requestId, frameId, cells },
    });
    assert.equal((await stroke('owner', 'owner-m4-0001', first, [
      { x: 1, y: 1, to: '#ff0000' }, { x: 2, y: 2, to: '#ff0000' },
    ])).status, 200);
    assert.equal((await stroke('alice', 'alice-m4-0001', first, [{ x: 2, y: 2, to: '#0000ff' }])).status, 200);
    assert.equal((await stroke('alice', 'alice-m4-0002', second, [{ x: 4, y: 4, to: '#00ff00' }])).status, 200);
    const before = await call(`/api/canvases/${id}/insights?frameId=${first}`, { token: tokens.owner });
    assert.equal(before.status, 200);
    assert.deepEqual(before.body.people.find(person => person.userId === ids.owner), {
      userId: ids.owner, displayName: 'owner', acceptedChanges: 2, visiblePixels: 1,
    });
    assert.equal(before.body.people.find(person => person.userId === ids.alice).visiblePixels, 2);
    assert.equal(before.body.startingPixels, 1);
    assert.equal(before.body.ownership[2][2], ids.alice);
    const undo = await call(`/api/canvases/${id}/undo`, { method: 'POST', token: tokens.owner,
      body: { requestId: 'undo-owner-m4-0001' } });
    assert.equal(undo.status, 200);
    assert.deepEqual(undo.body.undo, { attempted: 2, reverted: 1, skipped: 1 });
    const saved = await call(`/api/canvases/${id}/versions`, { method: 'POST', token: tokens.alice,
      body: { label: 'Blue corner' } });
    assert.equal(saved.status, 201);
    const versionId = saved.body.version.id;
    assert.equal((await stroke('bob', 'bob-m4-0001', first, [{ x: 1, y: 1, to: '#990099' }])).status, 200);
    assert.equal((await stroke('bob', 'bob-m4-0002', first, [{ x: 2, y: 2, to: '#990099' }])).status, 200);
    assert.equal((await stroke('bob', 'bob-m4-0003', first, [{ x: 2, y: 2, to: '#0000ff' }])).status, 200);
    assert.equal((await stroke('alice', 'alice-m4-0003', second, [{ x: 5, y: 5, to: '#00ffff' }])).status, 200);
    assert.equal((await call(`/api/canvases/${id}/versions/${versionId}/restore`, { method: 'POST',
      token: tokens.alice, body: { requestId: 'restore-denied-m4' } })).status, 403);
    const restore = await call(`/api/canvases/${id}/versions/${versionId}/restore`, { method: 'POST',
      token: tokens.owner, body: { requestId: 'restore-owner-m4-0001' } });
    assert.equal(restore.status, 200);
    assert.equal(restore.body.events.length, 3);
    assert.deepEqual(new Set(restore.body.events.map(event => event.frameId)), new Set([first, second]));
    assert.ok(restore.body.events.some(event => event.x === 2 && event.y === 2 && event.from === event.to));
    await CanvasVersion.deleteOne({ canvasId: id, restoreRequestId: 'restore-owner-m4-0001' });
    assert.equal((await call(`/api/canvases/${id}/versions/${versionId}/restore`, { method: 'POST',
      token: tokens.owner, body: { requestId: 'restore-owner-m4-0001' } })).body.latestSeq, restore.body.latestSeq);
    assert.equal((await call(`/api/canvases/${id}/versions/start/restore`, { method: 'POST',
      token: tokens.owner, body: { requestId: 'restore-owner-m4-0001' } })).status, 409);
    const after = await call(`/api/canvases/${id}/insights?frameId=${second}`, { token: tokens.owner });
    assert.equal(after.body.people.find(person => person.userId === ids.bob).visiblePixels, 0);
    assert.equal(after.body.people.find(person => person.userId === ids.alice).visiblePixels, 2);
    assert.equal(after.body.ownership[4][4], ids.alice);
    assert.equal(after.body.ownership[5][5], null);
    const filtered = await call(`/api/canvases/${id}/insights?frameId=${first}&contributorId=${ids.alice}`,
      { token: tokens.owner });
    assert.ok(filtered.body.activity.length >= 2);
    assert.ok(filtered.body.activity.every(item => item.contributorId === ids.alice));
    const versions = await call(`/api/canvases/${id}/versions`, { token: tokens.owner });
    assert.ok(versions.body.versions.some(item => item.label === 'Restored: Blue corner'));
    assert.equal((await call(`/api/canvases/${id}/baseline`, { token: tokens.outsider })).status, 404);
    assert.equal((await call(`/api/canvases/${id}/insights`, { token: tokens.outsider })).status, 404);
    assert.equal((await call(`/api/canvases/${id}/versions`, { token: tokens.outsider })).status, 404);
    const history = [];
    let cursor = 0;
    while (cursor < restore.body.latestSeq) {
      const page = await call(`/api/canvases/${id}/history?after=${cursor}`, { token: tokens.bob });
      assert.equal(page.status, 200);
      history.push(...page.body.events);
      cursor = history.at(-1).seq;
    }
    assert.deepEqual(history.map(event => event.seq), Array.from({ length: history.length }, (_, index) => index + 1));
    const room = await call(`/api/canvases/${id}`, { token: tokens.bob });
    const batches = await PixelDelta.find({ canvasId: id, 'deltas.0': { $exists: true } }).sort({ startSeq: 1 });
    const audit = auditRoom(project, batches);
    for (const frame of room.body.project.frames) assert.deepEqual(decodeGrid(frame.g), audit.grids.get(frame.id));
    assert.equal(audit.seq, room.body.room.latestSeq);
    assert.equal(decodeGrid(room.body.project.frames[0].g)[0][0], '#ffffff');
    assert.equal((await Canvas.findById(id)).initialProject.frames.length, 2);
  } finally {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
    await new Promise(resolve => server.close(resolve));
  }
});
