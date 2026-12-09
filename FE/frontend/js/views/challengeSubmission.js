import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import ChallengeEditorBar from '../../react/ChallengeEditorBar.jsx';

let challengeRoot = null;

export function initChallengeSubmission({ getProject, roomActive }) {
  if (import.meta.env?.VITE_SHOW_FINAL_FEATURES === 'false' || challengeRoot) return;
  const challengeId = new URLSearchParams(location.search).get('challenge');
  if (!challengeId) return;
  const topbar = document.querySelector('#view-editor .topbar');
  if (!topbar) return;
  const host = document.createElement('div');
  topbar.after(host);
  challengeRoot = createRoot(host);
  flushSync(() => challengeRoot.render(React.createElement(ChallengeEditorBar, { challengeId, getProject, roomActive })));
}
