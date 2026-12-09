import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';

const MAX_PREVIEW_PIXELS = 16_000_000;

function makeCanvas(width, height) {
  if (!width || !height) throw new Error('No image was available to sample');
  const scale = Math.min(1, Math.sqrt(MAX_PREVIEW_PIXELS / (width * height)));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('Canvas colour sampling is unavailable');
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  return { canvas, context };
}

async function captureFrame(stream) {
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.srcObject = stream;
  try {
    await video.play();
    await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Screen capture timed out')), 5000);
      const ready = () => { clearTimeout(timeout); resolve(); };
      if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(ready);
      else if (video.readyState >= 2) ready();
      else video.addEventListener('loadeddata', ready, { once: true });
    });
    const { canvas, context } = makeCanvas(video.videoWidth, video.videoHeight);
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    return canvas;
  } finally {
    video.pause();
    video.srcObject = null;
    stream.getTracks().forEach(track => track.stop());
  }
}

async function loadScreenshot(file) {
  if (!file.type.startsWith('image/')) throw new Error('Choose a screenshot image');
  if (file.size > 25 * 1024 * 1024) throw new Error('Choose an image smaller than 25 MB');
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = () => reject(new Error('Could not open that screenshot'));
      image.src = url;
    });
    const { canvas, context } = makeCanvas(image.naturalWidth, image.naturalHeight);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas;
  } finally { URL.revokeObjectURL(url); }
}

async function showColorPreview(canvas, trigger, status, onColor, source) {
  const { default: ScreenPickerDialog } = await import('../../react/ScreenPickerDialog.jsx');
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    root.unmount();
    host.remove();
    trigger.focus();
  };
  flushSync(() => root.render(React.createElement(ScreenPickerDialog, { image: canvas, source,
    onCancel: () => { status.textContent = 'Colour picking cancelled.'; close(); },
    onPick: color => {
      if (!color) { status.textContent = 'Could not read that colour. Try another image.'; close(); return; }
      onColor(color);
      status.textContent = `Picked ${color.toUpperCase()} from ${source}.`;
      close();
    },
  })));
  status.textContent = `Click a colour in the ${source}, or press Esc to cancel.`;
}

export function bindCapturePicker(button, status, onColor) {
  const canCapture = window.isSecureContext && typeof navigator.mediaDevices?.getDisplayMedia === 'function';
  button.parentElement?.classList?.add('screen-pick-fallback');
  const fileInput = button.nextElementSibling?.matches?.('[data-screen-pick-file]')
    ? button.nextElementSibling : document.createElement('input');
  if (!fileInput.isConnected) {
    fileInput.type = 'file';
    fileInput.accept = 'image/*';
    fileInput.hidden = true;
    button.after(fileInput);
  }
  const chooseFile = () => { fileInput.value = ''; fileInput.click(); };
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    try { await showColorPreview(await loadScreenshot(file), button, status, onColor, 'screenshot'); }
    catch (error) { status.textContent = error.message; }
  });
  if (!canCapture) {
    button.textContent = 'Pick from screenshot';
    button.title = 'Choose a screenshot image to sample a colour';
    button.addEventListener('click', chooseFile);
    status.textContent = 'Screen capture is unavailable here. Choose a screenshot instead.';
    return;
  }
  button.title = 'Share a screen or window, then click a colour in the preview';
  const fileButton = fileInput.nextElementSibling?.matches?.('[data-screen-pick-fallback]')
    ? fileInput.nextElementSibling : document.createElement('button');
  if (!fileButton.isConnected) {
    fileButton.type = 'button';
    fileButton.className = `${button.className} screen-pick-file`;
    fileButton.textContent = 'Use screenshot';
    fileButton.title = 'Choose a screenshot instead of sharing your screen';
    fileInput.after(fileButton);
  }
  fileButton.hidden = false;
  fileButton.addEventListener('click', chooseFile);
  button.addEventListener('click', async () => {
    let request;
    try { request = navigator.mediaDevices.getDisplayMedia({ video: true, audio: false }); }
    catch { status.textContent = 'Could not start screen capture. Use a screenshot instead.'; return; }
    button.disabled = true;
    status.textContent = 'Choose a screen, window, or tab to share. PixelVerse will capture one frame and stop sharing.';
    try { await showColorPreview(await captureFrame(await request), button, status, onColor, 'screen preview'); }
    catch (error) {
      status.textContent = ['NotAllowedError', 'AbortError'].includes(error?.name)
        ? 'Screen sharing cancelled. You can use a screenshot instead.'
        : 'Screen capture failed. You can use a screenshot instead.';
    } finally { button.disabled = false; }
  });
}
