const values = new Map();
const listeners = new Map();

export function setLiveUi(key, value) {
  if (Object.is(values.get(key), value)) return;
  values.set(key, value);
  listeners.get(key)?.forEach(listener => listener());
}

export function getLiveUi(key, fallback) {
  return values.has(key) ? values.get(key) : fallback;
}

export function subscribeLiveUi(key, listener) {
  let group = listeners.get(key);
  if (!group) listeners.set(key, group = new Set());
  group.add(listener);
  return () => {
    group.delete(listener);
    if (!group.size) listeners.delete(key);
  };
}
