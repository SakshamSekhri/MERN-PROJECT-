import { Router } from 'express';
import mongoose from 'mongoose';
import { Canvas, CanvasVersion, PixelDelta, RoomInvite, RoomPresence, User } from './models/index.js';
import { requireAuth } from './auth.js';
import { validateProject } from './models/projectValidation.js';
import { newToken, hashToken } from './security.js';
import { decodeGrid, encodeGrid } from '../frontend/js/core/codec.js';
import { auditRoom, serialiseOwners } from './roomAudit.js';
import { withMongoLease } from './mongoLease.js';
import { publishRoomSignal } from './live.js';

export const canvasesRouter = Router();
canvasesRouter.use(requireAuth);

const HEX = /^#[0-9a-f]{6}$/i;
const ID = /^[a-zA-Z0-9_-]{8,100}$/;
const CHECKPOINT_INTERVAL = 256;

function fail(status, message) { throw Object.assign(new Error(message), { status }); }
function roleFor(room, userId) {
  return room.members.find(member => String(member.userId) === String(userId))?.role ?? null;
}
function frameClearEpoch(room, frameId) {
  return room.clearEpochs?.[String(frameId)] ?? 0;
}
function summary(room, role) {
  return { id: String(room.id), title: room.title, gridSize: room.gridSize,
    frames: room.frameIds.length, role, latestSeq: room.latestSeq,
    clearEpochs: room.clearEpochs ?? {}, updatedAt: room.updatedAt };
}
async function memberRoom(id, userId) {
  if (!mongoose.isValidObjectId(id)) fail(404, 'Room not found');
  const room = await Canvas.findOne({ _id: id, collaborative: true });
  const role = room && roleFor(room, userId);
  if (!role) fail(404, 'Room not found');
  if (room.dismissedAt) fail(410, 'Room dismissed by its owner');
  return { room, role };
}
function requireEditor(role) { if (role === 'viewer') fail(403, 'This room is read-only for your account'); }
function requireOwner(role) { if (role !== 'owner') fail(403, 'Only the room owner can do that'); }
async function locked(id, action) {
  if (!mongoose.isValidObjectId(id)) fail(404, 'Room not found');
  return withMongoLease(`room:${id}`, action);
}
function validTitle(value) { return typeof value === 'string' && value.trim().length > 0 && value.trim().length <= 120; }
function validId(value) { return typeof value === 'string' && ID.test(value); }
function validCells(cells, size) {
  return Array.isArray(cells) && cells.length > 0 && cells.length <= size * size && cells.every(cell =>
    Number.isSafeInteger(cell?.x) && cell.x >= 0 && cell.x < size &&
    Number.isSafeInteger(cell?.y) && cell.y >= 0 && cell.y < size &&
    (cell.to === null || (typeof cell.to === 'string' && HEX.test(cell.to))));
}
function event(batch, delta) {
  return { seq: delta.seq, frameId: delta.frameId ?? batch.frameId, strokeId: batch.strokeId,
    contributorId: String(batch.contributorId), kind: batch.kind,
    x: delta.x, y: delta.y, from: delta.from, to: delta.to, createdAt: batch.createdAt,
    restoreOf: batch.restoreOf ? String(batch.restoreOf) : null };
}
function batchResult(batch) {
  return { requestId: batch.requestId, latestSeq: batch.endSeq,
    events: batch.deltas.map(delta => event(batch, delta)),
    undo: batch.undoSummary ?? null };
}

async function allBatches(room) {
  return PixelDelta.find({ canvasId: room.id, 'deltas.0': { $exists: true } }).sort({ startSeq: 1 });
}

