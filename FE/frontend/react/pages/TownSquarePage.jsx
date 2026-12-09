import React, { useCallback, useEffect, useRef, useState } from 'react';
import { initAccount, openAccount, currentAccount, accountReady, accountRequest } from '../../js/views/accountModal.js';
import { apiBase } from '../../js/core/apiBase.js';
import { createOnboarding } from '../../js/views/onboarding.js';
import { townTours } from '../../js/views/tourContent.js';

const params = new URLSearchParams(location.search);
const postId = params.get('post');
const filter = ['following', 'collaboration', 'requests'].includes(params.get('filter')) ? params.get('filter') : 'all';
const page = Math.max(1, Math.min(100, parseInt(params.get('page'), 10) || 1));
const postHref = id => `town-square.html?post=${encodeURIComponent(id)}`;
const artistHref = person => `gallery.html?artist=${encodeURIComponent(person.id)}`;
const label = status => ({ pending: 'Waiting for host', accepted: 'Accepted', declined: 'Declined', withdrawn: 'Withdrawn' })[status] || status;

async function publicGet(path) {
  const response = await fetch(`${apiBase}${path}`);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Could not load Town Square');
  return data;
}

function PostCard({ post, full = false }) {
  return <article className="gallery-panel town-card">
    <div className="town-card__top"><span className={`town-card__tag${post.kind === 'collaboration' ? ' town-card__tag--collaboration' : ''}`}>{post.kind === 'collaboration' ? 'Looking for collaborators' : 'Discussion'}</span>{post.status === 'closed' && <span className="town-card__tag town-card__tag--closed">Closed</span>}</div>
    <h3>{full ? post.title : <a href={postHref(post.id)}>{post.title}</a>}</h3>
    <p className="town-card__body">{full || post.body.length <= 260 ? post.body : `${post.body.slice(0, 260).trimEnd()}…`}</p>
    <div className="town-card__foot"><a className="town-author" href={artistHref(post.author)}>{post.author.displayName}</a><time dateTime={post.createdAt}>{new Date(post.createdAt).toLocaleString()}</time><span>{post.replyCount} {post.replyCount === 1 ? 'reply' : 'replies'}</span>{!full && <a className="town-author" href={postHref(post.id)}>Read conversation →</a>}</div>
  </article>;
}

function OpenRoomButton({ request, note }) {
  const [busy, setBusy] = useState(false);
  async function open() {
    setBusy(true);
    try { const data = await accountRequest(`/town-square/posts/${request.postId}/requests/${request.id}/enter`, { method: 'POST' }); location.assign(`blank.html?room=${encodeURIComponent(data.room.id)}`); }
    catch (error) { note(error.message); setBusy(false); }
  }
  return <button className="btn btn--cyan" disabled={busy} onClick={open}>Open Room</button>;
}

function MyRequest({ request, note }) {
  return <article className="gallery-panel town-card"><span className="town-card__tag">{label(request.status)}</span><h3>{request.postTitle ? <a href={postHref(request.postId)}>{request.postTitle}</a> : 'Post removed'}</h3>
    {request.message && <p className="town-card__body">{request.message}</p>}
    {request.status === 'accepted' && (request.room?.available ? <><p className="town-form-hint">Room: {request.room.title || 'Shared artwork'}</p><OpenRoomButton request={request} note={note} /></> : <p className="town-form-hint">This Room is no longer available.</p>)}
    <div className="town-card__foot">Updated {new Date(request.updatedAt).toLocaleString()}</div>
  </article>;
}

function HostRequest({ request, rooms, post, reload, note }) {
  const [roomId, setRoomId] = useState(rooms[0]?.id || '');
  async function update(status) {
    try { await accountRequest(`/town-square/posts/${post.id}/requests/${request.id}`, { method: 'PATCH', body: JSON.stringify({ status, ...(status === 'accepted' ? { roomId } : {}) }) }); await reload(); note(status === 'accepted' ? 'Artist accepted. Their private Room access is ready.' : 'Join request declined.'); }
    catch (error) { note(error.message); }
  }
  return <div className="town-join__row"><div className="town-join__head"><a className="town-author" href={artistHref(request.applicant)}>{request.applicant.displayName}</a><span className="town-card__tag">{label(request.status)}</span></div>
    {request.message && <p className="town-card__body">{request.message}</p>}{request.status === 'accepted' && request.room && <p className="town-form-hint">Room: {request.room.title || 'Shared artwork'}</p>}
    {request.status === 'pending' && post.status === 'open' && <div className="town-join__controls">{rooms.length > 0 && <><select aria-label={`Room for ${request.applicant.displayName}`} value={roomId} onChange={event => setRoomId(event.target.value)}>{rooms.map(room => <option key={room.id} value={room.id}>{room.title}</option>)}</select><button className="btn btn--lime" onClick={() => update('accepted')}>Accept</button></>}<button className="btn btn--danger" onClick={() => update('declined')}>Decline</button></div>}
  </div>;
}

