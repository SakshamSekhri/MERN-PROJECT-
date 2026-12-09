import React, { useEffect, useRef, useState } from 'react';
import { downloadSingleFrame, downloadSpriteSheet, gridToCanvas } from '../js/animation/export.js';
import { serialise } from '../js/core/project.js';

function checkerboard(ctx, width, height) {
  const size = 12;
  for (let y = 0; y < height; y += size) for (let x = 0; x < width; x += size) {
    ctx.fillStyle = ((x / size) + (y / size)) % 2 === 0 ? '#1e293b' : '#0f172a';
    ctx.fillRect(x, y, size, size);
  }
}
function FrameThumb({ frame }) {
  const ref = useRef(null);
  useEffect(() => { const canvas = ref.current, image = gridToCanvas(frame.grid, 1); if (!canvas || !image) return; const ctx = canvas.getContext('2d'); ctx.imageSmoothingEnabled = false; ctx.drawImage(image, 0, 0, 32, 32); }, [frame]);
  return <canvas ref={ref} className="save-modal__frame-thumb" width="32" height="32" />;
}

export default function SaveDialog({ state, roomMode, cloudActions, onClose }) {
  const frames = state.frames || [];
  const [tab, setTab] = useState('single'), [format, setFormat] = useState('png');
  const [frameIndex, setFrameIndex] = useState(state.activeFrame || 0), [singleScale, setSingleScale] = useState(8), [multiScale, setMultiScale] = useState(4);
  const [selected, setSelected] = useState(() => frames.map((_, index) => index));
  const singleRef = useRef(null), multiRef = useRef(null);
  const savedAt = useRef(new Date().toLocaleTimeString());
  useEffect(() => {
    const escape = event => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [onClose]);
  useEffect(() => {
    const canvas = singleRef.current, frame = frames[frameIndex] || frames[0];
    if (!canvas || !frame) return;
    const ctx = canvas.getContext('2d'); ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.imageSmoothingEnabled = false;
    if (format === 'jpeg') { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height); }
    else checkerboard(ctx, canvas.width, canvas.height);
    const image = gridToCanvas(frame.grid, 6, { background: format === 'jpeg' ? '#ffffff' : 'transparent' });
    if (image) ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  }, [frames, frameIndex, format, tab]);
  useEffect(() => {
    const canvas = multiRef.current;
    if (!canvas) return;
    const picked = [...selected].sort((a, b) => a - b).map(index => frames[index]).filter(Boolean);
    canvas.width = Math.max(1, picked.length) * 100; canvas.height = 100;
    const ctx = canvas.getContext('2d'); ctx.imageSmoothingEnabled = false; checkerboard(ctx, canvas.width, canvas.height);
    picked.forEach((frame, index) => { const image = gridToCanvas(frame.grid, 3); if (!image) return; ctx.drawImage(image, index * 100, 0, 100, 100); ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 1; ctx.strokeRect(index * 100, 0, 100, 100); });
  }, [frames, selected, tab]);
  function exportJson() {
    const json = JSON.stringify(serialise(roomMode ? { ...state, journal: null } : state), null, 2);
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    const link = document.createElement('a'); link.download = `pixelverse-project-${Date.now()}.json`; link.href = url; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function exportSingle() { const frame = frames[frameIndex] || frames[0]; if (frame) downloadSingleFrame(frame.grid, format, `pixelverse-page-${frameIndex + 1}`, singleScale); }
  function exportMulti() { if (!selected.length) { alert('Please select at least one frame/page to include in the sprite sheet.'); return; } downloadSpriteSheet(frames, state.gridSize, selected, multiScale); }
  function toggle(index) { setSelected(current => current.includes(index) ? current.filter(value => value !== index) : [...current, index]); }
  return <div className="save-modal" id="save-modal"><div className="save-modal__backdrop" onClick={onClose} /><div className="save-modal__sheet" role="dialog" aria-modal="true" aria-label="Save and export">
    <div className="save-modal__head"><div className="save-modal__title-group"><h2 className="save-modal__title">SAVE &amp; EXPORT</h2><span className="save-modal__sub">Save project or export artwork</span></div><button className="save-modal__close" id="save-modal-close" title="Close" aria-label="Close save and export" onClick={onClose}>×</button></div>
    <div className="save-modal__status-card"><div className="save-modal__status-info"><span className="save-modal__status-icon">💾</span><div><strong className="save-modal__status-label">{roomMode ? 'Live Room Saved to Server' : 'Project Saved to Browser Storage'}</strong><span className="save-modal__status-time" id="save-modal-timestamp">{roomMode ? 'Changes sync automatically' : `Autosaved at ${savedAt.current}`}</span></div></div><button className="btn btn--ghost btn--sm" id="btn-modal-export-json" title="Download Project .json Backup" onClick={exportJson}>{roomMode ? 'Export artwork .json' : 'Export .json'}</button></div>
    {!roomMode && <div className="save-modal__cloud"><button className="btn btn--lime" type="button" id="btn-modal-save-cloud" onClick={() => { onClose(); cloudActions?.save(); }}>Save to Cloud</button><button className="btn btn--ghost" type="button" id="btn-modal-open-cloud" onClick={() => { onClose(); cloudActions?.open(); }}>Open Cloud Project</button></div>}
    <div className="save-modal__section"><div className="save-modal__section-header"><span className="save-modal__section-title">SAVE AS</span><span className="save-modal__section-hint">Hover or select export mode</span></div><div className="save-modal__save-as-container">
      <div className="save-modal__tabs"><div className={`save-modal__tab${tab === 'single' ? ' is-active' : ''}`} data-tab="single" id="tab-single" onMouseEnter={() => setTab('single')} onClick={() => setTab('single')}><div className="save-modal__tab-header"><span className="save-modal__tab-icon">📄</span><div className="save-modal__tab-info"><strong>One Page (Single Image)</strong><span>Export current or selected page as image</span></div></div><div className="save-modal__tab-badges"><span className="save-modal__badge">PNG</span><span className="save-modal__badge">JPEG</span><span className="save-modal__badge">BMP</span></div></div>
        <div className={`save-modal__tab${tab === 'multiple' ? ' is-active' : ''}`} data-tab="multiple" id="tab-multiple" onMouseEnter={() => setTab('multiple')} onClick={() => setTab('multiple')}><div className="save-modal__tab-header"><span className="save-modal__tab-icon">🎞️</span><div className="save-modal__tab-info"><strong>Multiple Pages / Frames</strong><span>Select frames and save into Sprite Sheet</span></div></div><div className="save-modal__tab-badges"><span className="save-modal__badge save-modal__badge--lime">Sprite Sheet</span></div></div></div>
      <div className="save-modal__panel" id="panel-single" hidden={tab !== 'single'}><div className="save-modal__panel-layout"><div className="save-modal__panel-opts"><div className="field field--block"><span className="field__label">Select Image Format</span><div className="save-modal__format-group">{[['png', 'PNG Picture', '.png (Transparent)'], ['jpeg', 'JPEG Picture', '.jpg (Solid White BG)'], ['bmp', 'BMP Picture', '.bmp (Bitmap)']].map(([value, name, ext]) => <button key={value} className={`save-modal__fmt-btn${format === value ? ' is-active' : ''}`} data-fmt={value} onClick={() => setFormat(value)}><span className="fmt-title">{name}</span><span className="fmt-ext">{ext}</span></button>)}</div></div>
        <div className="field field--block" id="single-frame-select-wrap"><span className="field__label">Select Page / Frame</span><select className="select" id="single-frame-select" value={frameIndex} onChange={event => setFrameIndex(Number(event.target.value))}>{frames.map((_, index) => <option key={index} value={index}>Page / Frame {index + 1} {index === state.activeFrame ? '(Current Active)' : ''}</option>)}</select></div>
        <div className="field field--block"><span className="field__label">Resolution Scale</span><select className="select" id="single-scale-select" value={singleScale} onChange={event => setSingleScale(Number(event.target.value))}><option value="1">1x Actual Pixels ({state.gridSize}px)</option><option value="4">4x Medium ({state.gridSize * 4}px)</option><option value="8">8x High Res ({state.gridSize * 8}px)</option><option value="16">16x Ultra HD ({state.gridSize * 16}px)</option></select></div>
        <button className="btn btn--cyan btn--wide" id="btn-export-single" onClick={exportSingle}><span>Download Image (<span id="export-single-fmt-label">{format.toUpperCase()}</span>)</span><span>↓</span></button></div><div className="save-modal__preview-box"><span className="save-modal__preview-label">Image Preview</span><canvas ref={singleRef} className="save-modal__preview-canvas" id="single-preview-canvas" width="192" height="192" /></div></div></div>
      <div className="save-modal__panel" id="panel-multiple" hidden={tab !== 'multiple'}><div className="save-modal__panel-layout"><div className="save-modal__panel-opts"><div className="field field--block"><div className="save-modal__frame-header"><span className="field__label">Select Pages / Frames</span><div className="save-modal__frame-actions"><button className="btn btn--ghost btn--xs" id="btn-frames-select-all" onClick={() => setSelected(frames.map((_, index) => index))}>Select All</button></div></div><div className="save-modal__frame-list" id="multi-frame-list">{frames.map((frame, index) => <label className="save-modal__frame-item" key={index}><input type="checkbox" className="multi-frame-cb" checked={selected.includes(index)} onChange={() => toggle(index)} /><span className="save-modal__frame-thumb-wrap"><FrameThumb frame={frame} /></span><span className="save-modal__frame-name">Frame {index + 1}</span></label>)}</div></div>
        <div className="field field--block"><span className="field__label">Sprite Sheet Scale</span><select className="select" id="multi-scale-select" value={multiScale} onChange={event => setMultiScale(Number(event.target.value))}><option value="1">1x Actual Pixels</option><option value="4">4x High Res</option><option value="8">8x HD</option></select></div><button className="btn btn--lime btn--wide" id="btn-export-multi" onClick={exportMulti}><span>Save as Combined Sprite Sheet (.png)</span><span>↓</span></button></div><div className="save-modal__preview-box"><span className="save-modal__preview-label">Sprite Sheet Preview</span><div className="save-modal__preview-scroll"><canvas ref={multiRef} className="save-modal__preview-canvas" id="multi-preview-canvas" width="220" height="110" /></div></div></div></div>
    </div></div></div>
  </div>;
}
