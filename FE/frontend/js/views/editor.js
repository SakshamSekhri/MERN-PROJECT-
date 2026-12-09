/**
 * Pixel editor view controller.
 *
 * Thin by design: it owns DOM wiring and pointer handling, and delegates all
 * real work to canvas/*, frames/* and image/*.
 */

import {
  state, PALETTE, pushRecentColor,
  currentFrame, currentGrid, currentHistory,
} from '../core/state.js';
import { countFilled, resampleGrid } from '../canvas/grid.js';
import { setLiveUi } from '../core/liveUi.js';
import { Renderer, drawThumbnail } from '../canvas/renderer.js';
import {
  resolveOnion, hasPreviousFrame, describeOnion, ONION_MAX_DEPTH,
} from '../canvas/onionSkin.js';
import {
  resolveReferenceUnderlay, referenceMatchesGrid, describeReference, updateReferenceGrid,
} from '../canvas/referenceLayer.js';
import { pencil, eraser, fill, pick, drawLine } from '../canvas/tools.js';
import {
  makeFrame, addFrame, deleteFrame, moveFrame, resizeAllFrames,
} from '../frames/frameManager.js';
import { Timeline } from '../frames/timeline.js';
import { imageToGrid } from '../image/pixelate.js';
import {
  compareGrids, formatScore, describeResult, DEFAULT_TOLERANCE,
} from '../compare/similarity.js';
import { go, onEnter } from '../core/router.js';
import { playForgeTransition } from './forgeLoader.js';

import { Journal } from '../core/journal.js';
import { History } from '../canvas/history.js';
import { openReplay } from './replayOverlay.js';
import { openSaveModal, setCloudActions } from './saveModal.js';
import { initAccount, openAccount, forgetCloudProject } from './accountModal.js';
import { openPublish } from './publish.js';
import { initChallengeSubmission } from './challengeSubmission.js';
import {
  initCollaboration, roomActive, roomCanDraw, roomClearEpoch, roomHasPendingChanges, roomRole, hasRoomSession,
  submitRoomStroke, submitRoomClear, undoRoomStroke, leaveRoom, roomOwnership,
  beginRoomPreview, cancelRoomPreview, queueRoomPreview,
} from './collaboration.js';
import { openResumeProjectModal } from './autosaveModal.js';

import {
  saveProject, loadProject, peekProject, clearProject, serialise, deserialise,
  makeAutosave, describeAge, SLOT_BLANK, SLOT_IMAGE,
} from '../core/project.js';
import { formatBytes } from '../core/codec.js';
import { bindScreenPicker } from '../core/screenPicker.js';
import { saveRecovery, listRecoveries, isRecoverySlot } from '../core/localRecovery.js';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { SwatchList } from '../../react/EditorChoices.jsx';

let renderer, refRenderer, timeline;
let paletteRoot, recentRoot;
let painting = false;
let activeRoomStrokeId = null;
let activeRoomClearEpoch = null;
let activePointerId = null;
let roomPreviews = [];
let lastCell = { x: -1, y: -1 };
let keyboardCell = { x: 0, y: 0 };
let activeSlot = SLOT_BLANK;
let restorePending = false;
const ROOM_BACKUP_KEY = 'pv_room_backup_slot';

export function scheduleAutosave() {
  if (!restorePending && !roomActive()) autosave?.schedule();
}

export function getActiveSlot() {
  return activeSlot;
}

