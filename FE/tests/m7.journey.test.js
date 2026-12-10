import test from 'node:test';
import assert from 'node:assert/strict';

const baseUri = process.env.MONGO_TEST_URI;
if (baseUri) assert.equal(new URL(baseUri).pathname, '/pixelverse_m2_integration_test',
  'MONGO_TEST_URI must select the disposable pixelverse_m2_integration_test database');

test('Phase 1 artwork reaches account, room, gallery and timed challenge without losing its saved copy', { skip: !baseUri }, async () => {
  process.env.JWT_SECRET = 'test-only-secret-with-at-least-thirty-two-characters';
  process.env.CLIENT_ORIGINS = 'http://localhost:5173';
  const mongoose = (await import('mongoose')).default;
  const { app } = await import('../backend/app.js');
  const { indexedModels, User, Challenge } = await import('../backend/models/index.js');
  const { hashPassword } = await import('../backend/security.js');
  const { makeFrame } = await import('../frontend/js/frames/frameManager.js');
  const { Journal } = await import('../frontend/js/core/journal.js');
  const { serialise, deserialise } = await import('../frontend/js/core/project.js');
  const { decodeGrid } = await import('../frontend/js/core/codec.js');
  const uri = baseUri.replace('/pixelverse_m2_integration_test', '/pixelverse_m7_journey_test');
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  await mongoose.connection.db.dropDatabase();
  await Promise.all(indexedModels.map(model => model.init()));
  const server = await new Promise(resolve => {
    const instance = app.listen(0, '127.0.0.1', () => resolve(instance));
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = async (path, { method = 'GET', token, body } = {}) => {
    const response = await fetch(base + path, { method, headers: {
      Origin: 'http://localhost:5173', ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    }, body: body ? JSON.stringify(body) : undefined });
    return { status: response.status, body: response.status === 204 ? null : await response.json() };
  };
  try {
    const passwordHash = await hashPassword('a-long-test-password');
    await User.create([
      { displayName: 'Owner', email: 'owner@example.test', passwordHash, moderator: true, emailVerifiedAt: new Date() },
      { displayName: 'Artist', email: 'artist@example.test', passwordHash, emailVerifiedAt: new Date() },
    ]);
    const tokens = {};
    for (const name of ['owner', 'artist']) {
      const login = await call('/api/auth/login', { method: 'POST', body: {
        email: `${name}@example.test`, password: 'a-long-test-password',
      } });
      assert.equal(login.status, 200);
      tokens[name] = login.body.accessToken;
    }
    const frames = [makeFrame(16), makeFrame(16)];
    frames[0].grid[1][1] = '#ff2e88';
    const journal = new Journal();
    journal.push([{ x: 1, y: 1, from: null, to: '#ff2e88' }], frames[0].id);
    const project = serialise({ frames, journal, gridSize: 16 });
    const saved = await call('/api/projects', { method: 'POST', token: tokens.owner,
      body: { title: 'First project', project } });
    assert.equal(saved.status, 201);
    const projectId = saved.body.project.id;
    assert.equal((await call(`/api/projects/${projectId}`, { token: tokens.artist })).status, 404);
    const opened = await call(`/api/projects/${projectId}`, { token: tokens.owner });
    assert.equal(opened.status, 200);
    assert.equal(deserialise(opened.body.project.data).journal.entries.length, 1);
    assert.equal(decodeGrid(opened.body.project.data.frames[0].g)[1][1], '#ff2e88');

    const created = await call('/api/canvases', { method: 'POST', token: tokens.owner,
      body: { title: 'Shared project', project: opened.body.project.data } });
    assert.equal(created.status, 201);
    const roomId = created.body.room.id;
    const invite = await call(`/api/canvases/${roomId}/invitations`, { method: 'POST', token: tokens.owner,
      body: { role: 'editor' } });
    assert.equal((await call('/api/canvases/join', { method: 'POST', token: tokens.artist,
      body: { code: invite.body.code } })).status, 200);
    const stroke = await call(`/api/canvases/${roomId}/pixel`, { method: 'POST', token: tokens.artist,
      body: { requestId: 'journey-stroke-0001', strokeId: 'journey-stroke-0001', frameId: frames[0].id,
        cells: [{ x: 2, y: 2, to: '#22d3ee' }] } });
    assert.equal(stroke.status, 200);
    const room = await call(`/api/canvases/${roomId}`, { token: tokens.owner });
    assert.equal(decodeGrid(room.body.project.frames[0].g)[2][2], '#22d3ee');
    assert.equal((await call(`/api/canvases/${roomId}/history?after=0`, { token: tokens.artist })).body.events[0].seq, 1);

    const published = await call('/api/gallery', { method: 'POST', token: tokens.owner,
      body: { title: 'Shared pixels', projectId, visibility: 'public' } });
    assert.equal(published.status, 201);
    const artId = published.body.artwork.id;
    const changedProject = structuredClone(project);
    changedProject.frames[0].g.p = ['#22d3ee'];
    assert.equal((await call(`/api/projects/${projectId}`, { method: 'PUT', token: tokens.owner,
      body: { title: 'Edited source', project: changedProject } })).status, 200);
    const publicArt = await call(`/api/gallery/${artId}`);
    assert.equal(decodeGrid(publicArt.body.artwork.project.frames[0].g)[1][1], '#ff2e88');
    assert.equal((await call(`/api/gallery/${artId}/reaction`, { method: 'PUT', token: tokens.artist,
      body: { value: 'like' } })).status, 200);
    assert.equal((await call(`/api/gallery/${artId}/comments`, { method: 'POST', token: tokens.artist,
      body: { text: 'Nice pixels' } })).status, 201);

    const now = Date.now();
    const quest = await call('/api/challenges', { method: 'POST', token: tokens.owner,
      body: { title: 'Draw a heart', topic: 'A little pixel heart', kind: 'creative',
        startsAt: new Date(now).toISOString(), endsAt: new Date(now + 3600000).toISOString(),
        votingEndsAt: new Date(now + 7200000).toISOString(), gridSize: 16,
        palette: ['#ff2e88', '#22d3ee'], maxEntries: 10 } });
    assert.equal(quest.status, 201);
    const questId = quest.body.challenge.id;
    const entryProject = serialise({ frames: [frames[0]], journal, gridSize: 16 });
    const submitted = await call(`/api/challenges/${questId}/entries`, { method: 'POST', token: tokens.artist,
      body: { project: entryProject } });
    assert.equal(submitted.status, 201);
    assert.equal((await call(`/api/challenges/${questId}/entries`, { token: tokens.owner })).status, 409);
    await Challenge.updateOne({ _id: questId }, { $set: { endsAt: new Date(Date.now() - 1000) } });
    assert.equal((await call(`/api/challenges/${questId}/vote`, { method: 'PUT', token: tokens.owner,
      body: { entryId: submitted.body.entry.id } })).status, 200);
    await Challenge.updateOne({ _id: questId }, { $set: { votingEndsAt: new Date(Date.now() - 500) } });
    const standings = await call(`/api/challenges/${questId}/entries`);
    assert.equal(standings.status, 200);
    assert.equal(standings.body.entries[0].rank, 1);
    assert.equal(standings.body.entries[0].votes, 1);
  } finally {
    await new Promise(resolve => server.close(resolve));
    await mongoose.connection.db.dropDatabase();
    await mongoose.disconnect();
  }
});