function JoinPanel({ post, reload, note, signIn, accountVersion }) {
  const me = currentAccount();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  useEffect(() => {
    if (!me || post.kind !== 'collaboration') return;
    let active = true;
    const load = me.id === post.author.id
      ? Promise.all([accountRequest(`/town-square/posts/${post.id}/requests`), accountRequest('/canvases')]).then(([applications, rooms]) => ({ requests: applications.requests, rooms: rooms.rooms.filter(room => room.role === 'owner') }))
      : accountRequest(`/town-square/posts/${post.id}/request`);
    load.then(value => { if (active) setData(value); }, cause => { if (active) setError(cause.message); });
    return () => { active = false; };
  }, [post, accountVersion]);
  if (post.kind !== 'collaboration') return null;
  async function withdraw(request) {
    try { await accountRequest(`/town-square/posts/${post.id}/requests/${request.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'withdrawn' }) }); await reload(); note('Request withdrawn.'); }
    catch (cause) { note(cause.message); }
  }
  async function requestToJoin(event) {
    event.preventDefault();
    try { await accountRequest(`/town-square/posts/${post.id}/requests`, { method: 'POST', body: JSON.stringify({ message }) }); await reload(); note('Request sent to the host.'); }
    catch (cause) { note(cause.message); }
  }
  return <section className="gallery-panel town-join"><h2>JOIN THIS PROJECT</h2>
    {!me ? <><p className="town-form-hint">Sign in to request a place on this project.</p><button className="btn btn--cyan" onClick={signIn}>Sign in to request</button></> : error ? <p className="town-form-hint">{error}</p> : !data ? <p className="town-form-hint">Loading join requests…</p> : me.id === post.author.id ? <>
      <p className="town-form-hint">Accepting an artist gives only that account access to the Room you choose.</p>
      {!data.rooms.length && data.requests.some(request => request.status === 'pending') && <p className="town-form-hint">Create a Room from your canvas before accepting an artist. <a href="blank.html">Open canvas →</a></p>}
      {!data.requests.length && <p className="town-form-hint">No artists have asked to join yet.</p>}
      {data.requests.map(request => <HostRequest key={request.id} request={request} rooms={data.rooms} post={post} reload={reload} note={note} />)}
    </> : <>
      {data.request && <><p className="town-form-hint">Your request: {label(data.request.status)}.</p>
        {data.request.status === 'accepted' && (data.request.room?.available ? <><p className="town-form-hint">You can draw in {data.request.room.title || 'the shared Room'}.</p><OpenRoomButton request={data.request} note={note} /></> : <p className="town-form-hint">This Room is no longer available.</p>)}
        {data.request.status === 'pending' && <button className="btn btn--ghost" onClick={() => withdraw(data.request)}>Withdraw request</button>}</>}
      {post.status === 'open' && (!data.request || data.request.status === 'withdrawn') && <form className="town-join__form" onSubmit={requestToJoin}><label>A short note to the host (optional)<textarea rows="3" maxLength="280" placeholder="Tell the host how you would like to help…" value={message} onChange={event => setMessage(event.target.value)} /></label><button className="btn btn--sun">Request to join</button></form>}
    </>}
  </section>;
}

function Detail({ data, reload, note, signIn, accountVersion }) {
  const post = data.post, me = currentAccount();
  const [replies, setReplies] = useState(data.replies);
  const [before, setBefore] = useState(data.nextBefore);
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { setReplies(data.replies); setBefore(data.nextBefore); }, [data]);
  async function change(path, method, payload, success) {
    try { await accountRequest(path, { method, ...(payload ? { body: JSON.stringify(payload) } : {}) }); if (success) { await reload(); note(success); } else location.assign('town-square.html'); }
    catch (cause) { note(cause.message); }
  }
  async function loadOlder() {
    try { const next = await publicGet(`/town-square/posts/${post.id}?before=${encodeURIComponent(before)}`); setReplies(current => [...next.replies, ...current]); setBefore(next.nextBefore); }
    catch (cause) { note(cause.message); }
  }
  async function submitReply(event) {
    event.preventDefault(); if (!signIn()) return; setBusy(true);
    try { await accountRequest(`/town-square/posts/${post.id}/replies`, { method: 'POST', body: JSON.stringify({ body }) }); setBody(''); await reload(); note('Reply posted.'); }
    catch (cause) { note(cause.message); } finally { setBusy(false); }
  }
  return <><a className="btn btn--ghost town-detail__back" href="town-square.html">← Town Square</a><PostCard post={post} full />
    <div className="town-actions">{me?.id === post.author.id && post.kind === 'collaboration' && <button className="btn btn--cyan" onClick={() => change(`/town-square/posts/${post.id}`, 'PATCH', { status: post.status === 'open' ? 'closed' : 'open' }, 'Collaboration request updated.')}>{post.status === 'open' ? 'Mark request filled' : 'Reopen request'}</button>}
      {(me?.id === post.author.id || me?.moderator) && <button className="btn btn--danger" onClick={() => { if (confirm('Remove this conversation and its replies from Town Square?')) void change(`/town-square/posts/${post.id}`, 'DELETE'); }}>Remove post</button>}</div>
    <JoinPanel post={post} reload={reload} note={note} signIn={signIn} accountVersion={accountVersion} />
    <div className="town-replies"><h2>Replies ({post.replyCount})</h2>{before && <button className="btn btn--ghost" onClick={loadOlder}>Earlier replies</button>}<div className="town-replies">
      {!replies.length && <p className="gallery-panel town-empty">No replies yet. Start the conversation.</p>}
      {replies.map(reply => <article className="gallery-panel town-reply" key={reply.id}><div className="town-reply__top"><a className="town-author" href={artistHref(reply.author)}>{reply.author.displayName}</a><time dateTime={reply.createdAt}>{new Date(reply.createdAt).toLocaleString()}</time></div><p>{reply.body}</p>{(me?.id === reply.author.id || me?.id === post.author.id || me?.moderator) && <button className="btn btn--danger btn--sm" onClick={() => { if (confirm('Remove this reply?')) void change(`/town-square/posts/${post.id}/replies/${reply.id}`, 'DELETE', null, 'Reply removed.'); }}>Remove reply</button>}</article>)}
    </div></div>
    {post.status === 'closed' ? <p className="gallery-panel town-empty">This collaboration request is filled. Replies are closed.</p> : <form className="gallery-panel town-reply-form" onSubmit={submitReply}><label>Add a reply<textarea required maxLength="600" rows="3" placeholder="Share feedback or offer to collaborate…" value={body} onChange={event => setBody(event.target.value)} /></label><button className="btn btn--sun" disabled={busy}>Post reply</button></form>}
  </>;
}

export default function TownSquarePage() {
  const [notice, setNotice] = useState('');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [accountVersion, setAccountVersion] = useState(0);
  const guideRef = useRef(null);
  const signIn = () => { if (currentAccount()) return true; setNotice('Sign in to join the conversation.'); openAccount(); return false; };
  const reload = useCallback(async () => {
    setError('');
    try { setData(postId ? await publicGet(`/town-square/posts/${encodeURIComponent(postId)}`) : filter === 'requests' ? await accountRequest('/town-square/requests/mine') : filter === 'following' ? await accountRequest(`/town-square/posts/following?page=${page}`) : await publicGet(`/town-square/posts?filter=${filter}&page=${page}`)); }
    catch (cause) { setError(cause.message); }
  }, []);
  useEffect(() => {
    initAccount({ galleryOnly: true, saveLocal: () => {}, beforeSignOut: async () => {} });
    let active = true;
    const changed = () => { setAccountVersion(version => version + 1); void reload(); };
    window.addEventListener('pixelverse:account', changed);
    accountReady.then(() => { if (active) void reload(); });
    return () => { active = false; window.removeEventListener('pixelverse:account', changed); };
  }, [reload]);
  useEffect(() => {
    if (!data || guideRef.current) return;
    guideRef.current = createOnboarding(townTours);
    const frame = requestAnimationFrame(() => guideRef.current?.maybeStart(postId ? 'town-detail' : 'town-square'));
    return () => cancelAnimationFrame(frame);
  }, [Boolean(data)]);
  useEffect(() => () => guideRef.current?.destroy(), []);
  async function createPost(event) {
    event.preventDefault(); if (!signIn()) return; setBusy(true);
    const form = new FormData(event.currentTarget);
    try { const result = await accountRequest('/town-square/posts', { method: 'POST', body: JSON.stringify({ kind: form.get('kind'), title: form.get('title'), body: form.get('body') }) }); location.assign(postHref(result.post.id)); }
    catch (cause) { setNotice(cause.message); setBusy(false); }
  }
  return <><header className="topbar gallery-topbar"><a href="index.html" className="topbar__back" title="Back to home">←</a><a href="index.html" className="topbar__brand">PIXEL<span className="logo__accent">VERSE</span></a><span className="topbar__crumb">/ TOWN SQUARE</span><div className="topbar__spacer" /><a className="btn btn--ghost" href="gallery.html">Gallery</a><a className="btn btn--ghost" href="challenges.html">Challenges</a><button className="btn btn--ghost" type="button" data-account-open="">Account</button></header>
    <main className="gallery-main town-main"><div className="gallery-hero"><p className="gallery-kicker">PIXELVERSE COMMUNITY</p><h1>Town Square</h1><p>Share what you are making, ask for feedback, and find artists to draw with.</p></div><p id="town-status" className="gallery-status" role="status" hidden={!notice}>{notice}</p>
      <div className="town-layout"><div className="town-primary"><section id="town-feed" aria-label="Community posts" hidden={Boolean(postId)}>
        <details className="gallery-panel town-composer" id="town-compose" hidden={filter === 'requests'}><summary><span>Start a conversation</span><span className="town-composer__toggle" aria-hidden="true" /></summary><h2>What are you making?</h2><form id="town-post-form" onSubmit={createPost}><label>Post type<select name="kind" className="select" required><option value="discussion">Discussion or progress</option><option value="collaboration">Looking for collaborators</option></select></label><label>Title<input name="title" required minLength="3" maxLength="100" placeholder="A tiny castle I'm working on" /></label><label>Your post<textarea name="body" required minLength="10" maxLength="1200" rows="4" placeholder="Tell other artists about your idea, or ask for feedback…" /></label><p className="town-form-hint">Sign in to post. Artists can request to join a collaboration; you choose who gets access to your Room.</p><button className="btn btn--sun" disabled={busy}>Post to Town Square</button></form></details>
        <div className="town-feed-heading"><div><p className="gallery-kicker">THE NOTICE BOARD</p><h2>{filter === 'requests' ? 'My join requests' : 'Conversations'}</h2></div><div className="town-filters" role="group" aria-label="Filter posts">{[['all', 'Recent'], ['following', 'Following'], ['collaboration', 'Collaborate'], ['requests', 'My requests']].map(([value, title]) => <button key={value} type="button" className={`btn btn--ghost${filter === value ? ' is-active' : ''}`} data-town-filter={value} aria-pressed={filter === value} onClick={() => { if (['following', 'requests'].includes(value) && !signIn()) return; location.assign(`town-square.html?filter=${value}`); }}>{title}</button>)}</div></div>
        <div id="town-posts" className="town-posts" aria-live="polite">{!postId && (error ? <p className="gallery-panel town-empty">{error}</p> : !data ? <p className="gallery-panel town-empty">Loading conversations…</p> : filter === 'requests' ? (data.requests.length ? data.requests.map(request => <MyRequest key={request.id} request={request} note={setNotice} />) : <p className="gallery-panel town-empty">You have not asked to join a project yet. Open Collaborate to find one.</p>) : data.posts.length ? data.posts.map(post => <PostCard key={post.id} post={post} />) : <p className="gallery-panel town-empty">{filter === 'following' ? 'No posts from artists you follow yet. Find artists in the Gallery and follow them.' : filter === 'collaboration' ? 'No open collaboration requests yet. Start one above.' : 'Town Square is quiet. Start the first conversation above.'}</p>)}</div>
        <div id="town-pagination" className="town-pagination">{!postId && data && filter !== 'requests' && <>{page > 1 && <a className="btn btn--ghost" href={`town-square.html?filter=${filter}&page=${page - 1}`}>← Newer</a>}{data.hasMore && <a className="btn btn--ghost" href={`town-square.html?filter=${filter}&page=${page + 1}`}>Older →</a>}</>}</div>
      </section><section id="town-detail" aria-label="Conversation" hidden={!postId}>{postId && (error ? <><a className="btn btn--ghost" href="town-square.html">← Town Square</a><p className="gallery-panel town-empty">{error}</p></> : data ? <Detail data={data} reload={reload} note={setNotice} signIn={signIn} accountVersion={accountVersion} /> : <p className="gallery-panel town-empty">Loading conversation…</p>)}</section></div>
      <aside className="gallery-panel town-aside" aria-label="Town Square help"><p className="gallery-kicker">AROUND THE SQUARE</p><h2>Make things together.</h2><p>Talk through an idea here. When you are ready to draw together, open the canvas and create a room.</p><a className="btn btn--cyan" href="blank.html">Open canvas</a><div className="town-aside__links"><a href="gallery.html">See finished art →</a><a href="challenges.html">Explore challenges →</a><a href="guides.html">Read the guides →</a></div></aside></div></main>
  </>;
}