export function initEditor({ slot = SLOT_BLANK } = {}) {
  activeSlot = slot;
  if (!state.frames || state.frames.length === 0) {
    state.frames = [makeFrame(state.gridSize)];
    state.activeFrame = 0;
  }

  const canvas = document.getElementById('paint-canvas');
  if (canvas) renderer = new Renderer(canvas);

  bindColor();
  bindFrames();
  bindOnion();
  bindReference();
  bindCompare();
  bindTools();
  if (canvas) { bindPointer(canvas); bindCanvasKeyboard(canvas); }
  bindKeyboard();
  bindHistory();
  bindTopbar();
  bindJournal();
  bindPersistence();
  setCloudActions({ save: () => openAccount('save'), open: () => openAccount('open') });
  initAccount({
    getProject: () => {
      if (roomActive()) throw new Error('Leave the collaborative room before saving a private cloud project.');
      syncReplayJournal(); return serialise(snapshot());
    },
    saveLocal: () => {
      if (roomActive()) throw new Error('Leave the collaborative room before saving a local project.');
      if (restorePending) throw new Error('Restore or dismiss the previous local project before saving.');
      const result = saveProject(snapshot(), activeSlot);
      reportSave(result);
      if (!result.ok) throw new Error(result.error);
    },
    openProject: async data => {
      if (roomActive()) throw new Error('Leave the collaborative room before opening a cloud project.');
      if (restorePending) throw new Error('Restore or dismiss the previous local project before opening a cloud project.');
      const restored = deserialise(data);
      if (!restored) throw new Error('This cloud project cannot be opened.');
      saveRecovery(snapshot());
      autosave?.cancel();
      restorePending = false;
      applyRestored(restored);
      reportSave(saveProject(snapshot(), activeSlot));
    },
    listBackups: listRecoveries,
    restoreBackup: async slot => {
      if (roomActive()) throw new Error('Leave the collaborative room before restoring a local project.');
      if (!isRecoverySlot(slot)) throw new Error('Invalid local recovery copy.');
      const restored = loadProject(slot);
      if (!restored) throw new Error('No previous local backup is available.');
      saveRecovery(snapshot());
      autosave?.cancel();
      restorePending = false;
      applyRestored(restored);
      reportSave(saveProject(snapshot(), activeSlot));
    },
    beforeSignOut: async () => {
      if (!roomActive()) return;
      if (roomRole() === 'owner') throw new Error('End this Room from Community → Rooms before signing out. The Room is still open.');
      await leaveRoom({ dismissOwner: false });
    },
  });
  initChallengeSubmission({
    getProject: () => {
      if (restorePending) throw new Error('Restore or dismiss your previous local project before submitting.');
      syncReplayJournal(); return serialise(snapshot());
    },
    roomActive,
  });
  initCollaboration({
    sessionScope: activeSlot,
    currentFrameId: () => currentFrame()?.id,
    getGridSize: () => state.gridSize,
    getProject: () => {
      if (restorePending) throw new Error('Restore or dismiss your saved project before creating a room.');
      syncReplayJournal(); return serialise(snapshot());
    },
    enterRoom: project => {
      if (restorePending) throw new Error('Restore or dismiss your saved project before joining a room.');
      const restored = deserialise(project);
      if (!restored) throw new Error('This room project cannot be opened.');
      let backupSlot = sessionStorage.getItem(ROOM_BACKUP_KEY);
      if (!backupSlot) {
        backupSlot = `project_room_backup_${crypto.randomUUID()}`;
        const backup = saveProject(snapshot(), backupSlot);
        if (!backup.ok || backup.degraded) throw new Error('A complete local backup could not be saved. Free browser storage before joining a room.');
        sessionStorage.setItem(ROOM_BACKUP_KEY, backupSlot);
      }
      autosave?.cancel();
      roomPreviews = [];
      applyRestored(restored);
      setSaveStatus('Live room');
    },
    applyRoomState: project => {
      const restored = deserialise(project);
      if (!restored) throw new Error('Room project could not be decoded.');
      const activeId = state.frames[state.activeFrame]?.id;
      applyRestored(restored);
      const previousIndex = state.frames.findIndex(frame => frame.id === activeId);
      if (previousIndex >= 0) state.activeFrame = previousIndex;
      redraw();
    },
    applyEvents: events => {
      for (const event of events) {
        const frame = state.frames.find(item => item.id === event.frameId);
        if (frame && frame.grid[event.y]?.[event.x] !== undefined) frame.grid[event.y][event.x] = event.to;
      }
      redraw();
    },
    setRoomPreviews: previews => { roomPreviews = previews; scheduleFastRedraw(); },
    exitRoom: () => {
      const backupSlot = sessionStorage.getItem(ROOM_BACKUP_KEY);
      const restored = backupSlot && loadProject(backupSlot);
      if (!restored) throw new Error('Your local canvas backup is missing. Stay in the room until it can be recovered.');
      applyRestored(restored);
      sessionStorage.removeItem(ROOM_BACKUP_KEY);
      clearProject(backupSlot);
      reportSave(saveProject(snapshot(), activeSlot));
    },
    canExitRoom: () => {
      const backupSlot = sessionStorage.getItem(ROOM_BACKUP_KEY);
      return Boolean(backupSlot && loadProject(backupSlot));
    },
    isPainting: () => painting,
    pendingStroke: () => painting ? currentHistory()?.pending ?? [] : [],
    cancelRoomStroke: frameId => {
      if (!painting || currentFrame()?.id !== frameId) return false;
      const grid = currentGrid();
      if (grid) currentHistory()?.cancel(grid);
      painting = false;
      activeRoomStrokeId = null;
      activeRoomClearEpoch = null;
      lastCell = { x: -1, y: -1 };
      cancelRoomPreview();
      const canvas = document.getElementById('paint-canvas');
      if (activePointerId !== null && canvas?.hasPointerCapture(activePointerId))
        canvas.releasePointerCapture(activePointerId);
      activePointerId = null;
      redraw();
      setSaveStatus('Room cleared · start a new stroke');
      return true;
    },
    onRoomChange: () => redraw(),
    onRoomReady: () => setSaveStatus('Live room'),
    onRoomNotice: message => setSaveStatus(message.startsWith('You left') ? 'Left room' : 'Room ended · canvas restored'),
  });
  bindCanvasSizing();

  buildPalette();
  renderRecent();
  setColor(state.color);

  const timelineEl = document.getElementById('timeline');
  if (timelineEl) {
    timeline = new Timeline(timelineEl, {
      onSelect: selectFrame,
      onReorder: reorderFrame,
    });
  }

  onEnter('editor', () => {
    if (!state.frames || state.frames.length === 0) {
      state.frames = [makeFrame(state.gridSize)];
      state.activeFrame = 0;
    }
    redraw();
    resizePaintCanvas();
  });
}

/* ─────────────── rendering ─────────────── */

let isFastRedrawScheduled = false;
let committingRoomClear = false;

function visibleRoomGrid(grid, frameId) {
  const matching = roomPreviews.filter(preview => preview.frameId === frameId);
  if (!matching.length) return grid;
  const visible = grid.map(row => row.slice());
  for (const preview of matching) for (const cell of preview.cells.values()) {
    if (visible[cell.y]?.[cell.x] !== undefined) visible[cell.y][cell.x] = cell.to;
  }
  return visible;
}

function scheduleFastRedraw() {
  if (isFastRedrawScheduled) return;
  isFastRedrawScheduled = true;
  requestAnimationFrame(() => {
    isFastRedrawScheduled = false;
    const grid = currentGrid();
    if (!grid || !renderer) return;
    renderer.draw(visibleRoomGrid(grid, currentFrame()?.id), {
      showGridLines: state.showGridLines,
      onion: activeOnion(),
      reference: activeReference(),
      errors: state.showErrors && state.comparison ? state.comparison.errors : null,
      ownership: roomOwnership(currentFrame()?.id),
    });
  });
}

function redraw({ timelineToo = true } = {}) {
  if (!state.frames || state.frames.length === 0) {
    state.frames = [makeFrame(state.gridSize)];
    state.activeFrame = 0;
  }
  const grid = currentGrid();
  const history = currentHistory();
  if (!grid || !history || !renderer) return;

  const onion = resolveOnion(state.frames, state.activeFrame, {
    enabled: state.onionEnabled,
    opacity: state.onionOpacity,
    depth: state.onionDepth,
  });

  const reference = resolveReferenceUnderlay(state.reference, {
    enabled: state.refUnderlay,
    opacity: state.refOpacity,
    gridSize: state.gridSize,
  });

  const errors = state.showErrors && state.comparison
    ? state.comparison.errors
    : null;

  renderer.draw(visibleRoomGrid(grid, currentFrame()?.id), {
    showGridLines: state.showGridLines, onion, reference, errors,
    ownership: roomOwnership(currentFrame()?.id),
  });
  if (renderer.canvas.matches(':focus-visible')) {
    keyboardCell.x = Math.min(keyboardCell.x, state.gridSize - 1);
    keyboardCell.y = Math.min(keyboardCell.y, state.gridSize - 1);
    const cs = renderer.cellSize(state.gridSize);
    renderer.ctx.strokeStyle = '#ffffff';
    renderer.ctx.lineWidth = Math.max(2, cs * .12);
    renderer.ctx.strokeRect(keyboardCell.x * cs + 2, keyboardCell.y * cs + 2, cs - 4, cs - 4);
  }
  updateOnionUI();
  updateReferenceUI();

  const inRoom = roomActive();
  setLiveUi('editor-filled', countFilled(grid));
  setLiveUi('editor-steps', history.steps);
  setLiveUi('editor-frame', `${state.activeFrame + 1} / ${state.frames.length}`);
  setLiveUi('editor-undo-disabled', inRoom ? !roomCanDraw() || roomHasPendingChanges() : !history.canUndo);
  setLiveUi('editor-redo-disabled', inRoom || !history.canRedo);
  setLiveUi('editor-delete-disabled', inRoom || state.frames.length <= 1);
  setLiveUi('editor-studio-disabled', inRoom);
  setLiveUi('editor-add-disabled', inRoom);
  setLiveUi('editor-grid-disabled', inRoom);
  setLiveUi('editor-clear-disabled', !roomCanDraw());

  if (timeline && timelineToo) {
    timeline.render(state.frames, state.activeFrame);
  } else {
    const activeThumb = document.querySelector(
      `#timeline .frame-item[data-index="${state.activeFrame}"] canvas`
    );
    if (activeThumb) drawThumbnail(activeThumb, grid);
  }

  renderReferencePanel();
  updateReplayButton();
}

