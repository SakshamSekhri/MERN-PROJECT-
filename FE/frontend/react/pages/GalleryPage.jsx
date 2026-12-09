import React, { useCallback, useEffect, useRef, useState } from 'react';
import { initAccount, openAccount, currentAccount, accountReady, accountRequest } from '../../js/views/accountModal.js';
import { apiBase } from '../../js/core/apiBase.js';
import { finalFeaturesEnabled } from '../../js/core/evaluationGate.js';
import { createOnboarding } from '../../js/views/onboarding.js';
import { galleryTours } from '../../js/views/tourContent.js';
import GalleryDetail from '../GalleryDetail.jsx';
import { Activity, Avatar, Profile } from '../GallerySocial.jsx';

const params = new URLSearchParams(location.search);
const page = Math.max(1, parseInt(params.get('page'), 10) || 1);
const sort = ['trending', 'following', 'saved'].includes(params.get('sort')) ? params.get('sort') : 'recent';
const artworkQuery = (params.get('q') || '').slice(0, 60);
const artworkTag = (params.get('tag') || '').slice(0, 24);
const detail = params.get('art'), artist = params.get('artist'), people = params.get('people');
const profileTab = finalFeaturesEnabled && params.get('tab') === 'collaborations' ? 'collaborations' : 'created';
const navigate = next => location.assign(`gallery.html${next ? `?${next}` : ''}`);
const feedParams = nextPage => { const next = new URLSearchParams({ sort, page: String(nextPage) }); if (artworkQuery && !['following', 'saved'].includes(sort)) next.set('q', artworkQuery); if (artworkTag && !['following', 'saved'].includes(sort)) next.set('tag', artworkTag); return next.toString(); };

