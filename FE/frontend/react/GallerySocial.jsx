import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { accountRequest, currentAccount, openAccount } from '../js/views/accountModal.js';
import { apiBase } from '../js/core/apiBase.js';
import { finalFeaturesEnabled } from '../js/core/evaluationGate.js';

const navigate = next => location.assign(`gallery.html${next ? `?${next}` : ''}`);
async function publicGet(path) { const response = await fetch(`${apiBase}${path}`); const data = await response.json().catch(() => ({})); if (!response.ok) throw new Error(data.error || 'Could not load gallery'); return data; }
export function Avatar({ name, thumbnail }) { return <div className="gallery-avatar" aria-hidden="true">{thumbnail ? <img src={thumbnail} alt="" /> : (name.trim()[0] || 'P').toUpperCase()}</div>; }

function Modal({ title, children, onClose, className = '' }) {
  const ref = useRef(null);
  useEffect(() => { ref.current?.showModal(); return () => { if (ref.current?.open) ref.current.close(); }; }, []);
  return createPortal(<dialog ref={ref} className={`gallery-connections ${className}`} aria-label={title} onClose={onClose}><div className="gallery-connections__header"><h2>{title}</h2><button className="btn btn--ghost" aria-label={`Close ${title.toLowerCase()}`} onClick={() => ref.current.close()}>×</button></div>{children}</dialog>, document.body);
}

export function Connections({ profile, kind, onClose, reload, note }) {
  const [users, setUsers] = useState([]), [following, setFollowing] = useState(new Set());
  const [nextPage, setNextPage] = useState(1), [hasMore, setHasMore] = useState(false), [error, setError] = useState(''), [loading, setLoading] = useState(false), [changed, setChanged] = useState(false);
  const title = kind === 'followers' ? 'Followers' : 'Following';
  async function load() {
    setLoading(true); setError('');
    try {
      const data = await publicGet(`/gallery/users/${encodeURIComponent(profile.id)}/${kind}?page=${nextPage}`);
      if (currentAccount() && data.users.length) {
        try { const state = await accountRequest(`/gallery/users/me/following-ids?ids=${data.users.map(person => person.id).join(',')}`); setFollowing(current => new Set([...current, ...state.ids])); }
        catch (cause) { note(cause.message); }
      }
      setUsers(current => nextPage === 1 ? data.users : [...current, ...data.users]); setHasMore(data.hasMore); setNextPage(nextPage + 1);
    } catch (cause) { setError(cause.message); } finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []);
  async function toggle(person) {
    if (!currentAccount()) { onClose(); openAccount(); return; }
    try { const result = await accountRequest(`/gallery/users/${person.id}/follow`, { method: following.has(person.id) ? 'DELETE' : 'PUT' }); setFollowing(current => { const next = new Set(current); result.following ? next.add(person.id) : next.delete(person.id); return next; }); setChanged(true); }
    catch (cause) { setError(cause.message); }
  }
  function close() { if (changed) void reload(); onClose(); }
  return <Modal title={title} onClose={close}><div className="gallery-connections__list" aria-live="polite">{!users.length && <p className="gallery-empty">{loading ? `Loading ${title.toLowerCase()}…` : `No ${title.toLowerCase()} yet.`}</p>}{users.map(person => <article className="gallery-person gallery-connections__person" key={person.id}><Avatar name={person.displayName} thumbnail={person.avatarThumbnail} /><div><strong>{person.displayName}</strong><span className="gallery-profile__handle">@{person.username}</span>{person.bio && <p className="gallery-meta">{person.bio}</p>}</div><div className="gallery-connections__actions"><button className="btn btn--ghost" onClick={() => navigate(`artist=${encodeURIComponent(person.id)}`)}>View profile</button>{person.id !== currentAccount()?.id && <button className={`btn ${following.has(person.id) ? 'btn--ghost' : 'btn--sun'}`} onClick={() => toggle(person)}>{following.has(person.id) ? 'Following ✓' : 'Follow'}</button>}</div></article>)}</div><div className="gallery-connections__footer">{error && <p className="gallery-status">{error}</p>}{hasMore && <button className="btn btn--ghost" disabled={loading} onClick={load}>Load more</button>}{error && <button className="btn btn--ghost" onClick={load}>Try again</button>}</div></Modal>;
}