function activeOnion() {
  return resolveOnion(state.frames, state.activeFrame, {
    enabled: state.onionEnabled,
    opacity: state.onionOpacity,
    depth: state.onionDepth,
  });
}

function activeReference() {
  return resolveReferenceUnderlay(state.reference, {
    enabled: state.refUnderlay,
    opacity: state.refOpacity,
    gridSize: state.gridSize,
  });
}

/* ─────────────── comparison panel ─────────────── */

function bindCompare() {
  const btnCompare = document.getElementById('btn-compare');
  if (btnCompare) {
    btnCompare.addEventListener('click', () => {
      if (!state.reference || !state.reference.grid) return;

      if (state.comparison) {
        state.comparison = null;
        state.showErrors = false;
      } else {
        state.comparison = compareGrids(currentGrid(), state.reference.grid, {
          tolerance: state.compareTolerance,
        });
        state.showErrors = true;
      }
      renderCompareResults();
      redraw();
    });
  }

  const btnClose = document.getElementById('btn-close-compare');
  if (btnClose) {
    btnClose.addEventListener('click', () => {
      state.comparison = null;
      state.showErrors = false;
      renderCompareResults();
      redraw();
    });
  }

  const tol = document.getElementById('tolerance');
  if (tol) {
    tol.addEventListener('input', e => {
      state.compareTolerance = e.target.value / 100;
      setLiveUi('compare-tolerance', `${e.target.value}%`);
      if (state.comparison) {
        state.comparison = compareGrids(currentGrid(), state.reference.grid, {
          tolerance: state.compareTolerance,
        });
        renderCompareResults();
        redraw();
      }
    });
  }

  const btnShowErr = document.getElementById('btn-show-errors');
  if (btnShowErr) {
    btnShowErr.addEventListener('click', () => {
      state.showErrors = !state.showErrors;
      setLiveUi('compare-errors-active', state.showErrors);
      setLiveUi('compare-errors-text', state.showErrors ? 'Hide mistakes' : 'Show mistakes');
      redraw();
    });
  }
}

function renderCompareResults() {
  const res = state.comparison;
  setLiveUi('compare-active', Boolean(res));
  setLiveUi('compare-text', res ? 'Cancel comparison' : 'Compare with reference');
  setLiveUi('compare-hidden', !res);
  setLiveUi('compare-errors-active', state.showErrors);
  setLiveUi('compare-errors-text', state.showErrors ? 'Hide mistakes' : 'Show mistakes');
  if (!res) return;
  setLiveUi('compare-overall', formatScore(res.overall));
  setLiveUi('compare-placement', formatScore(res.placement));
  setLiveUi('compare-color', formatScore(res.color));
  setLiveUi('compare-verdict', describeResult(res));
  setLiveUi('compare-missing', res.counts.missing);
  setLiveUi('compare-extra', res.counts.extra);
  setLiveUi('compare-wrong', res.counts.wrong);
}

/* ─────────────── frames timeline ─────────────── */

function bindFrames() {
  const btnEmpty = document.getElementById('btn-frame-empty');
  if (btnEmpty) {
    btnEmpty.addEventListener('click', () => {
      if (roomActive()) return;
      const next = addFrame(state.frames, state.activeFrame, state.gridSize, 'empty', journal);
      selectFrame(next);
      scheduleAutosave();
    });
  }

  const btnDupe = document.getElementById('btn-frame-dupe');
  if (btnDupe) {
    btnDupe.addEventListener('click', () => {
      if (roomActive()) return;
      const next = addFrame(state.frames, state.activeFrame, state.gridSize, 'duplicate', journal);
      updateReplayButton();
      selectFrame(next);
      scheduleAutosave();
    });
  }

  const btnDel = document.getElementById('btn-frame-delete');
  if (btnDel) {
    btnDel.addEventListener('click', () => {
      if (roomActive()) return;
      const next = deleteFrame(state.frames, state.activeFrame);
      if (next === null) return;
      state.activeFrame = next;
      redraw();
      scheduleAutosave();
    });
  }

  const clearBtn = document.getElementById('btn-clear');
  if (clearBtn) {
    clearBtn.addEventListener('click', clearCanvas);
  }
}

function selectFrame(index) {
  if (index < 0 || index >= state.frames.length) return;
  state.activeFrame = index;
  redraw();
}

function reorderFrame(from, to) {
  if (roomActive()) { redraw(); return; }
  const wasActive = state.frames[state.activeFrame];
  moveFrame(state.frames, from, to);
  state.activeFrame = state.frames.indexOf(wasActive);
  redraw();
  scheduleAutosave();
}

function clearCanvas() {
  if (!roomCanDraw()) return;
  const grid = currentGrid();
  const history = currentHistory();
  if (!grid || !history) return;
  const frameId = currentFrame()?.id;
  const inRoom = roomActive();
  history.begin();
  for (let y = 0; y < state.gridSize; y++) {
    for (let x = 0; x < state.gridSize; x++) {
      if (grid[y][x] !== null) {
        history.record(x, y, grid[y][x], null);
        grid[y][x] = null;
      }
    }
  }
  committingRoomClear = inRoom;
  let committed;
  try { committed = history.commit(); }
  finally { committingRoomClear = false; }
  if (inRoom && !committed) submitRoomClear(frameId);
  redraw();
}

