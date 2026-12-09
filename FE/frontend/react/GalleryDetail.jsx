import React, { useEffect, useRef, useState } from 'react';
import { accountRequest, currentAccount } from '../js/views/accountModal.js';
import { decodeGrid } from '../js/core/codec.js';
import { apiBase } from '../js/core/apiBase.js';
import { finalFeaturesEnabled } from '../js/core/evaluationGate.js';

const navigate = next => location.assign(`gallery.html${next ? `?${next}` : ''}`);

async function publicGet(path) {
  const response = await fetch(`${apiBase}${path}`);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Could not load gallery');
  return data;
}

function FrameCanvas({ art, frameIndex }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current, grid = decodeGrid(art.project.frames[frameIndex].g);
    canvas.width = art.project.gridSize; canvas.height = art.project.gridSize;
    const context = canvas.getContext('2d');
    context.fillStyle = '#19172c'; context.fillRect(0, 0, canvas.width, canvas.height);
    for (let y = 0; y < grid.length; y++) for (let x = 0; x < grid[y].length; x++) {
      if (!grid[y][x]) continue;
      context.fillStyle = grid[y][x]; context.fillRect(x, y, 1, 1);
    }
  }, [art, frameIndex]);
  return <canvas ref={ref} />;
}

function Comments({ art, note, reload, askAccount }) {
  const [comments, setComments] = useState([]), [before, setBefore] = useState(null);
  const [body, setBody] = useState(''), [busy, setBusy] = useState(false);
  async function load(cursor = null) {
    try { const data = await publicGet(`/gallery/${art.id}/comments${cursor ? `?before=${encodeURIComponent(cursor)}` : ''}`); setComments(current => cursor ? [...current, ...data.comments] : data.comments); setBefore(data.nextBefore); }
    catch (error) { note(error.message); }
  }
  useEffect(() => { setComments([]); setBefore(null); void load(); }, [art]);
  async function post(event) {
    event.preventDefault(); if (!askAccount()) return; setBusy(true);
    try { await accountRequest(`/gallery/${art.id}/comments`, { method: 'POST', body: JSON.stringify({ text: body }) }); setBody(''); await reload(); note('Comment posted.'); }
    catch (error) { note(error.message); } finally { setBusy(false); }
  }
  async function remove(comment) {
    if (!confirm('Remove this comment?')) return;
    try { await accountRequest(`/gallery/${art.id}/comments/${comment.id}`, { method: 'DELETE' }); await reload(); note('Comment removed.'); }
    catch (error) { note(error.message); }
  }
  async function report(comment) {
    if (!askAccount()) return;
    const reason = prompt('Report reason: spam, abuse, or other'); if (reason === null) return;
    try { await accountRequest(`/gallery/${art.id}/reports`, { method: 'POST', body: JSON.stringify({ reason: reason.trim().toLowerCase(), commentId: comment.id }) }); note('Report received. Thank you.'); }
    catch (error) { note(error.message); }
  }
  return <section className="gallery-panel gallery-comments"><h2 className="gallery-section-title">Comments</h2>
    <form className="gallery-field" onSubmit={post}><textarea rows="3" maxLength="1000" placeholder="Share a thought about this artwork" required value={body} onChange={event => setBody(event.target.value)} /><button className="btn btn--sun" disabled={busy}>Post comment</button></form>
    <div>{comments.map(comment => <article className="gallery-comment" key={comment.id}><button className="gallery-link" onClick={() => navigate(`artist=${encodeURIComponent(comment.author.id)}`)}>{comment.author.displayName}</button><small className="gallery-meta"> · {new Date(comment.createdAt).toLocaleString()}</small><p>{comment.text}</p><div className="gallery-actions">{([comment.author.id, art.author.id].includes(currentAccount()?.id) || currentAccount()?.moderator) && <button className="btn btn--danger btn--sm" onClick={() => remove(comment)}>Remove</button>}{comment.author.id !== currentAccount()?.id && <button className="btn btn--ghost btn--sm" onClick={() => report(comment)}>Report</button>}</div></article>)}</div>
    <div className="gallery-actions">{before && <button className="btn btn--ghost" onClick={() => load(before)}>Older comments</button>}</div>
  </section>;
}

