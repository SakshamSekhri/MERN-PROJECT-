/**
 * Replay overlay.
 *
 * A full-screen player that rebuilds the selected frame from the delta
 * journal — play, pause, scrub, speed. Trimmed journals begin at their compact
 * base grid; complete journals begin empty.
 *
 * Built lazily on first open and reused after, so a project that never opens
 * replay pays nothing for it.
 */

import { Renderer } from '../canvas/renderer.js';
import { gridAt, scheduleFor } from '../replay/replay.js';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import ReplayDialog from '../../react/ReplayDialog.jsx';

let el = null;          // overlay root
let root = null;
let renderer = null;
let entries = [];
let gridSize = 32;
let allEntries = [];
let frameIds = [];
let selectedFrameId = null;
let historyPartial = false;
let replayBase = null;
let sourceJournal = null;

let cursor = { grid: null, count: 0 };   // forward-seek cache
let position = 0;
let playing = false;
let rafId = null;
let lastTime = 0;
let accumulator = 0;
let speed = 1;
let mode = 'even';

/* ─────────────── public ─────────────── */

export function openReplay({ journal, size, frames = [], activeFrame = 0 }) {
  allEntries = journal?.entries ?? [];
  sourceJournal = journal;
  frameIds = frames.map(frame => frame.id);
  if (frameIds.length === 0) frameIds = journal?.frameIds?.() ?? [];
  selectedFrameId = frameIds[activeFrame] ?? frameIds[0] ?? null;
  historyPartial = Boolean(journal?.truncated || journal?.repaired);
  gridSize = size;

  if (!el) build();

  el.hidden = false;
  document.body.classList.add('is-replaying');

  selectFrame(selectedFrameId, true);
}

export function closeReplay() {
  pause();
  if (el) el.hidden = true;
  document.body.classList.remove('is-replaying');
}

/* ─────────────── construction ─────────────── */

function renderUI() {
  if (!root) return;
  root.render(React.createElement(ReplayDialog, { view: {
    frameIds, selectedFrameId, entries, gridSize, historyPartial, position, playing, mode, speed,
  }, actions }));
}

const actions = {
  close: closeReplay,
  frame: id => selectFrame(id, true),
  toggle: () => playing ? pause() : play(),
  restart: () => { pause(); reset(); play(); },
  scrub: value => { pause(); seek(value); },
  mode: () => { mode = mode === 'even' ? 'realtime' : 'even'; renderUI(); },
  speed: value => { speed = value; renderUI(); },
};

function build() {
  el = document.createElement('div');
  el.hidden = true;
  document.body.appendChild(el);
  root = createRoot(el);
  flushSync(renderUI);
  renderer = new Renderer(el.querySelector('#replay-canvas'));
  window.addEventListener('keydown', event => {
    if (!el || el.hidden) return;
    if (event.key === 'Escape') { closeReplay(); return; }
    if (event.code === 'Space') { event.preventDefault(); playing ? pause() : play(); }
  });
}
function selectFrame(frameId, autoplay = false) {
  pause();
  selectedFrameId = frameId;
  entries = allEntries.filter(entry => entry.frameId === frameId);
  replayBase = sourceJournal?.baseGrid?.(frameId, gridSize) ?? null;
  reset();
  updateMeta();
  renderUI();
  if (autoplay && entries.length) play();
}

/* ─────────────── playback ─────────────── */

function reset() {
  position = 0;
  cursor = { grid: null, count: 0 };
  draw();
}

function seek(n) {
  position = Math.max(0, Math.min(n, entries.length));
  draw();
}

function play() {
  if (playing || entries.length === 0) return;
  // Playing from the end should replay, not sit on the final frame.
  if (position >= entries.length) { position = 0; cursor = { grid: null, count: 0 }; }
  playing = true;
  lastTime = performance.now();
  accumulator = 0;
  updatePlayButton();
  rafId = requestAnimationFrame(tick);
}

function pause() {
  playing = false;
  if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
  updatePlayButton();
}

/**
 * rAF with an accumulator, same reasoning as the animation player:
 * setInterval drifts on non-integer intervals and background tabs throttle
 * it, then fire a burst of queued callbacks on return.
 */
function tick(now) {
  if (!playing) return;

  accumulator += now - lastTime;
  lastTime = now;

  let advanced = false;
  let guard = 0;

  // Drain in a while loop so a stalled tab catches up rather than running
  // slow. The guard stops a very small interval from locking the frame.
  while (position < entries.length && guard < 400) {
    const wait = scheduleFor(entries, position, { mode, speed });
    if (accumulator < wait) break;
    accumulator -= wait;
    position++;
    advanced = true;
    guard++;
  }

  if (advanced) draw();

  if (position >= entries.length) { pause(); return; }
  rafId = requestAnimationFrame(tick);
}

/* ─────────────── rendering ─────────────── */

function draw() {
  // The cursor lets forward playback apply only new deltas.
  cursor = gridAt(entries, position, gridSize, cursor, replayBase);
  renderer.draw(cursor.grid, { showGridLines: false });

  renderUI();
}

function updatePlayButton() {
  renderUI();
}

function updateMeta() {
  renderUI();
}