async function publicGet(path) { const response = await fetch(`${apiBase}${path}`); const data = await response.json().catch(() => ({})); if (!response.ok) throw new Error(data.error || 'Could not load gallery'); return data; }
function Card({ art }) {
  return <article className="gallery-card"><a className="gallery-card__open" href={`gallery.html?art=${encodeURIComponent(art.id)}`}><img className="gallery-card__art" src={art.thumbnail} alt={`${art.title} pixel art`} /></a><div className="gallery-card__body">{art.example && <span className="gallery-card__example">PIXELVERSE EXAMPLE</span>}{art.frames > 1 && <span className="gallery-card__frames">{art.frames} FRAMES</span>}<a className="gallery-card__title" href={`gallery.html?art=${encodeURIComponent(art.id)}`}>{art.title}</a><a className="gallery-card__author" href={`gallery.html?artist=${encodeURIComponent(art.author.id)}`}>by {art.author.displayName}</a><span>♥ {art.likes} · 👎 {art.dislikes} · {art.commentCount} comments</span>{art.tags?.length > 0 && <span className="gallery-card__tags">{art.tags.slice(0, 3).map(tag => `#${tag}`).join('  ')}</span>}</div></article>;
}
function SearchPeople({ value = '' }) {
  return <form className="gallery-search" onSubmit={event => { event.preventDefault(); const query = new FormData(event.currentTarget).get('people').trim().replace(/^@/, ''); if (query.length >= 2) navigate(`people=${encodeURIComponent(query)}`); }}><input type="search" name="people" placeholder="Search artists by name or @username" aria-label="Search artists" maxLength="40" minLength="2" required defaultValue={value} /><button className="btn btn--cyan">Search</button></form>;
}
function SearchArt() {
  return <form className="gallery-search gallery-discovery" onSubmit={event => { event.preventDefault(); const form = new FormData(event.currentTarget), next = new URLSearchParams(); const q = form.get('q').trim(), tag = form.get('tag').trim().replace(/^#/, '').toLowerCase(); if (q) next.set('q', q); if (tag) next.set('tag', tag); navigate(next.toString()); }}><input type="search" name="q" maxLength="60" placeholder="Search artwork by title, description, or tag" aria-label="Search artwork" defaultValue={artworkQuery} /><input type="text" name="tag" maxLength="24" placeholder="Tag (optional)" aria-label="Filter by tag" defaultValue={artworkTag} /><button className="btn btn--sun">Find art</button></form>;
}
function Paging({ hasMore }) {
  const next = newPage => artist ? `artist=${encodeURIComponent(artist)}&tab=${profileTab}&page=${newPage}` : feedParams(newPage);
  return <div className="gallery-pagination">{page > 1 && <button className="btn btn--ghost" onClick={() => navigate(next(page - 1))}>← Previous</button>}<span className="gallery-meta">Page {page}</span>{hasMore && <button className="btn btn--ghost" onClick={() => navigate(next(page + 1))}>Next →</button>}</div>;
}
function People({ users }) {
  return <><div className="gallery-toolbar"><button className="btn btn--ghost" onClick={() => navigate('')}>← Gallery</button><h2 className="gallery-section-title">Find artists</h2>{currentAccount() && <button className="btn btn--ghost" onClick={() => navigate(`artist=${currentAccount().id}`)}>My profile</button>}</div><SearchPeople value={(people || '').trim().replace(/^@/, '')} />{!users.length ? <p className="gallery-empty">No artists found. Try a different name or username.</p> : <div className="gallery-people">{users.map(person => <article className="gallery-person gallery-panel" key={person.id}><Avatar name={person.displayName} thumbnail={person.avatarThumbnail} /><div><strong>{person.displayName}</strong><span className="gallery-profile__handle">@{person.username}</span>{person.bio && <p className="gallery-meta">{person.bio}</p>}</div><button className="btn btn--sun" onClick={() => navigate(`artist=${encodeURIComponent(person.id)}`)}>View profile</button></article>)}</div>}</>;
}
function Feed({ data, reload, note, askAccount, moderation }) {
  const signedIn = Boolean(currentAccount());
  return <>{artist ? <><div className="gallery-toolbar"><button className="btn btn--ghost" onClick={() => navigate('')}>← All artwork</button></div><SearchPeople /><Profile profile={data.user} reload={reload} note={note} askAccount={askAccount} /><div className="gallery-toolbar"><button className={`btn ${profileTab === 'created' ? 'btn--sun' : 'btn--ghost'}`} onClick={() => navigate(`artist=${encodeURIComponent(artist)}&tab=created`)}>Created {data.user.created}</button>{finalFeaturesEnabled && <button className={`btn ${profileTab === 'collaborations' ? 'btn--sun' : 'btn--ghost'}`} onClick={() => navigate(`artist=${encodeURIComponent(artist)}&tab=collaborations`)}>Collaborations {data.user.collaborations}</button>}</div></> : <><div className="gallery-toolbar"><h2 className="gallery-section-title">Explore artwork</h2>{[['recent', 'Recent'], ['trending', 'Trending'], ['following', 'Following'], ['saved', 'Saved art']].map(([value, title]) => <button key={value} className={`btn ${sort === value ? 'btn--sun' : 'btn--ghost'}`} onClick={() => { if (value === 'saved' && !askAccount()) return; navigate(`sort=${value}`); }}>{title}</button>)}{signedIn && <button className="btn btn--ghost" onClick={() => navigate(`artist=${currentAccount().id}`)}>My profile</button>}</div><SearchArt /><SearchPeople /></>}
    {!artist && ['following', 'saved'].includes(sort) && !signedIn ? <><p className="gallery-empty">{sort === 'saved' ? 'Sign in to save artwork and find it here later.' : 'Sign in to follow artists and see their new work here.'}</p><button className="btn btn--sun" onClick={openAccount}>Sign in</button></> : <>{!data.artworks.length ? <p className="gallery-empty">{artist ? profileTab === 'collaborations' ? 'No public collaborations yet.' : 'No public artwork here yet.' : sort === 'following' ? 'Follow artists to fill this feed with their public artwork.' : sort === 'saved' ? 'Save artwork you love to find it here later.' : artworkQuery || artworkTag ? 'No artwork matches that search. Try another word or tag.' : 'No artwork here yet. Open the canvas and publish a finished piece.'}</p> : <div className="gallery-grid">{data.artworks.map(art => <Card art={art} key={art.id} />)}</div>}<Paging hasMore={data.hasMore} />{currentAccount()?.moderator && <button className="btn btn--ghost" onClick={moderation}>Moderation queue</button>}</>}</>;
}
function Moderation({ reports, reload, note }) {
  async function action(report, command) {
    try { await accountRequest(`/gallery/moderation/reports/${report.id}`, { method: 'POST', body: JSON.stringify({ action: command }) }); await reload(); note(`Report ${command} complete.`); }
    catch (error) { note(error.message); }
  }
  return <><button className="btn btn--ghost" onClick={() => navigate('')}>← Gallery</button><h2 className="gallery-section-title">Moderation queue</h2>{!reports.length && <p className="gallery-empty">No open reports.</p>}{reports.map(report => <article className="gallery-panel" key={report.id}><p>{report.reason} · {report.commentId ? 'comment' : 'artwork'} · {new Date(report.createdAt).toLocaleString()}</p><p>{report.artworkTitle}</p>{report.commentText && <p className="gallery-meta">{report.commentText}</p>}<button className="btn btn--ghost" onClick={() => navigate(`art=${report.artworkId}`)}>View artwork</button>{['hide', 'restore', 'dismiss'].map(command => <button key={command} className={`btn ${command === 'hide' ? 'btn--danger' : 'btn--ghost'}`} onClick={() => action(report, command)}>{command}</button>)}</article>)}</>;
}

export default function GalleryPage() {
  const [data, setData] = useState(null), [error, setError] = useState(''), [notice, setNotice] = useState(''), [accountVersion, setAccountVersion] = useState(0);
  const [activity, setActivity] = useState(false), [unread, setUnread] = useState(0), [moderating, setModerating] = useState(false);
  const guideRef = useRef(null);
  const askAccount = () => { if (currentAccount()) return true; openAccount(); setNotice('Sign in to join the conversation.'); return false; };
  const refreshActivity = useCallback(async () => { if (!currentAccount()) { setUnread(0); return; } try { const result = await accountRequest('/notifications?page=1'); setUnread(result.unread || 0); } catch { setUnread(0); } }, []);
  const reload = useCallback(async () => {
    setError('');
    try { setData(moderating ? await accountRequest('/gallery/moderation/reports') : detail ? await accountRequest(`/gallery/${encodeURIComponent(detail)}`) : people ? await publicGet(`/gallery/users/search?q=${encodeURIComponent((people || '').trim().replace(/^@/, ''))}`) : artist ? await publicGet(`/gallery/users/${encodeURIComponent(artist)}?tab=${profileTab}&page=${page}`) : sort === 'following' ? currentAccount() ? await accountRequest(`/gallery/following?page=${page}`) : { artworks: [], hasMore: false } : sort === 'saved' ? currentAccount() ? await accountRequest(`/gallery/saved?page=${page}`) : { artworks: [], hasMore: false } : await publicGet(`/gallery?${feedParams(page)}`)); }
    catch (cause) { setError(cause.message); }
  }, [moderating]);
  const reloadRef = useRef(reload);
  reloadRef.current = reload;
  useEffect(() => {
    initAccount({ galleryOnly: true, saveLocal: () => {}, beforeSignOut: async () => {} });
    let active = true;
    const changed = () => { setAccountVersion(value => value + 1); void reloadRef.current(); void refreshActivity(); };
    const focused = () => { void refreshActivity(); };
    window.addEventListener('pixelverse:account', changed); window.addEventListener('focus', focused);
    const visible = () => { if (!document.hidden) void refreshActivity(); };
    document.addEventListener('visibilitychange', visible);
    const interval = setInterval(() => { if (!document.hidden && currentAccount()) void refreshActivity(); }, 60_000);
    accountReady.then(() => { if (active) { void reloadRef.current(); void refreshActivity(); if (params.get('activity') === '1') setActivity(true); } });
    return () => { active = false; window.removeEventListener('pixelverse:account', changed); window.removeEventListener('focus', focused); document.removeEventListener('visibilitychange', visible); clearInterval(interval); };
  }, [refreshActivity]);
  useEffect(() => { if (moderating) void reload(); }, [moderating, reload]);
  useEffect(() => { if (!data || guideRef.current) return; guideRef.current = createOnboarding(galleryTours); const frame = requestAnimationFrame(() => guideRef.current?.maybeStart(detail ? 'gallery-artwork' : 'gallery')); return () => cancelAnimationFrame(frame); }, [Boolean(data)]);
  useEffect(() => () => guideRef.current?.destroy(), []);
  function showModeration() { setModerating(true); setData(null); }
  return <><header className="topbar gallery-topbar"><a href="index.html" className="topbar__back" title="Back to home">←</a><a href="index.html" className="topbar__brand">PIXEL<span className="logo__accent">VERSE</span></a><span className="topbar__crumb">/ GALLERY</span><div className="topbar__spacer" /><a className="btn btn--sun" href="blank.html">Create art</a><a className="btn btn--ghost" href="town-square.html">Town Square</a><a className="btn btn--cyan" href="challenges.html">Challenges</a>{Boolean(currentAccount()) && <button className="btn btn--ghost" type="button" key="activity" id="gallery-activity-button" aria-label={finalFeaturesEnabled && unread ? `Activity, ${unread} unread notifications` : 'Activity'} onClick={() => setActivity(true)}>{finalFeaturesEnabled && unread ? `Activity ${unread}` : 'Activity'}</button>}<button className="btn btn--ghost" type="button" key="account" onClick={openAccount}>Account</button></header>
    <main className="gallery-main"><div className="gallery-hero"><p className="gallery-kicker">THE COMMUNITY WALL</p><h1>PixelVerse Gallery</h1><p data-eval2-text="Finished pixels and shared stories from artists across PixelVerse.">{finalFeaturesEnabled ? 'Finished pixels, shared stories, and art built together.' : 'Finished pixels and shared stories from artists across PixelVerse.'}</p></div><p id="gallery-status" role="status" className="gallery-status" hidden={!notice && !error}>{notice || error}</p><div id="gallery-view">{error ? <p className="gallery-empty">Could not load this artwork.</p> : !data ? <p className="gallery-empty">Loading gallery…</p> : moderating ? <Moderation reports={data.reports} reload={reload} note={setNotice} /> : detail ? <GalleryDetail art={data.artwork} reload={reload} note={setNotice} askAccount={askAccount} key={accountVersion} /> : people ? <People users={data.users} /> : <Feed data={data} reload={reload} note={setNotice} askAccount={askAccount} moderation={showModeration} key={accountVersion} />}</div></main>
    {activity && <Activity onClose={() => setActivity(false)} refresh={refreshActivity} note={setNotice} />}
  </>;
}
