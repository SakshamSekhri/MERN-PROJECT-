import { accountReady, accountRequest, closeAccount, currentAccount, openAccount } from './accountModal.js';
import { openRoomReplay } from './roomReplay.js';
import { openPublish } from './publish.js';
import { connectRoomLive } from './roomLive.js';
import { clearRoomInvite, pendingRoomInvite, roomInviteMessage, roomInviteUrl } from './roomInvite.js';
import { projectForRoomSize } from './roomProject.js';
import { contributorColors } from '../canvas/contributorColors.js';
import React from 'react';
import { createRoot } from 'react-dom/client';
import RoomPanel from '../../react/RoomPanel.jsx';
import ModalShell from '../../react/ModalShell.jsx';
import { flushSync } from 'react-dom';

const ROOM_KEY = 'pv_active_room';
const ROOM_SCOPE_KEY = 'pv_active_room_scope';
const PENDING_KEY = 'pv_pending_room_change';
let room = null;
let sequence = 0;
let pending = null;
let queued = [];
let sending = false;
let syncNeeded = false;
let syncVersion = 0;
let syncing = false;
let syncInFlight = null;
let pollTimer = null;
let pollGeneration = 0;
let presenceTimer = null;
let presenceBusy = false;
let onlineMembers = [];
let presenceUnavailable = false;
let connectionState = '';
const presenceSessionId = crypto.randomUUID();
let pollCount = 0;
let historyBusy = false;
let live = null;
let previewTimer = null;
let previewCleanupTimer = null;
let previewStrokeId = null;
let previewFrameId = null;
let previewClearEpoch = 0;
let previewCursor = 0;
let previewQueue = [];
let previewLastSentAt = 0;
let previewLastCell = null;
const remotePreviews = new Map();
const committedStrokeIds = new Map();
const seenClearRequests = new Set();
let rooms = [];
let inviteCode = '';
let inviteRole = '';
let inviteMaxUses = 1;
let inviteId = '';
let invitations = [];
let modal;
let content;
let status;
let panelRoot;
let shellRoot;
let panelBusy = false;
let callbacks;
let insights = null;
let versions = null;
let versionsLoading = false;
let activityFilter = '';
let activityRows = [];
let nextActivityBefore = null;
let ownershipEnabled = false;
let versionDraft = '';
let insightRequestKey = null;
async function roomRequest(path, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20_000);
  try {
    return await accountRequest(path, { ...options, signal: controller.signal });
  } catch (error) {
    if (controller.signal.aborted) throw new Error('Room request timed out. Retrying.');
    throw error;
  } finally {
    clearTimeout(timer);
  }
}
function roomContributorColors() {
  return contributorColors([
    ...(room?.members ?? []).map(member => member.userId),
    ...(insights?.people ?? []).map(person => person.userId),
  ]);
}

function personColor(id) {
  return roomContributorColors().get(id);
}

export function roomOwnership(frameId) {
  if (!room || !ownershipEnabled) return null;
  if (!insights || insights.latestSeq !== sequence || insights.frameId !== frameId) {
    void loadInsights(frameId).catch(error => setStatus(error.message));
    return null;
  }
  const colors = roomContributorColors();
  return insights.ownership.map(row => row.map(id => id ? colors.get(id) ?? null : null));
}

export function roomActive() { return Boolean(room); }
export function roomCanDraw() { return !room || room.role !== 'viewer'; }
export function roomRole() { return room?.role ?? null; }
export function roomClearEpoch(frameId) { return room?.clearEpochs?.[String(frameId)] ?? 0; }
export function roomHasPendingChanges() { return Boolean(pending); }
function requestSync() { syncNeeded = true; syncVersion++; }
function savePending() {
  const work = pending ? [pending, ...queued] : [];
  try {
    if (work.length) sessionStorage.setItem(PENDING_KEY, JSON.stringify(work));
    else sessionStorage.removeItem(PENDING_KEY);
  } catch {
    setStatus('Room changes are still queued in this tab. Keep it open until they finish saving.');
  }
}
function enqueue(work) {
  if (pending) queued.push(work);
  else pending = work;
  savePending();
  setConnection('Saving…');
  render({ canvas: false });
  void sendPending();
}
export function hasRoomSession(scope = callbacks?.sessionScope) {
  return Boolean(sessionStorage.getItem(ROOM_KEY)) &&
    (!scope || sessionStorage.getItem(ROOM_SCOPE_KEY) === scope);
}
function foreignRoomSession() {
  return Boolean(sessionStorage.getItem(ROOM_KEY)) && !hasRoomSession();
}

