import test from 'node:test';
import assert from 'node:assert/strict';
import { contributorColors } from '../frontend/js/canvas/contributorColors.js';

test('Room contributors get distinct colours regardless of list order', () => {
  const ids = Array.from({ length: 26 }, (_, index) => `artist-${index}`);
  const forward = contributorColors(ids);
  const reversed = contributorColors([...ids].reverse());
  assert.equal(new Set(forward.values()).size, ids.length);
  for (const id of ids) assert.equal(forward.get(id), reversed.get(id));
});
