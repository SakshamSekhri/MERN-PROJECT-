import { decodeGrid } from '../frontend/js/core/codec.js';
import { compareGrids } from '../frontend/js/compare/similarity.js';

export const REFERENCE_SCORING_VERSION = 'reference-v2';
export const LEGACY_REFERENCE_SCORING_VERSION = 'reference-v1';
export const CREATIVE_SCORING_VERSION = 'community-v1';
export const REFERENCE_TOLERANCE = 0.12;

export function challengePhase(challenge, now = new Date()) {
  if (now < challenge.startsAt) return 'upcoming';
  if (now < challenge.endsAt) return 'drawing';
  if (now < challenge.votingEndsAt) return challenge.kind === 'creative' ? 'voting' : 'review';
  return 'finished';
}

export function scoreReferenceV1(entryGrid, targetGrid) {
  const result = compareGrids(decodeGrid(entryGrid), decodeGrid(targetGrid),
    { tolerance: REFERENCE_TOLERANCE, countEmptyAsMatch: true });
  if (!result) throw new Error('Reference grid could not be scored');
  return { score: Math.round(result.overall * 10000), details: {
    version: LEGACY_REFERENCE_SCORING_VERSION, overall: result.overall, placement: result.placement,
    color: result.color, tolerance: REFERENCE_TOLERANCE, counts: result.counts, total: result.total,
  } };
}

export function scoreReferenceV2(entryGrid, targetGrid) {
  const result = compareGrids(decodeGrid(entryGrid), decodeGrid(targetGrid), { tolerance: REFERENCE_TOLERANCE });
  if (!result) throw new Error('Reference grid could not be scored');
  return { score: Math.round(result.overall * 10000), details: {
    version: REFERENCE_SCORING_VERSION, overall: result.overall, placement: result.placement,
    color: result.color, tolerance: REFERENCE_TOLERANCE, counts: result.counts, total: result.total,
  } };
}

export function scoreReference(entryGrid, targetGrid, version = REFERENCE_SCORING_VERSION) {
  return version === LEGACY_REFERENCE_SCORING_VERSION
    ? scoreReferenceV1(entryGrid, targetGrid) : scoreReferenceV2(entryGrid, targetGrid);
}

export function rankedEntries(entries, votes = []) {
  const counts = new Map();
  for (const vote of votes) counts.set(String(vote.entryId), (counts.get(String(vote.entryId)) || 0) + 1);
  const rows = entries.filter(entry => !entry.disqualifiedAt).map(entry => ({ entry,
    score: entry.score === null || entry.score === undefined ? counts.get(String(entry._id)) || 0 : entry.score }));
  rows.sort((a, b) => b.score - a.score || new Date(a.entry.createdAt) - new Date(b.entry.createdAt) || String(a.entry._id).localeCompare(String(b.entry._id)));
  return rows.map(({ entry, score }, index) => ({ entry, rank: index + 1, score }));
}
