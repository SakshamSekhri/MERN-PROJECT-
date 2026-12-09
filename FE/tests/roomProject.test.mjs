import test from 'node:test';
import assert from 'node:assert/strict';
import { encodeGrid, decodeGrid } from '../frontend/js/core/codec.js';
import { createGrid } from '../frontend/js/canvas/grid.js';
import { projectForRoomSize } from '../frontend/js/views/roomProject.js';
import { validateProject } from '../backend/models/projectValidation.js';

test('a Room can start at a chosen grid size without changing the private canvas', () => {
  const grid = createGrid(32);
  grid[1][1] = '#ff0000';
  grid[31][31] = '#00ff00';
  const project = { v: 2, gridSize: 32, activeFrame: 0, frames: [{ id: 1, g: encodeGrid(grid) }],
    reference: { g: encodeGrid(grid), options: { gridSize: 32 } },
    journal: { old: 'history' }, journalBase: { old: 'base' } };
  const smaller = projectForRoomSize(project, 16);
  assert.ok(validateProject(smaller));
  assert.equal(decodeGrid(smaller.frames[0].g)[1][1], '#ff0000');
  assert.equal(decodeGrid(smaller.frames[0].g).length, 16);
  assert.equal(decodeGrid(smaller.reference.g).length, 16);
  assert.equal(smaller.reference.options.gridSize, 16);
  assert.equal(smaller.journal, null);
  assert.equal(project.gridSize, 32);
  assert.equal(decodeGrid(project.frames[0].g)[31][31], '#00ff00');
  const larger = projectForRoomSize(project, 64);
  assert.ok(validateProject(larger));
  assert.equal(decodeGrid(larger.frames[0].g)[31][31], '#00ff00');
  assert.equal(decodeGrid(larger.frames[0].g)[63][63], null);
  assert.equal(projectForRoomSize(project, 32), project);
  assert.throws(() => projectForRoomSize(project, 20), /supported Room grid size/);
});