async function initialProject(room, batches = null) {
  if (room.initialProject) return room.initialProject;
  // M3 rooms predate this field. Reverse the retained event stream once and
  // persist the recovered starting artwork, including its original frames.
  const state = await roomState(room);
  const project = structuredClone(state.project);
  const grids = new Map(project.frames.map(frame => [frame.id, decodeGrid(frame.g)]));
  const history = batches ?? await allBatches(room);
  for (const batch of [...history].reverse()) for (const delta of [...batch.deltas].reverse()) {
    const grid = grids.get(delta.frameId ?? batch.frameId);
    if (!grid || grid[delta.y]?.[delta.x] !== delta.to) fail(503, 'Room history cannot recover its starting artwork');
    grid[delta.y][delta.x] = delta.from;
  }
  project.frames = project.frames.map(frame => ({ ...frame, g: encodeGrid(grids.get(frame.id)) }));
  await Canvas.updateOne({ _id: room.id, initialProject: null }, { $set: { initialProject: project } });
  return project;
}

async function ensureRestoredVersion(room, batch) {
  const existing = await CanvasVersion.findOne({ canvasId: room.id, restoreRequestId: batch.requestId });
  if (existing) return existing;
  const batches = await allBatches(room);
  const audit = auditRoom(await initialProject(room, batches), batches, batch.endSeq);
  const source = batch.restoreOf ? await CanvasVersion.findById(batch.restoreOf) : null;
  return CanvasVersion.create({ canvasId: room.id, seq: audit.seq,
    label: `Restored: ${source?.label ?? 'Starting artwork'}`.slice(0, 80),
    createdBy: batch.contributorId, project: audit.project,
    ownership: serialiseOwners(audit.owners), restoreRequestId: batch.requestId });
}

async function roomState(room) {
  const project = structuredClone(room.checkpoint);
  const grids = new Map(project.frames.map(frame => [frame.id, decodeGrid(frame.g)]));
  let seq = room.checkpointSeq ?? 0;
  const batches = await PixelDelta.find({ canvasId: room.id, endSeq: { $gt: seq }, 'deltas.0': { $exists: true } })
    .sort({ startSeq: 1 });
  for (const batch of batches) {
    for (const delta of batch.deltas) {
      const grid = grids.get(delta.frameId ?? batch.frameId);
      if (!grid) fail(503, 'Room frame history is inconsistent');
      if (delta.seq !== seq + 1) fail(503, 'Room history has a missing change');
      grid[delta.y][delta.x] = delta.to;
      seq = delta.seq;
    }
  }
  project.frames = project.frames.map(frame => ({ ...frame, g: encodeGrid(grids.get(frame.id)) }));
  return { project, grids, seq };
}

async function updateCheckpoint(room, state, extra = {}) {
  const changes = { latestSeq: state.seq };
  if (state.seq - (room.checkpointSeq ?? 0) >= CHECKPOINT_INTERVAL) {
    changes.checkpoint = state.project;
    changes.checkpointSeq = state.seq;
  }
  await Canvas.updateOne({ _id: room.id }, { $set: { ...changes, ...extra } });
}

canvasesRouter.get('/', async (request, response) => {
  const rooms = await Canvas.find({ collaborative: true, dismissedAt: null, 'members.userId': request.user.id })
    .sort({ updatedAt: -1 }).limit(100);
  response.json({ rooms: rooms.map(room => summary(room, roleFor(room, request.user.id))) });
});

canvasesRouter.post('/', async (request, response) => {
  const { title, project } = request.body ?? {};
  if (!validTitle(title) || !validateProject(project)) fail(400, 'Invalid room title or canvas');
  const room = await Canvas.create({ title: title.trim(), ownerId: request.user.id,
    gridSize: project.gridSize, frameIds: project.frames.map(frame => frame.id),
    checkpoint: project, initialProject: project, checkpointSeq: 0, latestSeq: 0, collaborative: true,
    members: [{ userId: request.user.id, role: 'owner' }], visibility: 'private' });
  response.status(201).json({ room: summary(room, 'owner') });
});

