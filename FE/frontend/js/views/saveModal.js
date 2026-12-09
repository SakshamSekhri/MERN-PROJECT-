/**
 * PixelVerse — Save & Export Modals.
 *
 * Interactive modals allowing users to:
 * 1. Perform local project auto-save & JSON backup.
 * 2. Save As Single Frame / Page (PNG, JPEG, BMP).
 * 3. Save As Multiple Frames / Sprite Sheet.
 * 4. Save As Studio Animations (GIF, WebP, MP4, Sprite Sheet).
 */

import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import SaveDialog from '../../react/SaveDialog.jsx';
import StudioSaveDialog from '../../react/StudioSaveDialog.jsx';

let saveHost = null;
let saveRoot = null;
let cloudActions = null;

export function setCloudActions(actions) {
  cloudActions = actions;
}

// Studio Modal State
let studioFormat = 'gif'; // 'gif' | 'webp' | 'mp4' | 'spritesheet'
let studioScale = 4;
let studioHost = null;
let studioRoot = null;

/**
 * Open the Editor Save & Export Modal.
 */
export function openSaveModal(state, onSaveProject) {
  const roomMode = !onSaveProject;
  closeSaveModal();
  onSaveProject?.();
  saveHost = document.createElement('div');
  document.body.append(saveHost);
  saveRoot = createRoot(saveHost);
  document.body.classList.add('is-modal-open');
  flushSync(() => saveRoot.render(React.createElement(SaveDialog, { state, roomMode, cloudActions, onClose: closeSaveModal })));
}

/**
 * Close the Editor Save Modal.
 */
export function closeSaveModal() {
  saveRoot?.unmount();
  saveRoot = null;
  saveHost?.remove();
  saveHost = null;
  document.body.classList.remove('is-modal-open');
}

/**
 * Open the Studio Animation Save Modal.
 */
export function openStudioSaveModal(state) {
  closeStudioSaveModal();
  studioHost = document.createElement('div');
  document.body.append(studioHost);
  studioRoot = createRoot(studioHost);
  document.body.classList.add('is-modal-open');
  flushSync(() => studioRoot.render(React.createElement(StudioSaveDialog, {
    state, cloudActions, onClose: closeStudioSaveModal, initialFormat: studioFormat, initialScale: studioScale,
    onPreferences: changes => {
      if (changes.format) studioFormat = changes.format;
      if (changes.scale) studioScale = changes.scale;
    },
  })));
}

/**
 * Close the Studio Save Modal.
 */
export function closeStudioSaveModal() {
  studioRoot?.unmount();
  studioRoot = null;
  studioHost?.remove();
  studioHost = null;
  document.body.classList.remove('is-modal-open');
}
