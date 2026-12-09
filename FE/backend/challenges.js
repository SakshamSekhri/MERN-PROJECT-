import { Router } from 'express';
import mongoose from 'mongoose';
import { requireAuth } from './auth.js';
import { Canvas, Challenge, ChallengeEntry, ChallengeVote } from './models/index.js';
import { frozenProject, projectThumbnail } from './projectSnapshot.js';
import { challengePhase, scoreReference, rankedEntries, REFERENCE_SCORING_VERSION, CREATIVE_SCORING_VERSION } from './challengeScoring.js';
import { withMongoLease } from './mongoLease.js';

export const challengesRouter = Router();
const fail = (status, message) => { throw Object.assign(new Error(message), { status }); };
const validId = mongoose.isValidObjectId;
const HEX = /^#[0-9a-f]{6}$/i;
async function withEntryLock(id, work) {
  return withMongoLease(`challenge:${id}`, work);
}

function clean(value, max) {
  if (typeof value !== 'string') fail(400, 'Invalid challenge text');
  const text = value.trim();
  if (!text || text.length > max) fail(400, 'Invalid challenge text length');
  return text;
}
function idOr404(id) { if (!validId(id)) fail(404, 'Challenge not found'); return id; }
async function getChallenge(id) {
  const challenge = await Challenge.findById(idOr404(id));
  if (!challenge) fail(404, 'Challenge not found');
  return challenge;
}
function summary(challenge, now = new Date()) {
  return { id: String(challenge.id), title: challenge.title, topic: challenge.topic, kind: challenge.kind,
    startsAt: challenge.startsAt, endsAt: challenge.endsAt, votingEndsAt: challenge.votingEndsAt,
    gridSize: challenge.gridSize, palette: challenge.palette, maxEntries: challenge.maxEntries,
    phase: challengePhase(challenge, now), scoringVersion: challenge.scoringVersion,
    referenceThumbnail: challenge.referenceThumbnail, serverNow: now };
}
function entrySummary(entry, rank = null, voteCount = null) {
  return { id: String(entry.id), author: { id: String(entry.authorId), displayName: entry.authorName },
    thumbnail: entry.thumbnail, submittedAt: entry.createdAt, rank, score: entry.score,
    scoreDetails: entry.scoreDetails, votes: voteCount };
}

challengesRouter.get('/', async (_request, response) => {
  const now = new Date();
  const docs = await Challenge.find().sort({ startsAt: -1, _id: -1 }).limit(100);
  const counts = await ChallengeEntry.aggregate([{ $match: { challengeId: { $in: docs.map(doc => doc._id) } } },
    { $group: { _id: '$challengeId', count: { $sum: 1 } } }]);
  const countMap = new Map(counts.map(row => [String(row._id), row.count]));
  response.json({ challenges: docs.map(doc => ({ ...summary(doc, now), entryCount: countMap.get(String(doc.id)) || 0 })) });
});