/* ─────────────── onion skin ─────────────── */

function bindOnion() {
  const btnOnion = document.getElementById('btn-onion');
  if (btnOnion) {
    btnOnion.addEventListener('click', () => {
      state.onionEnabled = !state.onionEnabled;
      redraw({ timelineToo: false });
    });
  }

 const opacityEl = document.getElementById('onion-opacity');
  if (opacityEl) {
    opacityEl.addEventListener('input', e => {
      state.onionOpacity = e.target.value / 100;
      // image.html has the slider but no readout, so guard it — the outer
      // check only proves the slider exists.
      setLiveUi('onion-readout', `${e.target.value}%`);
      redraw({ timelineToo: false });
    });
  }

  document.querySelectorAll('.depth').forEach(b => {
    b.addEventListener('click', () => {
      state.onionDepth = Number(b.dataset.depth);
      redraw({ timelineToo: false });
    });
  });
}

function updateOnionUI() {
  setLiveUi('onion-active', state.onionEnabled);
  setLiveUi('onion-hint', describeOnion(state.activeFrame, state.onionDepth, state.onionEnabled));

  const opacityEl = document.getElementById('onion-opacity');
  if (opacityEl) opacityEl.value = Math.round(state.onionOpacity * 100);
  setLiveUi('onion-readout', `${Math.round(state.onionOpacity * 100)}%`);
  for (const depth of [1, 2, 3]) setLiveUi(`onion-depth-${depth}`, depth === state.onionDepth);
}

/* ─────────────── reference panel ─────────────── */

function bindReference() {
  const toggle = document.getElementById('btn-ref-panel');
  if (toggle) {
    toggle.addEventListener('click', () => {
      state.refPanelOpen = !state.refPanelOpen;
      renderReferencePanel();
      updateReferenceUI();
    });
  }

  const under = document.getElementById('btn-ref-underlay');
  if (under) {
    under.addEventListener('click', () => {
      state.refUnderlay = !state.refUnderlay;
      updateReferenceUI();
      redraw({ timelineToo: false });
    });
  }

  const opacity = document.getElementById('ref-underlay-opacity');
  if (opacity) {
    opacity.addEventListener('input', e => {
      state.refOpacity = e.target.value / 100;
      updateReferenceUI();
      redraw({ timelineToo: false });
    });
  }

  const zoomIn = document.getElementById('ref-zoom-in');
  if (zoomIn) {
    zoomIn.addEventListener('click', () => {
      state.refZoom = Math.min(4, state.refZoom + 0.5);
      renderReferencePanel();
    });
  }

  const zoomOut = document.getElementById('ref-zoom-out');
  if (zoomOut) {
    zoomOut.addEventListener('click', () => {
      state.refZoom = Math.max(0.5, state.refZoom - 0.5);
      renderReferencePanel();
    });
  }

  const gridlines = document.getElementById('btn-ref-gridlines');
  if (gridlines) {
    gridlines.addEventListener('click', () => {
      state.refShowGrid = !state.refShowGrid;
      setLiveUi('ref-grid-active', state.refShowGrid);
      renderReferencePanel();
    });
  }

  const newImg = document.getElementById('btn-ref-new');
  if (newImg) newImg.addEventListener('click', () => go('reference'));
}

function renderReferencePanel() {
  const panel = document.getElementById('refpanel');
  if (!panel) return;

  const show = state.refPanelOpen && Boolean(state.reference?.grid);
  panel.hidden = !show;
  resizePaintCanvas();
  if (!show) return;

  setLiveUi('ref-zoom', `${state.refZoom}x`);

  const canvas = document.getElementById('ref-canvas');
  if (!refRenderer || refRenderer.canvas !== canvas) {
    refRenderer = new Renderer(canvas);
  }
  refRenderer.draw(state.reference.grid, { showGridLines: state.refShowGrid });

  canvas.style.width = `${240 * state.refZoom}px`;
  canvas.style.height = `${240 * state.refZoom}px`;
}

function updateReferenceUI() {
  const has = Boolean(state.reference?.grid);
  const matches = referenceMatchesGrid(state.reference, state.gridSize);

  setLiveUi('ref-controls-hidden', !has);
  setLiveUi('compare-disabled', !matches);
  setLiveUi('compare-active', matches && Boolean(state.comparison));
  setLiveUi('compare-text', state.comparison ? 'Cancel comparison' : 'Compare with reference');
  if (!has) return;

  setLiveUi('ref-panel-active', state.refPanelOpen);
  setLiveUi('ref-panel-text', state.refPanelOpen ? 'Hide reference' : 'Show reference');
  setLiveUi('ref-underlay-disabled', !matches);
  setLiveUi('ref-underlay-active', matches && state.refUnderlay);
  setLiveUi('ref-grid-active', state.refShowGrid);

  const slider = document.getElementById('ref-underlay-opacity');
  if (slider) {
    slider.disabled = !matches || !state.refUnderlay;
    slider.value = Math.round(state.refOpacity * 100);
  }
  setLiveUi('ref-underlay-readout', `${Math.round(state.refOpacity * 100)}%`);
  setLiveUi('ref-hint', describeReference(state.reference, state.gridSize));
  setLiveUi('ref-hint-warn', has && !matches);
}

/* ─────────────── palette ─────────────── */

function buildPalette() {
  const wrap = document.getElementById('palette');
  if (!wrap) return;
  paletteRoot ||= createRoot(wrap);
  renderEditorPalettes();
}

function renderRecent() {
  const wrap = document.getElementById('recent');
  if (!wrap) return;
  recentRoot ||= createRoot(wrap);
  renderEditorPalettes();
}

export function renderEditorPalettes() {
  paletteRoot?.render(React.createElement(SwatchList, { colors: PALETTE, selected: state.color, onSelect: setColor }));
  recentRoot?.render(React.createElement(SwatchList, { colors: state.recentColors, selected: state.color, onSelect: setColor }));
}

function setColor(hex) {
  state.color = hex;
  setLiveUi('active-color', hex);
  setLiveUi('active-hex', hex.toUpperCase());
  const custom = document.getElementById('custom-color');
  if (custom) custom.value = hex;

  renderEditorPalettes();
}

/* ─────────────── tools ─────────────── */