canvasesRouter.post('/:id/dismiss', async (request, response) => {
  if (!mongoose.isValidObjectId(request.params.id)) fail(404, 'Room not found');
  const archive = await locked(request.params.id, async () => {
    const filter = { _id: request.params.id, ownerId: request.user.id, collaborative: true };
    const room = await Canvas.findOne(filter);
    if (!room) fail(404, 'Room not found');
    if (request.body?.confirmRoomId !== String(room.id)) fail(400, 'Confirm the Room end from the Rooms panel');
    if (room.archiveProjectId) return Canvas.findById(room.archiveProjectId);
    const state = await roomState(room);
    const copy = await Canvas.findOneAndUpdate({ archivedFromRoomId: room.id }, { $setOnInsert: {
      title: `Room: ${room.title}`.slice(0, 120), ownerId: room.ownerId,
      gridSize: room.gridSize, frameIds: room.frameIds, checkpoint: state.project,
      collaborative: false, visibility: 'private',
    } }, { upsert: true, new: true, runValidators: true });
    await Canvas.updateOne(filter, { $set: { dismissedAt: room.dismissedAt ?? new Date(), archiveProjectId: copy.id } });
    return copy;
  });
  await publishRoomSignal(request.params.id, 'dismiss').catch(error => console.warn('[live] dismiss signal failed:', error.message));
  response.json({ archivedProject: { id: String(archive.id), title: archive.title } });
});

canvasesRouter.post('/join', async (request, response) => {
  const code = request.body?.code;
  if (!validId(code)) fail(400, 'Invalid invitation code');
  const invite = await RoomInvite.findOne({ tokenHash: hashToken(code) });
  if (!invite) fail(404, 'Invitation expired or not found');
  const joined = await locked(String(invite.canvasId), async () => {
    const room = await Canvas.findOne({ _id: invite.canvasId, collaborative: true, dismissedAt: null });
    if (!room) fail(404, 'Room not found');
    if (roleFor(room, request.user.id)) return room;
    const active = await RoomInvite.findOne({ _id: invite.id, revokedAt: null,
      expiresAt: { $gt: new Date() },
      $expr: { $lt: [{ $ifNull: ['$uses', 0] }, { $ifNull: ['$maxUses', 1] }] } });
    if (!active) fail(404, 'Invitation full, revoked, or expired');
    const added = await Canvas.updateOne({ _id: room.id, dismissedAt: null,
      'members.userId': { $ne: request.user.id } },
    { $push: { members: { userId: request.user.id, role: active.role } } });
    if (!added.modifiedCount) {
      const latest = await Canvas.findById(room.id);
      if (latest?.dismissedAt) fail(410, 'Room dismissed by its owner');
      if (!latest || !roleFor(latest, request.user.id)) fail(404, 'Room not found');
      return latest;
    }
    await RoomInvite.updateOne({ _id: active.id }, { $inc: { uses: 1 } });
    return Canvas.findById(room.id);
  });
  response.json({ room: summary(joined, roleFor(joined, request.user.id)) });
});

canvasesRouter.get('/:id', async (request, response) => {
  const { room, role } = await memberRoom(request.params.id, request.user.id);
  const state = await roomState(room);
  const ids = room.members.map(member => member.userId);
  const users = await User.find({ _id: { $in: ids } }).select('displayName');
  const names = new Map(users.map(user => [String(user.id), user.displayName]));
  response.json({ room: { ...summary(room, role), latestSeq: state.seq,
    members: room.members.map(member => ({ userId: String(member.userId),
      displayName: names.get(String(member.userId)) ?? 'Unknown', role: member.role })) },
    project: state.project });
});

canvasesRouter.post('/:id/presence', async (request, response) => {
  const { room } = await memberRoom(request.params.id, request.user.id);
  const sessionId = request.body?.sessionId;
  if (typeof sessionId !== 'string' || !/^[a-f0-9-]{36}$/i.test(sessionId) ||
      typeof request.body?.drawing !== 'boolean') fail(400, 'Invalid room presence');
  const expiresAt = new Date(Date.now() + 12000);
  await RoomPresence.updateOne({ canvasId: room.id, userId: request.user.id, sessionId },
    { $set: { drawing: request.body.drawing, expiresAt } }, { upsert: true });
  const active = await RoomPresence.find({ canvasId: room.id, expiresAt: { $gt: new Date() } })
    .select('userId drawing');
  const byUser = new Map();
  for (const item of active) {
    const key = String(item.userId);
    byUser.set(key, Boolean(byUser.get(key)) || item.drawing);
  }
  response.json({ online: room.members.filter(member => byUser.has(String(member.userId)))
    .map(member => ({ userId: String(member.userId), drawing: byUser.get(String(member.userId)) })) });
});