challengesRouter.post('/', requireAuth, async (request, response) => {
  const title = clean(request.body?.title, 120), topic = clean(request.body?.topic, 1000);
  const kind = request.body?.kind;
  if (!['creative', 'reference'].includes(kind)) fail(400, 'Invalid challenge kind');
  const startsAt = new Date(request.body?.startsAt), endsAt = new Date(request.body?.endsAt);
  const votingEndsAt = new Date(request.body?.votingEndsAt);
  const now = Date.now();
  if (![startsAt, endsAt, votingEndsAt].every(date => Number.isFinite(date.getTime())) ||
    startsAt.getTime() < now - 60_000 || startsAt >= endsAt || endsAt.getTime() - startsAt.getTime() > 7 * 86400_000 ||
    endsAt.getTime() <= now || votingEndsAt < endsAt || votingEndsAt.getTime() - endsAt.getTime() > 7 * 86400_000 ||
    votingEndsAt <= endsAt) fail(400, 'Invalid challenge schedule');
  const gridSize = request.body?.gridSize;
  if (![16, 32, 64, 128].includes(gridSize)) fail(400, 'Invalid grid size');
  const palette = request.body?.palette;
  const maxColours = kind === 'reference' ? 4096 : 32;
  if (!Array.isArray(palette) || palette.length < 2 || palette.length > maxColours ||
    !palette.every(color => typeof color === 'string' && HEX.test(color)) ||
    new Set(palette.map(color => color.toLowerCase())).size !== palette.length) fail(400, `Choose 2–${maxColours} distinct hex colours`);
  const normalizedPalette = palette.map(color => color.toLowerCase());
  const allowedColours = new Set(normalizedPalette);
  const maxEntries = request.body?.maxEntries;
  if (!Number.isSafeInteger(maxEntries) || maxEntries < 2 || maxEntries > 1000) fail(400, 'Entry limit must be between 2 and 1000');
  let referenceGrid = null, referenceThumbnail = null;
  if (kind === 'reference') {
    let project;
    if (request.body?.referenceProject) {
      project = frozenProject(request.body.referenceProject);
    } else {
      const projectId = request.body?.referenceProjectId;
      const canvas = validId(projectId) && await Canvas.findOne({ _id: projectId, ownerId: request.user.id, collaborative: { $ne: true } });
      if (!canvas) fail(404, 'Reference cloud project not found');
      project = frozenProject(canvas.checkpoint);
    }
    if (project.frames.length !== 1 || project.gridSize !== gridSize) fail(400, 'Reference must be one frame at the challenge grid size');
    referenceGrid = project.frames[0].g;
    if (!referenceGrid.r.some((_, index) => index % 2 === 1 && referenceGrid.r[index] >= 0)) fail(400, 'Reference cannot be blank');
    if (!referenceGrid.p.every(color => allowedColours.has(color.toLowerCase()))) fail(400, 'Reference uses colours outside the challenge palette');
    referenceThumbnail = projectThumbnail(project, project.frames[0].id);
  }
  const challenge = await withMongoLease(`challenge-host:${request.user.id}`, async () => {
    if (!request.user.moderator) {
      const now = new Date();
      const [active, recent] = await Promise.all([
        Challenge.countDocuments({ createdBy: request.user.id, votingEndsAt: { $gt: now } }),
        Challenge.countDocuments({ createdBy: request.user.id, createdAt: { $gt: new Date(now.getTime() - 86400_000) } }),
      ]);
      if (active >= 3) fail(429, 'Finish one of your active challenges before creating another');
      if (recent >= 5) fail(429, 'You can create up to five challenges per day');
    }
    return Challenge.create({ title, topic, kind, createdBy: request.user.id, startsAt, endsAt, votingEndsAt,
      gridSize, palette: normalizedPalette, maxEntries, referenceGrid, referenceThumbnail,
      scoringVersion: kind === 'reference' ? REFERENCE_SCORING_VERSION : CREATIVE_SCORING_VERSION });
  });
  response.status(201).json({ challenge: summary(challenge) });
});

challengesRouter.get('/:id', async (request, response) => {
  const challenge = await getChallenge(request.params.id);
  const entryCount = await ChallengeEntry.countDocuments({ challengeId: challenge.id });
  response.json({ challenge: { ...summary(challenge), entryCount,
    rules: { frames: 1, entriesPerAccount: 1, votePerAccount: challenge.kind === 'creative' ? 1 : 0,
      ranking: challenge.kind === 'reference' ? 'After review: accuracy score descending; earliest submission wins ties; then entry ID.'
        : 'Community votes descending; earliest submission wins ties; then entry ID.' } } });
});

challengesRouter.get('/:id/mine', requireAuth, async (request, response) => {
  const challenge = await getChallenge(request.params.id);
  const entry = await ChallengeEntry.findOne({ challengeId: challenge.id, authorId: request.user.id });
  const vote = challenge.kind === 'creative' ? await ChallengeVote.findOne({ challengeId: challenge.id, voterId: request.user.id }) : null;
  response.json({ entry: entry ? { ...entrySummary(entry), disqualifiedAt: entry.disqualifiedAt,
    disqualificationReason: entry.disqualificationReason } : null, voteEntryId: vote ? String(vote.entryId) : null });
});

challengesRouter.post('/:id/entries', requireAuth, async (request, response) => {
  const challenge = await getChallenge(request.params.id);
  const project = frozenProject(request.body?.project);
  if (project.frames.length !== 1 || project.gridSize !== challenge.gridSize) fail(400, 'Entry must be one frame at the challenge grid size');
  const allowedColours = new Set(challenge.palette);
  if (!project.frames[0].g.p.every(color => allowedColours.has(color.toLowerCase()))) fail(400, 'Entry uses colours outside the challenge palette');
  if (!project.frames[0].g.r.some((_, index) => index % 2 === 1 && project.frames[0].g.r[index] >= 0)) fail(400, 'Entry cannot be blank');
  const result = await withEntryLock(String(challenge.id), async () => {
    if (challengePhase(challenge, new Date()) !== 'drawing') fail(409, 'Submission window is closed');
    if (await ChallengeEntry.exists({ challengeId: challenge.id, authorId: request.user.id })) fail(409, 'You already entered this challenge');
    if (await ChallengeEntry.countDocuments({ challengeId: challenge.id }) >= challenge.maxEntries) fail(409, 'Challenge entry limit reached');
    const scored = challenge.kind === 'reference'
      ? scoreReference(project.frames[0].g, challenge.referenceGrid, challenge.scoringVersion) : null;
    const thumbnail = projectThumbnail(project, project.frames[0].id);
    if (challengePhase(challenge, new Date()) !== 'drawing') fail(409, 'Submission window is closed');
    return ChallengeEntry.create({ challengeId: challenge.id, authorId: request.user.id, authorName: request.user.displayName,
      project, thumbnail, score: scored?.score ?? null,
      scoreDetails: scored?.details ?? null });
  });
  response.status(201).json({ entry: entrySummary(result), serverNow: new Date() });
});