function bindTools() {
  document.querySelectorAll('.tool').forEach(btn => {
    btn.addEventListener('click', () => selectTool(btn.dataset.tool));
    btn.setAttribute('aria-pressed', String(btn.dataset.tool === state.tool));
  });
}

function selectTool(tool) {
  state.tool = tool;
  document.querySelectorAll('.tool').forEach(b => {
    b.classList.toggle('is-active', b.dataset.tool === tool);
    b.setAttribute('aria-pressed', String(b.dataset.tool === tool));
  });
}

function doPick(e) {
  const paintCanvas = document.getElementById('paint-canvas');
  const refCanvas = document.getElementById('ref-canvas');

  if (paintCanvas && renderer) {
    const rect = paintCanvas.getBoundingClientRect();
    if (e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom) {
      const { x, y } = renderer.toCell(e, state.gridSize);
      let c = pick(currentGrid(), x, y);
      if (!c && state.reference && state.reference.grid) {
        const refGrid = state.reference.grid;
        if (y >= 0 && y < refGrid.length && x >= 0 && x < refGrid.length) {
          c = refGrid[y][x];
        }
      }
      if (c) {
        setColor(c);
        pushRecentColor(c);
        renderRecent();
        return;
      }
    }
  }

  if (refCanvas && state.reference && state.reference.grid) {
    const rect = refCanvas.getBoundingClientRect();
    if (e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom) {
      const refGrid = state.reference.grid;
      const { x, y } = refRenderer
        ? refRenderer.toCell(e, refGrid.length)
        : renderer.toCell(e, refGrid.length);
      if (y >= 0 && y < refGrid.length && x >= 0 && x < refGrid.length) {
        const c = refGrid[y][x];
        if (c) {
          setColor(c);
          pushRecentColor(c);
          renderRecent();
          return;
        }
      }
    }
  }
}

/* ─────────────── pointer ─────────────── */

let picking = false;

function bindCanvasKeyboard(canvas) {
  const announce = message => {
    const status = document.getElementById('canvas-keyboard-status');
    if (status) status.textContent = `Cell ${keyboardCell.x + 1}, ${keyboardCell.y + 1}. ${message}`;
    const cell = document.getElementById('stat-cell');
    if (cell) cell.textContent = `${keyboardCell.x}, ${keyboardCell.y}`;
  };
  canvas.addEventListener('focus', () => { announce('Use arrow keys to move and Enter to paint.'); redraw({ timelineToo: false }); });
  canvas.addEventListener('blur', () => redraw({ timelineToo: false }));
  canvas.addEventListener('keydown', event => {
    const directions = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (directions[event.key]) {
      event.preventDefault(); event.stopPropagation();
      keyboardCell.x = Math.max(0, Math.min(state.gridSize - 1, keyboardCell.x + directions[event.key][0]));
      keyboardCell.y = Math.max(0, Math.min(state.gridSize - 1, keyboardCell.y + directions[event.key][1]));
      announce(currentGrid()?.[keyboardCell.y]?.[keyboardCell.x] ?? 'empty');
      redraw({ timelineToo: false });
      return;
    }
    if (!['Enter', ' '].includes(event.key)) return;
    event.preventDefault(); event.stopPropagation();
    if (!roomCanDraw()) { announce('This canvas is read only.'); return; }
    if (state.tool === 'picker') {
      const color = pick(currentGrid(), keyboardCell.x, keyboardCell.y);
      if (color) setColor(color);
      announce(color ? `Picked ${color}.` : 'Cell is empty.');
      return;
    }
    const history = currentHistory();
    if (!history) return;
    activeRoomStrokeId = roomActive() ? crypto.randomUUID() : null;
    activeRoomClearEpoch = roomActive() ? roomClearEpoch(currentFrame()?.id) : null;
    history.begin();
    lastCell = { x: -1, y: -1 };
    const changed = stroke(keyboardCell.x, keyboardCell.y);
    lastCell = { x: -1, y: -1 };
    history.commit();
    activeRoomStrokeId = null;
    activeRoomClearEpoch = null;
    redraw();
    announce(changed ? `${state.tool} applied.` : 'No change.');
  });
}

function bindPointer(canvas) {
  window.addEventListener('pointerdown', e => {
    if (state.tool === 'picker') {
      picking = true;
      doPick(e);
    }
  });

  window.addEventListener('pointermove', e => {
    if (state.tool === 'picker' && (picking || e.buttons > 0)) {
      const events = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      for (const ev of events) {
        doPick(ev);
      }
    }
  });

  const stopPick = () => {
    picking = false;
  };
  window.addEventListener('pointerup', stopPick);
  window.addEventListener('pointercancel', stopPick);

  canvas.addEventListener('pointerdown', e => {
    if (state.tool === 'picker') return;
    if (!roomCanDraw()) return;

    canvas.setPointerCapture(e.pointerId);
    activePointerId = e.pointerId;
    const { x, y } = renderer.toCell(e, state.gridSize);

    painting = true;
    activeRoomStrokeId = roomActive() ? crypto.randomUUID() : null;
    activeRoomClearEpoch = roomActive() ? roomClearEpoch(currentFrame()?.id) : null;
    const history = currentHistory();
    if (history) history.begin();
    if (activeRoomStrokeId) beginRoomPreview(activeRoomStrokeId, currentFrame()?.id, activeRoomClearEpoch);
    lastCell = { x: -1, y: -1 };
    if (stroke(x, y)) scheduleFastRedraw();
  });

  canvas.addEventListener('pointermove', e => {
    const { x, y } = renderer.toCell(e, state.gridSize);
    const statCell = document.getElementById('stat-cell');
    if (statCell) {
      statCell.textContent =
        x >= 0 && y >= 0 && x < state.gridSize && y < state.gridSize ? `${x}, ${y}` : '—';
    }

    if (painting && state.tool !== 'picker') {
      const events = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      let anyChanged = false;
      for (const ev of events) {
        const cell = renderer.toCell(ev, state.gridSize);
        if (stroke(cell.x, cell.y)) anyChanged = true;
      }
      if (anyChanged) scheduleFastRedraw();
    }
  });

  const end = () => {
    if (!painting) return;
    painting = false;
    lastCell = { x: -1, y: -1 };
    const history = currentHistory();
    if (history && history.commit()) redraw();
    activeRoomStrokeId = null;
    activeRoomClearEpoch = null;
    activePointerId = null;
  };

  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('pointerleave', () => {
    const statCell = document.getElementById('stat-cell');
    if (statCell) statCell.textContent = '—';
  });
}