export default function GalleryDetail({ art, note, reload, askAccount }) {
  const [frameIndex, setFrameIndex] = useState(() => { const index = art.project.frames.findIndex(frame => frame.id === art.coverFrameId); return index < 0 ? art.project.activeFrame : index; });
  const [saved, setSaved] = useState(false), [stats, setStats] = useState({ likes: art.likes, dislikes: art.dislikes, comments: art.commentCount });
  const [visibility, setVisibility] = useState(art.visibility), [tags, setTags] = useState((art.tags || []).join(', '));
  const [busy, setBusy] = useState(false);
  const owner = currentAccount()?.id === art.author.id;
  useEffect(() => { setStats({ likes: art.likes, dislikes: art.dislikes, comments: art.commentCount }); setVisibility(art.visibility); setTags((art.tags || []).join(', ')); }, [art]);
  useEffect(() => { if (currentAccount() && art.visibility !== 'private') accountRequest(`/gallery/${art.id}/bookmark`).then(data => setSaved(data.saved)).catch(() => {}); }, [art.id]);
  async function bookmark() {
    if (!askAccount()) return; setBusy(true);
    try { await accountRequest(`/gallery/${art.id}/bookmark`, { method: saved ? 'DELETE' : 'PUT' }); setSaved(!saved); note(saved ? 'Removed from Saved art.' : 'Added to Saved art.'); }
    catch (error) { note(error.message); } finally { setBusy(false); }
  }
  async function react(value) {
    if (!askAccount()) return;
    try { const result = await accountRequest(`/gallery/${art.id}/reaction`, { method: 'PUT', body: JSON.stringify({ value }) }); setStats(current => ({ ...current, likes: result.likes, dislikes: result.dislikes })); note(result.value ? `Your ${result.value} was saved.` : 'Reaction removed.'); }
    catch (error) { note(error.message); }
  }
  async function reportArt() {
    if (!askAccount()) return;
    const reason = prompt('Report reason: spam, abuse, or other'); if (reason === null) return;
    try { await accountRequest(`/gallery/${art.id}/reports`, { method: 'POST', body: JSON.stringify({ reason: reason.trim().toLowerCase(), commentId: null }) }); note('Report received. Thank you.'); }
    catch (error) { note(error.message); }
  }
  async function changeVisibility(next) {
    try { await accountRequest(`/gallery/${art.id}/visibility`, { method: 'PATCH', body: JSON.stringify({ visibility: next }) }); note('Visibility updated.'); await reload(); }
    catch (error) { note(error.message); setVisibility(art.visibility); }
  }
  async function unpublish() {
    if (!confirm('Unpublish this artwork? Its gallery link will stop working.')) return;
    try { await accountRequest(`/gallery/${art.id}/unpublish`, { method: 'POST' }); navigate(''); }
    catch (error) { note(error.message); }
  }
  async function updateTags(event) {
    event.preventDefault(); setBusy(true);
    try { await accountRequest(`/gallery/${art.id}/tags`, { method: 'PATCH', body: JSON.stringify({ tags: tags.split(',').map(tag => tag.trim()).filter(Boolean) }) }); await reload(); note('Tags updated.'); }
    catch (error) { note(error.message); } finally { setBusy(false); }
  }
  return <><button className="btn btn--ghost" onClick={() => navigate('')}>← Gallery</button>
    <section className="gallery-panel gallery-detail"><div><div className="gallery-art-wrap"><FrameCanvas art={art} frameIndex={frameIndex} /></div><div className="gallery-actions"><button className="btn btn--ghost btn--sm" onClick={() => setFrameIndex((frameIndex + art.project.frames.length - 1) % art.project.frames.length)}>←</button><span className="gallery-meta">Frame {frameIndex + 1} of {art.project.frames.length}</span><button className="btn btn--ghost btn--sm" onClick={() => setFrameIndex((frameIndex + 1) % art.project.frames.length)}>→</button></div></div>
      <div className="gallery-info"><span className="gallery-badge">{art.example ? 'PIXELVERSE EXAMPLE · ' : ''}{art.visibility} · {art.gridSize} × {art.gridSize}</span><h2>{art.title}</h2><button className="gallery-link" onClick={() => navigate(`artist=${encodeURIComponent(art.author.id)}`)}>by {art.author.displayName}</button><p>{art.description || 'No description.'}</p>
        {art.tags?.length > 0 && <div className="gallery-tags">{art.tags.map(tag => <button className="btn btn--ghost btn--sm" key={tag} onClick={() => navigate(`tag=${encodeURIComponent(tag)}`)}>#{tag}</button>)}</div>}
        {art.contributors.length > 1 && <div className="gallery-meta"><strong>Team contributors</strong>{art.contributors.map(person => <p key={person.id}><button className="gallery-link" onClick={() => navigate(`artist=${encodeURIComponent(person.id)}&tab=${finalFeaturesEnabled && person.id !== art.author.id ? 'collaborations' : 'created'}`)}>{person.displayName}</button> · {person.changes} accepted changes</p>)}</div>}
        <p className="gallery-meta">Published {new Date(art.createdAt).toLocaleDateString()}</p><p className="gallery-meta">♥ {stats.likes} · 👎 {stats.dislikes} · {stats.comments} comments</p>
        {owner && <form className="gallery-tags-edit" onSubmit={updateTags}><input type="text" maxLength="150" aria-label="Artwork tags, separated by commas" placeholder="Tags separated by commas" value={tags} onChange={event => setTags(event.target.value)} /><button className="btn btn--ghost" disabled={busy}>Update tags</button></form>}
        <div className="gallery-actions">{art.visibility !== 'private' && <button className="btn btn--ghost" disabled={busy} onClick={bookmark}>{saved ? '✓ Saved art' : 'Save art'}</button>}
          {owner ? <><select value={visibility} onChange={event => { setVisibility(event.target.value); void changeVisibility(event.target.value); }}><option value="public">public</option><option value="unlisted">unlisted</option><option value="private">private</option></select><button className="btn btn--danger" onClick={unpublish}>Unpublish</button></> : <><button className="btn btn--lime" onClick={() => react('like')}>♥ Like</button><button className="btn btn--ghost" onClick={() => react('dislike')}>👎 Dislike</button><button className="btn btn--ghost" onClick={() => react(null)}>Remove reaction</button><button className="btn btn--ghost" onClick={reportArt}>Report art</button></>}
        </div>
      </div>
    </section>
    {art.visibility !== 'private' && <Comments art={art} note={note} reload={reload} askAccount={askAccount} />}
  </>;
}
