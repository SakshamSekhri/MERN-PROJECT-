import React, { useEffect, useRef, useState } from 'react';
import { downloadAnimatedGif, downloadAnimatedWebP, downloadMp4Video, downloadSpriteSheet, gridToCanvas } from '../js/animation/export.js';

function checkerboard(ctx, width, height) {
  const size = 12;
  for (let y = 0; y < height; y += size) for (let x = 0; x < width; x += size) {
    ctx.fillStyle = ((x / size) + (y / size)) % 2 === 0 ? '#1e293b' : '#0f172a';
    ctx.fillRect(x, y, size, size);
  }
}

export default function StudioSaveDialog({ state, cloudActions, onClose, initialFormat = 'gif', initialScale = 4, onPreferences }) {
  const [format, setFormat] = useState(initialFormat), [fps, setFps] = useState(state.fps || 12), [scale, setScale] = useState(initialScale);
  const [frameIndex, setFrameIndex] = useState(0);
  const previewRef = useRef(null);
  const frames = state.frames || [];
  useEffect(() => {
    const escape = event => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [onClose]);
  useEffect(() => {
    if (format === 'spritesheet' || frames.length < 2) return;
    const interval = setInterval(() => setFrameIndex(index => (index + 1) % frames.length), Math.round(1000 / Math.max(1, fps)));
    return () => clearInterval(interval);
  }, [format, fps, frames.length]);
  useEffect(() => {
    const canvas = previewRef.current; if (!canvas) return;
    if (format === 'spritesheet') {
      const width = Math.min(180 / Math.max(1, frames.length), 48);
      canvas.width = Math.max(1, frames.length) * width; canvas.height = width;
      const ctx = canvas.getContext('2d'); ctx.imageSmoothingEnabled = false;
      frames.forEach((frame, index) => { const image = gridToCanvas(frame.grid, 2); if (!image) return; ctx.drawImage(image, index * width, 0, width, width); ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 1; ctx.strokeRect(index * width, 0, width, width); });
      return;
    }
    canvas.width = 192; canvas.height = 192;
    const ctx = canvas.getContext('2d'); ctx.imageSmoothingEnabled = false; checkerboard(ctx, 192, 192);
    const frame = frames[frameIndex] || frames[0];
    if (frame) { const image = gridToCanvas(frame.grid, 6, { background: format === 'mp4' ? '#0d1017' : 'transparent' }); if (image) ctx.drawImage(image, 0, 0, 192, 192); }
  }, [format, frameIndex, frames]);
  function exportAnimation() {
    if (!frames.length) return;
    if (format === 'gif') downloadAnimatedGif(frames, state.gridSize, fps, scale);
    else if (format === 'webp') downloadAnimatedWebP(frames, state.gridSize, fps, scale);
    else if (format === 'mp4') downloadMp4Video(frames, state.gridSize, fps, scale);
    else downloadSpriteSheet(frames, state.gridSize, null, scale);
  }
  return <div className="save-modal" id="studio-save-modal"><div className="save-modal__backdrop" onClick={onClose} /><div className="save-modal__sheet" role="dialog" aria-modal="true" aria-label="Studio animation export">
    <div className="save-modal__head"><div className="save-modal__title-group"><h2 className="save-modal__title">STUDIO ANIMATION EXPORT</h2><span className="save-modal__sub">Save your sequence as GIF, WebP, MP4, or Sprite Sheet</span></div><button className="save-modal__close" id="studio-modal-close" title="Close" aria-label="Close studio export" onClick={onClose}>×</button></div>
    <div className="save-modal__cloud"><button className="btn btn--lime" type="button" id="btn-studio-save-cloud" onClick={() => { onClose(); cloudActions?.save(); }}>Save to Cloud</button><button className="btn btn--ghost" type="button" id="btn-studio-open-cloud" onClick={() => { onClose(); cloudActions?.open(); }}>Open Cloud Project</button></div>
    <div className="save-modal__section"><div className="save-modal__section-header"><span className="save-modal__section-title">SAVE AS</span><span className="save-modal__section-hint">Select animation format</span></div>
      <div className="save-modal__format-group save-modal__format-group--4">{[['gif', 'GIF Animation', '.gif (Animated)'], ['webp', 'WebP Animation', '.webp (High Quality)'], ['mp4', 'MP4 Video', '.mp4 (Video Stream)'], ['spritesheet', 'Sprite Sheet', '.png (Grid Strip)']].map(([value, title, ext]) => <button key={value} className={`save-modal__fmt-btn${format === value ? ' is-active' : ''}`} data-sfmt={value} onClick={() => { setFormat(value); setFrameIndex(0); onPreferences?.({ format: value }); }}><span className="fmt-title">{title}</span><span className="fmt-ext">{ext}</span></button>)}</div>
      <div className="save-modal__panel"><div className="save-modal__panel-layout"><div className="save-modal__panel-opts"><label className="field field--block"><span className="field__label">Frame Rate (FPS)</span><select className="select" id="studio-fps-select" value={fps} onChange={event => setFps(Number(event.target.value))}>{[8, 12, 16, 24, 30].map(value => <option key={value} value={value}>{value} FPS{value === 12 ? ' (Standard)' : value === 24 ? ' (Cinematic)' : value === 30 ? ' (Smooth)' : ''}</option>)}</select></label>
        <label className="field field--block"><span className="field__label">Resolution Scale</span><select className="select" id="studio-scale-select" value={scale} onChange={event => { setScale(Number(event.target.value)); onPreferences?.({ scale: Number(event.target.value) }); }}>{[1, 4, 8, 16].map(value => <option key={value} value={value}>{value}x {value === 1 ? 'Actual Pixels' : value === 4 ? 'High Res' : value === 8 ? 'HD' : 'Ultra HD'} ({state.gridSize * value}px)</option>)}</select></label>
        <button className="btn btn--gold btn--wide" id="btn-export-studio-action" onClick={exportAnimation}><span>Save Animation as <span id="studio-export-fmt-label">{format.toUpperCase()}</span></span><span>↓</span></button></div>
        <div className="save-modal__preview-box"><span className="save-modal__preview-label">Live Animation Preview</span><canvas ref={previewRef} className="save-modal__preview-canvas" id="studio-preview-canvas" width="192" height="192" /><span className="save-modal__preview-sub" id="studio-preview-sub-info">{frames.length} frame{frames.length === 1 ? '' : 's'} @ {fps} FPS</span></div></div></div>
    </div></div>
  </div>;
}