function setStatus(value) {
  if (!status) return;
  status.textContent = value || '';
  status.hidden = !value;
}
async function copyInvitation(text) {
  if (navigator.clipboard?.writeText) {
    try { await navigator.clipboard.writeText(text); return; }
    catch { /* Try the selection fallback below. */ }
  }
  const field = document.createElement('textarea');
  field.value = text;
  field.style.position = 'fixed';
  field.style.opacity = '0';
  document.body.append(field);
  field.select();
  try { if (!document.execCommand('copy')) throw new Error('Could not copy the invitation. Select the link and code above instead.'); }
  finally { field.remove(); }
}
function updateButton() {
  document.querySelectorAll('[data-room-open]').forEach(button => {
    button.textContent = room ? `Room · ${connectionState || 'Connecting'}` : 'Rooms';
    button.title = room ? `${room.title} · ${room.role} · change ${sequence} · ${presenceUnavailable ? 'online status unavailable' : `${onlineMembers.length} online`}` : 'Create or join a collaborative room';
    button.classList.toggle('is-active', Boolean(room));
  });
}
function setConnection(value) { connectionState = value; updateButton(); renderPresence(); }
function renderPresence() {
  renderPanel();
}
async function refreshPresence() {
  if (!room || presenceBusy) return;
  presenceBusy = true;
  const activeId = room.id;
  try {
    const result = await accountRequest(`/canvases/${encodeURIComponent(activeId)}/presence`, {
      method: 'POST', body: JSON.stringify({ sessionId: presenceSessionId, drawing: callbacks.isPainting() }),
    });
    if (room?.id === activeId) { presenceUnavailable = false; onlineMembers = result.online; renderPresence(); updateButton(); }
  } catch (error) {
    if (room?.id === activeId) { presenceUnavailable = true; onlineMembers = []; renderPresence(); updateButton(); }
  } finally { presenceBusy = false; }
}
function stopPresence() {
  if (presenceTimer) clearInterval(presenceTimer);
  presenceTimer = null;
  if (room) void accountRequest(`/canvases/${encodeURIComponent(room.id)}/presence/${presenceSessionId}`,
    { method: 'DELETE' }).catch(() => {});
  onlineMembers = [];
  presenceUnavailable = false;
}
function startPresence() {
  if (presenceTimer) clearInterval(presenceTimer);
  void refreshPresence();
  presenceTimer = setInterval(() => void refreshPresence(), 2500);
}
function render({ canvas = true } = {}) {
  updateButton();
  if (canvas) callbacks?.onRoomChange?.();
  if (!modal || modal.hidden) return;
  renderPanel();
  if (room) {
    const frameId = callbacks.currentFrameId();
    if (!insights || insights.latestSeq !== sequence || insights.frameId !== frameId)
      void loadInsights(frameId).catch(error => setStatus(error.message));
    if (!versions && !versionsLoading) void loadVersions().catch(error => setStatus(error.message));
  }
}
function renderPanel() {
  if (!panelRoot || modal?.hidden) return;
  const foreignSource = foreignRoomSession()
    ? sessionStorage.getItem(ROOM_SCOPE_KEY) === 'project_image' ? 'image.html' : 'blank.html'
    : null;
  const view = { room, rooms, foreignSource, sequence, connectionState, onlineMembers,
    canvasGridSize: callbacks.getGridSize(),
    hasPendingChanges: Boolean(pending),
    presenceUnavailable, insights, ownershipEnabled, activityFilter, activityRows,
    nextActivityBefore, versions, versionDraft, inviteCode, inviteRole, inviteMaxUses, inviteId, invitations,
    inviteUrl: inviteCode ? roomInviteUrl(inviteCode) : '',
    joinCodeFromLink: pendingRoomInvite(), busy: panelBusy };
  panelRoot.render(React.createElement(RoomPanel, { view, actions: roomActions }));
}
async function perform(action) {
  if (panelBusy) return;
  panelBusy = true;
  renderPanel();
  setStatus('');
  try { await action(); }
  catch (error) { setStatus(error.message || 'Room action failed.'); }
  finally { panelBusy = false; render(); }
}
const roomActions = {
  personColor,
  create: (title, gridSize) => perform(async () => {
    const project = projectForRoomSize(callbacks.getProject(), gridSize);
    const data = await accountRequest('/canvases', { method: 'POST',
      body: JSON.stringify({ title, project }) });
    await activate(data.room.id);
    setStatus('Room created. Invite others to draw together.');
  }),
  join: code => perform(async () => {
    const data = await accountRequest('/canvases/join', { method: 'POST', body: JSON.stringify({ code }) });
    await activate(data.room.id);
    clearRoomInvite(code);
    setStatus(data.room.role === 'viewer' ? 'Joined in read-only mode.' : 'Joined. You can draw now.');
  }),
  open: id => perform(() => activate(id)),
  refresh: () => perform(() => fullSync(true)),
  replay: () => perform(loadRoomReplay),
  undo: () => undoRoomStroke(),
  leave: () => perform(async () => {
    if (room?.role === 'owner' && !window.confirm('End this room for everyone? Members will return to their private canvases. Shared artwork will be archived.')) return;
    await leaveRoom({ dismissOwner: true });
  }),
  overlay: checked => { ownershipEnabled = checked; callbacks.onRoomChange?.(); renderPanel(); },
  filter: value => {
    activityFilter = value;
    activityRows = [];
    nextActivityBefore = null;
    renderPanel();
    void loadInsights(callbacks.currentFrameId()).catch(error => setStatus(error.message));
  },
  more: () => perform(() => loadInsights(callbacks.currentFrameId(), true)),
  versionDraft: value => { versionDraft = value; renderPanel(); },
  saveVersion: label => perform(async () => {
    if (pending) throw new Error('Wait for your pending change to sync before saving a version.');
    await accountRequest(`/canvases/${room.id}/versions`, { method: 'POST', body: JSON.stringify({ label }) });
    versionDraft = '';
    await loadVersions();
    setStatus('Version saved.');
  }),
  restore: id => perform(() => restoreVersion(id)),
  publish: version => {
    closeRooms();
    void openPublish({ roomVersionId: version.id, title: `${room.title} · ${version.label}` });
  },
  role: (userId, role) => perform(async () => {
    await accountRequest(`/canvases/${room.id}/members/${userId}`, { method: 'PATCH', body: JSON.stringify({ role }) });
    await fullSync(false);
  }),
  remove: userId => perform(async () => {
    await accountRequest(`/canvases/${room.id}/members/${userId}`, { method: 'DELETE' });
    await fullSync(false);
  }),
  invite: (role, maxUses) => perform(async () => {
    const data = await accountRequest(`/canvases/${room.id}/invitations`, { method: 'POST', body: JSON.stringify({ role, maxUses }) });
    inviteCode = data.code;
    inviteRole = role;
    inviteMaxUses = data.maxUses;
    inviteId = data.id;
    await loadInvitations();
    setStatus(`${role} invitation ready. Share the link and code with ${maxUses === 1 ? 'one person' : `up to ${maxUses} people`}.`);
  }),
  revokeInvite: id => perform(async () => {
    await accountRequest(`/canvases/${room.id}/invitations/${id}`, { method: 'DELETE' });
    if (inviteId === id) { inviteCode = ''; inviteId = ''; }
    await loadInvitations();
    setStatus('Invitation revoked. People who already joined can stay.');
  }),
  shareInvite: () => perform(async () => {
    if (!room || !inviteCode) throw new Error('Create an invitation first.');
    const url = roomInviteUrl(inviteCode);
    const message = roomInviteMessage(room.title, inviteRole, inviteCode, url, inviteMaxUses);
    if (navigator.share) {
      try {
        await navigator.share({ title: `PixelVerse Room: ${room.title}`,
          text: roomInviteMessage(room.title, inviteRole, inviteCode, '', inviteMaxUses), url });
        setStatus('Invitation shared with its link and code.');
        return;
      } catch (error) {
        if (error.name === 'AbortError') return;
      }
    }
    await copyInvitation(message);
    setStatus('Link and code copied together. Paste them into a message.');
  }),
};
async function loadInvitations() {
  if (!room || room.role !== 'owner') return;
  const activeId = room.id;
  const data = await accountRequest(`/canvases/${activeId}/invitations`);
  if (room?.id !== activeId) return;
  invitations = data.invitations;
  renderPanel();
}
const insightRequests = new Set();
async function loadInsights(frameId = callbacks?.currentFrameId?.(), append = false) {
  if (!room || !Number.isSafeInteger(frameId)) return;
  const id = room.id;
  const seq = sequence;
  const filter = activityFilter;
  const before = append ? nextActivityBefore : null;
  if (append && !before) return;
  const key = `${id}:${seq}:${frameId}:${filter}:${before ?? 'first'}`;
  if (insightRequests.has(key)) return;
  insightRequests.add(key);
  try {
    const query = new URLSearchParams({ frameId: String(frameId) });
    if (filter) query.set('contributorId', filter);
    if (before) query.set('before', String(before));
    const data = await accountRequest(`/canvases/${id}/insights?${query}`);
    if (!room || room.id !== id || sequence !== seq || activityFilter !== filter ||
        callbacks.currentFrameId() !== frameId) return;
    insights = { ...data, frameId };
    activityRows = append ? [...activityRows, ...data.activity] : data.activity;
    nextActivityBefore = data.nextBefore;
    render();
  } finally { insightRequests.delete(key); }
}

