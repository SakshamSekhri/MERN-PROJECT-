import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { accountReady, currentAccount, openAccount } from './accountModal.js';
import PublishDialog from '../../react/PublishDialog.jsx';

let host;
let root;

function close() {
  if (!root) return;
  root.unmount();
  root = null;
  host.remove();
  host = null;
  document.body.classList.remove('is-modal-open');
}

export async function openPublish(source) {
  await accountReady;
  if (!currentAccount()) { openAccount(); return; }
  close();
  host = document.createElement('div');
  document.body.append(host);
  document.body.classList.add('is-modal-open');
  root = createRoot(host);
  flushSync(() => root.render(React.createElement(PublishDialog, { source, onClose: close })));
}