canvasesRouter.delete('/:id/presence/:sessionId', async (request, response) => {
  if (!mongoose.isValidObjectId(request.params.id)) fail(404, 'Room not found');
  await RoomPresence.deleteOne({ canvasId: request.params.id, userId: request.user.id,
    sessionId: request.params.sessionId });
  response.status(204).end();
});

canvasesRouter.get('/:id/baseline', async (request, response) => {
  const { room } = await memberRoom(request.params.id, request.user.id);
  response.json({ project: await initialProject(room) });
});

canvasesRouter.get('/:id/insights', async (request, response) => {
  const { room } = await memberRoom(request.params.id, request.user.id);
  const frameId = Number(request.query.frameId ?? room.frameIds[0]);
  if (!room.frameIds.includes(frameId)) fail(400, 'Invalid frame');
  const contributorId = request.query.contributorId;
  if (contributorId && !mongoose.isValidObjectId(contributorId)) fail(400, 'Invalid contributor');
  const before = Number(request.query.before ?? Number.MAX_SAFE_INTEGER);
  if (!Number.isSafeInteger(before) || before < 1) fail(400, 'Invalid activity cursor');
  const batches = await allBatches(room);
  const audit = auditRoom(await initialProject(room, batches), batches);
  const ids = new Set([...audit.accepted.keys(), ...audit.visible.keys(),
    ...room.members.map(member => String(member.userId))]);
  const users = await User.find({ _id: { $in: [...ids] } }).select('displayName');
  const names = new Map(users.map(user => [String(user.id), user.displayName]));
  const people = [...ids].map(id => ({ userId: id, displayName: names.get(id) ?? 'Former contributor',
    acceptedChanges: audit.accepted.get(id) ?? 0, visiblePixels: audit.visible.get(id) ?? 0 }));
  people.sort((a, b) => b.acceptedChanges - a.acceptedChanges || a.displayName.localeCompare(b.displayName));
  const selected = batches.filter(batch => batch.startSeq < before &&
    (!contributorId || String(batch.contributorId) === contributorId)).reverse();
  const activity = selected.slice(0, 30).map(batch => ({ requestId: batch.requestId,
    contributorId: String(batch.contributorId), displayName: names.get(String(batch.contributorId)) ?? 'Former contributor',
    kind: batch.kind, frameNumbers: [...new Set(batch.deltas.map(delta =>
      room.frameIds.indexOf(delta.frameId ?? batch.frameId) + 1))],
    startSeq: batch.startSeq, endSeq: batch.endSeq, changes: batch.deltas.length,
    undo: batch.undoSummary ?? null, restoreOf: batch.restoreOf ? String(batch.restoreOf) : null,
    createdAt: batch.createdAt }));
  response.json({ latestSeq: audit.seq, people, startingPixels: audit.startingPixels,
    ownership: audit.owners.get(frameId), activity,
    nextBefore: selected.length > 30 ? activity.at(-1).startSeq : null });
});

canvasesRouter.get('/:id/versions', async (request, response) => {
  const { room } = await memberRoom(request.params.id, request.user.id);
  const versions = await CanvasVersion.find({ canvasId: room.id }).sort({ createdAt: -1 }).limit(100)
    .select('seq label createdBy createdAt');
  response.json({ versions: [...versions.map(item => ({ id: String(item.id), seq: item.seq,
    label: item.label, createdBy: String(item.createdBy), createdAt: item.createdAt })),
    { id: 'start', seq: 0, label: 'Starting artwork', createdBy: String(room.ownerId), createdAt: room.createdAt }] });
});

