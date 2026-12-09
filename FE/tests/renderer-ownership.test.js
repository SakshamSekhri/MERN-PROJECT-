import test from 'node:test';
import assert from 'node:assert/strict';
import { Renderer } from '../frontend/js/canvas/renderer.js';

test('contributor marks leave the painted pixel colour visible', () => {
  const pixels = Array.from({ length: 32 }, () => Array(32).fill(null));
  const context = {
    fillStyle: '',
    globalAlpha: 1,
    clearRect() { for (const row of pixels) row.fill(null); },
    fillRect(x, y, width, height) {
      for (let py = y; py < y + height; py++) for (let px = x; px < x + width; px++)
        pixels[py][px] = this.fillStyle;
    },
    save() { this.savedFillStyle = this.fillStyle; },
    restore() { this.fillStyle = this.savedFillStyle; },
  };
  const canvas = { width: 32, getContext: () => context };
  const grid = [['#ff2e88', null], [null, null]];
  const ownership = [['#30d6e5', null], [null, null]];

  const renderer = new Renderer(canvas);
  renderer.draw(grid, { ownership, showGridLines: false });

  assert.equal(pixels[1][1], '#30d6e5');
  assert.equal(pixels[8][8], '#ff2e88');
  grid[0][0] = '#30d6e5';
  renderer.draw(grid, { ownership, showGridLines: false });
  assert.equal(pixels[0][0], '#101522');
  assert.equal(pixels[8][8], '#30d6e5');
});
