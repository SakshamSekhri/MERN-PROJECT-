import test from 'node:test';
import assert from 'node:assert/strict';
import { createGrid } from '../frontend/js/canvas/grid.js';
import { editPoseAlongPath, identityPose, samplePose, renderMotion, generateMotion } from '../frontend/js/animation/motion.js';
import { makeFrame } from '../frontend/js/frames/frameManager.js';
import { serialise } from '../frontend/js/core/project.js';
import { validateProject } from '../backend/models/projectValidation.js';

const selection = { x0: 0, y0: 0, x1: 15, y1: 15 }, pivot = { x: 7, y: 7 };
test('motion interpolation respects timing, endpoints and holds', () => {
  const a = identityPose(), b = { ...identityPose(2), x: 8, scaleY: .5 };
  assert.equal(samplePose([a, b], 1, 'linear').x, 4);
  assert.equal(samplePose([a, b], 1, 'hold').x, 0);
  assert.equal(samplePose([a, b], 2, 'hold').x, 8);
  assert.equal(samplePose([a, b], .5, 'smooth').x, 1.25);
});
test('editing a pose keeps a curved drag route and leaves straight drags simple', () => {
  const keys = [identityPose(), identityPose(1)];
  const turn = editPoseAlongPath(keys, 1, [{ x: 0, y: 0 }, { x: 5, y: 0 }, { x: 5, y: 5 }]);
  assert.equal(turn.keys.length, 3);
  assert.equal(turn.selected, 2);
  assert.deepEqual([turn.keys[1].x, turn.keys[1].y], [5, 0]);
  assert.deepEqual([turn.keys[2].x, turn.keys[2].y], [5, 5]);
  assert.deepEqual([samplePose(turn.keys, .5, 'linear').x, samplePose(turn.keys, .5, 'linear').y], [5, 0]);
  assert.deepEqual(keys, [identityPose(), identityPose(1)]);
  const straight = editPoseAlongPath(keys, 1, [{ x: 0, y: 0 }, { x: 2, y: 2 }, { x: 5, y: 5 }]);
  assert.equal(straight.keys.length, 2);
});
test('translation preserves unselected background, clips at edges, and never mutates the source', () => {
  const source = createGrid(16); source[4][4] = '#ff0000'; source[15][15] = '#00ff00';
  const before = structuredClone(source);
  const result = renderMotion(source, { x0: 3, y0: 3, x1: 5, y1: 5 }, pivot, [], { ...identityPose(), x: 3 });
  assert.equal(result[4][7], '#ff0000'); assert.equal(result[4][4], null);
  assert.equal(result[15][15], '#00ff00'); assert.deepEqual(source, before);
  const clipped = renderMotion(source, selection, pivot, [], { ...identityPose(), x: 16 });
  assert.ok(clipped.every(row => row.every(c => c === null)));
});
test('inverse rasterization scales filled art without leaving holes', () => {
  const source = createGrid(16); source[7][7] = '#ff0000';
  const result = renderMotion(source, selection, pivot, [], { ...identityPose(), scaleX: 2, scaleY: 2 });
  assert.equal(result[7][7], '#ff0000'); assert.equal(result[6][6], '#ff0000');
});
test('user pins move a point and retain another point as an anchor', () => {
  const source = createGrid(16); source[4][4] = '#ff0000'; source[12][4] = '#00ff00';
  const pins = [{ x: 4, y: 4 }, { x: 4, y: 12 }];
  const pose = { ...identityPose(), pins: [{ x: 3, y: 0 }, { x: 0, y: 0 }] };
  const result = renderMotion(source, selection, pivot, pins, pose);
  assert.equal(result[4][7], '#ff0000'); assert.equal(result[12][4], '#00ff00');
});
test('generated frames are independent, editable and valid for existing cloud saves', () => {
  const source = createGrid(16); source[7][7] = '#ff0000';
  const args = { source, selection, pivot, pins: [], keys: [identityPose(), { ...identityPose(1), x: 4 }], fps: 12, easing: 'linear' };
  const grids = generateMotion(args);
  assert.equal(grids.length, 13); assert.equal(grids.at(-1)[7][11], '#ff0000');
  const frames = grids.map(g => makeFrame(16, g));
  assert.equal(validateProject(serialise({ frames, gridSize: 16, activeFrame: 0, fps: 12 })), true);
  frames[0].grid[7][7] = null;
  assert.equal(source[7][7], '#ff0000'); assert.equal(grids[0][7][7], '#ff0000');
  assert.throws(() => generateMotion({ ...args, maxFrames: 12 }), /timing/);
});

test('a single pin leaves distant artwork unchanged inside the same selection', () => {
  const source = createGrid(16);
  source[4][4] = '#ff0000'; source[4][13] = '#00ff00';
  for (let x = 0; x < 16; x++) source[14][x] = '#0000ff';
  const pose = { ...identityPose(), pins: [{ x: 2, y: 0 }] };
  const result = renderMotion(source, selection, pivot, [{ x: 4, y: 4 }], pose, 4);
  assert.equal(result[4][6], '#ff0000');
  assert.equal(result[4][4], null);
  assert.equal(result[4][13], '#00ff00');
  assert.deepEqual(result[14], source[14]);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    if ((x - 6) ** 2 + (y - 4) ** 2 >= 16) assert.equal(result[y][x], source[y][x]);
  }
});

test('reducing pin influence protects nearby artwork outside the smaller radius', () => {
  const source = createGrid(16);
  source[4][4] = '#ff0000'; source[4][8] = '#00ff00';
  const pose = { ...identityPose(), pins: [{ x: 2, y: 0 }] };
  const narrow = renderMotion(source, selection, pivot, [{ x: 4, y: 4 }], pose, 2);
  const wide = renderMotion(source, selection, pivot, [{ x: 4, y: 4 }], pose, 8);
  assert.equal(narrow[4][8], '#00ff00');
  assert.notEqual(wide[4][8], '#00ff00');
});

test('dragging farther than the influence radius does not leave a copy behind', () => {
  const source = createGrid(16); source[4][4] = '#ff0000'; source[12][4] = '#00ff00';
  const result = renderMotion(source, selection, pivot, [{ x: 4, y: 4 }], { ...identityPose(), pins: [{ x: 6, y: 0 }] }, 2);
  assert.equal(result[4][4], null);
  assert.equal(result[4][10], '#ff0000');
  assert.equal(result[12][4], '#00ff00');
});
