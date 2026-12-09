import test from 'node:test';
import assert from 'node:assert/strict';

const baseUri = process.env.MONGO_TEST_URI;
if (baseUri) assert.equal(new URL(baseUri).pathname, '/pixelverse_m2_integration_test',
  'MONGO_TEST_URI must select the disposable pixelverse_m2_integration_test database');

test('M5 fixed publications, gallery permissions, reactions, comments, attribution, and moderation', { skip: !baseUri }, async () => {
  process.env.JWT_SECRET = 'test-only-secret-with-at-least-thirty-two-characters';
  process.env.CLIENT_ORIGINS = 'http://localhost:5173';
  const mongoose = (await import('mongoose')).default;
  const { app } = await import('../backend/app.js');
  const { indexedModels, User, Canvas, Artwork, ArtworkComment } = await import('../backend/models/index.js');
  const { hashPassword } = await import('../backend/security.js');
  const { makeFrame } = await import('../frontend/js/frames/frameManager.js');
  const { Journal } = await import('../frontend/js/core/journal.js');
  const { serialise } = await import('../frontend/js/core/project.js');
  const { decodeGrid } = await import('../frontend/js/core/codec.js');
  const uri = baseUri.replace('/pixelverse_m2_integration_test', '/pixelverse_m5_integration_test');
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
    const passwordHash = await hashPassword('a-long-test-password');
    const names = ['owner', 'alice', 'bob', 'carol', 'mod'];
    const users = await User.create(names.map(name => ({ displayName: name, email: `${name}-m5@example.test`, passwordHash,
      emailVerifiedAt: new Date(), moderator: name === 'mod' })));
    const tokens = {};
    for (const name of names) {
      const result = await call('/api/auth/login', { method: 'POST', body: { email: `${name}-m5@example.test`, password: 'a-long-test-password' } });
      assert.equal(result.status, 200);
      tokens[name] = result.body.accessToken;
    }
    const frames = [makeFrame(16), makeFrame(16)];
    frames[0].grid[1][1] = '#ff0000';
    const project = serialise({ frames, journal: new Journal(), gridSize: 16, activeFrame: 0 });
    const publication = await call('/api/gallery', { method: 'POST', token: tokens.owner,
      body: { title: 'Red pixel', description: 'First art', project, visibility: 'public' } });
    assert.equal(publication.status, 201);
    const id = publication.body.artwork.id;
    assert.match(publication.body.artwork.thumbnail, /^data:image\/svg\+xml;base64,/);
    frames[0].grid[1][1] = '#0000ff';
    const later = serialise({ frames, journal: new Journal(), gridSize: 16, activeFrame: 0 });
    const privateArt = await call('/api/gallery', { method: 'POST', token: tokens.owner,
      body: { title: 'Later art', project: later, visibility: 'private' } });
    assert.equal(privateArt.status, 201);
    assert.equal((await call(`/api/gallery/${privateArt.body.artwork.id}`)).status, 404);
    assert.equal((await call(`/api/gallery/${privateArt.body.artwork.id}`, { token: tokens.alice })).status, 404);
    assert.equal((await call(`/api/gallery/${privateArt.body.artwork.id}`, { token: tokens.owner })).status, 200);
    const frozen = await call(`/api/gallery/${id}`);
    assert.equal(decodeGrid(frozen.body.artwork.project.frames[0].g)[1][1], '#ff0000');
    const feed = await call('/api/gallery');
    assert.deepEqual(feed.body.artworks.map(art => art.id), [id]);
    assert.equal((await call(`/api/gallery/users/${users[0].id}`)).body.artworks.length, 1);
    assert.ok(!('email' in (await call(`/api/gallery/users/${users[0].id}`)).body.user));
    assert.equal((await call(`/api/gallery/${id}/reaction`, { method: 'PUT', token: tokens.owner, body: { value: 'like' } })).status, 403);
    assert.equal((await call(`/api/gallery/${id}/reaction`, { method: 'PUT', token: tokens.alice, body: { value: 'like' } })).body.likes, 1);
    assert.equal((await call(`/api/gallery/${id}/reaction`, { method: 'PUT', token: tokens.alice, body: { value: 'like' } })).body.likes, 1);
    assert.deepEqual((await call(`/api/gallery/${id}/reaction`, { method: 'PUT', token: tokens.alice,
      body: { value: 'dislike' } })).body, { value: 'dislike', likes: 0, dislikes: 1 });
    assert.deepEqual((await call(`/api/gallery/${id}/reaction`, { method: 'PUT', token: tokens.alice,
      body: { value: null } })).body, { value: null, likes: 0, dislikes: 0 });
    const comment = await call(`/api/gallery/${id}/comments`, { method: 'POST', token: tokens.alice, body: { text: 'Nice work!' } });
    assert.equal(comment.status, 201);
    assert.equal((await call(`/api/gallery/${id}/comments`)).body.comments[0].text, 'Nice work!');
    assert.equal((await call(`/api/gallery/${id}/comments/${comment.body.comment.id}`, { method: 'DELETE', token: tokens.bob })).status, 403);
    assert.equal((await call(`/api/gallery/${id}/comments/${comment.body.comment.id}`, { method: 'DELETE', token: tokens.owner })).status, 204);
    assert.equal((await call(`/api/gallery/${id}/comments`)).body.comments.length, 0);
    assert.equal((await Artwork.findById(id)).commentCount, 0);
    const posted = [];
    for (let i = 0; i < 21; i++) {
      const result = await call(`/api/gallery/${id}/comments`, { method: 'POST', token: tokens.alice, body: { text: `Comment ${i}` } });
      assert.equal(result.status, 201); posted.push(result.body.comment.id);
    }
    const firstPage = await call(`/api/gallery/${id}/comments`);
    assert.equal(firstPage.body.comments.length, 20);
    assert.ok(firstPage.body.nextBefore);
    assert.equal((await call(`/api/gallery/${id}/comments?before=${firstPage.body.nextBefore}`)).body.comments.length, 1);
    for (const name of ['bob', 'carol', 'mod']) {
      assert.equal((await call(`/api/gallery/${id}/reports`, { method: 'POST', token: tokens[name],
        body: { reason: 'abuse', commentId: posted[0] } })).status, 201);
    }
    assert.equal((await Artwork.findById(id)).commentCount, 20);
    const commentReport = (await call('/api/gallery/moderation/reports', { token: tokens.mod })).body.reports[0];
    assert.equal(commentReport.commentText, 'Comment 0');
    await call(`/api/gallery/moderation/reports/${commentReport.id}`, { method: 'POST', token: tokens.mod, body: { action: 'restore' } });
    assert.equal((await Artwork.findById(id)).commentCount, 21);
    assert.equal((await call(`/api/gallery/${id}/visibility`, { method: 'PATCH', token: tokens.alice, body: { visibility: 'private' } })).status, 404);
    assert.equal((await call(`/api/gallery/${id}/visibility`, { method: 'PATCH', token: tokens.owner, body: { visibility: 'unlisted' } })).status, 200);
    assert.equal((await call('/api/gallery')).body.artworks.length, 0);
    assert.equal((await call(`/api/gallery/${id}`)).status, 200);
    await call(`/api/gallery/${id}/visibility`, { method: 'PATCH', token: tokens.owner, body: { visibility: 'public' } });
    for (const name of ['alice', 'bob', 'carol']) {
      assert.equal((await call(`/api/gallery/${id}/reports`, { method: 'POST', token: tokens[name], body: { reason: 'spam' } })).status, 201);
    }
    assert.equal((await call(`/api/gallery/${id}`)).status, 404);
    assert.equal((await call('/api/gallery')).body.artworks.length, 0);
    assert.equal((await call('/api/gallery/moderation/reports', { token: tokens.owner })).status, 403);
    const reports = await call('/api/gallery/moderation/reports', { token: tokens.mod });
    assert.equal(reports.body.reports.length, 3);
    assert.equal((await call(`/api/gallery/moderation/reports/${reports.body.reports[0].id}`, { method: 'POST', token: tokens.mod,
      body: { action: 'restore' } })).status, 200);
    assert.equal((await call(`/api/gallery/${id}`)).status, 200);
    assert.equal((await call(`/api/gallery/${id}/unpublish`, { method: 'POST', token: tokens.owner })).status, 200);
    assert.equal((await call(`/api/gallery/${id}`)).status, 404);
    assert.equal((await call(`/api/gallery/${id}/comments`, { method: 'POST', token: tokens.alice, body: { text: 'after' } })).status, 404);

    const room = await call('/api/canvases', { method: 'POST', token: tokens.owner, body: { title: 'Team room', project } });
    assert.equal(room.status, 201);
    const roomId = room.body.room.id;
    const invite = await call(`/api/canvases/${roomId}/invitations`, { method: 'POST', token: tokens.owner, body: { role: 'editor' } });
    assert.equal((await call('/api/canvases/join', { method: 'POST', token: tokens.alice, body: { code: invite.body.code } })).status, 200);
    const stroke = await call(`/api/canvases/${roomId}/pixel`, { method: 'POST', token: tokens.alice,
      body: { requestId: 'alice-m5-0001', strokeId: 'alice-m5-0001', frameId: frames[0].id,
        cells: [{ x: 2, y: 2, to: '#00ff00' }] } });
    assert.equal(stroke.status, 200);
    const version = await call(`/api/canvases/${roomId}/versions`, { method: 'POST', token: tokens.owner, body: { label: 'Team finish' } });
    assert.equal(version.status, 201);
    const versionId = version.body.version.id;
    assert.equal((await call('/api/gallery', { method: 'POST', token: tokens.alice,
      body: { title: 'Stolen team art', roomVersionId: versionId } })).status, 403);
    const teamArt = await call('/api/gallery', { method: 'POST', token: tokens.owner,
      body: { title: 'Team art', roomVersionId: versionId } });
    assert.equal(teamArt.status, 201);
    assert.equal(teamArt.body.artwork.contributors.find(person => person.displayName === 'alice').changes, 1);
    assert.equal((await call(`/api/gallery/${teamArt.body.artwork.id}`)).body.artwork.source.versionLabel, 'Team finish');
    assert.equal(await Canvas.countDocuments({ collaborative: true }), 1);
    assert.equal(await ArtworkComment.countDocuments({ artworkId: id, deletedAt: null }), 21);
  } finally {
    await new Promise(resolve => server.close(resolve));
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
});
