import React, { useCallback, useSyncExternalStore } from 'react';
import { getLiveUi, subscribeLiveUi } from '../js/core/liveUi.js';

function useLiveUi(key, fallback) {
  const subscribe = useCallback(listener => subscribeLiveUi(key, listener), [key]);
  const snapshot = useCallback(() => getLiveUi(key, fallback), [key, fallback]);
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}

export function LiveText({ name, initial, as: Element = 'span', activeName, activeClass = 'is-on', ...props }) {
  const value = useLiveUi(name, initial);
  const active = useLiveUi(activeName || '__no-active-text', false);
  const className = `${props.className || ''}${active ? ` ${activeClass}` : ''}`;
  return <Element {...props} className={className}>{value}</Element>;
}

export function LiveControl({ name, initialDisabled = false, as: Element = 'button', activeName,
  activeClass = 'is-on', titleName, ...props }) {
  const disabled = useLiveUi(name, initialDisabled);
  const active = useLiveUi(activeName || '__no-active-control', false);
  const title = useLiveUi(titleName || '__no-title-control', props.title);
  const className = `${props.className || ''}${active ? ` ${activeClass}` : ''}`;
  return <Element {...props} className={className} title={title} disabled={disabled} />;
}

export function LivePanel({ name, initialHidden = false, as: Element = 'div', ...props }) {
  const hidden = useLiveUi(name, initialHidden);
  return <Element {...props} hidden={hidden} />;
}

export function LiveColorChip({ name, initial = '#ff2e88', as: Element = 'span', style, ...props }) {
  const color = useLiveUi(name, initial);
  return <Element {...props} style={{ ...style, background: color }} />;
}