async function loadVersions() {
  if (!room || versionsLoading) return;
  const id = room.id;
  versionsLoading = true;
  try {
    const data = await accountRequest(`/canvases/${id}/versions`);
    if (room?.id !== id) return;
    versions = data.versions;
    render();
  } finally { versionsLoading = false; }
}

async function restoreVersion(versionId) {
  if (!room || room.role !== 'owner') return;
  if (pending) throw new Error('Wait for your pending change to sync before restoring a version.');
  const result = await accountRequest(`/canvases/${room.id}/versions/${encodeURIComponent(versionId)}/restore`, {
    method: 'POST', body: JSON.stringify({ requestId: crypto.randomUUID() }),
  });
  await fullSync(true);
  await loadVersions();
  setStatus(`Version restored as ${result.events.length} new changes. Earlier history is still available.`);
}

async function loadRoomReplay() {
  if (!room) return;
  const id = room.id;
  const targetSeq = sequence;
  setStatus('Loading shared replay…');
  const base = await accountRequest(`/canvases/${id}/baseline`);
  const events = [];
  let after = 0;
  while (after < targetSeq) {
    const page = await accountRequest(`/canvases/${id}/history?after=${after}`);
    if (!page.events.length || page.events[0].seq !== after + 1) throw new Error('Room replay history is incomplete.');
    for (const event of page.events) if (event.seq <= targetSeq) events.push(event);
    after = page.events.at(-1).seq;
  }
  if (!room || room.id !== id) return;
  const people = insights?.people ?? room.members;
  closeRooms();
  openRoomReplay(base.project, events, people, callbacks.currentFrameId());
}

