import React, { useEffect, useRef, useState } from 'react';
import { accountReady, accountRequest, currentAccount, openAccount } from '../js/views/accountModal.js';
import { apiBase } from '../js/core/apiBase.js';

function ReferencePreview({ thumbnail, onClose }) {
  const previewRef = useRef(null);
  const drag = useRef(null);
  const moveTo = (left, top) => {
    const preview = previewRef.current;
    if (!preview) return;
    const margin = 8, rect = preview.getBoundingClientRect();
    preview.style.left = `${Math.max(margin, Math.min(left, innerWidth - rect.width - margin))}px`;
    preview.style.top = `${Math.max(margin, Math.min(top, innerHeight - rect.height - margin))}px`;
    preview.style.right = 'auto'; preview.style.bottom = 'auto';
  };
  useEffect(() => {
    const clamp = () => { const rect = previewRef.current?.getBoundingClientRect(); if (rect && previewRef.current.style.left) moveTo(rect.left, rect.top); };
    addEventListener('resize', clamp);
    return () => removeEventListener('resize', clamp);
  }, []);
  return <aside className="challenge-ref-preview" ref={previewRef}>
    <div className="challenge-ref-preview__head">
      <button className="challenge-ref-preview__handle" type="button" aria-label="Move reference. Drag or use arrow keys"
        onPointerDown={event => { if (event.button !== 0) return; event.preventDefault(); const rect = previewRef.current.getBoundingClientRect(); drag.current = { id: event.pointerId, x: event.clientX - rect.left, y: event.clientY - rect.top }; event.currentTarget.setPointerCapture(event.pointerId); event.currentTarget.classList.add('is-dragging'); }}
        onPointerMove={event => { if (drag.current?.id === event.pointerId) moveTo(event.clientX - drag.current.x, event.clientY - drag.current.y); }}
        onPointerUp={event => { if (drag.current?.id !== event.pointerId) return; drag.current = null; event.currentTarget.classList.remove('is-dragging'); if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); }}
        onPointerCancel={event => { if (drag.current?.id !== event.pointerId) return; drag.current = null; event.currentTarget.classList.remove('is-dragging'); }}
        onKeyDown={event => { const offsets = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }; const offset = offsets[event.key]; if (!offset) return; event.preventDefault(); const rect = previewRef.current.getBoundingClientRect(); const step = event.shiftKey ? 40 : 16; moveTo(rect.left + offset[0] * step, rect.top + offset[1] * step); }}>↕ Drag reference</button>
      <button className="btn btn--ghost btn--sm challenge-ref-preview__close" type="button" onClick={onClose}>Close</button>
    </div>
    <img alt="Full challenge reference" src={thumbnail} draggable="false" />
  </aside>;
}

export default function ChallengeEditorBar({ challengeId, getProject, roomActive }) {
  const [challenge, setChallenge] = useState(null);
  const [offset, setOffset] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [message, setMessage] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    const abort = new AbortController();
    fetch(`${apiBase}/challenges/${encodeURIComponent(challengeId)}`, { signal: abort.signal }).then(async response => {
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Challenge unavailable');
      setChallenge(data.challenge);
      setOffset(new Date(data.challenge.serverNow).getTime() - Date.now());
    }).catch(error => { if (error.name !== 'AbortError') setMessage(error.message); });
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => { abort.abort(); clearInterval(timer); };
  }, [challengeId]);
  const remaining = challenge ? Math.max(0, new Date(challenge.endsAt).getTime() - now - offset) : 0;
  const seconds = Math.ceil(remaining / 1000);
  const clock = `Time left ${String(Math.floor(seconds / 3600)).padStart(2, '0')}:${String(Math.floor(seconds % 3600 / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
  async function submit() {
    await accountReady;
    if (!currentAccount()) { openAccount(); setMessage('Sign in, then submit this canvas.'); return; }
    if (roomActive()) { setMessage('Leave the collaborative room before submitting an entry.'); return; }
    if (!challenge || Date.now() + offset >= new Date(challenge.endsAt).getTime()) { setMessage('The drawing window has closed.'); return; }
    let project;
    try { project = getProject(); }
    catch (error) { setMessage(error.message); return; }
    if (project.gridSize !== challenge.gridSize || project.frames.length !== 1) { setMessage(`Use one ${challenge.gridSize} × ${challenge.gridSize} frame for this challenge.`); return; }
    const allowedColours = new Set(challenge.palette);
    if (!project.frames[0].g.p.every(color => allowedColours.has(color.toLowerCase()))) { setMessage('Your canvas uses colours outside this challenge palette.'); return; }
    if (!project.frames[0].g.r.some((_, index) => index % 2 === 1 && project.frames[0].g.r[index] >= 0)) { setMessage('Draw at least one pixel before submitting.'); return; }
    if (!confirm(`Submit this canvas to “${challenge.title}”? The entry is frozen and cannot be replaced.`)) return;
    setSubmitting(true); setMessage('Submitting your frozen entry…');
    try {
      await accountRequest(`/challenges/${challengeId}/entries`, { method: 'POST', body: JSON.stringify({ project }) });
      location.assign(`challenges.html?challenge=${encodeURIComponent(challengeId)}`);
    } catch (error) { setMessage(error.message); setSubmitting(false); }
  }
  return <>
    <div className="challenge-editor-bar">
      <div className="challenge-editor-bar__text"><strong>CHALLENGE</strong><span className="challenge-editor-bar__title">{challenge?.title}</span>
        <span className="challenge-editor-bar__rules">{challenge && `${challenge.gridSize} × ${challenge.gridSize} · one frame · ${challenge.palette.length} allowed colours`}</span>
        <span className="challenge-editor-bar__timer">{challenge && (challenge.phase === 'upcoming' ? 'Not started' : clock)}</span>
      </div>
      {challenge?.referenceThumbnail && <button className="challenge-editor-bar__preview-btn btn btn--ghost" type="button" onClick={() => setPreviewOpen(value => !value)}>{previewOpen ? 'Hide reference' : 'View reference'}</button>}
      <button className="btn btn--sun" type="button" disabled={!challenge || challenge.phase !== 'drawing' || !remaining || submitting} onClick={submit}>Submit entry</button>
      <a className="btn btn--ghost" href={`challenges.html?challenge=${encodeURIComponent(challengeId)}`}>Rules</a>
      {message && <p className="challenge-editor-bar__status" role="status">{message}</p>}
    </div>
    {previewOpen && challenge?.referenceThumbnail && <ReferencePreview thumbnail={challenge.referenceThumbnail} onClose={() => setPreviewOpen(false)} />}
  </>;
}