function stroke(x, y) {
  if (!roomCanDraw()) return false;
  if (x === lastCell.x && y === lastCell.y) return false;
  if (x < 0 || y < 0 || x >= state.gridSize || y >= state.gridSize) return false;

  const grid = currentGrid();
  const history = currentHistory();
  if (!grid || !history) return false;
  let changed = false;

  const startX = (lastCell.x >= 0) ? lastCell.x : x;
  const startY = (lastCell.y >= 0) ? lastCell.y : y;
  lastCell = { x, y };

  if (state.tool === 'pencil') {
    changed = drawLine(grid, history, startX, startY, x, y, (g, h, cx, cy) => pencil(g, h, cx, cy, state.color));
    if (changed) { pushRecentColor(state.color); renderRecent(); }
  } else if (state.tool === 'eraser') {
    changed = drawLine(grid, history, startX, startY, x, y, (g, h, cx, cy) => eraser(g, h, cx, cy));
  } else if (state.tool === 'fill') {
    changed = fill(grid, history, x, y, state.color);
    painting = false;
    if (changed) { pushRecentColor(state.color); renderRecent(); }
    if (changed) queueRoomPreview(history.pending, currentFrame()?.id);
    history.commit();
    activeRoomStrokeId = null;
    activeRoomClearEpoch = null;
    if (changed) redraw();
    return true;
  }
  if (changed) queueRoomPreview(history.pending, currentFrame()?.id);
  return changed;
}

/* ─────────────── topbar ─────────────── */

function bindTopbar() {
  const menus = [...document.querySelectorAll('#view-editor .editor-menu')];
  menus.forEach(menu => {
    menu.addEventListener('toggle', () => {
      if (!menu.open) return;
      menus.forEach(other => { if (other !== menu) other.open = false; });
      const panel = menu.querySelector('.editor-menu__panel');
      if (!panel) return;
      const menuLeft = menu.getBoundingClientRect().left;
      const panelLeft = Math.min(Math.max(menuLeft, 8), Math.max(8, window.innerWidth - panel.offsetWidth - 8));
      panel.style.left = `${panelLeft - menuLeft}px`;
    });
    menu.querySelector('.editor-menu__panel')?.addEventListener('click', event => {
      if (event.target.closest('button, a')) menu.open = false;
    });
  });
  document.addEventListener('pointerdown', event => {
    if (!event.target.closest('#view-editor .editor-menu')) menus.forEach(menu => { menu.open = false; });
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const openMenu = menus.find(menu => menu.open);
    if (openMenu) { openMenu.open = false; openMenu.querySelector('summary')?.focus(); }
  });

  document.querySelectorAll('.topbar__brand, [data-action="home"]').forEach(el => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      window.location.href = 'index.html';
    });
  });

  const sizeSelect = document.getElementById('grid-size');
  if (sizeSelect) {
    sizeSelect.addEventListener('change', e => {
      if (roomActive()) { e.target.value = String(state.gridSize); return; }
      const next = Number(e.target.value);
      resizeAllFrames(state.frames, next, journal);
      state.gridSize = next;
      syncReplayJournal();
      if (state.reference) {
        state.reference = updateReferenceGrid(state.reference, next);
        const refSizeSelect = document.getElementById('ref-size');
        if (refSizeSelect) refSizeSelect.value = String(next);
        if (state.comparison) {
          state.comparison = compareGrids(currentGrid(), state.reference.grid, {
            tolerance: state.compareTolerance,
          });
          renderCompareResults();
        }
      }
      redraw();
      scheduleAutosave();
    });
  }

  const btnStudio = document.getElementById('btn-studio');
  if (btnStudio) {
    btnStudio.addEventListener('click', () => {
      playForgeTransition(() => go('studio'));
    });
  }

  const lines = document.getElementById('btn-grid-lines');
  if (lines) {
    setLiveUi('editor-grid-active', state.showGridLines);
    lines.addEventListener('click', () => {
      state.showGridLines = !state.showGridLines;
      setLiveUi('editor-grid-active', state.showGridLines);
      redraw({ timelineToo: false });
    });
  }
}

function doUndo() {
  if (roomActive()) { undoRoomStroke(); return; }
  const history = currentHistory();
  if (!history) return;
  if (history.undo(currentGrid())) {
    redraw();
    scheduleAutosave();
  }
}

function doRedo() {
  if (roomActive()) return;
  const history = currentHistory();
  if (!history) return;
  if (history.redo(currentGrid())) {
    redraw();
    scheduleAutosave();
  }
}

function bindHistory() {
  const btnUndo = document.getElementById('btn-undo');
  if (btnUndo) {
    btnUndo.addEventListener('click', () => {
      doUndo();
    });
  }

  const btnRedo = document.getElementById('btn-redo');
  if (btnRedo) {
    btnRedo.addEventListener('click', () => {
      doRedo();
    });
  }
}

function bindColor() {
  const custom = document.getElementById('custom-color');
  if (custom) custom.addEventListener('input', e => setColor(e.target.value));
  bindScreenPicker(document.getElementById('btn-screen-pick'), document.getElementById('screen-pick-status'), color => {
    setColor(color);
    pushRecentColor(color);
    renderRecent();
  });
}

function bindKeyboard() {
  window.addEventListener('keydown', e => {
    if (state.view !== 'editor') return;
    if (e.target.matches('input, select, textarea, button, a') ||
        document.body.classList.contains('is-modal-open')) return;

    const mod = e.metaKey || e.ctrlKey;
    if (mod) {
      const key = e.key.toLowerCase();
      if (key === 'z') {
        e.preventDefault();
        e.shiftKey ? doRedo() : doUndo();
        return;
      }
      if (key === 'y') {
        e.preventDefault();
        doRedo();
        return;
      }
    }

    if (e.key === ',' || e.key === 'ArrowLeft')  { selectFrame(state.activeFrame - 1); return; }
    if (e.key === '.' || e.key === 'ArrowRight') { selectFrame(state.activeFrame + 1); return; }
    if (e.key === '[') { e.preventDefault(); toggleToolsRail(); return; }
    if (e.key === ']') { e.preventDefault(); toggleFilmstrip(); return; }
    if (e.key === '+' || e.key === '=') { e.preventDefault(); setEditorZoom(currentEditorZoom + 0.25); return; }
    if (e.key === '-' || e.key === '_') { e.preventDefault(); setEditorZoom(currentEditorZoom - 0.25); return; }
    if (e.key === '0') { e.preventDefault(); setEditorZoom(1.0); return; }

    const map = { b: 'pencil', e: 'eraser', g: 'fill', i: 'picker' };
    const tool = map[e.key.toLowerCase()];
    if (tool) selectTool(tool);
  });
}