canvasesRouter.post('/:id/versions', async (request, response) => {
  const result = await locked(request.params.id, async () => {
    const { room, role } = await memberRoom(request.params.id, request.user.id);
    requireEditor(role);
    const label = request.body?.label;
    if (typeof label !== 'string' || !label.trim() || label.trim().length > 80) fail(400, 'Invalid version label');
    const batches = await allBatches(room);
    const audit = auditRoom(await initialProject(room, batches), batches);
    const version = await CanvasVersion.create({ canvasId: room.id, seq: audit.seq,
      label: label.trim(), createdBy: request.user.id, project: audit.project,
      ownership: serialiseOwners(audit.owners) });
    return { id: String(version.id), seq: version.seq, label: version.label,
      createdBy: String(version.createdBy), createdAt: version.createdAt };
  });
  response.status(201).json({ version: result });
});

canvasesRouter.post('/:id/versions/:versionId/restore', async (request, response) => {
  const result = await locked(request.params.id, async () => {
    const { room, role } = await memberRoom(request.params.id, request.user.id);
    requireOwner(role);
    const requestId = request.body?.requestId;
    if (!validId(requestId)) fail(400, 'Invalid restore request');
    const prior = await PixelDelta.findOne({ canvasId: room.id, requestId });
    if (prior) {
      const requestedVersion = request.params.versionId === 'start' ? '' : request.params.versionId;
      if (prior.kind !== 'restore' || String(prior.contributorId) !== String(request.user.id) ||
          String(prior.restoreOf ?? '') !== requestedVersion) fail(409, 'Request ID already used');
      await ensureRestoredVersion(room, prior);
      return batchResult(prior);
    }
    let targetProject, targetOwners, restoreOf = null;
    if (request.params.versionId === 'start') {
      targetProject = await initialProject(room);
      targetOwners = Object.fromEntries(room.frameIds.map(id => [String(id),
        Array.from({ length: room.gridSize }, () => Array(room.gridSize).fill(null))]));
    } else {
      if (!mongoose.isValidObjectId(request.params.versionId)) fail(404, 'Version not found');
      const version = await CanvasVersion.findOne({ _id: request.params.versionId, canvasId: room.id });
      if (!version) fail(404, 'Version not found');
      targetProject = version.project;
      targetOwners = version.ownership;
      restoreOf = version.id;
    }
    const batches = await allBatches(room);
    const baseline = await initialProject(room, batches);
    const currentAudit = auditRoom(baseline, batches);
    const state = { project: currentAudit.project, grids: currentAudit.grids, seq: currentAudit.seq };
    const deltas = [];
    for (const frame of targetProject.frames) {
      const target = decodeGrid(frame.g);
      const current = state.grids.get(frame.id);
      if (!current) fail(503, 'Version frames differ from room frames');
      for (let y = 0; y < room.gridSize; y++) for (let x = 0; x < room.gridSize; x++) {
        const ownerTo = targetOwners[String(frame.id)]?.[y]?.[x] ?? null;
        const currentOwner = currentAudit.owners.get(frame.id)?.[y]?.[x] ?? null;
        if (current[y][x] === target[y][x] && currentOwner === ownerTo) continue;
        deltas.push({ seq: ++state.seq, frameId: frame.id, x, y,
          from: current[y][x], to: target[y][x], ownerTo });
        current[y][x] = target[y][x];
      }
    }
    // A single MongoDB document keeps a multi-frame restore in one ordered
    // event batch. Large projects need chunked transactions in a future scale pass.
    if (deltas.length > 50000) fail(413, 'This version differs by too many pixels to restore in one operation');
    const batch = await PixelDelta.create({ canvasId: room.id, requestId, strokeId: requestId,
      frameId: room.frameIds[0], contributorId: request.user.id,
      startSeq: deltas[0]?.seq ?? state.seq + 1, endSeq: state.seq,
      kind: 'restore', restoreOf, deltas });
    state.project.frames = state.project.frames.map(frame => ({ ...frame, g: encodeGrid(state.grids.get(frame.id)) }));
    await updateCheckpoint(room, state);
    await ensureRestoredVersion(room, batch);
    return batchResult(batch);
  });
  await publishRoomSignal(request.params.id, 'sync').catch(error => console.warn('[live] restore signal failed:', error.message));
  response.json(result);
});

