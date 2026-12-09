import { apiBase } from '../core/apiBase.js';

// WebSocket messages are transient drawing previews and wake-up signals.
// Ordered room history remains authoritative and is still polled as a fallback.
export function connectRoomLive(roomId, callbacks) {
  let socket;
  let ready = false;
  let stopped = false;
  let retryTimer;
  let retryDelay = 500;
  let source = null;

  function connect() {
    if (stopped) return;
    const url = new URL(`${apiBase}/auth/live`, location.href);
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
    socket = new WebSocket(url);
    socket.addEventListener('open', () => socket.send(JSON.stringify({ type: 'join', roomId })));
    socket.addEventListener('message', event => {
      let message;
      try { message = JSON.parse(event.data); } catch { return; }
      if (message.type === 'ready') {
        ready = true;
        source = message.source;
        retryDelay = 500;
        callbacks.onReady?.();
      } else if (message.source !== source && message.type === 'preview') callbacks.onPreview?.(message);
      else if (message.type === 'sync') callbacks.onSync?.(message);
      else if (message.type === 'dismiss') callbacks.onDismiss?.();
    });
    socket.addEventListener('close', () => {
      ready = false;
      callbacks.onDisconnect?.();
      if (!stopped) {
        retryTimer = setTimeout(connect, retryDelay);
        retryDelay = Math.min(retryDelay * 2, 10_000);
      }
    });
    socket.addEventListener('error', () => socket.close());
  }

  connect();
  return {
    isReady: () => ready,
    preview: (frameId, strokeId, clearEpoch, cells) => {
      if (ready && cells.length) socket.send(JSON.stringify({ type: 'preview', frameId, strokeId, clearEpoch, cells }));
    },
    close: () => {
      stopped = true;
      ready = false;
      clearTimeout(retryTimer);
      socket?.close();
    },
  };
}