function stopPolling() { pollGeneration++; if (pollTimer) clearTimeout(pollTimer); pollTimer = null; }
function showPreviews() { callbacks.setRoomPreviews?.([...remotePreviews.values()]); }
function stopLive() {
  live?.close();
  live = null;
  clearTimeout(previewTimer);
  clearInterval(previewCleanupTimer);
  previewTimer = null;
  previewCleanupTimer = null;
  previewStrokeId = null;
  previewClearEpoch = 0;
  previewQueue = [];
  previewLastSentAt = 0;
  previewLastCell = null;
  remotePreviews.clear();
  committedStrokeIds.clear();
  seenClearRequests.clear();
  showPreviews();
}
function flushPreview() {
  clearTimeout(previewTimer);
  previewTimer = null;
  if (!live?.isReady() || !previewStrokeId || !previewQueue.length) {
    previewQueue = [];
    return;
  }
  previewLastSentAt = Date.now();
  while (previewQueue.length) live.preview(previewFrameId, previewStrokeId,
    previewClearEpoch, previewQueue.splice(0, 512));
}
export function beginRoomPreview(strokeId, frameId, clearEpoch = roomClearEpoch(frameId)) {
  if (!room || room.role === 'viewer') return;
  flushPreview();
  previewStrokeId = strokeId;
  previewFrameId = frameId;
  previewClearEpoch = clearEpoch;
  previewCursor = 0;
  previewLastCell = null;
}
export function cancelRoomPreview() {
  clearTimeout(previewTimer);
  previewTimer = null;
  previewStrokeId = null;
  previewQueue = [];
  previewLastCell = null;
}
export function queueRoomPreview(step, frameId) {
  if (!room || !previewStrokeId || previewFrameId !== frameId || !live?.isReady()) return;
  if (step.length <= previewCursor) return;
  for (const delta of step.slice(previewCursor)) previewQueue.push({ x: delta.x, y: delta.y, to: delta.to });
  previewLastCell = previewQueue.at(-1);
  previewCursor = step.length;
  if (previewTimer) return;
  const wait = Math.max(0, 80 - (Date.now() - previewLastSentAt));
  if (wait === 0) flushPreview();
  else previewTimer = setTimeout(flushPreview, wait);
}
function receivePreview(message) {
  if (!room || !Array.isArray(message.cells) || !Number.isSafeInteger(message.frameId)) return;
  if ((message.clearEpoch ?? 0) < roomClearEpoch(message.frameId)) return;
  if (committedStrokeIds.has(message.strokeId)) return;
  const key = `${message.source}:${message.strokeId}`;
  let preview = remotePreviews.get(key);
  if (!preview) {
    preview = { strokeId: message.strokeId, frameId: message.frameId, cells: new Map(), updatedAt: 0 };
    remotePreviews.set(key, preview);
  }
  for (const cell of message.cells) preview.cells.set(`${cell.x},${cell.y}`, cell);
  preview.updatedAt = Date.now();
  showPreviews();
}
function clearCommittedPreviews(events) {
  const ids = new Set(events.map(event => event.strokeId));
  for (const id of ids) committedStrokeIds.set(id, Date.now());
  let changed = false;
  for (const [key, preview] of remotePreviews) if (ids.has(preview.strokeId)) {
    remotePreviews.delete(key);
    changed = true;
  }
  if (changed) showPreviews();
}
function receiveClear(message) {
  const frameId = message.frameId;
  if (message.strokeId && seenClearRequests.has(message.strokeId)) return;
  if (message.strokeId) seenClearRequests.add(message.strokeId);
  const ownClear = [pending, ...queued].some(work =>
    work?.kind === 'clear' && work.requestId === message.strokeId);
  const nextEpoch = Number.isSafeInteger(message.clearEpoch)
    ? message.clearEpoch : roomClearEpoch(frameId) + 1;
  room.clearEpochs = { ...(room.clearEpochs ?? {}), [frameId]: Math.max(roomClearEpoch(frameId), nextEpoch) };
  if (!ownClear) {
    const stopped = callbacks.cancelRoomStroke?.(frameId) ?? false;
    const before = queued.length + Number(Boolean(pending));
    queued = queued.filter(work => !(work.kind === 'paint' && work.frameId === frameId &&
      (work.clearEpoch ?? 0) <= nextEpoch));
    if (pending?.kind === 'paint' && pending.frameId === frameId &&
        (pending.clearEpoch ?? 0) <= nextEpoch) pending = queued.shift() ?? null;
    if (queued.length + Number(Boolean(pending)) !== before) savePending();
    for (const [key, preview] of remotePreviews)
      if (preview.frameId === frameId) remotePreviews.delete(key);
    showPreviews();
    if (stopped) setStatus('Another artist cleared this frame. Start a new stroke.');
  }
  requestSync();
  if (!pending && !callbacks.isPainting())
    void fullSync(true).catch(error => setStatus(error.message));
}
function startLive() {
  stopLive();
  if (!room || !('WebSocket' in window)) return;
  const activeId = room.id;
  live = connectRoomLive(activeId, {
    onReady: () => {
      if (room?.id !== activeId) return;
      setConnection(pending ? 'Saving…' : 'Live');
      if (previewStrokeId && callbacks.isPainting()) {
        previewCursor = 0;
        previewQueue = [];
        queueRoomPreview(callbacks.pendingStroke?.() ?? [], previewFrameId);
      }
      void pollHistory().catch(error => setStatus(error.message));
    },
    onPreview: message => { if (room?.id === activeId) receivePreview(message); },
    onSync: message => {
      if (room?.id !== activeId) return;
      if (Number.isSafeInteger(message.frameId)) { receiveClear(message); return; }
      if (pending || callbacks.isPainting() || historyBusy || syncing) { requestSync(); return; }
      void pollHistory().catch(error => setStatus(error.message));
    },
    onDismiss: () => {
      if (room?.id !== activeId || pending) return;
      void leaveRoom({ dismissOwner: false, notice: roomEndNotice({ status: 410 }) })
        .then(showRoomNotice).catch(error => setStatus(error.message));
    },
    onDisconnect: () => {
      if (room?.id !== activeId) return;
      previewCursor = 0;
      previewQueue = [];
      setConnection('Reconnecting');
    },
  });
  previewCleanupTimer = setInterval(() => {
    if (previewStrokeId && previewLastCell && !previewQueue.length && live?.isReady() &&
        Date.now() - previewLastSentAt >= 2000) {
      live.preview(previewFrameId, previewStrokeId, previewClearEpoch, [previewLastCell]);
      previewLastSentAt = Date.now();
    }
    let changed = false;
    for (const [key, preview] of remotePreviews) if (Date.now() - preview.updatedAt > 6000) {
      remotePreviews.delete(key);
      changed = true;
    }
    if (changed) showPreviews();
    for (const [id, at] of committedStrokeIds) if (Date.now() - at > 30_000) committedStrokeIds.delete(id);
  }, 1000);
}
function roomEnded(error) {
  return error?.status === 410 || error?.message === 'Room not found' ||
    error?.message === 'Room dismissed by its owner';
}
function roomEndNotice(error) {
  return error?.status === 410 || error?.message === 'Room dismissed by its owner'
    ? 'The owner ended the room. Its artwork was saved to the owner’s cloud projects. Your private canvas is restored.'
    : 'Room access ended. Your private canvas is restored.';
}
function showRoomNotice() {
  if (room) return;
  modal.hidden = false;
  document.body.classList.add('is-modal-open');
  modal.querySelector('.pv-account__close').focus();
}
function startPolling() {
  stopPolling();
  const generation = pollGeneration;
  const activeId = room?.id;
  const stillActive = () => pollGeneration === generation && room?.id === activeId;
  const tick = async () => {
    if (!stillActive()) return;
    try {
      if (pending) await sendPending();
      else if (!callbacks.isPainting()) {
        if (syncNeeded || ++pollCount % 15 === 0) await fullSync(syncNeeded);
        else await pollHistory();
      }
      if (stillActive()) setConnection(pending ? 'Saving…' : live?.isReady() ? 'Live' : 'Syncing');
    } catch (error) {
      if (!stillActive()) return;
      if (roomEnded(error) && !pending) {
        try { await leaveRoom({ dismissOwner: false, notice: roomEndNotice(error) }); showRoomNotice(); }
        catch (restoreError) { setStatus(restoreError.message); }
      } else { setConnection('Reconnecting'); setStatus(`Connection interrupted. Retrying: ${error.message}`); }
    }
    if (stillActive()) pollTimer = setTimeout(tick, live?.isReady() ? 3000 : 450);
  };
  pollTimer = setTimeout(tick, 450);
}

