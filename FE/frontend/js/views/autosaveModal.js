import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { ResumeProjectPrompt, ExitConfirmPrompt } from '../../react/ProjectPrompts.jsx';

let resumeHost = null;
let resumeRoot = null;
let exitHost = null;
let exitRoot = null;

function mount(Component, props) {
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  flushSync(() => root.render(React.createElement(Component, props)));
  document.body.classList.add('is-modal-open');
  return { host, root };
}

function unmount(host, root) {
  root?.unmount();
  host?.remove();
  if (!resumeRoot && !exitRoot) document.body.classList.remove('is-modal-open');
}

export function openResumeProjectModal({ peek, slot = 'project', onRestore, onDismiss }) {
  if (!peek) return;
  closeResumeModal();
  const mounted = mount(ResumeProjectPrompt, {
    peek, slot,
    onRestore: () => { closeResumeModal(); onRestore?.(); },
    onDismiss: () => { closeResumeModal(); onDismiss?.(); },
  });
  resumeHost = mounted.host;
  resumeRoot = mounted.root;
}

export function closeResumeModal() {
  const host = resumeHost, root = resumeRoot;
  resumeHost = null;
  resumeRoot = null;
  unmount(host, root);
}

export function openExitConfirmModal({ onSaveAndExit, onExitWithoutSave, onCancel }) {
  closeExitModal();
  const mounted = mount(ExitConfirmPrompt, {
    onSaveAndExit: () => { closeExitModal(); onSaveAndExit?.(); },
    onExitWithoutSave: () => { closeExitModal(); onExitWithoutSave?.(); },
    onCancel: () => { closeExitModal(); onCancel?.(); },
  });
  exitHost = mounted.host;
  exitRoot = mounted.root;
}

export function closeExitModal() {
  const host = exitHost, root = exitRoot;
  exitHost = null;
  exitRoot = null;
  unmount(host, root);
}
