import test from 'node:test';
import assert from 'node:assert/strict';
import { History } from '../frontend/js/canvas/history.js';

test('a remote clear can cancel a drag without saving its unfinished pixels', () => {
  const grid = [[null]];
  const history = new History();
  history.begin();
  history.record(0, 0, null, '#ff0000');
  grid[0][0] = '#ff0000';
  history.record(0, 0, '#ff0000', '#0000ff');
  grid[0][0] = '#0000ff';

  assert.equal(history.cancel(grid), true);
  assert.equal(grid[0][0], null);
  assert.equal(history.commit(), false);
  assert.equal(history.steps, 0);
});
