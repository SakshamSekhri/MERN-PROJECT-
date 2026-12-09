const INVITE_CODE = /^[a-zA-Z0-9_-]{8,100}$/;
const PENDING_KEY = 'pv_pending_room_invite_link';
const PENDING_MS = 30 * 60 * 1000;

export function roomInviteUrl(code, currentUrl = location.href) {
  if (!INVITE_CODE.test(code)) throw new Error('Create an invitation before sharing it.');
  const base = import.meta.env?.VITE_PUBLIC_APP_URL || currentUrl;
  const url = new URL('blank.html', base);
  url.search = '';
  url.hash = new URLSearchParams({ invite: code }).toString();
  return url.href;
}

export function inviteCodeFromHash(hash = location.hash) {
  const code = new URLSearchParams(hash.replace(/^#/, '')).get('invite');
  return code && INVITE_CODE.test(code) ? code : null;
}

export function pendingRoomInvite() {
  const fromLink = inviteCodeFromHash();
  if (fromLink) {
    sessionStorage.setItem(PENDING_KEY, JSON.stringify({ code: fromLink, at: Date.now() }));
    return fromLink;
  }
  try {
    const saved = JSON.parse(sessionStorage.getItem(PENDING_KEY) || 'null');
    if (INVITE_CODE.test(saved?.code) && Date.now() - saved.at < PENDING_MS) return saved.code;
  } catch { /* Ignore an invalid browser session entry. */ }
  sessionStorage.removeItem(PENDING_KEY);
  return null;
}

export function clearRoomInvite(code) {
  try {
    const saved = JSON.parse(sessionStorage.getItem(PENDING_KEY) || 'null');
    if (saved?.code === code) sessionStorage.removeItem(PENDING_KEY);
  } catch { sessionStorage.removeItem(PENDING_KEY); }
  if (inviteCodeFromHash() === code) history.replaceState(null, '', location.pathname + location.search);
}

export function roomInviteMessage(title, role, code, url = '', maxUses = 1) {
  const link = url ? `\n\n${url}` : '';
  return `Join my PixelVerse Room “${title}” as ${role === 'viewer' ? 'a viewer' : 'an editor'}.${link}\n\nInvitation code: ${code}\nThis invitation admits ${maxUses === 1 ? 'one person' : `up to ${maxUses} people`} and expires in 7 days.`;
}
