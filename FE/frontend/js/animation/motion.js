import { cloneGrid } from '../canvas/grid.js';

export const identityPose = (time = 0) => ({ time, x: 0, y: 0, scaleX: 1, scaleY: 1, angle: 0, pins: [] });

function distanceFromSegment(point, start, end) {
  const vx = end.x - start.x, vy = end.y - start.y;
  const length2 = vx * vx + vy * vy;
  const t = length2 ? Math.max(0, Math.min(1, ((point.x - start.x) * vx + (point.y - start.y) * vy) / length2)) : 0;
  return Math.hypot(point.x - start.x - t * vx, point.y - start.y - t * vy);
}

function keepPathCorners(samples, limit) {
  const kept = [0, samples.length - 1];
  while (kept.length < limit) {
    let bestIndex = -1, bestDistance = .15;
    for (let segment = 0; segment < kept.length - 1; segment++) {
      const start = kept[segment], end = kept[segment + 1];
      for (let index = start + 1; index < end; index++) {
        const distance = distanceFromSegment(samples[index], samples[start], samples[end]);
        if (distance > bestDistance) { bestIndex = index; bestDistance = distance; }
      }
    }
    if (bestIndex < 0) break;
    kept.push(bestIndex);
    kept.sort((a, b) => a - b);
  }
  return kept.map(index => samples[index]);
}

// A pose drag can change direction. Keep its corners as timed poses so playback
// follows the route the artist drew instead of jumping along one straight line.
export function editPoseAlongPath(keys, index, samples, maxKeys = 24) {
  const base = keys[index], previous = keys[index - 1];
  if (!base || !previous || samples.length < 2) return { keys, selected: index };
  const interval = base.time - previous.time;
  const room = Math.max(0, maxKeys - keys.length);
  const timeSlots = Math.max(0, Math.floor(interval / .05) - 1);
  const route = keepPathCorners(samples, Math.min(samples.length, room + 2, timeSlots + 2));
  const end = samples.at(-1);
  const inserted = route.slice(1, -1).map((sample, i) => ({ ...structuredClone(base),
    time: previous.time + (i + 1) * interval / (route.length - 1),
    x: base.x + sample.x, y: base.y + sample.y }));
  const endpoint = { ...base, x: base.x + end.x, y: base.y + end.y };
  return { keys: [...keys.slice(0, index), ...inserted, endpoint, ...keys.slice(index + 1)],
    selected: index + inserted.length };
}

export function samplePose(keys, time, easing = 'smooth') {
  const sorted = [...keys].sort((a, b) => a.time - b.time);
  if (time <= sorted[0].time) return structuredClone(sorted[0]);
  if (time >= sorted.at(-1).time) return structuredClone(sorted.at(-1));
  const i = sorted.findIndex(k => k.time >= time);
  const a = sorted[i - 1], b = sorted[i];
  let t = (time - a.time) / (b.time - a.time);
  if (easing === 'smooth') t = t * t * (3 - 2 * t);
  if (easing === 'hold') t = time === b.time ? 1 : 0;
  const lerp = (x, y) => x + (y - x) * t;
  return { time, ...Object.fromEntries(['x', 'y', 'scaleX', 'scaleY', 'angle'].map(k => [k, lerp(a[k], b[k])])),
    pins: a.pins.map((p, j) => ({ x: lerp(p.x, b.pins[j]?.x ?? p.x), y: lerp(p.y, b.pins[j]?.y ?? p.y) })) };
}

export function transformPoint(point, pose, pivot) {
  const r = pose.angle * Math.PI / 180, cs = Math.cos(r), sn = Math.sin(r);
  const x = (point.x - pivot.x) * pose.scaleX, y = (point.y - pivot.y) * pose.scaleY;
  return { x: pivot.x + pose.x + x * cs - y * sn, y: pivot.y + pose.y + x * sn + y * cs };
}

// Inverse sampling fills every output cell, avoiding holes when art is enlarged.
// Pins define generic local displacement; nothing depends on an object category.
export function renderMotion(source, selection, pivot, pins, pose, radius = 8) {
  const size = source.length, result = cloneGrid(source);
  const { x0, y0, x1, y1 } = selection;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) result[y][x] = null;
  const r = -pose.angle * Math.PI / 180, cs = Math.cos(r), sn = Math.sin(r);
  const targets = pins.map((p, i) => ({ x: p.x + (pose.pins[i]?.x || 0), y: p.y + (pose.pins[i]?.y || 0) }));
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const px = x - pivot.x - pose.x, py = y - pivot.y - pose.y;
    let sx = pivot.x + (px * cs - py * sn) / pose.scaleX;
    let sy = pivot.y + (px * sn + py * cs) / pose.scaleY;
    // The unmoved drawing contributes an identity weight. Without it, dividing
    // by the pin weights cancels distance falloff for a single pin and moves
    // the entire selected drawing by that pin's displacement.
    let dx = 0, dy = 0, sum = 1;
    targets.forEach((p, i) => {
      const origin = pins[i], vx = p.x - origin.x, vy = p.y - origin.y;
      const length2 = vx * vx + vy * vy;
      const along = length2 ? Math.max(0, Math.min(1, ((sx - origin.x) * vx + (sy - origin.y) * vy) / length2)) : 0;
      // Include the short path from the rest pin to its new location so a
      // drag longer than the radius clears the old position instead of copying it.
      const d2 = (sx - origin.x - along * vx) ** 2 + (sy - origin.y - along * vy) ** 2;
      const distance = d2 / (radius * radius);
      if (distance >= 1) return;
      // Compact support gives an exact boundary, with smooth falloff inside.
      const w = (1 - distance) ** 2 / Math.max(.000001, distance);
      dx += (pose.pins[i]?.x || 0) * w; dy += (pose.pins[i]?.y || 0) * w; sum += w;
    });
    sx -= dx / sum; sy -= dy / sum;
    sx = Math.round(sx); sy = Math.round(sy);
    if (sx >= x0 && sx <= x1 && sy >= y0 && sy <= y1 && source[sy][sx] != null) result[y][x] = source[sy][sx];
  }
  return result;
}

export function generateMotion({ source, selection, pivot, pins, keys, fps, easing, radius, maxFrames = 100 }) {
  if (!source?.length || keys.length < 2 || fps < 1) throw new Error('Add two poses and choose a valid frame rate.');
  const duration = Math.max(...keys.map(k => k.time));
  const count = Math.round(duration * fps) + 1;
  if (!Number.isFinite(count) || count < 2 || count > maxFrames) throw new Error(`Choose timing that produces 2–${maxFrames} frames.`);
  return Array.from({ length: count }, (_, i) => renderMotion(source, selection, pivot, pins,
    samplePose(keys, i * duration / (count - 1), easing), radius));
}