async function activate(id) {
  const data = await accountRequest(`/canvases/${encodeURIComponent(id)}`);
  const previous = room;
  if (!previous) await callbacks.enterRoom(data.project);
  else if (previous.id !== id) throw new Error('Leave the current room before opening another.');
  room = data.room;
  setStatus('');
  connectionState = 'Connecting';
  sequence = data.room.latestSeq;
  insights = null;
  versions = null;
  activityRows = [];
  nextActivityBefore = null;
  activityFilter = '';
  versionDraft = '';
  if (previous) callbacks.applyRoomState(data.project);
  sessionStorage.setItem(ROOM_KEY, id);
  sessionStorage.setItem(ROOM_SCOPE_KEY, callbacks.sessionScope);
  const stored = JSON.parse(sessionStorage.getItem(PENDING_KEY) || 'null');
  const work = (Array.isArray(stored) ? stored : stored ? [stored] : [])
    .filter(item => item?.roomId === id);
  pending = work.shift() ?? null;
  queued = work;
  syncNeeded = false;
  syncVersion++;
  savePending();
  inviteCode = '';
  inviteRole = '';
  inviteMaxUses = 1;
  inviteId = '';
  invitations = [];
  updateButton();
  render();
  if (room.role === 'owner') void loadInvitations().catch(error => setStatus(error.message));
  startPolling();
  startPresence();
  startLive();
  if (pending) await sendPending();
}

