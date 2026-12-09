import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { decodeGrid } from '../core/codec.js';
import { Renderer } from '../canvas/renderer.js';
import RoomReplayDialog from '../../react/RoomReplayDialog.jsx';

let host = null;
let root = null;
let timer = null;
let events = [];
let grids = new Map();
let baseline = null;
let position = 0;
let selectedFrame = null;
let people = [];
let renderer = null;
let follow = true;

function render() {
  if (!root || !baseline) return;
  root.render(React.createElement(RoomReplayDialog, { view: {
    project: baseline, events, people, position, selectedFrame, playing: Boolean(timer), follow,
  }, actions }));
}

function stop() {
  if (timer) clearInterval(timer);
  timer = null;
  render();
}

export function closeRoomReplay() {
  stop();
  if (host) host.hidden = true;
  document.body.classList.remove('is-modal-open');
}

function reset() {
  grids = new Map(baseline.frames.map(frame => [frame.id, decodeGrid(frame.g)]));
  position = 0;
}

function seek(to) {
  const next = Math.max(0, Math.min(events.length, to));
  if (next < position) reset();
  while (position < next) {
    const event = events[position++];
    grids.get(event.frameId)[event.y][event.x] = event.to;
    if (follow) selectedFrame = event.frameId;
  }
  draw();
}

function draw() {
  if (!host || host.hidden) return;
  renderer.draw(grids.get(selectedFrame), { showGridLines: true });
  render();
}

const actions = {
  close: closeRoomReplay,
  restart: () => { stop(); seek(0); },
  toggle: () => {
    if (timer) { stop(); return; }
    if (position >= events.length) seek(0);
    timer = setInterval(() => { seek(position + 1); if (position >= events.length) stop(); }, 70);
    render();
  },
  seek: value => { stop(); seek(value); },
  frame: value => { follow = false; selectedFrame = value; draw(); },
  follow: value => { follow = value; render(); },
};

function ensureOverlay() {
  if (host) return;
  host = document.createElement('div');
  host.hidden = true;
  document.body.append(host);
  root = createRoot(host);
  window.addEventListener('keydown', event => {
    if (event.key === 'Escape' && host && !host.hidden) { event.preventDefault(); closeRoomReplay(); }
  });
}

export function openRoomReplay(project, history, members, frameId) {
  ensureOverlay();
  stop();
  baseline = project;
  events = history;
  people = members;
  selectedFrame = project.frames.some(frame => frame.id === frameId) ? frameId : project.frames[0].id;
  follow = true;
  reset();
  host.hidden = false;
  document.body.classList.add('is-modal-open');
  flushSync(render);
  renderer ||= new Renderer(host.querySelector('#pv-room-replay-canvas'));
  draw();
  host.querySelector('#pv-room-replay-close').focus();
}
