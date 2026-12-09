import test from 'node:test';
import assert from 'node:assert/strict';
import { imageDataToGrid } from '../frontend/js/image/pixelate.js';
import { encodeGrid, decodeGrid } from '../frontend/js/core/codec.js';
import { frozenProject, projectThumbnail } from '../backend/projectSnapshot.js';

test('a converted image grid becomes a valid frozen challenge reference', () => {
  const pixels = new Uint8ClampedArray(16 * 16 * 4);
  pixels.set([255, 0, 0, 255]);
  const grid = imageDataToGrid(pixels, 16);
  const project = frozenProject({ v: 2, gridSize: 16, activeFrame: 0,
    frames: [{ id: 1, g: encodeGrid(grid) }] });

  assert.equal(decodeGrid(project.frames[0].g)[0][0], '#ff0000');
  assert.equal(decodeGrid(project.frames[0].g)[0][1], null);
  assert.match(projectThumbnail(project, 1), /^data:image\/svg\+xml;base64,/);
});
