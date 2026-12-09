/** Account controls for the original PixelVerse editor. Access tokens stay in memory. */
import { deserialise, serialise } from '../core/project.js';
import { apiBase } from '../core/apiBase.js';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import AccountContent from '../../react/AccountContent.jsx';
import ModalShell from '../../react/ModalShell.jsx';

let accessToken = null;
let user = null;
let config = { googleClientId: null, emailRegistration: false };
let projects = [];
let selectedId = null;
let title = 'Untitled artwork';
let mode = 'login';
let intent = 'account';
let busy = false;
let message = '';
let modal;
let content;
let contentRoot;
let shellRoot;
let status;
let callbacks;
let galleryOnly = false;
let googleScript;
let returnFocus = null;
let importDraft = null;
let resolveAccountReady;
export const accountReady = new Promise(resolve => { resolveAccountReady = resolve; });
const googleBridgeOrigin = 'http://localhost:5173';

async function readResponse(response) {
  if (response.status === 204) return null;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(data.error || `Request failed (${response.status})`), { status: response.status });
  return data;
}

async function refresh() {
  const perform = async () => {
    const response = await fetch(`${apiBase}/auth/refresh`, { method: 'POST', credentials: 'include' });
    const data = await readResponse(response);
    accessToken = data.accessToken;
    user = data.user;
    return accessToken;
  };
  return navigator.locks?.request
    ? navigator.locks.request('pixelverse-auth-refresh', perform)
    : perform();
}

async function request(path, options = {}) {
  const send = token => fetch(`${apiBase}${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  try {
    let response = await send(accessToken);
    if (response.status === 401 && (path.startsWith('/projects') || path.startsWith('/canvases') || path.startsWith('/gallery') || path.startsWith('/challenges') || path.startsWith('/town-square') || path === '/auth/logout')) {
      try { response = await send(await refresh()); }
      catch { accessToken = null; user = null; throw new Error('Session expired. Sign in again.'); }
    }
    return await readResponse(response);
  } catch (error) {
    if (error instanceof TypeError) throw new Error('Cannot reach the PixelVerse API. Start the API and try again.');
    throw error;
  }
}
export const accountRequest = request;
export function currentAccount() { return user; }

function setMessage(value) {
  message = value;
  if (status) {
    status.textContent = value;
    status.hidden = !value;
  }
}

async function run(action) {
  if (busy) return;
  busy = true;
  content?.querySelectorAll('button').forEach(button => { button.disabled = true; });
  setMessage('');
  try { await action(); }
  catch (error) { setMessage(error.message || 'Something went wrong.'); }
  finally { busy = false; render(); }
}

function render() {
  if (!modal || modal.hidden) return;
  const projectScroll = content.querySelector('#pv-project-list')?.scrollTop ?? 0;
  const recoveryScroll = content.querySelector('#pv-recovery-list')?.scrollTop ?? 0;
  flushSync(() => contentRoot.render(React.createElement(AccountContent, {
    user, mode, config, galleryOnly, projects, selectedId, title, importDraft,
    recoveries: galleryOnly ? [] : callbacks.listBackups?.() ?? [], actions,
  })));
  if (content.querySelector('#pv-project-list')) content.querySelector('#pv-project-list').scrollTop = projectScroll;
  if (content.querySelector('#pv-recovery-list')) content.querySelector('#pv-recovery-list').scrollTop = recoveryScroll;
  setMessage(message);
  document.querySelectorAll('[data-account-open]').forEach(button => {
    button.textContent = user ? 'Account' : 'Account';
    button.title = user ? `Signed in as ${user.displayName}` : 'Sign in or create an account';
  });
  renderGoogle();
  window.dispatchEvent(new CustomEvent('pixelverse:account', { detail: { user } }));
}

const actions = {
  submit: submitForm,
  setMode(next) { mode = next; setMessage(''); render(); },
  setTitle(value) { title = value; },
  setImportTitle(value) { if (importDraft) importDraft.title = value; },
  openProject(project) { void run(async () => {
    const result = await request(`/projects/${encodeURIComponent(project.id)}`);
    await callbacks.openProject(result.project.data);
    selectedId = project.id; title = project.title;
    setMessage('Cloud project opened. Your previous local work has a separate backup.');
  }); },
  deleteProject(project) {
    if (!confirm(`Delete “${project.title}” from your cloud projects? This cannot be undone. Your current canvas will stay open.`)) return;
    void run(async () => {
      await request(`/projects/${encodeURIComponent(project.id)}`, { method: 'DELETE' });
      if (selectedId === project.id) selectedId = null;
      await loadProjects(); setMessage('Cloud project deleted. Your current canvas is unchanged.');
    });
  },
  saveCloud() { void run(async () => {
    if (!title.trim()) throw new Error('Enter a project title.');
    callbacks.saveLocal();
    const data = await request(selectedId ? `/projects/${selectedId}` : '/projects', {
      method: selectedId ? 'PUT' : 'POST',
      body: JSON.stringify({ title: title.trim(), project: callbacks.getProject() }),
    });
    selectedId = data.project.id;
    await loadProjects();
    setMessage('Saved to your account. Your browser copy is also kept.');
  }); },
  saveAsNew() { selectedId = null; title = 'Untitled artwork'; render(); },
  importFile(file) { void run(async () => {
    if (!file) return;
    if (file.size > 4_000_000) throw new Error('Project file is too large for cloud import (4 MB maximum).');
    let data;
    try { data = JSON.parse(await file.text()); }
    catch { throw new Error('Project file is not valid JSON.'); }
    if (![1, 2].includes(data?.v) || !Array.isArray(data.frames)) throw new Error('This is not a supported PixelVerse project file.');
    const restored = deserialise(data);
    if (!restored || restored.frames.length !== data.frames.length || ![16, 32, 64, 128].includes(restored.gridSize))
      throw new Error('Project has unreadable frames or an unsupported grid size.');
    const project = serialise(restored);
    importDraft = { project, title: file.name.replace(/\.json$/i, '').slice(0, 120) || 'Imported artwork',
      frames: project.frames.length, gridSize: project.gridSize,
      history: Boolean(project.journal?.x?.length || project.journal?.entries?.length) };
    setMessage('Review the project below, then import it into your account. Your current canvas stays open.');
  }); },
  confirmImport() { void run(async () => {
    if (!importDraft?.title.trim()) throw new Error('Enter a project title.');
    await request('/projects', { method: 'POST', body: JSON.stringify({ title: importDraft.title.trim(), project: importDraft.project }) });
    importDraft = null; await loadProjects();
    setMessage('Project imported. Open it from the cloud list when ready; your current canvas is unchanged.');
  }); },
  restoreBackup(copy) { void run(async () => {
    await callbacks.restoreBackup(copy.slot);
    selectedId = null; title = 'Untitled artwork';
    setMessage('Local copy restored. The canvas it replaced also has a recovery copy.');
  }); },
  profile() {
    if (galleryOnly) location.assign(`gallery.html?artist=${encodeURIComponent(user.id)}`);
    else void run(async () => { callbacks.saveLocal(); location.assign(`gallery.html?artist=${encodeURIComponent(user.id)}`); });
  },
  passwordEmail() { void run(async () => {
    const result = await request('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email: user.email }) });
    setMessage(result.message);
  }); },
  googleBridge() { void run(async () => {
    callbacks.saveLocal();
    const returnUrl = `${location.origin}${location.pathname}${location.search}`;
    const linkCode = user ? (await request('/auth/google-link-intent', { method: 'POST' })).code : null;
    const bridgeUrl = `${googleBridgeOrigin}/google-bridge.html?returnUrl=${encodeURIComponent(returnUrl)}`;
    location.assign(linkCode ? `${bridgeUrl}#link-intent=${encodeURIComponent(linkCode)}` : bridgeUrl);
  }); },
  logout() { void run(async () => {
    if (!galleryOnly) await callbacks.beforeSignOut?.();
    try { await request('/auth/logout', { method: 'POST' }); }
    finally { accessToken = null; user = null; projects = []; selectedId = null; importDraft = null; }
    mode = 'login'; setMessage(galleryOnly ? 'Signed out.' : 'Signed out. Your drawing stays in this browser.');
  }); },
};