canvasesRouter.get('/:id/history', async (request, response) => {
  const { room } = await memberRoom(request.params.id, request.user.id);
  const after = Number(request.query.after ?? 0);
  if (!Number.isSafeInteger(after) || after < 0) fail(400, 'Invalid history cursor');
  const batches = await PixelDelta.find({ canvasId: room.id, endSeq: { $gt: after }, 'deltas.0': { $exists: true } })
    .sort({ startSeq: 1 }).limit(30);
  const events = [];
  for (const batch of batches) {
    for (const delta of batch.deltas) {
      if (delta.seq > after) events.push(event(batch, delta));
      if (events.length === 500) break;
    }
    if (events.length === 500) break;
  }
  const newest = await PixelDelta.findOne({ canvasId: room.id }).sort({ endSeq: -1 }).select('endSeq');
  const latestSeq = Math.max(room.checkpointSeq ?? 0, newest?.endSeq ?? 0);
  response.json({ events, latestSeq, hasMore: events.length ? events.at(-1).seq < latestSeq : false });
});

canvasesRouter.post('/:id/pixel', async (request, response) => {
  const roomId = request.params.id;
  const result = await locked(roomId, async () => {
    const { room, role } = await memberRoom(roomId, request.user.id);
    requireEditor(role);
    const { requestId, strokeId, frameId, cells, clearEpoch = 0 } = request.body ?? {};
    if (!validId(requestId) || !validId(strokeId) || !Number.isSafeInteger(frameId) ||
        !room.frameIds.includes(frameId) || !validCells(cells, room.gridSize) ||
        !Number.isSafeInteger(clearEpoch) || clearEpoch < 0) fail(400, 'Invalid stroke');
    const prior = await PixelDelta.findOne({ canvasId: room.id, requestId });
    if (prior) {
      if (String(prior.contributorId) !== String(request.user.id)) fail(409, 'Request ID already used');
      return batchResult(prior);
    }
    if (clearEpoch !== frameClearEpoch(room, frameId))
      fail(409, 'This frame was cleared. Start a new stroke.');
    const state = await roomState(room);
    const grid = state.grids.get(frameId);
    const deltas = [];
    for (const cell of cells) {
      const from = grid[cell.y][cell.x];
      if (from === cell.to) continue;
      grid[cell.y][cell.x] = cell.to;
      deltas.push({ seq: ++state.seq, x: cell.x, y: cell.y, from, to: cell.to });
    }
    const batch = await PixelDelta.create({ canvasId: room.id, requestId, strokeId, frameId, clearEpoch,
      contributorId: request.user.id, startSeq: deltas[0]?.seq ?? state.seq + 1,
      endSeq: state.seq, kind: 'paint', deltas });
    state.project.frames = state.project.frames.map(frame => frame.id === frameId
      ? { ...frame, g: encodeGrid(grid) } : frame);
    await updateCheckpoint(room, state);
    return batchResult(batch);
  });
  await publishRoomSignal(roomId, 'sync').catch(error => console.warn('[live] pixel signal failed:', error.message));
  response.json(result);
});

