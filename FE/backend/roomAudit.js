import { decodeGrid, encodeGrid } from '../frontend/js/core/codec.js';

const keyOf = (frameId, x, y) => `${frameId}:${x}:${y}`;
const frameOf = (batch, delta) => delta.frameId ?? batch.frameId;

export function auditRoom(initialProject, batches, stopSeq = Infinity) {
  const grids = new Map(initialProject.frames.map(frame => [frame.id, decodeGrid(frame.g)]));
  const owners = new Map(initialProject.frames.map(frame => [frame.id,
    Array.from({ length: initialProject.gridSize }, () => Array(initialProject.gridSize).fill(null))]));
  const beforeStrokes = new Map();
  const accepted = new Map();
  let seq = 0;
  for (const batch of batches) {
    const contributorId = String(batch.contributorId);
    for (const delta of batch.deltas) {
      if (delta.seq > stopSeq) break;
      if (delta.seq !== seq + 1) throw new Error('Room history has a missing change');
      const frameId = frameOf(batch, delta);
      const grid = grids.get(frameId);
      const ownership = owners.get(frameId);
      if (!grid || !ownership || grid[delta.y]?.[delta.x] !== delta.from) {
        throw new Error('Room history does not match its starting artwork');
      }
      const key = keyOf(frameId, delta.x, delta.y);
      const previousOwner = ownership[delta.y][delta.x];
      if (batch.kind === 'paint') {
        if (!beforeStrokes.has(batch.requestId)) beforeStrokes.set(batch.requestId, new Map());
        const before = beforeStrokes.get(batch.requestId);
        if (!before.has(key)) before.set(key, previousOwner);
      }
      grid[delta.y][delta.x] = delta.to;
      ownership[delta.y][delta.x] = delta.to === null ? null
        : batch.kind === 'undo' ? (beforeStrokes.get(batch.undoOf)?.get(key) ?? null)
          : batch.kind === 'restore' ? (delta.ownerTo ? String(delta.ownerTo) : null)
            : contributorId;
      accepted.set(contributorId, (accepted.get(contributorId) ?? 0) + 1);
      seq = delta.seq;
    }
  }
  const visible = new Map();
  let startingPixels = 0;
  for (const [frameId, ownership] of owners) {
    const grid = grids.get(frameId);
    for (let y = 0; y < grid.length; y++) for (let x = 0; x < grid.length; x++) {
      if (grid[y][x] === null) continue;
      const id = ownership[y][x];
      if (id) visible.set(id, (visible.get(id) ?? 0) + 1);
      else startingPixels++;
    }
  }
  const project = { ...initialProject, frames: initialProject.frames.map(frame =>
    ({ ...frame, g: encodeGrid(grids.get(frame.id)) })) };
  return { project, grids, owners, accepted, visible, startingPixels, seq };
}

export function serialiseOwners(owners) {
  return Object.fromEntries([...owners].map(([frameId, grid]) => [String(frameId), grid]));
}