async function submitForm(event) {
  event.preventDefault();
  const values = new FormData(event.currentTarget);
  const email = String(values.get('email') || '');
  const password = String(values.get('password') || '');
  await run(async () => {
    if (mode === 'register') {
      const result = await request('/auth/register', { method: 'POST', body: JSON.stringify({ displayName: values.get('name'), email, password }) });
      mode = 'login'; setMessage(result.message);
    } else if (mode === 'forgot') {
      const result = await request('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) });
      mode = 'login'; setMessage(result.message);
    } else if (mode === 'reset') {
      const token = decodeURIComponent(location.hash.slice('#reset='.length));
      const result = await request('/auth/reset-password', { method: 'POST', body: JSON.stringify({ token, password }) });
      history.replaceState(null, '', location.pathname + location.search);
      mode = 'login'; setMessage(result.message);
    } else {
      const data = await request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
      accessToken = data.accessToken; user = data.user;
      selectedId = null;
      if (!galleryOnly) await loadProjects();
      setMessage(`Welcome, ${user.displayName}.`);
    }
  });
}

async function loadProjects() {
  const data = await request('/projects');
  projects = data.projects;
}

function renderGoogle() {
  const host = content?.querySelector('#pv-google-button');
  if (!host || !config.googleClientId) return;
  const draw = () => {
    if (!host.isConnected || !window.google?.accounts?.id) return;
    host.replaceChildren();
    window.google.accounts.id.initialize({ client_id: config.googleClientId, use_fedcm_for_button: true, callback: ({ credential }) => run(async () => {
      if (user) {
        const data = await request('/auth/link-google', { method: 'POST', body: JSON.stringify({ credential }) });
        user = data.user;
        setMessage('Google account linked.');
      } else {
        const data = await request('/auth/google', { method: 'POST', body: JSON.stringify({ credential }) });
        accessToken = data.accessToken; user = data.user; selectedId = null;
        if (!galleryOnly) await loadProjects();
        setMessage(`Welcome, ${user.displayName}.`);
      }
    }) });
    window.google.accounts.id.renderButton(host, { theme: 'filled_black', size: 'large', width: 260,
      click_listener: () => {
        const promptMessage = 'Choose your Google account in the browser prompt.';
        setMessage(promptMessage);
        setTimeout(() => {
          if (!user && message === promptMessage)
            setMessage('No Google prompt appeared? Allow Google sign-in prompts for this site, or try Chrome or Edge.');
        }, 12000);
      },
    });
  };
  if (window.google?.accounts?.id) { draw(); return; }
  if (!googleScript) {
    googleScript = document.createElement('script');
    googleScript.src = 'https://accounts.google.com/gsi/client';
    googleScript.async = true;
    document.head.appendChild(googleScript);
  }
  googleScript.addEventListener('load', draw, { once: true });
}

export function closeAccount() {
  if (!modal) return;
  modal.hidden = true;
  document.body.classList.remove('is-modal-open');
  if (returnFocus?.isConnected) returnFocus.focus();
  returnFocus = null;
}

export function openAccount(nextIntent = 'account') {
  if (modal.hidden) returnFocus = document.activeElement;
  intent = nextIntent;
  modal.hidden = false;
  document.body.classList.add('is-modal-open');
  render();
  if (user && !galleryOnly) loadProjects().then(render).catch(error => setMessage(error.message));
  modal.querySelector('.pv-account__close').focus();
}

export function forgetCloudProject() {
  selectedId = null;
  title = 'Untitled artwork';
}

export function initAccount(options) {
  callbacks = options;
  galleryOnly = Boolean(options.galleryOnly);
  modal = document.createElement('div');
  modal.className = 'pv-account';
  modal.hidden = true;
  document.body.appendChild(modal);
  shellRoot = createRoot(modal);
  const ready = ({ content: contentElement, status: statusElement }) => {
    content = contentElement;
    status = statusElement;
    contentRoot = createRoot(content);
    queueMicrotask(() => {
  modal.addEventListener('keydown', event => {
    if (event.key !== 'Tab' || modal.hidden) return;
    const items = [...modal.querySelectorAll('button:not(:disabled), input:not(:disabled), select:not(:disabled), a[href]')]
      .filter(item => item.getClientRects().length > 0);
    if (!items.length) return;
    const first = items[0], last = items.at(-1);
    if (event.shiftKey && (document.activeElement === first || !modal.contains(document.activeElement))) {
      event.preventDefault(); last.focus();
    } else if (!event.shiftKey && (document.activeElement === last || !modal.contains(document.activeElement))) {
      event.preventDefault(); first.focus();
    }
  });
  window.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !modal.hidden) { event.preventDefault(); closeAccount(); }
  });
  document.querySelectorAll('[data-account-open]').forEach(button => button.addEventListener('click', () => openAccount()));
  const pendingTransfer = location.hash.startsWith('#google-transfer=');
  const pendingLink = location.hash === '#google-linked';
  Promise.allSettled([
    request('/auth/config').then(data => { config = data; }),
    pendingTransfer || pendingLink ? Promise.resolve() : refresh().then(async () => {
      if (!galleryOnly) {
        try { await loadProjects(); }
        catch (error) { setMessage(`Signed in, but cloud projects could not load: ${error.message}`); }
      }
    }).catch(error => {
      accessToken = null; user = null;
      if (!error.status || error.status >= 500)
        setMessage('Could not restore your session because the PixelVerse API is unavailable. Reload this page and try again.');
    }),
  ]).then(() => { render(); resolveAccountReady(); });

  if (pendingTransfer) {
    mode = 'transfer'; openAccount();
    const code = decodeURIComponent(location.hash.slice('#google-transfer='.length));
    history.replaceState(null, '', location.pathname + location.search);
    run(async () => {
      const data = await request('/auth/redeem-google-transfer', { method: 'POST', body: JSON.stringify({ code }) });
      accessToken = data.accessToken; user = data.user; selectedId = null;
      if (!galleryOnly) await loadProjects();
      setMessage(`Welcome, ${user.displayName}.`);
    });
  } else if (pendingLink) {
    history.replaceState(null, '', location.pathname + location.search);
    openAccount();
    run(async () => {
      await refresh();
      if (!galleryOnly) await loadProjects();
      setMessage('Google account linked.');
    });
  } else if (location.hash.startsWith('#verify=')) {
    mode = 'verify'; openAccount();
    const token = decodeURIComponent(location.hash.slice('#verify='.length));
    run(async () => {
      const result = await request('/auth/verify', { method: 'POST', body: JSON.stringify({ token }) });
      history.replaceState(null, '', location.pathname + location.search);
      mode = 'login'; setMessage(result.message);
    });
  } else if (location.hash.startsWith('#reset=')) {
    mode = 'reset'; openAccount();
  }
    });
  };
  shellRoot.render(React.createElement(ModalShell, {
    section: 'ACCOUNT', label: 'PixelVerse account', closeLabel: 'Close account', onClose: closeAccount,
    onReady: ready,
  }));
}
