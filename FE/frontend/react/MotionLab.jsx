import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { editPoseAlongPath, generateMotion, identityPose, renderMotion, samplePose, transformPoint } from '../js/animation/motion.js';
import '../css/views/motionLab.css';

export function openMotionLab(source, onApply, maxFrames = 99) {
  if (document.getElementById('motion-lab')) return;
  const previous = document.activeElement, host = document.createElement('div');
  host.id = 'motion-lab'; document.body.append(host);
  const root = createRoot(host), overflow = document.body.style.overflow;
  const app = document.getElementById('root'), wasInert = app?.inert;
  const wasModal = document.body.classList.contains('is-modal-open');
  document.body.classList.add('is-modal-open');
  if (app) app.inert = true;
  document.body.style.overflow = 'hidden';
  const close = () => { root.unmount(); host.remove(); document.body.style.overflow = overflow; if (!wasModal) document.body.classList.remove('is-modal-open'); if (app) app.inert = wasInert; previous?.focus(); };
  root.render(<MotionLab source={source.map(row => [...row])} maxFrames={maxFrames} onClose={close} onApply={(grids, fps) => { onApply(grids, fps); close(); }} />);
}

function MotionLab({ source, onClose, onApply, maxFrames }) {
  const size = source.length;
  const [model, setModel] = useState({ selection: { x0: 0, y0: 0, x1: size - 1, y1: size - 1 },
    pivot: { x: (size - 1) / 2, y: (size - 1) / 2 }, pins: [], keys: [identityPose(), identityPose(1)],
    fps: 12, easing: 'smooth', radius: Math.max(2, size / 8) });
  const [selected, setSelected] = useState(0), [mode, setMode] = useState('record');
  const [activePin, setActivePin] = useState(0);
  const [playing, setPlaying] = useState(false), [time, setTime] = useState(0), [ghost, setGhost] = useState(true);
  const [liveOffset, setLiveOffset] = useState(null);
  const [newPath, setNewPath] = useState(true);
  const [error, setError] = useState(''), [busy, setBusy] = useState(false), [undo, setUndo] = useState([]), [redo, setRedo] = useState([]);
  const canvas = useRef(), dialog = useRef(), drag = useRef(), previewOnce = useRef(false);
  const key = model.keys[selected], duration = model.keys.at(-1).time;
  const liveBase = drag.current?.base || model.keys[0];
  const pose = liveOffset ? { ...liveBase, x: liveBase.x + liveOffset.x, y: liveBase.y + liveOffset.y }
    : playing ? samplePose(model.keys, time, model.easing) : key;
  const grid = renderMotion(source, model.selection, model.pivot, model.pins, pose, model.radius);
  const record = () => { setUndo(u => [...u.slice(-39), structuredClone(model)]); setRedo([]); };
  const change = next => { record(); setModel(m => ({ ...m, ...next })); setPlaying(false); setError(''); };
  const updateKey = patch => { record(); setPlaying(false); setModel(m => ({ ...m, keys: m.keys.map((k, i) => i === selected ? { ...k, ...patch } : k) })); };
  function history(back) {
    const stack = back ? undo : redo;
    if (!stack.length) return;
    (back ? setRedo : setUndo)(s => [...s, structuredClone(model)]);
    (back ? setUndo : setRedo)(s => s.slice(0, -1));
    setSelected(0); setModel(stack.at(-1)); setPlaying(false);
  }
  useEffect(() => {
    dialog.current.focus();
    const keydown = e => {
      e.stopPropagation();
      if (e.key === 'Escape') { e.stopPropagation(); onClose(); }
      if (e.key === 'Tab') {
        const all = [...dialog.current.querySelectorAll('button:not(:disabled), input, select, canvas')].filter(el => el.tabIndex >= 0);
        if (e.shiftKey && (document.activeElement === all[0] || document.activeElement === dialog.current)) { e.preventDefault(); all.at(-1)?.focus(); }
        else if (!e.shiftKey && document.activeElement === all.at(-1)) { e.preventDefault(); all[0]?.focus(); }
      }
    };
    const node = dialog.current; node.addEventListener('keydown', keydown);
    return () => node.removeEventListener('keydown', keydown);
  }, []);
  useEffect(() => {
    if (!playing) return;
    let id; const start = performance.now();
    const frames = Math.round(duration * model.fps) + 1;
    const tick = now => {
      const elapsed = (now - start) / 1000;
      if (previewOnce.current && elapsed >= duration) {
        previewOnce.current = false; setTime(duration); setSelected(model.keys.length - 1); setPlaying(false); return;
      }
      setTime((Math.floor(elapsed * model.fps) % frames) * duration / (frames - 1));
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick); return () => cancelAnimationFrame(id);
  }, [playing, duration, model.fps, model.keys.length]);
  useEffect(() => {
    const ctx = canvas.current.getContext('2d'), cell = 512 / size;
    const drawGrid = (g, alpha = 1) => {
      ctx.globalAlpha = alpha;
      g.forEach((row, y) => row.forEach((color, x) => { if (color) { ctx.fillStyle = color; ctx.fillRect(x * cell, y * cell, cell + .1, cell + .1); } }));
      ctx.globalAlpha = 1;
    };
    ctx.clearRect(0, 0, 512, 512);
    if (ghost && !playing) drawGrid(source, .18);
    drawGrid(grid);
    ctx.strokeStyle = '#93a0ad22'; ctx.lineWidth = .5;
    if (size <= 64) for (let i = 0; i <= size; i++) { ctx.beginPath(); ctx.moveTo(i * cell, 0); ctx.lineTo(i * cell, 512); ctx.moveTo(0, i * cell); ctx.lineTo(512, i * cell); ctx.stroke(); }
    if (!playing) {
      const s = model.selection; ctx.strokeStyle = '#f7b45e'; ctx.setLineDash([6, 4]);
      ctx.strokeRect(s.x0 * cell, s.y0 * cell, (s.x1 - s.x0 + 1) * cell, (s.y1 - s.y0 + 1) * cell); ctx.setLineDash([]);
      const dot = (p, color, label) => { const x = (p.x + .5) * cell, y = (p.y + .5) * cell;
        ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill(); ctx.strokeStyle = '#050508'; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.font = 'bold 12px sans-serif'; ctx.fillText(label, x + 9, y - 7); };
      // The path is defined by recorded positions and any later pose edits.
      const currentDrag = drag.current;
      const path = currentDrag?.mode === 'record'
        ? [...currentDrag.prefix, ...currentDrag.samples.map(s => ({ ...currentDrag.base, x: currentDrag.base.x + s.x, y: currentDrag.base.y + s.y }))]
        : currentDrag?.mode === 'move' && currentDrag.pin < 0
          ? [...model.keys.slice(0, currentDrag.index), ...currentDrag.samples.map(s => ({ ...currentDrag.base, x: currentDrag.base.x + s.x, y: currentDrag.base.y + s.y })), ...model.keys.slice(currentDrag.index + 1)]
          : model.keys;
      ctx.beginPath(); path.forEach((k, i) => { const p = transformPoint(model.pivot, k, model.pivot);
        if (i) ctx.lineTo((p.x + .5) * cell, (p.y + .5) * cell); else ctx.moveTo((p.x + .5) * cell, (p.y + .5) * cell); });
      ctx.strokeStyle = '#38bdf8'; ctx.stroke();
      dot(transformPoint(model.pivot, pose, model.pivot), '#e88d30', 'Pivot');
      model.pins.forEach((p, i) => dot(transformPoint({ x: p.x + (pose.pins[i]?.x || 0), y: p.y + (pose.pins[i]?.y || 0) }, pose, model.pivot), '#ff6fdc', String(i + 1)));
    }
  }, [grid, model, playing, ghost, pose, liveOffset]);

  const point = e => { const r = canvas.current.getBoundingClientRect(); return { x: Math.max(0, Math.min(size - 1, (e.clientX - r.left) / r.width * size - .5)), y: Math.max(0, Math.min(size - 1, (e.clientY - r.top) / r.height * size - .5)) }; };
  const toRestPoint = (p, k) => {
    const r = -k.angle * Math.PI / 180, dx = p.x - model.pivot.x - k.x, dy = p.y - model.pivot.y - k.y;
    return { x: Math.max(0, Math.min(size - 1, model.pivot.x + (dx * Math.cos(r) - dy * Math.sin(r)) / k.scaleX)),
      y: Math.max(0, Math.min(size - 1, model.pivot.y + (dx * Math.sin(r) + dy * Math.cos(r)) / k.scaleY)) };
  };
  function down(e) {
    if (playing) return;
    e.preventDefault();
    const p = point(e); canvas.current.setPointerCapture(e.pointerId);
    if (mode === 'record') {
      const prefix = newPath ? model.keys.slice(0, selected + 1) : model.keys;
      if (prefix.length >= 24 || prefix.at(-1).time >= 9.95) {
        setError('The path is full. Choose an earlier pose or delete poses.'); return;
      }
      setPlaying(false); setError(''); setLiveOffset({ x: 0, y: 0 });
      drag.current = { start: p, mode: 'record', prefix, base: prefix.at(-1), began: performance.now(), samples: [{ x: 0, y: 0, at: 0 }] };
      return;
    }
    let hit = -1;
    // Hit targets stay usable at every zoom and on touch screens.
    let best = (e.pointerType === 'touch' ? 28 : 20) * size / canvas.current.getBoundingClientRect().width;
    if (mode === 'pins' || mode === 'move') model.pins.forEach((v, i) => {
      const q = transformPoint({ x: v.x + key.pins[i].x, y: v.y + key.pins[i].y }, key, model.pivot);
      const d = Math.hypot(p.x - q.x, p.y - q.y);
      if (d < best) { best = d; hit = i; }
    });
    if (hit >= 0) {
      record(); setError(''); setActivePin(hit);
      // The first pose is the rest drawing. A first drag edits the next pose.
      const index = selected === 0 ? 1 : selected;
      setSelected(index);
      drag.current = { start: p, model, mode: 'pins', pin: hit, index };
      return;
    }
    if (mode === 'select') {
      record();
      const start = { x: Math.round(p.x), y: Math.round(p.y) }; drag.current = { start, model, mode };
      setModel(m => ({ ...m, selection: { x0: start.x, x1: start.x, y0: start.y, y1: start.y } }));
    } else if (mode === 'pivot') { record(); setModel(m => ({ ...m, pivot: p })); }
    else if (mode === 'pins') {
      if (model.pins.length >= 16) { setError('Use up to 16 pins. Remove pins to start again.'); return; }
      record(); setError(''); setActivePin(model.pins.length);
      const origin = toRestPoint(p, key);
      setModel(m => ({ ...m, pins: [...m.pins, origin], keys: m.keys.map(k => ({ ...k, pins: [...k.pins, { x: 0, y: 0 }] })) }));
    } else {
      record(); setError('');
      const index = mode === 'move' && selected === 0 ? 1 : selected;
      if (index !== selected) setSelected(index);
      drag.current = { start: p, model, mode, pin: -1, index, base: model.keys[index], samples: [{ x: 0, y: 0 }] };
    }
  }
  function move(e) {
    const d = drag.current; if (!d) return;
    const p = point(e), dx = p.x - d.start.x, dy = p.y - d.start.y;
    if (d.mode === 'record') {
      const at = Math.min(10, (performance.now() - d.began) / 1000), last = d.samples.at(-1);
      if (at - last.at >= .035 || Math.hypot(dx - last.x, dy - last.y) >= .5) d.samples.push({ x: dx, y: dy, at });
      setLiveOffset({ x: dx, y: dy });
    } else if (d.mode === 'select') {
      const x = Math.round(p.x), y = Math.round(p.y), a = d.start;
      setModel(m => ({ ...m, selection: { x0: Math.min(a.x, x), x1: Math.max(a.x, x), y0: Math.min(a.y, y), y1: Math.max(a.y, y) } }));
    } else {
      if (d.mode === 'move' && d.pin < 0) {
        const last = d.samples.at(-1);
        if (Math.hypot(dx - last.x, dy - last.y) >= .25) d.samples.push({ x: dx, y: dy });
      }
      setModel(m => ({ ...m, keys: m.keys.map((k, i) => {
      if (i !== d.index) return k;
      const original = d.model.keys[i];
      if (d.pin < 0) return { ...original, x: original.x + dx, y: original.y + dy };
      const r = -original.angle * Math.PI / 180;
      return { ...original, pins: original.pins.map((v, j) => j === d.pin ? { x: v.x + (dx * Math.cos(r) - dy * Math.sin(r)) / original.scaleX,
        y: v.y + (dx * Math.sin(r) + dy * Math.cos(r)) / original.scaleY } : v) };
      }) }));
    }
  }
  function finishDrag(e) {
    const d = drag.current;
    if (!d) return;
    if (canvas.current.hasPointerCapture(e.pointerId)) canvas.current.releasePointerCapture(e.pointerId);
    drag.current = null;
    if (d.mode === 'move' && d.pin < 0 && e.type !== 'pointercancel') {
      const p = point(e), end = { x: p.x - d.start.x, y: p.y - d.start.y };
      const last = d.samples.at(-1);
      if (Math.hypot(end.x - last.x, end.y - last.y) > .01) d.samples.push(end);
      const edited = editPoseAlongPath(d.model.keys, d.index, d.samples);
      setModel(m => ({ ...m, keys: edited.keys }));
      setSelected(edited.selected);
      return;
    }
    if (d.mode !== 'record') return;
    setLiveOffset(null);
    if (e.type === 'pointercancel') return;
    const p = point(e), end = { x: p.x - d.start.x, y: p.y - d.start.y,
      at: Math.min(10, (performance.now() - d.began) / 1000) };
    const last = d.samples.at(-1);
    if (Math.hypot(end.x - last.x, end.y - last.y) > .1) d.samples.push(end);
    if (Math.max(...d.samples.map(s => Math.hypot(s.x, s.y))) < .35) {
      setError('Drag the drawing across the canvas to record movement.'); return;
    }
    // Keep the user's route while limiting poses and maintaining editable time gaps.
    const existing = d.prefix, available = 24 - existing.length;
    const limit = available + 1;
    const samples = d.samples.length <= limit ? d.samples : Array.from({ length: limit }, (_, i) => d.samples[Math.round(i * (d.samples.length - 1) / (limit - 1))]);
    const startTime = existing.at(-1).time;
    const duration = Math.min(Math.max(1.2, Math.min(4.5, end.at)), 10 - startTime);
    const base = d.base, span = Math.max(end.at, .001);
    const segment = samples.map((s, i) => ({ ...structuredClone(base),
      time: i === 0 ? startTime : i === samples.length - 1 ? startTime + duration : startTime + Math.max(i * .05, s.at / span * duration),
      x: base.x + s.x, y: base.y + s.y }));
    // A quick drag may deliver many events in one tick. Give each pose a unique time.
    for (let i = 1; i < segment.length; i++) segment[i].time = Math.max(segment[i].time, segment[i - 1].time + .05);
    segment.at(-1).time = Math.max(startTime + duration, segment.at(-2).time + .05);
    if (segment.at(-1).time > 10) { setError('Shorten the path or reduce its poses to stay within 10 seconds.'); return; }
    const keys = [...existing, ...segment.slice(1)];
    record(); setModel(m => ({ ...m, keys })); setSelected(keys.length - 1); setTime(0); setNewPath(false); previewOnce.current = true; setPlaying(true);
  }
  function addPose() {
    if (model.keys.length >= 24) return;
    const last = model.keys.at(-1);
    if (last.time >= 10) { setError('The maximum duration is 10 seconds.'); return; }
    change({ keys: [...model.keys, { ...structuredClone(last), time: Math.min(10, last.time + .5) }] }); setSelected(model.keys.length); setMode('move');
  }
  async function apply() {
    setPlaying(false); setBusy(true); setError('');
    await new Promise(resolve => setTimeout(resolve, 30));
    try { onApply(generateMotion({ ...model, source, maxFrames }), model.fps); }
    catch (e) { setError(e.message); setBusy(false); }
  }
  const count = Math.round(duration * model.fps) + 1;
  const number = (label, value, onChange, min, max, step = 1) => <label className="ml-field">{label}<input type="number" value={value} min={min} max={max} step={step} onChange={e => { if (e.target.value === '') return; const n = Number(e.target.value); if (Number.isFinite(n)) onChange(Math.max(min, Math.min(max, n))); }} /></label>;
  const chooseTool = id => { setMode(id); setPlaying(false); if (id === 'select' || id === 'pivot') setSelected(0); };
  return <div className="ml-backdrop"><section className="ml-dialog" ref={dialog} role="dialog" aria-modal="true" aria-labelledby="ml-title" tabIndex={-1}>
    <header className="ml-header"><div><h2 id="ml-title">Motion Lab</h2><p>Drag your art, preview the movement, then finish the frames in Studio.</p></div><button className="btn btn--ghost" onClick={onClose} aria-label="Close Motion Lab">✕</button></header>
    <div className="ml-body"><main className="ml-stage">
      <div className="ml-stage-heading"><div><h3>Canvas</h3><p>{mode === 'move' ? 'Drag your pose along any route. Bends become editable poses.' : 'Drag once to start a path. Drag again to extend it.'}</p></div><label className="ml-ghost"><input type="checkbox" checked={ghost} onChange={e => setGhost(e.target.checked)} /> Ghost original</label></div>
      <canvas ref={canvas} width="512" height="512" aria-label="Motion drawing: drag to record movement or edit a pose" onPointerDown={down} onPointerMove={move} onPointerUp={finishDrag} onPointerCancel={finishDrag} />
      <p className="ml-instruction" aria-live="polite">{liveOffset ? 'Recording movement… release to preview.' : playing ? `Previewing your movement · ${time.toFixed(1)}s` : mode === 'record' ? newPath ? `Drag from Pose ${selected + 1} to draw a new path.` : 'Drag from the final position to extend the path.' : mode === 'select' ? 'Drag a rectangle around the pixels to animate.' : mode === 'pivot' ? 'Click the pivot: scaling and rotation happen around this point.' : mode === 'pins' ? `Pose ${selected + 1}: click to add a pin or drag an existing pink pin.` : 'Drag the artwork along a straight or curved route, or drag a pink pin to bend one part.'}</p>
      <div className="ml-timeline-heading"><h3>Poses <small>({model.keys.length})</small></h3><div className="ml-row"><button className="btn btn--ghost" disabled={model.keys.length >= 24} onClick={addPose}>+ Add pose</button><button className="btn btn--danger" disabled={selected === 0 || model.keys.length <= 2} onClick={() => { change({ keys: model.keys.filter((_, i) => i !== selected) }); setSelected(0); }}>Delete pose</button></div></div>
      <div className="ml-timeline" aria-label="Motion poses">{model.keys.map((k, i) => <button key={i} className={`btn ${!playing && selected === i ? 'btn--gold' : 'btn--ghost'}`} onClick={() => { setSelected(i); setPlaying(false); if (mode === 'record') setMode('move'); }}>Pose {i + 1}<small>{k.time.toFixed(2)}s</small></button>)}</div>
    </main><aside className="ml-settings">
      <details className="ml-advanced"><summary>How to use Motion Lab</summary><div className="ml-advanced-content">
        <p>1. Drag the drawing to record a path. Drag again from its final position to extend it.</p>
        <p>2. Select a pose and choose Edit a pose to move it, or Place / move pins to bend one part.</p>
        <p>3. Preview the loop, adjust timing, then add the frames to Studio for final edits.</p>
      </div></details>
      <div className="ml-control-group"><h3>Move artwork</h3><p>Choose what dragging does on the canvas.</p>
        <button className={`btn ${mode === 'record' ? 'btn--gold' : 'btn--ghost'}`} onClick={() => { setNewPath(true); setMode('record'); setTime(key.time); setPlaying(false); }}>New path from Pose {selected + 1}</button>
        <button className={`btn ${mode === 'move' ? 'btn--gold' : 'btn--ghost'}`} data-tour-action="edit-pose" onClick={() => chooseTool('move')}>Edit a pose</button>
        <button className={`btn ${mode === 'pins' ? 'btn--gold' : 'btn--ghost'}`} data-tour-action="place-pins" onClick={() => chooseTool('pins')}>Place / move pins</button>
        <p className="ml-note">Drag again to extend the path. A new path keeps earlier poses and replaces later ones. Undo restores them.</p>
      </div>
      <details className="ml-advanced"><summary>Selection and pivot</summary><div className="ml-advanced-content">
        <p>Choose one part of the art, or change where it rotates.</p>
        <button className={`btn ${mode === 'select' ? 'btn--gold' : 'btn--ghost'}`} onClick={() => chooseTool('select')}>Select pixels</button>
        <button className={`btn ${mode === 'pivot' ? 'btn--gold' : 'btn--ghost'}`} onClick={() => chooseTool('pivot')}>Set pivot</button>
        <button className="btn btn--ghost" onClick={() => change({ selection: { x0: 0, y0: 0, x1: size - 1, y1: size - 1 } })}>Select whole canvas</button>
        <button className="btn btn--ghost" disabled={!model.pins.length} onClick={() => { setActivePin(0); change({ pins: [], keys: model.keys.map(k => ({ ...k, pins: [] })) }); }}>Remove pins</button>
      </div></details>
      <div className="ml-control-group"><h3>Selected pose <small>{selected + 1}</small></h3><p>Adjust this pose; Motion Lab fills the frames between poses.</p>
      {number('Time (seconds)', key.time, time => updateKey({ time }), selected === 0 ? 0 : model.keys[selected - 1].time + .05, selected === 0 ? 0 : model.keys[selected + 1] ? model.keys[selected + 1].time - .05 : 10, .05)}
      <div className="ml-row">{number('Move X', Number(key.x.toFixed(2)), x => updateKey({ x }), -size, size, .5)}{number('Move Y', Number(key.y.toFixed(2)), y => updateKey({ y }), -size, size, .5)}</div>
      </div>
      <details className="ml-advanced"><summary>Shape and pin settings</summary><div className="ml-advanced-content">
      <div className="ml-row">{number('Width %', Math.round(key.scaleX * 100), n => updateKey({ scaleX: n / 100 }), 20, 300)}{number('Height %', Math.round(key.scaleY * 100), n => updateKey({ scaleY: n / 100 }), 20, 300)}</div>
      {number('Rotation °', key.angle, angle => updateKey({ angle }), -360, 360)}
      {model.pins.length > 0 && <>
        <label className="ml-field">Active pin<select aria-label="Active pin" value={Math.min(activePin, model.pins.length - 1)} onChange={e => setActivePin(Number(e.target.value))}>{model.pins.map((_, i) => <option key={i} value={i}>Pin {i + 1}</option>)}</select></label>
        <div className="ml-row">{['x', 'y'].map(axis => {
          const pin = Math.min(activePin, model.pins.length - 1);
          return <React.Fragment key={axis}>{number(`Pin ${axis.toUpperCase()} offset`, Number((key.pins[pin]?.[axis] || 0).toFixed(2)), value => {
            record(); const index = selected === 0 ? 1 : selected; setSelected(index); setPlaying(false);
            setModel(m => ({ ...m, keys: m.keys.map((k, i) => i !== index ? k : { ...k, pins: k.pins.map((v, j) => j === pin ? { ...v, [axis]: value } : v) }) }));
          }, -size, size, .5)}</React.Fragment>;
        })}</div>
      </>}
      {number('Pin influence (pixels)', model.radius, radius => change({ radius }), 1, size)}
      <p>A smaller influence bends a smaller area. Move X/Y shifts the whole selection.</p>
      </div></details>
      <details className="ml-advanced"><summary>Playback settings</summary><div className="ml-advanced-content"><label className="ml-field">Movement<select value={model.easing} onChange={e => change({ easing: e.target.value })}><option value="smooth">Smooth start and finish</option><option value="linear">Constant speed</option><option value="hold">Hold, then switch</option></select></label>
      {number('Frames per second', model.fps, fps => change({ fps: Math.round(fps) }), 1, 24)}
      <p>Match the last pose to the first for a seamless loop. Pixels outside the canvas are clipped.</p>
      </div></details>
    </aside></div>
    <footer className="ml-footer"><div className="ml-footer-history"><button className="btn btn--ghost" disabled={!undo.length} onClick={() => history(true)}>Undo</button><button className="btn btn--ghost" disabled={!redo.length} onClick={() => history(false)}>Redo</button></div>
      <div className="ml-footer-status"><strong>{count} frames · {duration.toFixed(2)}s</strong><span>Generated frames stay editable in Studio.</span>
        {count > maxFrames && <p className="ml-error">Room for {maxFrames} more frames. Reduce timing or FPS.</p>}
        {error && <p role="alert" className="ml-error">{error}</p>}
      </div>
      <button className="btn btn--violet" data-tour-action="preview" onClick={() => { previewOnce.current = false; setPlaying(p => !p); }}>{playing ? 'Pause' : '▶ Preview loop'}</button>
      <button className="btn btn--gold" data-tour-action="apply" disabled={busy || count > maxFrames} onClick={apply}>{busy ? 'Generating…' : 'Add frames to Studio'}</button>
    </footer>
  </section></div>;
}
