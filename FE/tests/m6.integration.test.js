import test from 'node:test';
import assert from 'node:assert/strict';

const baseUri = process.env.MONGO_TEST_URI;
if (baseUri) assert.equal(new URL(baseUri).pathname, '/pixelverse_m2_integration_test',
  'MONGO_TEST_URI must select the disposable pixelverse_m2_integration_test database');

test('M6 deadlines, frozen entries, rules, voting, reference scoring, ties, and limits', { skip: !baseUri }, async () => {
  process.env.JWT_SECRET = 'test-only-secret-with-at-least-thirty-two-characters';
  process.env.CLIENT_ORIGINS = 'http://localhost:5173';
  const mongoose = (await import('mongoose')).default;
  const { app } = await import('../backend/app.js');
  const { indexedModels, User, Canvas, Challenge, ChallengeEntry, ChallengeVote } = await import('../backend/models/index.js');
  const { hashPassword } = await import('../backend/security.js');
  const { makeFrame } = await import('../frontend/js/frames/frameManager.js');
  const { Journal } = await import('../frontend/js/core/journal.js');
  const { serialise } = await import('../frontend/js/core/project.js');
  const { decodeGrid } = await import('../frontend/js/core/codec.js');
  const { scoreReference } = await import('../backend/challengeScoring.js');
  const uri = baseUri.replace('/pixelverse_m2_integration_test', '/pixelverse_m6_integration_test');
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  await Promise.all(indexedModels.map(model => model.init()));
  const server = await new Promise(resolve => { const instance = app.listen(0, '127.0.0.1', () => resolve(instance)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = async (path, { method = 'GET', token, body } = {}) => {
    const response = await fetch(base + path, { method, headers: { Origin: 'http://localhost:5173',
      ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined });
    return { status: response.status, body: response.status === 204 ? null : await response.json() };
  };
  try {
    const names = ['host', 'alice', 'bob', 'carol', 'dave', 'eve'];
    const passwordHash = await hashPassword('a-long-test-password');
    const users = await User.create(names.map(name => ({ displayName: name, email: `${name}-m6@example.test`, passwordHash,
      emailVerifiedAt: new Date(), moderator: name === 'host' })));
    const tokens = {};
    for (const name of names) {
      const login = await call('/api/auth/login', { method: 'POST', body: { email: `${name}-m6@example.test`, password: 'a-long-test-password' } });
      assert.equal(login.status, 200); tokens[name] = login.body.accessToken;
    }
    const makeProject = color => {
      const frame = makeFrame(16); frame.grid[0][0] = color;
      return serialise({ frames: [frame], journal: new Journal(), gridSize: 16, activeFrame: 0 });
    };
    const red = makeProject('#ff0000'), white = makeProject('#ffffff');
    const now = Date.now();
    const schedule = { startsAt: new Date(now - 20_000), endsAt: new Date(now + 3600_000),
      votingEndsAt: new Date(now + 7200_000) };
    const payload = { title: 'Draw a tiny sun', topic: 'A sunrise in one pixel', kind: 'creative', gridSize: 16,
      palette: ['#ff0000', '#ffffff'], maxEntries: 2, ...schedule };
    assert.equal((await call('/api/challenges', { method: 'POST', token: tokens.alice, body: payload })).status, 201);
    assert.equal((await call('/api/challenges', { method: 'POST', token: tokens.alice, body: { ...payload, title: 'Second quest' } })).status, 201);
    assert.equal((await call('/api/challenges', { method: 'POST', token: tokens.alice, body: { ...payload, title: 'Third quest' } })).status, 201);
    assert.equal((await call('/api/challenges', { method: 'POST', token: tokens.alice, body: { ...payload, title: 'Fourth quest' } })).status, 429);
    const created = await call('/api/challenges', { method: 'POST', token: tokens.host, body: payload });
    assert.equal(created.status, 201);
    const id = created.body.challenge.id;
    assert.equal(created.body.challenge.phase, 'drawing');
    assert.equal((await call(`/api/challenges/${id}/entries`, { method: 'POST', token: tokens.alice,
      body: { project: { ...red, gridSize: 32 } } })).status, 400);
    const first = await call(`/api/challenges/${id}/entries`, { method: 'POST', token: tokens.alice, body: { project: red } });
    assert.equal(first.status, 201);
    assert.equal((await call(`/api/challenges/${id}/entries`, { method: 'POST', token: tokens.alice, body: { project: white } })).status, 409);
    const second = await call(`/api/challenges/${id}/entries`, { method: 'POST', token: tokens.bob, body: { project: white } });
    assert.equal(second.status, 201);
    assert.equal((await call(`/api/challenges/${id}/entries`, { method: 'POST', token: tokens.carol, body: { project: red } })).status, 409);
    red.frames[0].g.p[0] = '#ffffff';
    assert.equal(decodeGrid((await ChallengeEntry.findById(first.body.entry.id)).project.frames[0].g)[0][0], '#ff0000');
    assert.equal((await call(`/api/challenges/${id}/entries`)).status, 409);
    await Challenge.updateOne({ _id: id }, { $set: { endsAt: new Date(Date.now() - 1000) } });
    assert.equal((await call(`/api/challenges/${id}/entries`, { method: 'POST', token: tokens.dave, body: { project: white } })).status, 409);
    assert.equal((await call(`/api/challenges/${id}/vote`, { method: 'PUT', token: tokens.alice,
      body: { entryId: first.body.entry.id } })).status, 403);
    assert.equal((await call(`/api/challenges/${id}/vote`, { method: 'PUT', token: tokens.carol,
      body: { entryId: first.body.entry.id } })).status, 200);
    assert.equal((await call(`/api/challenges/${id}/vote`, { method: 'PUT', token: tokens.carol,
      body: { entryId: second.body.entry.id } })).status, 200);
    assert.equal((await call(`/api/challenges/${id}/vote`, { method: 'PUT', token: tokens.dave,
      body: { entryId: first.body.entry.id } })).status, 200);
    assert.equal(await ChallengeVote.countDocuments({ challengeId: id, voterId: users[3].id }), 1);
    const duringVote = await call(`/api/challenges/${id}/entries`);
    assert.equal(duringVote.body.phase, 'voting');
    assert.ok(duringVote.body.entries.every(entry => entry.votes === null && entry.score === null));
    await Challenge.updateOne({ _id: id }, { $set: { votingEndsAt: new Date(Date.now() - 500) } });
    const results = await call(`/api/challenges/${id}/entries`);
    assert.deepEqual(results.body.entries.map(entry => [entry.author.displayName, entry.rank, entry.votes]),
      [['alice', 1, 1], ['bob', 2, 1]]);
    assert.equal((await call(`/api/challenges/${id}/vote`, { method: 'PUT', token: tokens.dave,
      body: { entryId: first.body.entry.id } })).status, 409);

    const reference = makeProject('#ff0000');
    const source = await Canvas.create({ title: 'Target', ownerId: users[0].id, gridSize: 16,
      frameIds: reference.frames.map(frame => frame.id), checkpoint: reference, visibility: 'private' });
    const refCreate = await call('/api/challenges', { method: 'POST', token: tokens.host,
      body: { ...payload, title: 'Copy the red dot', kind: 'reference', maxEntries: 3,
        referenceProjectId: String(source.id), startsAt: new Date(Date.now() - 15_000),
        endsAt: new Date(Date.now() + 3600_000), votingEndsAt: new Date(Date.now() + 7200_000) } });
    assert.equal(refCreate.status, 201);
    const refId = refCreate.body.challenge.id;
    assert.match(refCreate.body.challenge.referenceThumbnail, /^data:image\/svg\+xml;base64,/);
    assert.ok(!('referenceGrid' in refCreate.body.challenge));
    const imageReference = await call('/api/challenges', { method: 'POST', token: tokens.eve,
      body: { ...payload, title: 'Reference from an image', kind: 'reference',
        referenceProject: reference, startsAt: new Date(Date.now() - 15_000),
        endsAt: new Date(Date.now() + 3600_000), votingEndsAt: new Date(Date.now() + 7200_000) } });
    assert.equal(imageReference.status, 201);
    assert.match(imageReference.body.challenge.referenceThumbnail, /^data:image\/svg\+xml;base64,/);
    const manyColors = Array.from({ length: 33 }, (_, index) => `#${index.toString(16).padStart(6, '0')}`);
    const manyColorFrame = makeFrame(16);
    manyColors.forEach((color, index) => { manyColorFrame.grid[Math.floor(index / 16)][index % 16] = color; });
    const manyColorProject = serialise({ frames: [manyColorFrame], journal: new Journal(), gridSize: 16, activeFrame: 0 });
    const noLimitReference = await call('/api/challenges', { method: 'POST', token: tokens.eve,
      body: { ...payload, title: 'Full-colour image', kind: 'reference', palette: manyColors,
        referenceProject: manyColorProject, startsAt: new Date(Date.now() - 15_000),
        endsAt: new Date(Date.now() + 3600_000), votingEndsAt: new Date(Date.now() + 7200_000) } });
    assert.equal(noLimitReference.status, 201);
    assert.equal(noLimitReference.body.challenge.palette.length, 33);
    const exact = await call(`/api/challenges/${refId}/entries`, { method: 'POST', token: tokens.alice,
      body: { project: makeProject('#ff0000') } });
    assert.equal(exact.status, 201);
    assert.equal(exact.body.entry.score, 10000);
    assert.equal(exact.body.entry.scoreDetails.version, 'reference-v2');
    const wrong = await call(`/api/challenges/${refId}/entries`, { method: 'POST', token: tokens.bob,
      body: { project: makeProject('#ffffff') } });
    assert.equal(wrong.status, 201);
    assert.ok(wrong.body.entry.score < 10000);
    const tied = await call(`/api/challenges/${refId}/entries`, { method: 'POST', token: tokens.carol,
      body: { project: makeProject('#ff0000') } });
    assert.equal(tied.status, 201);
    assert.equal(tied.body.entry.score, 10000);
    await Canvas.updateOne({ _id: source.id }, { $set: { checkpoint: makeProject('#ffffff') } });
    const storedChallenge = await Challenge.findById(refId);
    const storedEntry = await ChallengeEntry.findById(exact.body.entry.id);
    assert.equal(scoreReference(storedEntry.project.frames[0].g, storedChallenge.referenceGrid,
      storedChallenge.scoringVersion).score, storedEntry.score);
    await Challenge.updateOne({ _id: refId }, { $set: { endsAt: new Date(Date.now() - 1000) } });
    assert.equal((await call(`/api/challenges/${refId}/entries`)).body.phase, 'review');
    assert.equal((await call(`/api/challenges/${refId}/entries/${wrong.body.entry.id}/disqualify`, { method: 'POST',
      token: tokens.alice, body: { reason: 'invalid' } })).status, 403);
    assert.equal((await call(`/api/challenges/${refId}/entries/${wrong.body.entry.id}/disqualify`, { method: 'POST',
      token: tokens.host, body: { reason: 'Test moderation' } })).status, 200);
    await Challenge.updateOne({ _id: refId }, { $set: { votingEndsAt: new Date(Date.now() - 1000) } });
    const ranking = await call(`/api/challenges/${refId}/entries`);
    assert.equal(ranking.body.entries[0].id, exact.body.entry.id);
    assert.equal(ranking.body.entries[0].rank, 1);
    assert.equal(ranking.body.entries[1].id, tied.body.entry.id);
    assert.equal(ranking.body.entries[1].rank, 2);
    assert.equal((await call(`/api/challenges/${refId}/vote`, { method: 'PUT', token: tokens.carol,
      body: { entryId: exact.body.entry.id } })).status, 409);
    assert.equal((await call(`/api/challenges/${refId}/entries/${exact.body.entry.id}`)).body.entry.project.gridSize, 16);
    assert.equal((await call(`/api/challenges/${refId}/entries/${wrong.body.entry.id}/disqualify`, { method: 'POST',
      token: tokens.host, body: { reason: 'Too late' } })).status, 409);
    assert.equal((await call(`/api/challenges/${refId}/entries`)).body.entries.length, 2);
  } finally {
    await new Promise(resolve => server.close(resolve));
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
});