async function fullSync(force, allowPending = false) {
  if (!room || callbacks.isPainting() || (pending && !allowPending)) return;
  if (syncInFlight) {
    await syncInFlight;
    if (syncNeeded && !pending && !callbacks.isPainting()) return fullSync(force, allowPending);
    return;
  }
  syncing = true;
  syncInFlight = (async () => { try {
    const activeId = room.id;
    const version = syncVersion;
    const data = await roomRequest(`/canvases/${encodeURIComponent(activeId)}`);
    if (!room || room.id !== activeId || callbacks.isPainting() || (pending && !allowPending)) return;
    if (force || data.room.latestSeq !== sequence) {
      callbacks.applyRoomState(data.project);
    }
    room = data.room;
    sequence = data.room.latestSeq;
    if (syncVersion === version) syncNeeded = false;
    render({ canvas: false });
    if (!pending) setConnection(live?.isReady() ? 'Live' : 'Syncing');
    setStatus('');
  } finally { syncing = false; syncInFlight = null; } })();
  return syncInFlight;
}

async function pollHistory() {
  if (!room || syncing || historyBusy || callbacks.isPainting() || pending) return;
  historyBusy = true;
  try {
  const activeId = room.id;
  const data = await roomRequest(`/canvases/${encodeURIComponent(activeId)}/history?after=${sequence}`);
  if (!room || room.id !== activeId || callbacks.isPainting() || pending) return;
  if (data.latestSeq - sequence > 500) { await fullSync(true); return; }
  if (data.events.length) {
    if (data.events[0].seq !== sequence + 1) { await fullSync(true); return; }
    callbacks.applyEvents(data.events);
    clearCommittedPreviews(data.events);
    sequence = data.events.at(-1).seq;
    render({ canvas: false });
  }
  if (data.latestSeq > sequence && !data.hasMore) await fullSync(true);
  else if (data.hasMore) pollTimer = setTimeout(() => pollHistory().catch(error => setStatus(error.message)), 0);
  } finally {
    historyBusy = false;
    if (syncNeeded && !pending && !callbacks.isPainting())
      void fullSync(true).catch(error => setStatus(error.message));
  }
}