/* ─────────────── delta journal & replay ─────────────── */

/**
 * The append-only record of every committed change.
 *
 * Separate from the undo stack on purpose: history.js POPS on undo, so it
 * cannot answer "what actually happened" — only "what can I still reverse".
 * Replay needs the former, including work the artist later undid.
 */
export const journal = new Journal();

export function syncReplayJournal() {
  journal.reconcileFrames(state.frames);
  updateReplayButton();
}

function bindJournal() {
  // One assignment wires every History instance, present and future. See the
  // note in history.js commit() for why the hook is static.
  History.onAnyCommit = (step, history) => {
    const frame = state.frames?.find(f => f.history === history);
    if (!frame) return;
    if (roomActive()) {
      if (committingRoomClear) submitRoomClear(frame.id);
      else submitRoomStroke(step, frame.id, activeRoomStrokeId || crypto.randomUUID(),
        activeRoomClearEpoch ?? roomClearEpoch(frame.id));
      return;
    }
    journal.push(step, frame.id);
    updateReplayButton();
    scheduleAutosave();
  };

  const btn = document.getElementById('btn-replay');
  if (btn) {
    btn.addEventListener('click', () => {
      if (roomActive()) return;
      syncReplayJournal();
      openReplay({ journal, size: state.gridSize, frames: state.frames, activeFrame: state.activeFrame });
    });
  }
  updateReplayButton();
}

function updateReplayButton() {
  setLiveUi('editor-replay-disabled', roomActive() || journal.isEmpty);
  setLiveUi('editor-replay-count', roomActive() ? 'later' : journal.length);
}


/* ─────────────── persistence ─────────────── */

let autosave = null;

/** The slice of state worth saving. Renderers and DOM are rebuilt on load. */
function snapshot() {
  return {
    frames: state.frames ?? [],
    journal,
    gridSize: state.gridSize,
    fps: state.fps,
    loop: state.loop,
    activeFrame: state.activeFrame,
    reference: state.reference,
  };
}

function bindPersistence() {
  autosave = makeAutosave(snapshot, { delay: 1500, onResult: reportSave, slot: activeSlot });

  document.getElementById('btn-save')?.addEventListener('click', () => {
    if (restorePending) return;
    openSaveModal(snapshot(), roomActive() ? null : () => {
      reportSave(saveProject(snapshot(), activeSlot));
    });
  });
  document.getElementById('btn-publish')?.addEventListener('click', () => {
    if (restorePending) return;
    if (roomActive()) { document.querySelector('[data-room-open]')?.click(); return; }
    void openPublish({ getProject: () => { syncReplayJournal(); return serialise(snapshot()); } });
  });

  document.getElementById('btn-new')?.addEventListener('click', () => {
    if (roomActive()) return;
    // Destructive and not undoable, so it asks. Everything else in this app
    // is reversible; this is the one action that is not.
    if (!confirm('Start over? Your saved work will be deleted.')) return;
    autosave?.cancel();
    restorePending = false;
    clearProject(activeSlot);
    forgetCloudProject();
    journal.clear();
    state.frames = [makeFrame(state.gridSize)];
    state.activeFrame = 0;
    state.reference = null;
    updateReplayButton();
    redraw();
    setSaveStatus('Cleared');
  });

  // Ensure autosave is written immediately on tab/window close, reload, navigation, or visibility change
  const flushAll = () => { if (!roomActive()) autosave?.flush(); };
  window.addEventListener('beforeunload', flushAll);
  window.addEventListener('pagehide', flushAll);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushAll();
  });

  offerRestore();
}

/**
 * Offer to restore via a popup modal preview screen or the top restore bar.
 */
function offerRestore() {
  if (hasRoomSession(activeSlot)) return;
  const peek = peekProject(activeSlot);
  if (!peek) return;
  restorePending = true;

  // Pop up the Resume Previous Project modal preview screen
  openResumeProjectModal({
    peek,
    slot: activeSlot,
    onRestore: () => {
      restoreSaved();
      const bar = document.getElementById('restore-bar');
      if (bar) bar.hidden = true;
    },
    onDismiss: () => {
      autosave?.cancel();
      clearProject(activeSlot);
      restorePending = false;
      const bar = document.getElementById('restore-bar');
      if (bar) bar.hidden = true;
    },
  });
}

function restoreSaved() {
  const data = loadProject(activeSlot);
  if (!data) { setSaveStatus('Nothing saved'); return; }
  autosave?.cancel();
  restorePending = false;

  applyRestored(data);
  setSaveStatus(`Restored · saved ${describeAge(data.savedAt)}`);
}

function applyRestored(data) {
  state.frames = data.frames;
  state.activeFrame = data.activeFrame;
  state.gridSize = data.gridSize;
  state.fps = data.fps;
  state.loop = data.loop;

  state.reference = data.reference;
  state.refPanelOpen = Boolean(data.reference);
  state.refUnderlay = Boolean(data.reference);
  state.comparison = null;

  journal.clear();
  if (data.journal) {
    journal.entries = data.journal.entries;
    journal.seq = data.journal.seq;
    journal.importBase(data.journal.exportBase());
    journal.startedAt = data.journal.startedAt;
    journal.truncated = data.journal.truncated;
    journal.repaired = data.journal.repaired;
  }

  const sizeSelect = document.getElementById('grid-size');
  if (sizeSelect) sizeSelect.value = String(state.gridSize);

  updateReplayButton();

  if (activeSlot === SLOT_IMAGE || state.reference) {
    go('editor');
  }

  redraw();
}

function reportSave(result) {
  if (!result) return;
  if (!result.ok) { setSaveStatus(result.error, 'error'); return; }
  if (result.degraded) { setSaveStatus(result.error, 'warn'); return; }
  setSaveStatus(`Saved · ${formatBytes(result.bytes)}`);
}

function setSaveStatus(text, tone = 'ok') {
  const el = document.getElementById('save-status');
  if (!el) return;
  el.textContent = text;
  el.classList.toggle('is-error', tone === 'error');
  el.classList.toggle('is-warn', tone === 'warn');
}

/* ─────────────── dynamic canvas sizing, zoom & tools toggle ─────────────── */

