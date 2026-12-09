const PALETTE = [
  '#ffb02e', '#30d6e5', '#ec54e4', '#92e82f', '#ff6464', '#8679ff',
  '#31d6a5', '#f6e458', '#398cf5', '#ff8b52', '#bd68ec', '#62c44e',
  '#28b9b1', '#f16aa6', '#d9ad39', '#7389ff', '#fcae91', '#68dbff',
  '#c743a4', '#b3bf43', '#56c7bb', '#ff4d81', '#afb0ff', '#d78a2b',
];

function hashId(id) {
  let hash = 0;
  for (const char of id) hash = ((hash * 31) + char.charCodeAt(0)) >>> 0;
  return hash;
}

export function contributorColors(ids) {
  const colors = new Map();
  const used = new Set();
  const sortedIds = [...new Set(ids.filter(Boolean))].sort();
  for (const id of sortedIds) {
    let slot = hashId(id) % PALETTE.length;
    while (used.has(slot) && used.size < PALETTE.length) slot = (slot + 1) % PALETTE.length;
    if (used.size < PALETTE.length) {
      used.add(slot);
      colors.set(id, PALETTE[slot]);
    } else {
      const extra = colors.size - PALETTE.length;
      colors.set(id, `hsl(${(extra * 137.508) % 360}deg 85% ${extra % 2 ? 67 : 48}%)`);
    }
  }
  return colors;
}
