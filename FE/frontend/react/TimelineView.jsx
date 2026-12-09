import React, { useLayoutEffect, useRef, useState } from 'react';
import { drawThumbnail } from '../js/canvas/renderer.js';

function FrameItem({ frame, index, active, dragFrom, draggingIndex, setDraggingIndex, overIndex, setOverIndex, handlers }) {
  const canvasRef = useRef(null);
  useLayoutEffect(() => { if (canvasRef.current) drawThumbnail(canvasRef.current, frame.grid); });
  return <div className={`frame-item${active ? ' is-active' : ''}${draggingIndex === index ? ' is-dragging' : ''}${overIndex === index ? ' is-over' : ''}`}
    draggable="true" data-index={index} onClick={() => handlers.onSelect?.(index)}
    onDragStart={event => { dragFrom.current = index; setDraggingIndex(index); event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', String(index)); }}
    onDragEnd={() => { dragFrom.current = null; setDraggingIndex(null); setOverIndex(null); }}
    onDragOver={event => { event.preventDefault(); event.dataTransfer.dropEffect = 'move'; if (dragFrom.current !== null && dragFrom.current !== index) setOverIndex(index); }}
    onDragLeave={() => setOverIndex(current => current === index ? null : current)}
    onDrop={event => { event.preventDefault(); setOverIndex(null); const from = dragFrom.current ?? Number(event.dataTransfer.getData('text/plain')); if (from !== null && !Number.isNaN(from) && from !== index) handlers.onReorder?.(from, index); }}>
    <canvas ref={canvasRef} width="48" height="48" className="frame-item__thumb" />
    <span className="frame-item__no">{String(index + 1).padStart(2, '0')}</span>
  </div>;
}

export default function TimelineView({ frames, activeIndex, handlers }) {
  const dragFrom = useRef(null);
  const [draggingIndex, setDraggingIndex] = useState(null);
  const [overIndex, setOverIndex] = useState(null);
  return <>{frames.map((frame, index) => <FrameItem key={index} frame={frame} index={index} active={index === activeIndex} dragFrom={dragFrom} draggingIndex={draggingIndex} setDraggingIndex={setDraggingIndex} overIndex={overIndex} setOverIndex={setOverIndex} handlers={handlers} />)}</>;
}
