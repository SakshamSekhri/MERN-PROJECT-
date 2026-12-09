import test from 'node:test';
import assert from 'node:assert/strict';
import { User, Canvas, PixelDelta } from '../backend/models/index.js';

test('database models reserve identity, owner, and ordered delta lookups', () => {
  const hasIndex = (model, fields, unique = false) => model.schema.indexes().some(([keys, options]) =>
    JSON.stringify(keys) === JSON.stringify(fields) && Boolean(options.unique) === unique);
  assert.ok(hasIndex(User, { email: 1 }, true));
  assert.ok(hasIndex(User, { googleSubject: 1 }, true));
  assert.ok(hasIndex(Canvas, { ownerId: 1, updatedAt: -1 }));
  assert.ok(hasIndex(PixelDelta, { canvasId: 1, requestId: 1 }, true));
  assert.ok(hasIndex(PixelDelta, { canvasId: 1, endSeq: 1 }));
  assert.ok(hasIndex(PixelDelta, { canvasId: 1, contributorId: 1, endSeq: -1 }));
});