function activityText(item) {
  const actor = item.actor?.displayName || 'An artist';
  if (item.type === 'follow') return `${actor} followed you`;
  if (item.type === 'like') return `${actor} liked your artwork`;
  if (item.type === 'comment') return `${actor} commented on your artwork`;
  if (item.type === 'town-join-request') return `${actor} asked to join your Town Square project`;
  if (item.type === 'town-join-accepted') return `${actor} accepted your request to join`;
  if (item.type === 'town-join-declined') return `${actor} declined your request to join`;
  return `Your art ranked #${item.rank} in ${item.challengeTitle}`;
}
function destination(item) {
  if (item.type === 'follow') return `artist=${encodeURIComponent(item.actor.id)}`;
  if (item.type === 'challenge-result') return `../challenges.html?challenge=${encodeURIComponent(item.challengeId)}`;
  if (item.type === 'town-join-accepted' || item.type === 'town-join-declined') return '../town-square.html?filter=requests';
  if (item.townPostId) return `../town-square.html?post=${encodeURIComponent(item.townPostId)}`;
  return `art=${encodeURIComponent(item.artworkId)}`;
}
export function Activity({ onClose, refresh, note }) {
  const [items, setItems] = useState([]), [nextPage, setNextPage] = useState(1), [hasMore, setHasMore] = useState(false), [unread, setUnread] = useState(0), [error, setError] = useState(''), [loading, setLoading] = useState(false);
  async function load() {
    setLoading(true); setError('');
    try { const data = await accountRequest(`/notifications?page=${nextPage}`); const visible = finalFeaturesEnabled ? data.notifications : data.notifications.filter(item => ['follow', 'like', 'comment'].includes(item.type)); setItems(current => nextPage === 1 ? visible : [...current, ...visible]); setHasMore(data.hasMore); setUnread(data.unread); setNextPage(nextPage + 1); }
    catch (cause) { setError(cause.message); } finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []);
  async function markAll() { try { await accountRequest('/notifications/read-all', { method: 'POST' }); setUnread(0); setItems(current => current.map(item => ({ ...item, readAt: new Date().toISOString() }))); void refresh(); } catch (cause) { setError(cause.message); } }
  async function open(item) { try { await accountRequest(`/notifications/${item.id}/read`, { method: 'PATCH' }); } catch (cause) { note(cause.message); } const next = destination(item); next.startsWith('../') ? location.assign(next.slice(3)) : navigate(next); }
  return <Modal title="Activity" onClose={() => { void refresh(); onClose(); }} className="gallery-activity"><div className="gallery-connections__list" aria-live="polite">{!items.length && <p className="gallery-empty">{loading ? 'Loading activity…' : 'No activity yet. New follows, likes, and comments will appear here.'}</p>}{items.map(item => <article className={`gallery-activity__row${item.readAt ? '' : ' gallery-activity__row--unread'}`} key={item.id}><button className="btn gallery-activity__open" onClick={() => open(item)}>{activityText(item)}</button><small className="gallery-meta">{new Date(item.createdAt).toLocaleString()}</small></article>)}</div><div className="gallery-connections__footer gallery-activity__footer">{error && <p className="gallery-status">{error}</p>}{unread > 0 && <button className="btn btn--ghost" onClick={markAll}>Mark all read</button>}{hasMore && <button className="btn btn--ghost" disabled={loading} onClick={load}>Load more</button>}{error && <button className="btn btn--ghost" onClick={load}>Try again</button>}</div></Modal>;
}

