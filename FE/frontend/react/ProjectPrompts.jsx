import React, { useEffect, useRef } from 'react';
import { gridToCanvas } from '../js/animation/export.js';
import { loadProject, describeAge } from '../js/core/project.js';
import { formatBytes } from '../js/core/codec.js';

function SavedPreview({ slot }) {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;
    const size = 12;
    for (let y = 0; y < canvas.height; y += size) for (let x = 0; x < canvas.width; x += size) {
      ctx.fillStyle = ((x / size) + (y / size)) % 2 === 0 ? '#1e293b' : '#0f172a';
      ctx.fillRect(x, y, size, size);
    }
    const saved = loadProject(slot);
    const frame = saved?.frames?.[saved.activeFrame] || saved?.frames?.[0];
    if (!frame) return;
    const image = gridToCanvas(frame.grid, 6, { background: 'transparent' });
    ctx.imageSmoothingEnabled = false;
    if (image) ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  }, [slot]);
  return <canvas ref={canvasRef} className="save-modal__preview-canvas" id="resume-preview-canvas" width="180" height="180" />;
}

export function ResumeProjectPrompt({ peek, slot, onRestore, onDismiss }) {
  const imageMode = slot === 'project_image';
  return <div className="save-modal" id="resume-project-modal">
    <div className="save-modal__backdrop" />
    <div className="save-modal__sheet save-modal__sheet--medium">
      <div className="save-modal__head"><div className="save-modal__title-group">
        <h2 className="save-modal__title">RESUME PREVIOUS PROJECT</h2>
        <span className="save-modal__sub" id="resume-modal-sub">A saved {imageMode ? 'Create-from-Image' : 'Start-Creating'} project was found on this device</span>
      </div></div>
      <div className="save-modal__section"><div className="save-modal__panel"><div className="save-modal__panel-layout">
        <div className="save-modal__panel-opts">
          <div className="save-modal__status-card" style={{ marginBottom: 'var(--s3)' }}><div className="save-modal__status-info"><span className="save-modal__status-icon">🎨</span><div>
            <strong className="save-modal__status-label">Saved Project Ready</strong>
            <span className="save-modal__status-time" id="resume-meta-info">{peek.frames} frame{peek.frames === 1 ? '' : 's'} · {peek.gridSize}×{peek.gridSize} grid · saved {describeAge(peek.savedAt)} ({formatBytes(peek.bytes)})</span>
          </div></div></div>
          <p id="resume-description" style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink-dim)', lineHeight: 1.5, marginBottom: 'var(--s3)' }}>
            Would you like to continue working on your {imageMode ? 'image reference artwork or start a new reference project' : 'saved artwork or start a new blank canvas'}?
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--s2)' }}>
            <button className="btn btn--gold btn--wide" id="btn-resume-continue" onClick={onRestore}><span>Continue Saved Project</span><span>→</span></button>
            <button className="btn btn--ghost btn--wide" id="btn-resume-new" onClick={onDismiss}><span id="btn-resume-new-label">Start New {imageMode ? 'Reference Project' : 'Blank Canvas'}</span></button>
          </div>
        </div>
        <div className="save-modal__preview-box"><span className="save-modal__preview-label">Saved Artwork</span><SavedPreview slot={slot} /></div>
      </div></div></div>
    </div>
  </div>;
}

export function ExitConfirmPrompt({ onSaveAndExit, onExitWithoutSave, onCancel }) {
  return <div className="save-modal" id="exit-confirm-modal">
    <div className="save-modal__backdrop" onClick={onCancel} />
    <div className="save-modal__sheet save-modal__sheet--small">
      <div className="save-modal__head"><div className="save-modal__title-group"><h2 className="save-modal__title" style={{ color: 'var(--gold)' }}>SAVE BEFORE LEAVING?</h2><span className="save-modal__sub">You are about to exit the editor</span></div><button className="save-modal__close" id="exit-modal-close" title="Close" onClick={onCancel}>×</button></div>
      <div className="save-modal__section"><div className="save-modal__panel" style={{ padding: 'var(--s4)' }}>
        <p style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--ink)', lineHeight: 1.5, marginBottom: 'var(--s4)' }}>Do you want to save your project state so you can continue when you return?</p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--s2)' }}>
          <button className="btn btn--gold btn--wide" id="btn-exit-save" onClick={onSaveAndExit}><span>Save &amp; Exit</span><span>💾</span></button>
          <button className="btn btn--danger btn--wide" id="btn-exit-nosave" onClick={onExitWithoutSave}><span>Exit Without Saving</span></button>
          <button className="btn btn--ghost btn--wide" id="btn-exit-cancel" onClick={onCancel}><span>Cancel (Stay Here)</span></button>
        </div>
      </div></div>
    </div>
  </div>;
}
