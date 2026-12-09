import { Router } from 'express';
import mongoose from 'mongoose';
import { requireAuth } from './auth.js';
import { ActivityNotification, Challenge, ChallengeEntry, ChallengeVote, User } from './models/index.js';
import { rankedEntries } from './challengeScoring.js';

export const notificationsRouter = Router();

export async function recordActivity({ recipientId, actorId = null, type, eventKey, artworkId = null, challengeId = null, entryId = null, townPostId = null, townRequestId = null, rank = null }) {
  if (actorId && String(recipientId) === String(actorId)) return;
  try {
    await ActivityNotification.updateOne({ eventKey }, { $setOnInsert: {
      recipientId, actorId, type, eventKey, artworkId, challengeId, entryId, townPostId, townRequestId, rank,
    } }, { upsert: true });
  } catch (error) {
    if (error.code !== 11000) console.error('[api] activity notification failed', error);
  }
}

async function syncChallengeResults(userId) {
  const mine = await ChallengeEntry.find({ authorId: userId, disqualifiedAt: null })
    .select('challengeId').sort({ createdAt: -1 });
  if (!mine.length) return;
  const finished = await Challenge.find({ _id: { $in: mine.map(entry => entry.challengeId) }, votingEndsAt: { $lte: new Date() } })
    .select('kind');
  if (!finished.length) return;
  const pending = finished.filter(challenge => mine.some(entry => String(entry.challengeId) === String(challenge.id)));
  const keys = mine.map(entry => `challenge-result:${entry.id}`);
  const existing = await ActivityNotification.find({ eventKey: { $in: keys } }).select('eventKey');
  const notified = new Set(existing.map(item => item.eventKey));
  for (const challenge of pending) {
    const myEntry = mine.find(entry => String(entry.challengeId) === String(challenge.id) && !notified.has(`challenge-result:${entry.id}`));
    if (!myEntry) continue;
    const entries = await ChallengeEntry.find({ challengeId: challenge.id, disqualifiedAt: null });
    const votes = challenge.kind === 'creative' ? await ChallengeVote.find({ challengeId: challenge.id }) : [];
    const row = rankedEntries(entries, votes).find(item => String(item.entry.id) === String(myEntry.id));
    if (row) await recordActivity({ recipientId: userId, type: 'challenge-result',
      eventKey: `challenge-result:${myEntry.id}`, challengeId: challenge.id, entryId: myEntry.id, rank: row.rank });
  }
}

async function listNotifications(userId, page) {
  await syncChallengeResults(userId);
  const rows = await ActivityNotification.find({ recipientId: userId }).sort({ createdAt: -1, _id: -1 })
    .skip((page - 1) * 20).limit(21);
  const shown = rows.slice(0, 20);
  const [actors, challenges, unread] = await Promise.all([
    User.find({ _id: { $in: shown.map(item => item.actorId).filter(Boolean) } }).select('displayName'),
    Challenge.find({ _id: { $in: shown.map(item => item.challengeId).filter(Boolean) } }).select('title'),
    ActivityNotification.countDocuments({ recipientId: userId, readAt: null }),
  ]);
  const names = new Map(actors.map(actor => [String(actor.id), actor.displayName]));
  const titles = new Map(challenges.map(challenge => [String(challenge.id), challenge.title]));
  return { notifications: shown.map(item => ({ id: String(item.id), type: item.type,
    actor: item.actorId ? { id: String(item.actorId), displayName: names.get(String(item.actorId)) || 'Artist' } : null,
    artworkId: item.artworkId ? String(item.artworkId) : null,
    challengeId: item.challengeId ? String(item.challengeId) : null,
    challengeTitle: item.challengeId ? titles.get(String(item.challengeId)) || 'Challenge' : null,
    entryId: item.entryId ? String(item.entryId) : null, rank: item.rank,
    townPostId: item.townPostId ? String(item.townPostId) : null,
    townRequestId: item.townRequestId ? String(item.townRequestId) : null,
    readAt: item.readAt, createdAt: item.createdAt })),
  hasMore: rows.length > 20, page, unread };
}

notificationsRouter.get('/', requireAuth, async (request, response) => {
  const page = Math.max(1, Math.min(1000, Number.parseInt(request.query.page, 10) || 1));
  response.json(await listNotifications(request.user.id, page));
});

notificationsRouter.patch('/:id/read', requireAuth, async (request, response) => {
  if (!mongoose.isValidObjectId(request.params.id)) return response.status(404).json({ error: 'Notification not found' });
  const changed = await ActivityNotification.findOneAndUpdate({ _id: request.params.id, recipientId: request.user.id },
    { $set: { readAt: new Date() } }, { new: true });
  if (!changed) return response.status(404).json({ error: 'Notification not found' });
  response.json({ readAt: changed.readAt });
});

notificationsRouter.post('/read-all', requireAuth, async (request, response) => {
  await ActivityNotification.updateMany({ recipientId: request.user.id, readAt: null }, { $set: { readAt: new Date() } });
  response.json({ unread: 0 });
});