async function sendPending() {
  if (!room || !pending || sending) return;
  sending = true;
  const work = pending;
  let advanced = false;
  try {
    const result = await roomRequest(`/canvases/${encodeURIComponent(room.id)}/${work.kind === 'undo' ? 'undo' : work.kind === 'clear' ? 'clear' : 'pixel'}`, {
      method: 'POST', body: JSON.stringify(work.kind === 'undo' ? { requestId: work.requestId } :
        work.kind === 'clear' ? { requestId: work.requestId, frameId: work.frameId } :
          { requestId: work.requestId, strokeId: work.strokeId, frameId: work.frameId,
            clearEpoch: work.clearEpoch, cells: work.cells }),
    });
    if (work.kind === 'paint' && result.events?.length) clearCommittedPreviews(result.events);
    if (pending === work) {
      if (work.kind === 'clear' && Number.isSafeInteger(result.clearEpoch))
        room.clearEpochs = { ...(room.clearEpochs ?? {}),
          [work.frameId]: Math.max(roomClearEpoch(work.frameId), result.clearEpoch) };
      pending = queued.shift() ?? null;
      savePending();
      requestSync();
      advanced = true;
    }
    setConnection(pending ? 'Saving…' : 'Syncing');
    if (work.kind === 'undo' && result.undo) {
      setStatus(result.undo.skipped
        ? `Partial undo: ${result.undo.reverted} of ${result.undo.attempted} pixels reverted; ${result.undo.skipped} later edits were protected.`
        : `Undo complete: ${result.undo.reverted} pixels reverted.`);
    }
  } catch (error) {
    setConnection('Reconnecting');
    setStatus(`Change waiting to sync. ${error.message}`);
    if (error.message === 'This frame was cleared. Start a new stroke.') {
      callbacks.cancelRoomStroke?.(work.frameId);
      queued = queued.filter(item => !(item.kind === 'paint' && item.frameId === work.frameId &&
        (item.clearEpoch ?? 0) <= (work.clearEpoch ?? 0)));
    }
    if (/read-only|Room not found|Room dismissed|Invalid stroke|Invalid clear request|No stroke|This frame was cleared/.test(error.message)) {
      if (roomEnded(error)) {
        pending = null;
        queued = [];
        savePending();
        try { await leaveRoom({ dismissOwner: false, notice: roomEndNotice(error) }); showRoomNotice(); }
        catch (restoreError) { setStatus(restoreError.message); }
      } else if (pending === work) {
        pending = queued.shift() ?? null;
        savePending();
        requestSync();
        advanced = true;
      }
    }
  } finally {
    sending = false;
    render({ canvas: false });
    if (pending && (advanced || pending !== work)) void sendPending();
    else if (!pending && syncNeeded && !callbacks.isPainting())
      void fullSync(true).catch(error => setStatus(error.message));
  }
}

export function submitRoomStroke(step, frameId, strokeId = crypto.randomUUID(),
  clearEpoch = roomClearEpoch(frameId)) {
  if (!room) return false;
  if (!roomCanDraw() || !step.length) return true;
  flushPreview();
  previewStrokeId = null;
  previewLastCell = null;
  const requestId = crypto.randomUUID();
  enqueue({ kind: 'paint', roomId: room.id, requestId, strokeId, frameId, clearEpoch,
    cells: step.map(delta => ({ x: delta.x, y: delta.y, to: delta.to })) });
  return true;
}

export function submitRoomClear(frameId) {
  if (!room) return false;
  if (!roomCanDraw()) return true;
  flushPreview();
  previewStrokeId = null;
  previewLastCell = null;
  const requestId = crypto.randomUUID();
  room.clearEpochs = { ...(room.clearEpochs ?? {}), [frameId]: roomClearEpoch(frameId) + 1 };
  seenClearRequests.add(requestId);
  for (const [key, preview] of remotePreviews)
    if (preview.frameId === frameId) remotePreviews.delete(key);
  showPreviews();
  enqueue({ kind: 'clear', roomId: room.id, requestId, frameId });
  return true;
}

export function undoRoomStroke() {
  if (!room || !roomCanDraw() || pending) return;
  enqueue({ kind: 'undo', roomId: room.id, requestId: crypto.randomUUID() });
}

async function finishLeavingRoom(notice) {
  await callbacks.exitRoom();
  stopPolling();
  stopPresence();
  stopLive();
  room = null;
  connectionState = '';
  sequence = 0;
  pending = null;
  queued = [];
  syncNeeded = false;
  syncVersion++;
  insights = null;
  versions = null;
  activityRows = [];
  nextActivityBefore = null;
  activityFilter = '';
  ownershipEnabled = false;
  versionDraft = '';
  inviteCode = '';
  inviteRole = '';
  inviteMaxUses = 1;
  inviteId = '';
  invitations = [];
  sessionStorage.removeItem(ROOM_KEY);
  sessionStorage.removeItem(ROOM_SCOPE_KEY);
  sessionStorage.removeItem(PENDING_KEY);
  rooms = await accountRequest('/canvases').then(data => data.rooms).catch(() => []);
  if (!room) {
    render();
    setStatus(notice);
    callbacks.onRoomNotice?.(notice);
  }
}