let currentEditorZoom = 1.0;

export function setEditorZoom(zoom) {
  currentEditorZoom = Math.min(3.0, Math.max(0.5, Math.round(zoom * 100) / 100));
  updateZoomUI();
  resizePaintCanvas();
}

function updateZoomUI() {
  setLiveUi('editor-zoom', (currentEditorZoom === 1.0) ? 'Fit' : `${Math.round(currentEditorZoom * 100)}%`);
}

export function resizePaintCanvas() {
  const canvas = document.getElementById('paint-canvas');
  const stageRow = document.querySelector('.stage__row');
  if (!canvas || !stageRow) return;

  const refPanel = document.getElementById('refpanel');
  const hasRef = refPanel && !refPanel.hidden;
  const row = stageRow.getBoundingClientRect();
  const style = getComputedStyle(stageRow);
  const stacked = style.flexDirection === 'column';
  const gap = parseFloat(style.gap) || 0;
  const insetW = (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0) + 8;
  const insetH = (parseFloat(style.paddingTop) || 0) + (parseFloat(style.paddingBottom) || 0) + 8;
  const ref = hasRef ? refPanel.getBoundingClientRect() : null;

  // Measure the actual canvas bay. A stacked reference consumes height;
  // a side-by-side reference consumes width.
  const availW = row.width - insetW - (ref && !stacked ? ref.width + gap : 0);
  const availH = row.height - insetH - (ref && stacked ? ref.height + gap : 0);
  const baseSize = Math.max(96, Math.floor(Math.min(availW, availH)));
  const finalSize = Math.round(baseSize * currentEditorZoom);

  canvas.style.width = `${finalSize}px`;
  canvas.style.height = `${finalSize}px`;
}

export function toggleToolsRail(collapse) {
  const rail = document.querySelector('.rail--left');
  const expandTab = document.getElementById('btn-expand-tools');
  if (!rail) return;

  const willCollapse = (typeof collapse === 'boolean') ? collapse : !rail.classList.contains('is-collapsed');
  rail.classList.toggle('is-collapsed', willCollapse);
  if (expandTab) expandTab.hidden = !willCollapse;

  const start = performance.now();
  function step(now) {
    resizePaintCanvas();
    if (now - start < 240) {
      requestAnimationFrame(step);
    } else {
      resizePaintCanvas();
    }
  }
  requestAnimationFrame(step);
}

export function toggleColorRail(collapse) {
  const rail = document.querySelector('.rail--right');
  const expandTab = document.getElementById('btn-expand-color');
  if (!rail) return;

  const willCollapse = (typeof collapse === 'boolean') ? collapse : !rail.classList.contains('is-collapsed');
  rail.classList.toggle('is-collapsed', willCollapse);
  if (expandTab) expandTab.hidden = !willCollapse;

  const start = performance.now();
  function step(now) {
    resizePaintCanvas();
    if (now - start < 240) {
      requestAnimationFrame(step);
    } else {
      resizePaintCanvas();
    }
  }
  requestAnimationFrame(step);
}

export function toggleFilmstrip(minimize) {
  const filmstrip = document.getElementById('editor-filmstrip') || document.querySelector('.filmstrip');
  const toggleBtn = document.getElementById('btn-toggle-filmstrip');
  if (!filmstrip) return;

  const willMin = (typeof minimize === 'boolean') ? minimize : !filmstrip.classList.contains('is-minimized');
  filmstrip.classList.toggle('is-minimized', willMin);
  if (toggleBtn) {
    toggleBtn.textContent = willMin ? '▲' : '▼';
    toggleBtn.title = willMin ? 'Expand timeline (Key: ])' : 'Collapse timeline (Key: ])';
  }

  const start = performance.now();
  function step(now) {
    resizePaintCanvas();
    if (now - start < 200) {
      requestAnimationFrame(step);
    } else {
      resizePaintCanvas();
    }
  }
  requestAnimationFrame(step);
}

function bindCanvasSizing() {
  const btnToggle = document.getElementById('btn-toggle-tools');
  const btnExpand = document.getElementById('btn-expand-tools');
  const btnToggleColor = document.getElementById('btn-toggle-color');
  const btnExpandColor = document.getElementById('btn-expand-color');
  const btnToggleFilmstrip = document.getElementById('btn-toggle-filmstrip');

  if (btnToggle) btnToggle.addEventListener('click', () => toggleToolsRail(true));
  if (btnExpand) btnExpand.addEventListener('click', () => toggleToolsRail(false));
  if (btnToggleColor) btnToggleColor.addEventListener('click', () => toggleColorRail(true));
  if (btnExpandColor) btnExpandColor.addEventListener('click', () => toggleColorRail(false));
  if (btnToggleFilmstrip) btnToggleFilmstrip.addEventListener('click', () => toggleFilmstrip());

  const btnZoomIn = document.getElementById('btn-zoom-in');
  const btnZoomOut = document.getElementById('btn-zoom-out');
  const btnZoomReset = document.getElementById('btn-zoom-reset');

  if (btnZoomIn) btnZoomIn.addEventListener('click', () => setEditorZoom(currentEditorZoom + 0.25));
  if (btnZoomOut) btnZoomOut.addEventListener('click', () => setEditorZoom(currentEditorZoom - 0.25));
  if (btnZoomReset) btnZoomReset.addEventListener('click', () => setEditorZoom(1.0));

  const stage = document.querySelector('.stage');
  const stageRow = document.querySelector('.stage__row');

  // Mouse wheel zoom with Ctrl or Alt
  if (stage) {
    stage.addEventListener('wheel', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) {
        e.preventDefault();
        const delta = e.deltaY < 0 ? 0.15 : -0.15;
        setEditorZoom(currentEditorZoom + delta);
      }
    }, { passive: false });
  }

  if (window.ResizeObserver) {
    let rAfId = null;
    const ro = new ResizeObserver(() => {
      if (rAfId) cancelAnimationFrame(rAfId);
      rAfId = requestAnimationFrame(() => {
        resizePaintCanvas();
      });
    });
    if (stage) ro.observe(stage);
    if (stageRow) ro.observe(stageRow);
  }

  window.addEventListener('resize', () => {
    resizePaintCanvas();
  });

  window.addEventListener('orientationchange', () => {
    setTimeout(resizePaintCanvas, 100);
  });

  requestAnimationFrame(() => {
    resizePaintCanvas();
  });
}
