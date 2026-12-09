import React from 'react';

export default function ReplayDialog({ view, actions }) {
  const { frameIds, selectedFrameId, entries, gridSize, historyPartial, position, playing, mode, speed } = view;
  const frameNumber = Math.max(0, frameIds.indexOf(selectedFrameId)) + 1;
  const cell = entries[position - 1];
  return <div className="replay" onClick={event => { if (event.target === event.currentTarget) actions.close(); }}>
    <div className="replay__sheet">
      <header className="replay__head">
        <span className="replay__title">Replay</span>
        <span className="replay__sub" id="replay-meta">{entries.length} changes · frame {frameNumber}/{frameIds.length || 1} · {gridSize}×{gridSize}{historyPartial ? ' · partial history' : ''}</span>
        <select className="replay__frame-select" id="replay-frame" aria-label="Replay frame" hidden={frameIds.length <= 1} value={selectedFrameId ?? ''} onChange={event => actions.frame(Number(event.target.value))}>
          {frameIds.map((id, index) => <option key={id} value={id}>Frame {index + 1}</option>)}
        </select>
        <button className="replay__close" id="replay-close" title="Close (Esc)" onClick={actions.close}>×</button>
      </header>
      <p className="replay__empty" hidden={entries.length > 0}>Nothing recorded yet — draw something first, then replay it.</p>
      <div className="replay__player" hidden={entries.length === 0}>
        <div className="replay__stage"><canvas id="replay-canvas" width="512" height="512" /></div>
        <div className="replay__readout"><span><em>delta</em><b id="replay-pos">{position}</b></span><span><em>of</em><b id="replay-total">{entries.length}</b></span><span><em>cell</em><b id="replay-cell">{cell ? `${cell.x}, ${cell.y}` : '—'}</b></span></div>
        <input type="range" id="replay-scrub" className="replay__scrub" min="0" max={entries.length} value={position} onChange={event => actions.scrub(Number(event.target.value))} />
        <div className="replay__controls">
          <button className="btn" id="replay-restart" title="Restart" onClick={actions.restart}>⏮</button>
          <button className={`btn btn--play${playing ? ' is-playing' : ''}`} id="replay-play" onClick={actions.toggle}>{playing ? '❚❚  Pause' : '▶  Play'}</button>
          <div className="replay__speeds" id="replay-speeds">{[0.5, 1, 2, 4].map(value => <button key={value} className={`replay__speed${speed === value ? ' is-active' : ''}`} onClick={() => actions.speed(value)}>{value}x</button>)}</div>
          <button className={`btn btn--ghost${mode === 'realtime' ? ' is-on' : ''}`} id="replay-mode" title="Even pacing, or the real recorded timing" onClick={actions.mode}>{mode === 'even' ? 'Even pacing' : 'Real timing'}</button>
        </div>
      </div>
    </div>
  </div>;
}
