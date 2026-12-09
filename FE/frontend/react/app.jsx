import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { applyEvaluationGate } from '../js/core/evaluationGate.js';

const pages = {
  'index.html': () => import('./pages/LandingPage.jsx'),
  'blank.html': () => import('./pages/EditorPage.jsx'),
  'image.html': () => import('./pages/ReferencePage.jsx'),
  'gallery.html': () => import('./pages/GalleryPage.jsx'),
  'town-square.html': () => import('./pages/TownSquarePage.jsx'),
  'challenges.html': () => import('./pages/ChallengesPage.jsx'),
  'guides.html': () => import('./pages/GuidesPage.jsx'),
  'changelog.html': () => import('./pages/ChangelogPage.jsx'),
  'google-bridge.html': () => import('./pages/GoogleBridgePage.jsx'),
};

async function bootPage(page) {
  switch (page) {
    case 'blank.html':
      (await import('../js/blank.js')).boot();
      break;
    case 'image.html':
      (await import('../js/image.js')).boot();
      break;
    default:
      break;
  }
}

async function start() {
  const page = location.pathname.split('/').pop() || 'index.html';
  const loadPage = pages[page] || pages['index.html'];
  const { default: Page } = await loadPage();
  flushSync(() => createRoot(document.getElementById('root')).render(<Page />));
  applyEvaluationGate();
  await bootPage(page);
  // Let canvas measurements settle before exposing the workspace controls.
  await Promise.race([
    new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    new Promise(resolve => setTimeout(resolve, 250)),
  ]);
  document.documentElement.classList.remove('pv-workspace-booting');
}

start().catch(error => {
  document.documentElement.classList.remove('pv-workspace-booting');
  console.error('[PixelVerse] Page could not start', error);
  const root = document.getElementById('root');
  if (root && !root.textContent.trim()) root.textContent = 'PixelVerse could not start. Please reload the page.';
});