canvasesRouter.post('/:id/clear', async (request, response) => {
  const roomId = request.params.id;
  const result = await locked(roomId, async () => {
    const { room, role } = await memberRoom(roomId, request.user.id);
    requireEditor(role);
    const { requestId, frameId } = request.body ?? {};
    if (!validId(requestId) || !Number.isSafeInteger(frameId) || !room.frameIds.includes(frameId))
      fail(400, 'Invalid clear request');
    const prior = await PixelDelta.findOne({ canvasId: room.id, requestId });
    if (prior) {
      if (String(prior.contributorId) !== String(request.user.id) || prior.frameId !== frameId)
        fail(409, 'Request ID already used');
      return { requestId, latestSeq: prior.endSeq, cleared: prior.deltas.length,
        clearEpoch: prior.clearEpoch ?? frameClearEpoch(room, frameId), replayed: true };
    }
    const state = await roomState(room);
    const grid = state.grids.get(frameId);
    const deltas = [];
    for (let y = 0; y < room.gridSize; y++) for (let x = 0; x < room.gridSize; x++) {
      const from = grid[y][x];
      if (from === null) continue;
      grid[y][x] = null;
      deltas.push({ seq: ++state.seq, x, y, from, to: null });
    }
    const clearEpoch = frameClearEpoch(room, frameId) + 1;
    await PixelDelta.create({ canvasId: room.id, requestId, strokeId: requestId, frameId, clearEpoch,
      contributorId: request.user.id, startSeq: deltas[0]?.seq ?? state.seq + 1,
      endSeq: state.seq, kind: 'paint', deltas });
    state.project.frames = state.project.frames.map(frame => frame.id === frameId
      ? { ...frame, g: encodeGrid(grid) } : frame);
    await updateCheckpoint(room, state, { clearEpochs: { ...(room.clearEpochs ?? {}), [frameId]: clearEpoch } });
    return { requestId, latestSeq: state.seq, cleared: deltas.length, clearEpoch };
  });
  if (!result.replayed) await publishRoomSignal(roomId, 'sync', { frameId: request.body.frameId,
    strokeId: result.requestId, clearEpoch: result.clearEpoch })
    .catch(error => console.warn('[live] clear signal failed:', error.message));
  const { replayed, ...reply } = result;
  response.json(reply);
});

canvasesRouter.post('/:id/undo', async (request, response) => {
  const roomId = request.params.id;
  const result = await locked(roomId, async () => {
    const { room, role } = await memberRoom(roomId, request.user.id);
    requireEditor(role);
    const requestId = request.body?.requestId;
    if (!validId(requestId)) fail(400, 'Invalid undo request');
    const prior = await PixelDelta.findOne({ canvasId: room.id, requestId });
    if (prior) {
      if (String(prior.contributorId) !== String(request.user.id) || prior.kind !== 'undo') fail(409, 'Request ID already used');
      return batchResult(prior);
    }
    const candidates = await PixelDelta.find({ canvasId: room.id, contributorId: request.user.id,
      kind: 'paint', undoneAt: null, 'deltas.0': { $exists: true } }).sort({ endSeq: -1 }).limit(100);
    let target = null;
    for (const candidate of candidates) {
      const existingUndo = await PixelDelta.exists({ canvasId: room.id, kind: 'undo', undoOf: candidate.requestId });
      if (!existingUndo) { target = candidate; break; }
      await PixelDelta.updateOne({ _id: candidate.id }, { $set: { undoneAt: new Date() } });
    }
    if (!target) fail(409, 'No stroke of yours can be undone');
    const state = await roomState(room);
    const grid = state.grids.get(target.frameId);
    const cells = new Map();
    for (const delta of target.deltas) {
      const key = `${delta.x},${delta.y}`;
      if (!cells.has(key)) cells.set(key, { x: delta.x, y: delta.y, from: delta.from, to: delta.to });
      else cells.get(key).to = delta.to;
    }
    const attempted = cells.size;
    // A later clear is an intentional barrier even when that clear found no
    // filled pixels. Undoing an older stroke must not repaint across it.
    if ((target.clearEpoch ?? 0) < frameClearEpoch(room, target.frameId)) cells.clear();
    const later = await PixelDelta.find({ canvasId: room.id, endSeq: { $gt: target.endSeq },
      'deltas.0': { $exists: true } }).sort({ startSeq: 1 });
    for (const batch of later) for (const delta of batch.deltas) {
      if ((delta.frameId ?? batch.frameId) === target.frameId) cells.delete(`${delta.x},${delta.y}`);
    }
    const deltas = [];
    for (const cell of cells.values()) {
      const from = grid[cell.y][cell.x];
      if (from !== cell.to || from === cell.from) continue;
      grid[cell.y][cell.x] = cell.from;
      deltas.push({ seq: ++state.seq, x: cell.x, y: cell.y, from, to: cell.from });
    }
    const batch = await PixelDelta.create({ canvasId: room.id, requestId, strokeId: requestId,
      frameId: target.frameId, contributorId: request.user.id,
      startSeq: deltas[0]?.seq ?? state.seq + 1, endSeq: state.seq,
      kind: 'undo', undoOf: target.requestId,
      undoSummary: { attempted, reverted: deltas.length, skipped: attempted - deltas.length }, deltas });
    await PixelDelta.updateOne({ _id: target.id }, { $set: { undoneAt: new Date() } });
    state.project.frames = state.project.frames.map(frame => frame.id === target.frameId
      ? { ...frame, g: encodeGrid(grid) } : frame);
    await updateCheckpoint(room, state);
    return batchResult(batch);
  });
  await publishRoomSignal(roomId, 'sync').catch(error => console.warn('[live] undo signal failed:', error.message));
  response.json(result);
});

