import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import mongoose from 'mongoose';
import { requireAuth } from './auth.js';
import { ArtistFollow, Canvas, TownJoinRequest, TownPost, TownReply, defaultUsername } from './models/index.js';
import { recordActivity } from './notifications.js';

export const townSquareRouter = Router();
const fail = (status, message) => { throw Object.assign(new Error(message), { status }); };
const writeLimit = rateLimit({ windowMs: 10 * 60 * 1000, limit: 25, standardHeaders: 'draft-8',
  legacyHeaders: false, message: { error: 'Too many posts or replies. Try again later.' } });
const pageNumber = value => Math.max(1, Math.min(100, Number.parseInt(value, 10) || 1));
const validId = value => mongoose.isValidObjectId(value) || fail(400, 'Invalid post ID');
function clean(value, min, max) {
  if (typeof value !== 'string' || value.length > max * 2) fail(400, `Enter ${min}–${max} characters`);
  const text = value.trim();
  if (text.length < min || text.length > max) fail(400, `Enter ${min}–${max} characters`);
  return text;
}
const author = user => ({ id: String(user?._id ?? ''), displayName: user?.displayName || 'Artist',
  username: user ? user.username || defaultUsername(user.displayName, user._id) : 'artist' });
const postView = post => ({ id: String(post._id), kind: post.kind, title: post.title, body: post.body,
  status: post.status, replyCount: post.replyCount, author: author(post.authorId), createdAt: post.createdAt });
const replyView = reply => ({ id: String(reply._id), body: reply.body,
  author: author(reply.authorId), createdAt: reply.createdAt });
const joinView = request => ({ id: String(request.id), postId: String(request.postId?._id ?? request.postId),
  postTitle: request.postId?.title || null, message: request.message, status: request.status,
  applicant: author(request.applicantId), room: request.status === 'accepted' && request.roomId
    ? { id: String(request.roomId._id ?? request.roomId), title: request.roomId.title || null,
      available: !request.roomId.dismissedAt } : null,
  createdAt: request.createdAt, updatedAt: request.updatedAt });
async function collaboration(id) {
  validId(id);
  const post = await TownPost.findOne({ _id: id, deletedAt: null, kind: 'collaboration' });
  if (!post) fail(404, 'Collaboration request not found');
  return post;
}
async function notifyApplicantDecision(request, hostId) {
  await recordActivity({ recipientId: request.applicantId._id ?? request.applicantId, actorId: hostId,
    type: request.status === 'accepted' ? 'town-join-accepted' : 'town-join-declined',
    eventKey: `town-join-decision:${request.id}`, townPostId: request.postId, townRequestId: request.id });
}
async function declinePending(post) {
  const pending = await TownJoinRequest.find({ postId: post.id, status: 'pending' });
  for (const row of pending) {
    const changed = await TownJoinRequest.findOneAndUpdate({ _id: row.id, status: 'pending' },
      { $set: { status: 'declined', decidedAt: new Date() } }, { new: true });
    if (changed) await notifyApplicantDecision(changed, post.authorId);
  }
}

async function listing(response, filter, page) {
  const posts = await TownPost.find({ deletedAt: null, ...filter }).sort({ createdAt: -1, _id: -1 })
    .skip((page - 1) * 12).limit(13).populate('authorId', 'displayName username');
  response.json({ posts: posts.slice(0, 12).map(postView), hasMore: posts.length > 12, page });
}

townSquareRouter.get('/posts/following', requireAuth, async (request, response) => {
  const follows = await ArtistFollow.find({ followerId: request.user.id }).select('artistId');
  const ids = follows.map(follow => follow.artistId);
  await listing(response, { authorId: { $in: ids } }, pageNumber(request.query.page));
});

townSquareRouter.get('/posts', async (request, response) => {
  const filter = request.query.filter || 'all';
  if (!['all', 'collaboration'].includes(filter)) fail(400, 'Invalid feed filter');
  await listing(response, filter === 'collaboration' ? { kind: 'collaboration', status: 'open' } : {},
    pageNumber(request.query.page));
});

townSquareRouter.get('/requests/mine', requireAuth, async (request, response) => {
  const rows = await TownJoinRequest.find({ applicantId: request.user.id }).sort({ updatedAt: -1 }).limit(100)
    .populate('postId', 'title').populate('roomId', 'title dismissedAt').populate('applicantId', 'displayName username');
  response.json({ requests: rows.map(joinView) });
});

townSquareRouter.get('/posts/:id/requests', requireAuth, async (request, response) => {
  const post = await collaboration(request.params.id);
  if (String(post.authorId) !== String(request.user.id)) fail(403, 'Only the host can review join requests');
  const rows = await TownJoinRequest.find({ postId: post.id }).sort({ createdAt: -1 }).limit(100)
    .populate('applicantId', 'displayName username').populate('roomId', 'title dismissedAt');
  response.json({ requests: rows.map(joinView) });
});

