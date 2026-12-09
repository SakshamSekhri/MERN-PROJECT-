import { decodeGrid, encodeGrid } from '../core/codec.js';
import { resizeGrid, resampleGrid } from '../canvas/grid.js';

const ROOM_SIZES = [16, 32, 64, 128];

// The private canvas is backed up before the Room opens. Resize only the
// project sent to the Room so leaving restores the original artwork.
export function projectForRoomSize(project, size) {
  if (!ROOM_SIZES.includes(size)) throw new Error('Choose a supported Room grid size.');
  if (project.gridSize === size) return project;
  const frames = project.frames.map(frame => {
    const grid = decodeGrid(frame.g);
    if (!grid) throw new Error('Canvas could not be resized for the Room.');
    return { ...frame, g: encodeGrid(resizeGrid(grid, size)) };
  });
  let reference = project.reference;
  if (reference?.g) {
    const grid = decodeGrid(reference.g);
    if (!grid) throw new Error('Reference could not be resized for the Room.');
    reference = { ...reference, g: encodeGrid(resampleGrid(grid, size)),
      options: { ...reference.options, gridSize: size } };
  }
  return { ...project, gridSize: size, frames, reference,
    journal: null, journalBase: null, journalMeta: null };
}