challengesRouter.get('/:id/entries', async (request, response) => {
  const challenge = await getChallenge(request.params.id);
  const phase = challengePhase(challenge);
  if (phase === 'upcoming' || phase === 'drawing') fail(409, 'Entries open for viewing after drawing closes');
  const page = Math.max(1, Math.min(100, Number.parseInt(request.query.page, 10) || 1));
  const entries = await ChallengeEntry.find({ challengeId: challenge.id, disqualifiedAt: null }).sort({ createdAt: 1, _id: 1 });
  let rows;
  if (phase === 'finished') {
    const votes = challenge.kind === 'creative' ? await ChallengeVote.find({ challengeId: challenge.id }) : [];
    rows = rankedEntries(entries, votes).map(row => entrySummary(row.entry, row.rank, challenge.kind === 'creative' ? row.score : null));
  } else rows = entries.map(entry => ({ ...entrySummary(entry), score: null, scoreDetails: null }));
  response.json({ phase, scoringVersion: challenge.scoringVersion,
    entries: rows.slice((page - 1) * 24, page * 24), hasMore: rows.length > page * 24, page,
    rankingRule: challenge.kind === 'reference' ? 'Accuracy descending, then earlier submission, then entry ID.'
      : 'Votes descending, then earlier submission, then entry ID.' });
});

challengesRouter.get('/:id/entries/:entryId', async (request, response) => {
  const challenge = await getChallenge(request.params.id);
  if (challengePhase(challenge) === 'upcoming' || challengePhase(challenge) === 'drawing') fail(409, 'Entries open for viewing after drawing closes');
  if (!validId(request.params.entryId)) fail(404, 'Entry not found');
  const entry = await ChallengeEntry.findOne({ _id: request.params.entryId, challengeId: challenge.id, disqualifiedAt: null });
  if (!entry) fail(404, 'Entry not found');
  response.json({ entry: { ...entrySummary(entry), project: entry.project } });
});

challengesRouter.put('/:id/vote', requireAuth, async (request, response) => {
  const challenge = await getChallenge(request.params.id);
  if (challenge.kind !== 'creative' || challengePhase(challenge) !== 'voting') fail(409, 'Voting is closed');
  const entryId = request.body?.entryId;
  if (entryId !== null && !validId(entryId)) fail(400, 'Invalid entry');
  const filter = { challengeId: challenge.id, voterId: request.user.id };
  if (entryId === null) {
    await ChallengeVote.deleteOne(filter);
    return response.json({ entryId: null });
  }
  const entry = await ChallengeEntry.findOne({ _id: entryId, challengeId: challenge.id, disqualifiedAt: null });
  if (!entry) fail(404, 'Entry not found');
  if (String(entry.authorId) === String(request.user.id)) fail(403, 'You cannot vote for your own entry');
  if (challengePhase(challenge) !== 'voting') fail(409, 'Voting is closed');
  await ChallengeVote.findOneAndUpdate(filter, { $set: { entryId: entry.id } }, { upsert: true, new: true });
  response.json({ entryId: String(entry.id) });
});

challengesRouter.post('/:id/entries/:entryId/disqualify', requireAuth, async (request, response) => {
  if (!request.user.moderator) fail(403, 'Moderator access required');
  const challenge = await getChallenge(request.params.id);
  if (challengePhase(challenge) === 'finished') fail(409, 'Final standings are locked');
  if (!validId(request.params.entryId)) fail(404, 'Entry not found');
  const reason = clean(request.body?.reason, 500);
  const entry = await ChallengeEntry.findOneAndUpdate({ _id: request.params.entryId, challengeId: challenge.id, disqualifiedAt: null },
    { $set: { disqualifiedAt: new Date(), disqualificationReason: reason } }, { new: true });
  if (!entry) fail(404, 'Entry not found');
  response.json({ entry: { ...entrySummary(entry), disqualifiedAt: entry.disqualifiedAt, disqualificationReason: reason } });
});