townSquareRouter.get('/posts/:id/request', requireAuth, async (request, response) => {
  const post = await collaboration(request.params.id);
  const mine = await TownJoinRequest.findOne({ postId: post.id, applicantId: request.user.id })
    .populate('applicantId', 'displayName username').populate('roomId', 'title dismissedAt');
  response.json({ request: mine ? joinView(mine) : null });
});

townSquareRouter.post('/posts/:id/requests', requireAuth, writeLimit, async (request, response) => {
  const post = await collaboration(request.params.id);
  if (post.status !== 'open') fail(409, 'This collaboration request is filled');
  if (String(post.authorId) === String(request.user.id)) fail(400, 'You cannot join your own request');
  const message = request.body?.message ? clean(request.body.message, 1, 280) : '';
  let row = await TownJoinRequest.findOne({ postId: post.id, applicantId: request.user.id });
  if (row && row.status !== 'withdrawn') fail(409, 'You have already requested to join');
  if (row) {
    row = await TownJoinRequest.findOneAndUpdate({ _id: row.id, status: 'withdrawn' },
      { $set: { status: 'pending', message, roomId: null, decidedAt: null } }, { new: true });
    if (!row) fail(409, 'Request changed. Reload and try again');
  } else {
    try { row = await TownJoinRequest.create({ postId: post.id, applicantId: request.user.id, message }); }
    catch (error) { if (error.code === 11000) fail(409, 'You have already requested to join'); throw error; }
  }
  await recordActivity({ recipientId: post.authorId, actorId: request.user.id,
    type: 'town-join-request', eventKey: `town-join-request:${row.id}:${row.updatedAt.getTime()}`,
    townPostId: post.id, townRequestId: row.id });
  await row.populate('applicantId', 'displayName username');
  response.status(201).json({ request: joinView(row) });
});

townSquareRouter.patch('/posts/:id/requests/:requestId', requireAuth, async (request, response) => {
  const post = await collaboration(request.params.id);
  validId(request.params.requestId);
  const nextStatus = request.body?.status;
  const row = await TownJoinRequest.findOne({ _id: request.params.requestId, postId: post.id });
  if (!row) fail(404, 'Join request not found');
  if (row.status !== 'pending') fail(409, 'This join request is no longer pending');
  if (nextStatus === 'withdrawn') {
    if (String(row.applicantId) !== String(request.user.id)) fail(403, 'Only the applicant can withdraw');
  } else if (['accepted', 'declined'].includes(nextStatus)) {
    if (String(post.authorId) !== String(request.user.id)) fail(403, 'Only the host can decide');
    if (post.status !== 'open') fail(409, 'This collaboration request is filled');
  } else fail(400, 'Choose a valid decision');
  let roomId = null;
  if (nextStatus === 'accepted') {
    validId(request.body?.roomId);
    const room = await Canvas.findOne({ _id: request.body.roomId, ownerId: request.user.id,
      collaborative: true, dismissedAt: null });
    if (!room) fail(404, 'Choose one of your active Rooms');
    roomId = room.id;
  }
  const changed = await TownJoinRequest.findOneAndUpdate({ _id: row.id, status: 'pending' },
    { $set: { status: nextStatus, roomId, decidedAt: new Date() } }, { new: true })
    .populate('applicantId', 'displayName username').populate('roomId', 'title dismissedAt');
  if (!changed) fail(409, 'This join request was already handled');
  if (nextStatus !== 'withdrawn') await notifyApplicantDecision(changed, request.user.id);
  response.json({ request: joinView(changed) });
});

townSquareRouter.post('/posts/:id/requests/:requestId/enter', requireAuth, async (request, response) => {
  validId(request.params.id);
  const post = await TownPost.findOne({ _id: request.params.id, kind: 'collaboration' });
  if (!post) fail(404, 'Collaboration request not found');
  validId(request.params.requestId);
  const row = await TownJoinRequest.findOne({ _id: request.params.requestId, postId: post.id,
    applicantId: request.user.id, status: 'accepted' });
  if (!row || !row.roomId) fail(403, 'No accepted Room invite for this account');
  const room = await Canvas.findOne({ _id: row.roomId, ownerId: post.authorId,
    collaborative: true, dismissedAt: null });
  if (!room) fail(410, 'This Room is no longer available');
  await Canvas.updateOne({ _id: room.id, dismissedAt: null, 'members.userId': { $ne: request.user.id } },
    { $push: { members: { userId: request.user.id, role: 'editor' } } });
  const latest = await Canvas.findById(room.id);
  if (!latest || latest.dismissedAt) fail(410, 'This Room is no longer available');
  if (!latest.members.some(member => String(member.userId) === String(request.user.id))) fail(503, 'Could not join this Room');
  response.json({ room: { id: String(latest.id), title: latest.title } });
});