canvasesRouter.post('/:id/invitations', async (request, response) => {
  const { room, role } = await memberRoom(request.params.id, request.user.id);
  requireOwner(role);
  const invitedRole = request.body?.role;
  if (!['editor', 'viewer'].includes(invitedRole)) fail(400, 'Choose editor or viewer access');
  const maxUses = request.body?.maxUses ?? 1;
  if (!Number.isSafeInteger(maxUses) || maxUses < 1 || maxUses > 20) fail(400, 'Choose 1 to 20 people');
  const code = newToken();
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const invite = await RoomInvite.create({ canvasId: room.id, tokenHash: hashToken(code), role: invitedRole, maxUses, expiresAt });
  response.status(201).json({ id: String(invite.id), code, role: invitedRole, maxUses, uses: 0, expiresAt });
});

canvasesRouter.get('/:id/invitations', async (request, response) => {
  const { room, role } = await memberRoom(request.params.id, request.user.id);
  requireOwner(role);
  const invitations = await RoomInvite.find({ canvasId: room.id, revokedAt: null,
    expiresAt: { $gt: new Date() } }).sort({ createdAt: -1 }).limit(50);
  response.json({ invitations: invitations.map(invite => ({ id: String(invite.id), role: invite.role,
    maxUses: invite.maxUses ?? 1, uses: invite.uses ?? 0, expiresAt: invite.expiresAt })) });
});

canvasesRouter.delete('/:id/invitations/:inviteId', async (request, response) => {
  if (!mongoose.isValidObjectId(request.params.inviteId)) fail(404, 'Invitation not found');
  await locked(request.params.id, async () => {
    const { room, role } = await memberRoom(request.params.id, request.user.id);
    requireOwner(role);
    const result = await RoomInvite.updateOne({ _id: request.params.inviteId, canvasId: room.id, revokedAt: null },
      { $set: { revokedAt: new Date() } });
    if (!result.matchedCount) fail(404, 'Invitation not found');
  });
  response.status(204).end();
});

canvasesRouter.patch('/:id/members/:userId', async (request, response) => {
  const result = await locked(request.params.id, async () => {
    const { room, role } = await memberRoom(request.params.id, request.user.id);
    requireOwner(role);
    const nextRole = request.body?.role;
    if (!mongoose.isValidObjectId(request.params.userId) || !['editor', 'viewer'].includes(nextRole)) fail(400, 'Invalid member or role');
    const member = room.members.find(item => String(item.userId) === request.params.userId);
    if (!member || member.role === 'owner') fail(404, 'Member not found');
    member.role = nextRole;
    await room.save();
    return { userId: request.params.userId, role: nextRole };
  });
  response.json(result);
});

canvasesRouter.delete('/:id/members/:userId', async (request, response) => {
  await locked(request.params.id, async () => {
    const { room, role } = await memberRoom(request.params.id, request.user.id);
    requireOwner(role);
    if (!mongoose.isValidObjectId(request.params.userId)) fail(404, 'Member not found');
    const member = room.members.find(item => String(item.userId) === request.params.userId);
    if (!member || member.role === 'owner') fail(404, 'Member not found');
    room.members = room.members.filter(item => String(item.userId) !== request.params.userId);
    await room.save();
  });
  response.status(204).end();
});