export function Profile({ profile, reload, note, askAccount }) {
  const mine = currentAccount()?.id === profile.id;
  const [connections, setConnections] = useState(null), [editing, setEditing] = useState(false), [followed, setFollowed] = useState(false), [followers, setFollowers] = useState(profile.followers), [choices, setChoices] = useState(null), [busy, setBusy] = useState(false);
  const [username, setUsername] = useState(profile.username), [bio, setBio] = useState(profile.bio || ''), [avatarArtworkId, setAvatarArtworkId] = useState(profile.avatarArtworkId || ''), [featuredArtworkId, setFeaturedArtworkId] = useState(profile.featuredArtworkId || '');
  useEffect(() => { if (!mine && currentAccount()) accountRequest(`/gallery/users/${profile.id}/follow`).then(result => setFollowed(result.following), cause => note(cause.message)); }, [profile.id]);
  async function toggleFollow() {
    if (!askAccount()) return; setBusy(true);
    try { const result = await accountRequest(`/gallery/users/${profile.id}/follow`, { method: followed ? 'DELETE' : 'PUT' }); setFollowed(result.following); setFollowers(result.followers); }
    catch (cause) { note(cause.message); } finally { setBusy(false); }
  }
  async function edit() {
    setEditing(!editing);
    if (choices || editing) return;
    try { const result = await accountRequest('/gallery/users/me/artwork-choices'); setChoices(result.artworks); }
    catch (cause) { note(cause.message); }
  }
  async function save(event) {
    event.preventDefault(); setBusy(true);
    try { await accountRequest('/gallery/users/me', { method: 'PATCH', body: JSON.stringify({ username, bio, avatarArtworkId: avatarArtworkId || null, featuredArtworkId: featuredArtworkId || null }) }); note('Profile updated.'); await reload(); setEditing(false); }
    catch (cause) { note(cause.message); } finally { setBusy(false); }
  }
  const preview = id => { const art = choices?.find(item => item.id === id); return art && <span className="gallery-profile-edit__preview"><img src={art.thumbnail} alt="" /><span>{art.title}</span></span>; };
  return <><section className="gallery-panel gallery-profile">{profile.featuredArtwork && <a className="gallery-profile__featured" href={`gallery.html?art=${encodeURIComponent(profile.featuredArtwork.id)}`}><img src={profile.featuredArtwork.thumbnail} alt={`Featured pixel art: ${profile.featuredArtwork.title}`} /><span>FEATURED ART · {profile.featuredArtwork.title}</span></a>}
    <div className="gallery-profile__identity"><Avatar name={profile.displayName} thumbnail={profile.avatarThumbnail} /><div><h2>{profile.displayName}</h2><span className="gallery-profile__handle">@{profile.username}</span></div></div>
    <p className="gallery-profile__bio">{profile.bio || (mine ? 'Add a bio to tell other artists about yourself.' : 'PixelVerse artist')}</p>
    <div className="gallery-profile__stats"><button className="btn gallery-profile__stat" onClick={() => setConnections('followers')}><strong>{followers}</strong> {followers === 1 ? 'follower' : 'followers'}</button><button className="btn gallery-profile__stat" onClick={() => setConnections('following')}><strong>{profile.following}</strong> following</button><span>{profile.created} artworks</span>{finalFeaturesEnabled && <span>{profile.collaborations} collaborations</span>}</div>
    <div className="gallery-actions">{mine ? <button className="btn btn--ghost" onClick={edit}>Edit profile</button> : <button className={`btn ${followed ? 'btn--ghost' : 'btn--sun'}`} disabled={busy} onClick={toggleFollow}>{followed ? 'Following ✓' : 'Follow artist'}</button>}</div>
    {mine && editing && <form className="gallery-profile-edit" onSubmit={save}><label className="gallery-field">Username<input name="username" maxLength="24" minLength="3" pattern="[A-Za-z0-9_]{3,24}" required value={username} onChange={event => setUsername(event.target.value)} /></label><label className="gallery-field">Bio<textarea name="bio" maxLength="280" rows="3" placeholder="Tell people about your pixel art" value={bio} onChange={event => setBio(event.target.value)} /></label>
      <label className="gallery-field">Pixel avatar<select disabled={!choices} value={avatarArtworkId} onChange={event => setAvatarArtworkId(event.target.value)}><option value="">Use initial</option>{choices?.map(art => <option key={art.id} value={art.id}>{art.title}</option>)}</select>{preview(avatarArtworkId)}</label>
      <label className="gallery-field">Featured artwork<select disabled={!choices} value={featuredArtworkId} onChange={event => setFeaturedArtworkId(event.target.value)}><option value="">None</option>{choices?.map(art => <option key={art.id} value={art.id}>{art.title}</option>)}</select>{preview(featuredArtworkId)}</label>
      <p className="gallery-meta">Choose from your public artwork. Publish a piece first if this list is empty.</p><button className="btn btn--sun" disabled={!choices || busy}>Save profile</button></form>}
    <p className="gallery-meta">Joined {new Date(profile.joinedAt).toLocaleDateString()}</p>
  </section>{connections && <Connections profile={profile} kind={connections} onClose={() => setConnections(null)} reload={reload} note={note} />}</>;
}