townSquareRouter.post('/posts', requireAuth, writeLimit, async (request, response) => {
  const kind = request.body?.kind;
  if (!['discussion', 'collaboration'].includes(kind)) fail(400, 'Choose a post type');
  const title = clean(request.body?.title, 3, 100);
  const body = clean(request.body?.body, 10, 1200);
  const today = new Date(Date.now() - 24 * 60 * 60 * 1000);
  if (await TownPost.countDocuments({ authorId: request.user.id, createdAt: { $gte: today } }) >= 20)
    fail(429, 'Daily post limit reached');
  const post = await TownPost.create({ authorId: request.user.id, kind, title, body });
  await post.populate('authorId', 'displayName username');
  response.status(201).json({ post: postView(post) });
});

townSquareRouter.get('/posts/:id', async (request, response) => {
  validId(request.params.id);
  const post = await TownPost.findOne({ _id: request.params.id, deletedAt: null })
    .populate('authorId', 'displayName username');
  if (!post) fail(404, 'Post not found');
  const before = request.query.before;
  if (before) validId(before);
  const replies = await TownReply.find({ postId: post.id, deletedAt: null,
    ...(before ? { _id: { $lt: before } } : {}) }).sort({ _id: -1 }).limit(21)
    .populate('authorId', 'displayName username');
  response.json({ post: postView(post), replies: replies.slice(0, 20).reverse().map(replyView),
    nextBefore: replies.length > 20 ? String(replies[19].id) : null });
});

townSquareRouter.patch('/posts/:id', requireAuth, async (request, response) => {
  validId(request.params.id);
  if (!['open', 'closed'].includes(request.body?.status)) fail(400, 'Invalid status');
  const post = await TownPost.findOne({ _id: request.params.id, deletedAt: null });
  if (!post) fail(404, 'Post not found');
  if (String(post.authorId) !== String(request.user.id)) fail(403, 'Only the host can change this request');
  if (post.kind !== 'collaboration') fail(400, 'Only collaboration requests can be closed');
  post.status = request.body.status;
  await post.save();
  if (post.status === 'closed') await declinePending(post);
  await post.populate('authorId', 'displayName username');
  response.json({ post: postView(post) });
});

townSquareRouter.delete('/posts/:id', requireAuth, async (request, response) => {
  validId(request.params.id);
  const post = await TownPost.findOne({ _id: request.params.id, deletedAt: null });
  if (!post) fail(404, 'Post not found');
  if (String(post.authorId) !== String(request.user.id) && !request.user.moderator)
    fail(403, 'Only the author can remove this post');
  post.deletedAt = new Date();
  await post.save();
  await declinePending(post);
  response.status(204).end();
});

townSquareRouter.post('/posts/:id/replies', requireAuth, writeLimit, async (request, response) => {
  validId(request.params.id);
  const body = clean(request.body?.body, 1, 600);
  const post = await TownPost.findOne({ _id: request.params.id, deletedAt: null });
  if (!post) fail(404, 'Post not found');
  if (post.status === 'closed') fail(409, 'This collaboration request is closed');
  const recent = new Date(Date.now() - 24 * 60 * 60 * 1000);
  if (await TownReply.countDocuments({ authorId: request.user.id, createdAt: { $gte: recent } }) >= 100)
    fail(429, 'Daily reply limit reached');
  const reply = await TownReply.create({ postId: post.id, authorId: request.user.id, body });
  await TownPost.updateOne({ _id: post.id, deletedAt: null }, { $inc: { replyCount: 1 } });
  await reply.populate('authorId', 'displayName username');
  response.status(201).json({ reply: replyView(reply) });
});

townSquareRouter.delete('/posts/:id/replies/:replyId', requireAuth, async (request, response) => {
  validId(request.params.id); validId(request.params.replyId);
  const post = await TownPost.findOne({ _id: request.params.id, deletedAt: null });
  const reply = await TownReply.findOne({ _id: request.params.replyId, postId: request.params.id, deletedAt: null });
  if (!post || !reply) fail(404, 'Reply not found');
  if (![reply.authorId, post.authorId].some(id => String(id) === String(request.user.id)) && !request.user.moderator)
    fail(403, 'You cannot remove this reply');
  const result = await TownReply.updateOne({ _id: reply.id, deletedAt: null }, { $set: { deletedAt: new Date() } });
  if (result.modifiedCount) await TownPost.updateOne({ _id: post.id }, { $inc: { replyCount: -1 } });
  response.status(204).end();
});
