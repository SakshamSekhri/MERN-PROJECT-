import React from 'react';
import { createRoot } from 'react-dom/client';
import TimelineView from '../../react/TimelineView.jsx';

/** Frame timeline adapter shared by the editor and Animation Studio. */
export class Timeline {
  constructor(element, handlers = {}) {
    this.root = createRoot(element);
    this.handlers = handlers;
  }

  render(frames, activeIndex) {
    if (!frames) return;
    this.root.render(React.createElement(TimelineView, { frames, activeIndex, handlers: this.handlers }));
  }
}
