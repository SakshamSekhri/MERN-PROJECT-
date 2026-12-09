import React from 'react';

export function SwatchList({ colors, selected, onSelect }) {
  return <>{colors.map(hex => <button key={hex} type="button" className={`swatch${hex.toLowerCase() === selected?.toLowerCase() ? ' is-active' : ''}`} style={{ background: hex }} title={hex} aria-label={`Select ${hex}`} onClick={() => onSelect(hex)} />)}</>;
}

export function FpsChoices({ options, selected, onSelect }) {
  return <>{options.map(fps => <button key={fps} type="button" className={`fps${fps === selected ? ' is-active' : ''}`} onClick={() => onSelect(fps)}>{fps}</button>)}</>;
}