export async function leaveRoom({ dismissOwner = false, notice } = {}) {
  if (!room) return;
  if (pending) throw new Error('A change is waiting to sync. Reconnect before leaving this room.');
  if (!callbacks.canExitRoom()) throw new Error('Your local canvas backup is missing. The room was not ended.');
  const ending = dismissOwner && room.role === 'owner';
  if (ending) await accountRequest(`/canvases/${encodeURIComponent(room.id)}/dismiss`, {
    method: 'POST', body: JSON.stringify({ confirmRoomId: room.id }),
  });
  await finishLeavingRoom(notice ?? (ending
    ? 'Room ended for everyone. Artwork saved in your cloud projects; your private canvas is restored.'
    : 'You left the room. Shared artwork remains saved; your private canvas is restored.'));
}

async function recoverEndedSession(error) {
  if (!roomEnded(error) || !hasRoomSession()) return false;
  if (!callbacks.canExitRoom()) throw new Error('Your local canvas backup is missing. The room session was kept for recovery.');
  await finishLeavingRoom(roomEndNotice(error));
  showRoomNotice();
  return true;
}

async function openRooms() {
  await accountReady;
  if (!currentAccount()) { openAccount(); return; }
  modal.hidden = false;
  document.body.classList.add('is-modal-open');
  if (!room && hasRoomSession()) {
    try { await activate(sessionStorage.getItem(ROOM_KEY)); }
    catch (error) {
      try { if (!await recoverEndedSession(error)) setStatus(`Could not reconnect to room: ${error.message}`); }
      catch (restoreError) { setStatus(restoreError.message); }
    }
  }
  if (!room) {
    try { rooms = (await accountRequest('/canvases')).rooms; }
    catch (error) { setStatus(error.message); }
  } else { setStatus(''); callbacks.onRoomReady?.(); }
  render();
  modal.querySelector('.pv-account__close').focus();
}
function closeRooms() {
  modal.hidden = true;
  document.body.classList.remove('is-modal-open');
}

export function initCollaboration(options) {
  if (import.meta.env?.VITE_SHOW_FINAL_FEATURES === 'false') return;
  callbacks = options;
  modal = document.createElement('div');
  modal.className = 'pv-account pv-room';
  modal.hidden = true;
  document.body.appendChild(modal);
  shellRoot = createRoot(modal);
  flushSync(() => shellRoot.render(React.createElement(ModalShell, {
    section: 'ROOMS', label: 'PixelVerse rooms', closeLabel: 'Close rooms', onClose: closeRooms,
  })));
  content = modal.querySelector('.pv-account__content');
  panelRoot = createRoot(content);
  status = modal.querySelector('.pv-account__status');
  window.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !modal.hidden) { event.preventDefault(); closeRooms(); }
  });
  document.querySelectorAll('[data-room-open]').forEach(item => item.addEventListener('click', () => void openRooms()));
  updateButton();
  const requested = new URLSearchParams(location.search).get('room');
  const requestedRoom = requested && /^[a-f0-9]{24}$/i.test(requested) ? requested : null;
  const incomingInvite = pendingRoomInvite();
  const savedRoom = hasRoomSession() ? sessionStorage.getItem(ROOM_KEY) : null;
  const target = savedRoom || (!foreignRoomSession() && requestedRoom);
  let opening = false;
  const restore = async () => {
    if (!target || !currentAccount() || opening || room?.id === target) return;
    opening = true;
    try { await activate(target); }
    catch (error) {
      try { if (!await recoverEndedSession(error)) setStatus(`Could not reconnect: ${error.message}`); }
      catch (restoreError) { setStatus(restoreError.message); }
    } finally { opening = false; }
    if (requestedRoom && savedRoom && savedRoom !== requestedRoom) {
      await openRooms();
      setStatus('Leave your current Room before opening the accepted invitation.');
    }
  };
  if (incomingInvite) {
    let attempted = false;
    const joinFromLink = async () => {
      if (attempted || !currentAccount()) return;
      attempted = true;
      closeAccount();
      await openRooms();
      if (room || foreignRoomSession()) {
        setStatus('Leave your current Room before using this invitation. The link remains in the address bar.');
        return;
      }
      await roomActions.join(incomingInvite);
    };
    accountReady.then(() => { if (currentAccount()) void joinFromLink(); else openAccount(); });
    window.addEventListener('pixelverse:account', () => { if (currentAccount()) void joinFromLink(); });
  } else if (target) {
    accountReady.then(() => { if (currentAccount()) void restore(); else if (requestedRoom) openAccount(); });
    window.addEventListener('pixelverse:account', () => { if (currentAccount()) void restore(); });
  } else if (requestedRoom && foreignRoomSession()) {
    accountReady.then(() => { if (currentAccount()) void openRooms(); });
  }
}
