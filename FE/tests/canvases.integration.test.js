import test from 'node:test';
import assert from 'node:assert/strict';

const baseUri = process.env.MONGO_TEST_URI;
if (baseUri) assert.equal(new URL(baseUri).pathname, '/pixelverse_m2_integration_test',
  'MONGO_TEST_URI must select the disposable pixelverse_m2_integration_test database');

test('three room members converge through ordered deltas, reconnect, roles, retry, undo, and checkpoints', { skip: !baseUri }, async () => {
  process.env.JWT_SECRET = 'test-only-secret-with-at-least-thirty-two-characters';
  process.env.CLIENT_ORIGINS = 'http://localhost:5173';
  const mongoose = (await import('mongoose')).default;
  const { app } = await import('../backend/app.js');
  const { indexedModels, User, Canvas, PixelDelta } = await import('../backend/models/index.js');
  const { hashPassword } = await import('../backend/security.js');
  const { makeFrame } = await import('../frontend/js/frames/frameManager.js');
  const { Journal } = await import('../frontend/js/core/journal.js');
  const { serialise } = await import('../frontend/js/core/project.js');
  const { decodeGrid } = await import('../frontend/js/core/codec.js');
  const uri = baseUri.replace('/pixelverse_m2_integration_test', '/pixelverse_m3_integration_test');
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
    await User.create(['owner', 'artist2', 'artist3', 'outsider'].map(name => ({
      displayName: name, email: `${name}@example.test`, passwordHash, emailVerifiedAt: new Date(),
    })));
    const tokens = {};
    for (const name of ['owner', 'artist2', 'artist3', 'outsider']) {
      const login = await call('/api/auth/login', { method: 'POST', body: {
        email: `${name}@example.test`, password: 'a-long-test-password',
      } });
      assert.equal(login.status, 200);
      tokens[name] = login.body.accessToken;
    }
    const project = serialise({ frames: [makeFrame(32)], journal: new Journal(), gridSize: 32 });
    const frameId = project.frames[0].id;
    const created = await call('/api/canvases', { method: 'POST', token: tokens.owner,
      body: { title: 'Shared art', project } });
    assert.equal(created.status, 201);
    const id = created.body.room.id;
    const sessionOne = '11111111-1111-4111-8111-111111111111';
    const sessionTwo = '22222222-2222-4222-8222-222222222222';
    assert.equal((await call(`/api/canvases/${id}/presence`, { method: 'POST', token: tokens.outsider,
      body: { sessionId: sessionOne, drawing: false } })).status, 404);
    assert.equal((await call(`/api/canvases/${id}/presence`, { method: 'POST', token: tokens.owner,
      body: { sessionId: sessionOne, drawing: false } })).body.online.length, 1);
    assert.equal((await call(`/api/canvases/${id}/presence`, { method: 'POST', token: tokens.owner,
      body: { sessionId: sessionTwo, drawing: true } })).body.online[0].drawing, true);
    assert.equal((await call(`/api/canvases/${id}/presence/${sessionTwo}`, { method: 'DELETE', token: tokens.owner })).status, 204);
    assert.equal((await call(`/api/canvases/${id}/presence`, { method: 'POST', token: tokens.owner,
      body: { sessionId: sessionOne, drawing: false } })).body.online[0].drawing, false);
    assert.equal((await call(`/api/canvases/${id}`, { token: tokens.outsider })).status, 404);
    assert.equal((await call(`/api/canvases/${id}/pixel`, { method: 'POST', token: tokens.outsider,
      body: { requestId: 'outsider-0001', strokeId: 'outsider-0001', frameId, cells: [{ x: 1, y: 1, to: '#ff0000' }] } })).status, 404);
    const editorInvite = await call(`/api/canvases/${id}/invitations`, { method: 'POST', token: tokens.owner,
      body: { role: 'editor' } });
    const viewerInvite = await call(`/api/canvases/${id}/invitations`, { method: 'POST', token: tokens.owner,
      body: { role: 'viewer' } });
    assert.equal(editorInvite.status, 201);
    assert.equal(viewerInvite.status, 201);
    assert.equal((await call('/api/canvases/join', { method: 'POST', token: tokens.artist2,
      body: { code: editorInvite.body.code } })).body.room.role, 'editor');
    assert.equal((await call('/api/canvases/join', { method: 'POST', token: tokens.artist3,
      body: { code: viewerInvite.body.code } })).body.room.role, 'viewer');
    assert.equal((await call('/api/canvases/join', { method: 'POST', token: tokens.artist2,
      body: { code: editorInvite.body.code } })).body.room.role, 'editor');
    assert.equal((await call('/api/canvases/join', { method: 'POST', token: tokens.outsider,
      body: { code: editorInvite.body.code } })).status, 404);
    const stroke = (name, requestId, color) => call(`/api/canvases/${id}/pixel`, {
      method: 'POST', token: tokens[name], body: { requestId, strokeId: requestId, frameId,
        cells: [{ x: 2, y: 3, to: color }] },
    });
    assert.equal((await stroke('artist3', 'viewer-0001', '#ffffff')).status, 403);
    const artist3 = await User.findOne({ email: 'artist3@example.test' });
    assert.equal((await call(`/api/canvases/${id}/members/${artist3.id}`, { method: 'PATCH', token: tokens.owner,
      body: { role: 'editor' } })).status, 200);
    const accepted = await Promise.all([
      stroke('owner', 'stroke-owner-0001', '#ff0000'),
      stroke('artist2', 'stroke-artist2-0001', '#00ff00'),
      stroke('artist3', 'stroke-artist3-0001', '#0000ff'),
    ]);
    assert.ok(accepted.every(result => result.status === 200));
    const history = await call(`/api/canvases/${id}/history?after=0`, { token: tokens.artist3 });
    assert.deepEqual(history.body.events.map(item => item.seq), [1, 2, 3]);
    assert.equal(new Set(history.body.events.map(item => item.contributorId)).size, 3);
    const finalColor = history.body.events.at(-1).to;
    const room = await call(`/api/canvases/${id}`, { token: tokens.artist2 });
    assert.equal(decodeGrid(room.body.project.frames[0].g)[3][2], finalColor);
    assert.equal(room.body.room.members.length, 3);
    const retry = await stroke('owner', 'stroke-owner-0001', '#ff0000');
    assert.equal(retry.status, 200);
    assert.equal((await call(`/api/canvases/${id}/history?after=0`, { token: tokens.owner })).body.latestSeq, 3);
    const ownerUndo = await call(`/api/canvases/${id}/undo`, { method: 'POST', token: tokens.owner,
      body: { requestId: 'undo-owner-0001' } });
    assert.equal(ownerUndo.status, 200);
    assert.equal(ownerUndo.body.events.length, 0); // two later writers own that pixel now
    assert.equal((await call(`/api/canvases/${id}/undo`, { method: 'POST', token: tokens.owner,
      body: { requestId: 'undo-owner-0001' } })).status, 200);
    const freshLogin = await call('/api/auth/login', { method: 'POST', body: {
      email: 'artist2@example.test', password: 'a-long-test-password',
    } });
    assert.equal(freshLogin.status, 200);
    assert.equal(decodeGrid((await call(`/api/canvases/${id}`, { token: freshLogin.body.accessToken })).body.project.frames[0].g)[3][2], finalColor);
    const cells = Array.from({ length: 300 }, (_, i) => ({ x: i % 32, y: Math.floor(i / 32) + 4, to: '#abcdef' }));
    const bulk = await call(`/api/canvases/${id}/pixel`, { method: 'POST', token: tokens.artist2,
      body: { requestId: 'bulk-artist2-0001', strokeId: 'bulk-artist2-0001', frameId, cells } });
    assert.equal(bulk.status, 200);
    const savedRoom = await Canvas.findById(id);
    assert.ok(savedRoom.checkpointSeq >= 256);
    assert.equal(await PixelDelta.countDocuments({ canvasId: id, requestId: 'bulk-artist2-0001' }), 1);
    const afterReconnect = await call(`/api/canvases/${id}`, { token: freshLogin.body.accessToken });
    assert.equal(afterReconnect.body.room.latestSeq, 303);
    assert.equal(decodeGrid(afterReconnect.body.project.frames[0].g)[4][0], '#abcdef');
    await Canvas.updateOne({ _id: id }, { $unset: { initialProject: '' } });
    const migratedBase = await call(`/api/canvases/${id}/baseline`, { token: tokens.owner });
    assert.equal(migratedBase.status, 200);
    assert.deepEqual(decodeGrid(migratedBase.body.project.frames[0].g), decodeGrid(project.frames[0].g));
    const page = await call(`/api/canvases/${id}/history?after=2`, { token: tokens.artist3 });
    assert.equal(page.body.events[0].seq, 3);
    assert.equal(page.body.events.at(-1).seq, 303);
    assert.equal((await call(`/api/canvases/${id}/invitations`, { method: 'POST', token: tokens.artist2,
      body: { role: 'editor' } })).status, 403);
    assert.equal((await call(`/api/canvases/${id}/members/${artist3.id}`, { method: 'PATCH', token: tokens.owner,
      body: { role: 'viewer' } })).status, 200);
    assert.equal((await stroke('artist3', 'viewer-0002', '#ffffff')).status, 403);
    assert.equal((await call(`/api/canvases/${id}/members/${artist3.id}`, { method: 'DELETE',
      token: tokens.owner })).status, 204);
    assert.equal((await call('/api/canvases/join', { method: 'POST', token: tokens.artist3,
      body: { code: viewerInvite.body.code } })).status, 404);
    assert.equal((await stroke('artist3', 'removed-0001', '#ffffff')).status, 404);
    const unusedInvite = await call(`/api/canvases/${id}/invitations`, { method: 'POST', token: tokens.owner,
      body: { role: 'editor' } });
    assert.equal(unusedInvite.status, 201);
    assert.equal((await call(`/api/canvases/${id}/dismiss`, { method: 'POST', token: tokens.artist2 })).status, 404);
    assert.equal((await call(`/api/canvases/${id}/dismiss`, { method: 'POST', token: tokens.owner })).status, 400);
    assert.equal((await call(`/api/canvases/${id}`, { token: tokens.owner })).status, 200);
    const ended = await call(`/api/canvases/${id}/dismiss`, { method: 'POST', token: tokens.owner,
      body: { confirmRoomId: id } });
    assert.equal(ended.status, 200);
    const archiveId = ended.body.archivedProject.id;
    assert.equal((await call(`/api/canvases/${id}/dismiss`, { method: 'POST', token: tokens.owner,
      body: { confirmRoomId: id } })).body.archivedProject.id, archiveId);
    assert.ok((await Canvas.findById(id)).dismissedAt);
    assert.equal((await Canvas.findById(id)).archiveProjectId.toString(), archiveId);
    assert.equal(await PixelDelta.countDocuments({ canvasId: id }), 5);
    const archived = await call(`/api/projects/${archiveId}`, { token: tokens.owner });
    assert.equal(archived.status, 200);
    assert.equal(decodeGrid(archived.body.project.data.frames[0].g)[4][0], '#abcdef');
    assert.equal((await call(`/api/projects/${archiveId}`, { token: tokens.artist2 })).status, 404);
    assert.equal((await call('/api/projects', { token: tokens.owner })).body.projects.some(item => item.id === archiveId), true);
    assert.equal((await call('/api/canvases', { token: tokens.artist2 })).body.rooms.some(item => item.id === id), false);
    assert.equal((await call(`/api/canvases/${id}`, { token: tokens.owner })).status, 410);
    assert.equal((await call(`/api/canvases/${id}/history?after=0`, { token: tokens.artist2 })).status, 410);
    assert.equal((await stroke('artist2', 'after-end-0001', '#ffffff')).status, 410);
    assert.equal((await call('/api/canvases/join', { method: 'POST', token: tokens.outsider,
      body: { code: unusedInvite.body.code } })).status, 404);

    const groupRoom = await call('/api/canvases', { method: 'POST', token: tokens.owner,
      body: { title: 'Group invitation', project } });
    assert.equal(groupRoom.status, 201);
    const groupId = groupRoom.body.room.id;
    assert.equal((await call(`/api/canvases/${groupId}/invitations`, { method: 'POST', token: tokens.owner,
      body: { role: 'editor', maxUses: 21 } })).status, 400);
    const groupInvite = await call(`/api/canvases/${groupId}/invitations`, { method: 'POST', token: tokens.owner,
      body: { role: 'editor', maxUses: 2 } });
    assert.equal(groupInvite.status, 201);
    const groupJoins = await Promise.all(['artist2', 'artist3'].map(name => call('/api/canvases/join', {
      method: 'POST', token: tokens[name], body: { code: groupInvite.body.code },
    })));
    assert.ok(groupJoins.every(result => result.status === 200));
    assert.equal((await call('/api/canvases/join', { method: 'POST', token: tokens.artist2,
      body: { code: groupInvite.body.code } })).status, 200);
    assert.equal((await call('/api/canvases/join', { method: 'POST', token: tokens.outsider,
      body: { code: groupInvite.body.code } })).status, 404);
    const listed = await call(`/api/canvases/${groupId}/invitations`, { token: tokens.owner });
    assert.equal(listed.body.invitations.find(item => item.id === groupInvite.body.id).uses, 2);
    assert.ok(!JSON.stringify(listed.body).includes(groupInvite.body.code));
    assert.equal((await call(`/api/canvases/${groupId}/invitations`, { token: tokens.artist2 })).status, 403);
    const revoked = await call(`/api/canvases/${groupId}/invitations`, { method: 'POST', token: tokens.owner,
      body: { role: 'viewer', maxUses: 5 } });
    assert.equal((await call(`/api/canvases/${groupId}/invitations/${revoked.body.id}`, {
      method: 'DELETE', token: tokens.artist2 })).status, 403);
    assert.equal((await call(`/api/canvases/${groupId}/invitations/${revoked.body.id}`, {
      method: 'DELETE', token: tokens.owner })).status, 204);
    assert.equal((await call('/api/canvases/join', { method: 'POST', token: tokens.outsider,
      body: { code: revoked.body.code } })).status, 404);
    const groupFrameId = project.frames[0].id;
    const painted = await call(`/api/canvases/${groupId}/pixel`, { method: 'POST', token: tokens.owner,
      body: { requestId: 'group-fill-0001', strokeId: 'group-fill-0001', frameId: groupFrameId,
        cells: Array.from({ length: 600 }, (_, index) => ({ x: index % 32, y: Math.floor(index / 32), to: '#ff2e88' })) } });
    assert.equal(painted.status, 200);
    const clearBody = { requestId: 'group-clear-0001', frameId: groupFrameId };
    const clearResult = await call(`/api/canvases/${groupId}/clear`, { method: 'POST', token: tokens.artist3,
      body: clearBody });
    assert.equal(clearResult.status, 200);
    assert.equal(clearResult.body.cleared, 600);
    assert.equal(clearResult.body.clearEpoch, 1);
    assert.equal('events' in clearResult.body, false);
    const cleared = await call(`/api/canvases/${groupId}`, { token: tokens.artist2 });
    assert.equal(decodeGrid(cleared.body.project.frames[0].g).flat().every(cell => cell === null), true);
    assert.equal(cleared.body.room.clearEpochs[String(groupFrameId)], 1);
    const staleStroke = await call(`/api/canvases/${groupId}/pixel`, { method: 'POST', token: tokens.artist2,
      body: { requestId: 'group-stale-0001', strokeId: 'group-stale-0001', frameId: groupFrameId,
        clearEpoch: 0, cells: [{ x: 0, y: 0, to: '#ffffff' }] } });
    assert.equal(staleStroke.status, 409);
    assert.equal(decodeGrid((await call(`/api/canvases/${groupId}`, { token: tokens.artist2 })).body.project.frames[0].g)[0][0], null);
    const emptyClear = await call(`/api/canvases/${groupId}/clear`, { method: 'POST', token: tokens.owner,
      body: { requestId: 'group-empty-clear-0001', frameId: groupFrameId } });
    assert.equal(emptyClear.status, 200);
    assert.equal(emptyClear.body.cleared, 0);
    assert.equal(emptyClear.body.clearEpoch, 2);
    assert.equal((await call(`/api/canvases/${groupId}/pixel`, { method: 'POST', token: tokens.artist2,
      body: { requestId: 'group-after-clear-0001', strokeId: 'group-after-clear-0001', frameId: groupFrameId,
        clearEpoch: 1, cells: [{ x: 1, y: 1, to: '#ffffff' }] } })).status, 409);
    const clearRetry = await call(`/api/canvases/${groupId}/clear`, { method: 'POST', token: tokens.artist3,
      body: clearBody });
    assert.equal(clearRetry.status, 200);
    assert.equal(clearRetry.body.latestSeq, cleared.body.room.latestSeq);
    assert.equal(clearRetry.body.clearEpoch, 1);
    assert.equal((await PixelDelta.countDocuments({ canvasId: groupId, requestId: clearBody.requestId })), 1);
    const clearUndo = await call(`/api/canvases/${groupId}/undo`, { method: 'POST', token: tokens.artist3,
      body: { requestId: 'group-clear-undo-0001' } });
    assert.equal(clearUndo.status, 200);
    assert.equal(clearUndo.body.undo.reverted, 0);
    assert.equal(clearUndo.body.undo.skipped, 600);
    assert.equal(decodeGrid((await call(`/api/canvases/${groupId}`, { token: tokens.owner })).body.project.frames[0].g)[0][0], null);
    const freshStroke = await call(`/api/canvases/${groupId}/pixel`, { method: 'POST', token: tokens.artist2,
      body: { requestId: 'group-fresh-0001', strokeId: 'group-fresh-0001', frameId: groupFrameId,
        clearEpoch: 2, cells: [{ x: 0, y: 0, to: '#ffffff' }] } });
    assert.equal(freshStroke.status, 200);
  } finally {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
    await new Promise(resolve => server.close(resolve));
  }
});
