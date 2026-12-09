import test from 'node:test';
import assert from 'node:assert/strict';
import { compareGrids } from '../frontend/js/compare/similarity.js';
import { encodeGrid } from '../frontend/js/core/codec.js';
import { scoreReference, scoreReferenceV1 } from '../backend/challengeScoring.js';

const size = 32;
const empty = () => Array.from({ length: size }, () => Array(size).fill(null));

test('fit-whole-image padding gives no free accuracy while extra paint is penalized', () => {
  const reference = empty();
  for (let y = 7; y < 25; y++) reference[y].fill('#ff0000');

  const onePixel = empty();
  onePixel[7][0] = '#ff0000';
  const partial = compareGrids(onePixel, reference);
  assert.ok(partial.overall < 0.01);
  assert.equal(partial.counts.empty, 448);

  const exact = reference.map(row => [...row]);
  assert.equal(compareGrids(exact, reference).overall, 1);
  const overpaint = reference.map(row => [...row]);
  overpaint[0].fill('#ff0000');
  assert.ok(compareGrids(overpaint, reference).overall < 1);

  const encodedReference = encodeGrid(reference);
  const encodedOnePixel = encodeGrid(onePixel);
  const current = scoreReference(encodedOnePixel, encodedReference, 'reference-v2');
  const legacy = scoreReferenceV1(encodedOnePixel, encodedReference);
  assert.equal(current.details.version, 'reference-v2');
  assert.equal(legacy.details.version, 'reference-v1');
  assert.ok(current.score < 100);
  assert.ok(legacy.score > 4000);
  assert.equal(scoreReference(encodedOnePixel, encodedReference, 'reference-v1').score, legacy.score);
});
