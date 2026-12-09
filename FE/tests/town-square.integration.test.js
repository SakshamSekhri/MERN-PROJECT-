import test from 'node:test';
import assert from 'node:assert/strict';

const baseUri = process.env.MONGO_TEST_URI;
if (baseUri) assert.equal(new URL(baseUri).pathname, '/pixelverse_m2_integration_test',
  'MONGO_TEST_URI must select the disposable pixelverse_m2_integration_test database');

test('Town Square posts, Following, replies, and collaboration lifecycle', { skip: !baseUri }, async () => {
  process.env.JWT_SECRET = 'test-only-secret-with-at-least-thirty-two-characters';
  process.env.CLIENT_ORIGINS = 'http://localhost:5173';
  const mongoose = (await import('mongoose')).default;
  const { app } = await import('../backend/app.js');
  const { indexedModels, User } = await import('../backend/models/index.js');
  const { hashPassword } = await import('../backend/security.js');
  const uri = baseUri.replace('/pixelverse_m2_integration_test', '/pixelverse_town_square_integration_test');
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  await Promise.all(indexedModels.map(model => model.init()));
  const server = await new Promise(resolve => { const instance = app.listen(0, '127.0.0.1', () => resolve(instance)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = async (path, { method = 'GET', token, body } = {}) => {
    const response = await fetch(base + path, { method, headers: {
      Origin: 'http://localhost:5173', ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    }, body: body ? JSON.stringify(body) : undefined });
    return { status: response.status, body: response.status === 204 ? null : await response.json() };
  };
  try {
    const passwordHash = await hashPassword('long-enough-test-password');
    const users = await User.create(['Mira', 'Noah', 'Ivy'].map((displayName, index) => ({
      displayName, email: `town-${index}@example.test`, passwordHash, emailVerifiedAt: new Date(),
    })));
    const tokens = [];
    for (let index = 0; index < users.length; index++) {
      const login = await call('/api/auth/login', { method: 'POST', body: {
        email: `town-${index}@example.test`, password: 'long-enough-test-password',
      } });
      assert.equal(login.status, 200); tokens.push(login.body.accessToken);
    }
    assert.equal((await call('/api/town-square/posts')).status, 200);
    assert.equal((await call('/api/town-square/posts', { method: 'POST', body: {
      kind: 'discussion', title: 'New sketch', body: 'What do you think of my sketch?',
    } })).status, 401);
    assert.equal((await call('/api/town-square/posts', { method: 'POST', token: tokens[0], body: {
      kind: 'discussion', title: ' ', body: 'What do you think of my sketch?',
    } })).status, 400);
    const discussion = await call('/api/town-square/posts', { method: 'POST', token: tokens[0], body: {
      kind: 'discussion', title: 'New sketch', body: 'What do you think of my tiny castle?',
    } });
    assert.equal(discussion.status, 201);
    assert.equal(discussion.body.post.author.displayName, 'Mira');
    assert.equal(discussion.body.post.author.email, undefined);
    const request = await call('/api/town-square/posts', { method: 'POST', token: tokens[1], body: {
      kind: 'collaboration', title: 'Castle teammates', body: 'I need two artists to animate a tiny castle.',
    } });
    assert.equal(request.status, 201);
    const postId = request.body.post.id;
    const { makeFrame } = await import('../frontend/js/frames/frameManager.js');
    const { Journal } = await import('../frontend/js/core/journal.js');
    const { serialise } = await import('../frontend/js/core/project.js');
    const room = await call('/api/canvases', { method: 'POST', token: tokens[1], body: {
      title: 'Castle room', project: serialise({ frames: [makeFrame(32)], journal: new Journal(), gridSize: 32 }),
    } });
    assert.equal(room.status, 201);
    const roomId = room.body.room.id;
    assert.equal((await call(`/api/canvases/${roomId}`, { token: tokens[0] })).status, 404);
    assert.equal((await call(`/api/town-square/posts/${postId}/requests`, { method: 'POST', token: tokens[1] })).status, 400);
    assert.equal((await call(`/api/town-square/posts/${postId}/requests`, { method: 'POST' })).status, 401);
    const applied = await call(`/api/town-square/posts/${postId}/requests`, { method: 'POST', token: tokens[0],
      body: { message: 'I can animate the trees.' } });
    assert.equal(applied.status, 201);
    const applicationId = applied.body.request.id;
    assert.equal(applied.body.request.status, 'pending');
    assert.equal((await call(`/api/town-square/posts/${postId}/requests`, { method: 'POST', token: tokens[0] })).status, 409);
    assert.equal((await call(`/api/town-square/posts/${postId}/requests`, { token: tokens[0] })).status, 403);
    assert.equal((await call(`/api/town-square/posts/${postId}/request`, { token: tokens[2] })).body.request, null);
    assert.equal((await call(`/api/town-square/posts/${postId}/requests`, { token: tokens[1] })).body.requests[0].message,
      'I can animate the trees.');
    assert.equal((await call('/api/notifications', { token: tokens[1] })).body.notifications[0].type, 'town-join-request');
    assert.equal((await call(`/api/town-square/posts/${postId}/requests/${applicationId}`, { method: 'PATCH', token: tokens[0],
      body: { status: 'accepted', roomId } })).status, 403);
    assert.equal((await call(`/api/town-square/posts/${postId}/requests/${applicationId}`, { method: 'PATCH', token: tokens[1],
      body: { status: 'accepted', roomId: users[2].id } })).status, 404);
    const accepted = await call(`/api/town-square/posts/${postId}/requests/${applicationId}`, { method: 'PATCH', token: tokens[1],
      body: { status: 'accepted', roomId } });
    assert.equal(accepted.status, 200);
    assert.equal(accepted.body.request.room.id, roomId);
    assert.equal((await call(`/api/town-square/posts/${postId}/requests/${applicationId}/enter`, {
      method: 'POST', token: tokens[2],
    })).status, 403);
    assert.equal((await call(`/api/town-square/posts/${postId}/requests/${applicationId}/enter`, {
      method: 'POST', token: tokens[0],
    })).body.room.id, roomId);
    assert.equal((await call(`/api/canvases/${roomId}`, { token: tokens[0] })).status, 200);
    assert.equal((await call(`/api/canvases/${roomId}`, { token: tokens[2] })).status, 404);
    assert.equal((await call('/api/notifications', { token: tokens[0] })).body.notifications[0].type, 'town-join-accepted');
    const second = await call(`/api/town-square/posts/${postId}/requests`, { method: 'POST', token: tokens[2] });
    assert.equal(second.status, 201);
    const secondId = second.body.request.id;
    assert.equal((await call(`/api/town-square/posts/${postId}/requests/${secondId}`, { method: 'PATCH', token: tokens[2],
      body: { status: 'withdrawn' } })).body.request.status, 'withdrawn');
    assert.equal((await call(`/api/town-square/posts/${postId}/requests/${secondId}/enter`, {
      method: 'POST', token: tokens[2],
    })).status, 403);
    assert.equal((await call(`/api/town-square/posts/${postId}/requests`, { method: 'POST', token: tokens[2] })).status, 201);
    assert.equal((await call(`/api/town-square/posts/${postId}/requests/${secondId}`, { method: 'PATCH', token: tokens[1],
      body: { status: 'declined' } })).body.request.status, 'declined');
    assert.equal((await call('/api/notifications', { token: tokens[2] })).body.notifications[0].type, 'town-join-declined');
    assert.equal((await call('/api/town-square/requests/mine', { token: tokens[0] })).body.requests[0].room.id, roomId);
    const collaborationFeed = await call('/api/town-square/posts?filter=collaboration');
    assert.deepEqual(collaborationFeed.body.posts.map(post => post.id), [postId]);
    assert.equal((await call('/api/town-square/posts/following')).status, 401);
    assert.equal((await call(`/api/gallery/users/${users[0].id}/follow`, { method: 'PUT', token: tokens[1] })).status, 200);
    const following = await call('/api/town-square/posts/following', { token: tokens[1] });
    assert.deepEqual(following.body.posts.map(post => post.id), [discussion.body.post.id]);
    assert.equal((await call(`/api/town-square/posts/${postId}/replies`, { method: 'POST',
      body: { body: 'I can draw the trees.' } })).status, 401);
    const reply = await call(`/api/town-square/posts/${postId}/replies`, { method: 'POST', token: tokens[0],
      body: { body: 'I can draw the trees.' } });
    assert.equal(reply.status, 201);
    const detail = await call(`/api/town-square/posts/${postId}`);
    assert.equal(detail.body.post.replyCount, 1);
    assert.equal(detail.body.replies[0].body, 'I can draw the trees.');
    assert.equal((await call(`/api/town-square/posts/${postId}`, { method: 'PATCH', token: tokens[0],
      body: { status: 'closed' } })).status, 403);
    assert.equal((await call(`/api/town-square/posts/${postId}`, { method: 'PATCH', token: tokens[1],
      body: { status: 'closed' } })).body.post.status, 'closed');
    assert.equal((await call('/api/town-square/posts?filter=collaboration')).body.posts.length, 0);
    assert.equal((await call(`/api/town-square/posts/${postId}/replies`, { method: 'POST', token: tokens[0],
      body: { body: 'Can I still join?' } })).status, 409);
    assert.equal((await call(`/api/town-square/posts/${postId}/replies/${reply.body.reply.id}`, {
      method: 'DELETE', token: tokens[0],
    })).status, 204);
    assert.equal((await call(`/api/town-square/posts/${postId}`)).body.post.replyCount, 0);
    assert.equal((await call(`/api/town-square/posts/${postId}`, { method: 'DELETE', token: tokens[0] })).status, 403);
    assert.equal((await call(`/api/town-square/posts/${postId}`, { method: 'DELETE', token: tokens[1] })).status, 204);
    assert.equal((await call(`/api/town-square/posts/${postId}`)).status, 404);
    assert.equal((await call(`/api/town-square/posts/${postId}/requests/${applicationId}/enter`, {
      method: 'POST', token: tokens[0],
    })).body.room.id, roomId);
  } finally {
    await mongoose.connection.dropDatabase();
    await new Promise(resolve => server.close(resolve));
    await mongoose.disconnect();
  }
});
