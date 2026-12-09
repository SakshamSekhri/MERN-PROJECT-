import React from 'react';

export default function RoomReplayDialog({ view, actions }) {
  const { project, events, people, position, selectedFrame, playing, follow } = view;
  const event = events[position - 1];
  const author = people.find(person => person.userId === event?.contributorId)?.displayName || 'Former contributor';
  const readout = event
    ? `${position} / ${events.length} · ${author} · ${event.kind} · frame ${project.frames.findIndex(frame => frame.id === event.frameId) + 1}`
    : `0 / ${events.length} · starting artwork`;
  return <div className="pv-account pv-room-replay">
    <div className="pv-account__backdrop" onClick={actions.close} />
    <section className="pv-account__dialog" role="dialog" aria-modal="true" aria-label="Shared room replay">
      <header><span>PIXELVERSE / SHARED REPLAY</span><button className="btn btn--ghost" id="pv-room-replay-close" aria-label="Close replay" onClick={actions.close}>×</button></header>
      <div className="pv-room-replay__stage"><canvas id="pv-room-replay-canvas" width="512" height="512" /></div>
      <p id="pv-room-replay-readout" className="pv-room__hint">{readout}</p>
      <input type="range" id="pv-room-replay-scrub" min="0" max={events.length} value={position} aria-label="Replay position" onChange={event => actions.seek(Number(event.target.value))} />
      <div className="pv-account__actions">
        <button className="btn btn--ghost" id="pv-room-replay-start" onClick={actions.restart}>⏮ Start</button>
        <button className="btn btn--lime" id="pv-room-replay-play" onClick={actions.toggle}>{playing ? '❚❚ Pause' : '▶ Play'}</button>
        <label className="pv-room__hint">Frame <select id="pv-room-replay-frame" aria-label="Replay frame" value={selectedFrame} onChange={event => actions.frame(Number(event.target.value))}>
          {project.frames.map((frame, index) => <option value={frame.id} key={frame.id}>Frame {index + 1}</option>)}
        </select></label>
        <label className="pv-room__hint"><input id="pv-room-replay-follow" type="checkbox" checked={follow} onChange={event => actions.follow(event.target.checked)} /> Follow edits</label>
      </div>
    </section>
  </div>;
}
