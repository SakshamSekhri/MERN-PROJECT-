import React, { useCallback, useEffect, useRef, useState } from 'react';
import { initAccount, openAccount, currentAccount, accountReady, accountRequest } from '../../js/views/accountModal.js';
import { PALETTE } from '../../js/core/state.js';
import { apiBase } from '../../js/core/apiBase.js';
import { imageToGrid, loadImageFromFile, releaseImage } from '../../js/image/pixelate.js';
import { drawThumbnail } from '../../js/canvas/renderer.js';
import { encodeGrid } from '../../js/core/codec.js';
import { createOnboarding } from '../../js/views/onboarding.js';
import { challengeTours } from '../../js/views/tourContent.js';

const params = new URLSearchParams(location.search);
const id = params.get('challenge');
const page = Math.max(1, parseInt(params.get('page'), 10) || 1);
const go = (challengeId, nextPage = 1) => location.assign(`challenges.html${challengeId ? `?challenge=${encodeURIComponent(challengeId)}${nextPage > 1 ? `&page=${nextPage}` : ''}` : ''}`);
const formatDate = value => new Date(value).toLocaleString();
const dateInput = date => new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);

async function publicGet(path) {
  const response = await fetch(`${apiBase}${path}`);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Could not load challenges');
  return data;
}
function Countdown({ challenge, refresh }) {
  const [now, setNow] = useState(Date.now());
  const end = challenge.phase === 'upcoming' ? challenge.startsAt : challenge.phase === 'drawing' ? challenge.endsAt : challenge.votingEndsAt;
  const offset = new Date(challenge.serverNow).getTime() - Date.now();
  useEffect(() => { const timer = setInterval(() => { setNow(Date.now()); if (Date.now() + offset >= new Date(end).getTime()) { clearInterval(timer); void refresh(); } }, 1000); return () => clearInterval(timer); }, [end, offset, refresh]);
  const seconds = Math.ceil(Math.max(0, new Date(end).getTime() - now - offset) / 1000);
  const days = Math.floor(seconds / 86400), hours = Math.floor(seconds % 86400 / 3600), minutes = Math.floor(seconds % 3600 / 60), secs = seconds % 60;
  const clock = `${days ? `${days}d ` : ''}${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const label = challenge.phase === 'upcoming' ? 'Starts in' : challenge.phase === 'drawing' ? 'Drawing closes in' : challenge.phase === 'voting' ? 'Voting closes in' : 'Review closes in';
  return <p className="challenge-result">{label} {clock}</p>;
}

function CreateForm({ note }) {
  const [kind, setKind] = useState('creative');
  const [source, setSource] = useState('image');
  const [projects, setProjects] = useState([]);
  const [image, setImage] = useState(null);
  const [imageName, setImageName] = useState('No image chosen');
  const [converted, setConverted] = useState(null);
  const [imageStatus, setImageStatus] = useState('Convert the image before creating this challenge.');
  const [feedback, setFeedback] = useState('');
  const [busy, setBusy] = useState(false);
  const [palette, setPalette] = useState(PALETTE.join(', '));
  const [gridSize, setGridSize] = useState('32');
  const [fit, setFit] = useState('cover');
  const [colours, setColours] = useState('16');
  const formRef = useRef(null), previewRef = useRef(null), pasteRef = useRef(null);
  useEffect(() => { accountRequest('/projects').then(data => setProjects(data.projects), error => note(error.message)); }, []);
  useEffect(() => { if (converted && previewRef.current) drawThumbnail(previewRef.current, converted.grid); }, [converted]);
  useEffect(() => () => { releaseImage(image); }, [image]);
  function invalidate() { setConverted(null); setImageStatus(image ? 'Settings changed. Convert again to update the reference.' : 'Convert the image before creating this challenge.'); }
  async function loadFile(file) {
    try {
      if (!file || !file.type.startsWith('image/')) throw new Error('Choose an image file');
      if (file.size > 10 * 1024 * 1024) throw new Error('Choose an image smaller than 10 MB');
      const next = await loadImageFromFile(file);
      setImage(next); setImageName(`${file.name || 'Pasted image'} · ${next.naturalWidth} × ${next.naturalHeight}`);
      setConverted(null); setImageStatus('Convert the image before creating this challenge.'); note('');
    } catch (error) { note(error.message); }
  }
  function convert() {
    if (!image) return;
    try {
      const result = imageToGrid(image, Number(gridSize), { fit, paletteSize: Number(colours), method: 'median-cut' });
      if (!result.grid.some(row => row.some(color => color !== null))) throw new Error('The converted image is blank');
      const colors = [...new Set(result.palette.map(color => color.toLowerCase()))];
      if (colors.length > 4096) throw new Error('This image has too many unique colours for a challenge. Choose a smaller grid or a colour limit.');
      if (colors.length === 1) colors.push(colors[0] === '#ffffff' ? '#000000' : '#ffffff');
      setPalette(colors.join(', ')); setConverted(result); setImageStatus(`${gridSize} × ${gridSize} pixel reference ready · ${result.palette.length} colours`); note('');
    } catch (error) { setConverted(null); note(error.message); }
  }
  async function chooseProject(projectId) {
    if (!projectId) return;
    try { const result = await accountRequest(`/projects/${projectId}`); setGridSize(String(result.project.gridSize)); const colors = [...new Set((result.project.data?.frames?.[0]?.g?.p || []).map(color => color.toLowerCase()))]; if (colors.length === 1) colors.push(colors[0] === '#ffffff' ? '#000000' : '#ffffff'); if (colors.length >= 2) setPalette(colors.join(', ')); }
    catch (error) { note(error.message); }
  }
  async function submit(event) {
    event.preventDefault(); setFeedback('');
    const form = formRef.current;
    const invalid = [...form.elements].find(field => field.willValidate && !field.checkValidity());
    if (invalid) { setFeedback(`Check ${invalid.closest('label')?.textContent?.trim() || 'the highlighted field'}. ${invalid.validationMessage}`); return; }
    setBusy(true); setFeedback('Creating your challenge…');
    const values = new FormData(form);
    try {
      const payload = { title: values.get('title'), topic: values.get('topic'), kind,
        startsAt: new Date(values.get('startsAt')).toISOString(), endsAt: new Date(values.get('endsAt')).toISOString(), votingEndsAt: new Date(values.get('votingEndsAt')).toISOString(),
        gridSize: Number(gridSize), palette: palette.split(',').map(color => color.trim()).filter(Boolean), maxEntries: Number(values.get('maxEntries')),
        ...(kind === 'reference' ? source === 'cloud' ? { referenceProjectId: values.get('referenceProjectId') } : { referenceProject: converted && { v: 2, gridSize: Number(gridSize), activeFrame: 0, frames: [{ id: 1, g: encodeGrid(converted.grid) }] } } : {}) };
      if (kind === 'reference' && source === 'image' && !converted) throw new Error('Choose and convert an image before creating this challenge');
      if (new Date(payload.startsAt).getTime() < Date.now() - 60_000) throw new Error('The start time has passed. Choose a new start time.');
      if (new Date(payload.endsAt) <= new Date(payload.startsAt) || new Date(payload.votingEndsAt) <= new Date(payload.endsAt)) throw new Error('Choose a start time, then a later drawing end, then a later voting or review end.');
      const result = await accountRequest('/challenges', { method: 'POST', body: JSON.stringify(payload) }); go(result.challenge.id);
    } catch (error) { setFeedback(error.message || 'Could not create the challenge. Try again.'); setBusy(false); }
  }
  return <details className="gallery-panel challenge-create"><summary className="btn btn--sun">Host a challenge · text or image</summary>
    <form className="challenge-form" ref={formRef} onSubmit={submit} noValidate>
      <label>Title<input name="title" maxLength="120" required /></label>
      <label>Topic or drawing instructions<textarea name="topic" rows="3" maxLength="1000" required /></label>
      <label>Topic type<select name="kind" value={kind} onChange={event => setKind(event.target.value)}><option value="creative">Text topic · community vote</option><option value="reference">Pixel-art image reference · accuracy score</option></select></label>
      <p className="challenge-muted">To use a picture, choose “Pixel-art image reference” here. You can then upload one from your device or paste an image copied from your browser.</p>
      <label>Starts at<input name="startsAt" type="datetime-local" required defaultValue={dateInput(new Date(Date.now() + 60 * 60_000))} /></label>
      <label>Drawing ends at<input name="endsAt" type="datetime-local" required defaultValue={dateInput(new Date(Date.now() + 120 * 60_000))} /></label>
      <label>{kind === 'reference' ? 'Review ends at' : 'Voting ends at'}<input name="votingEndsAt" type="datetime-local" required defaultValue={dateInput(new Date(Date.now() + 180 * 60_000))} /></label>
      <label>Grid size<select name="gridSize" value={gridSize} onChange={event => { setGridSize(event.target.value); invalidate(); }}>{[16, 32, 64, 128].map(size => <option key={size} value={size}>{size} × {size}</option>)}</select></label>
      <label>Allowed colours, comma separated<textarea name="palette" rows="3" required value={palette} onChange={event => setPalette(event.target.value)} /></label>
      <label>Maximum entries<input name="maxEntries" type="number" min="2" max="1000" defaultValue="50" required /></label>
      {kind === 'reference' && <div className="challenge-reference-picker"><label>Reference source<select name="referenceSource" value={source} onChange={event => setSource(event.target.value)}><option value="image">Image from device or browser</option><option value="cloud">My cloud project</option></select></label>
        {source === 'cloud' ? <label>Reference cloud project<select name="referenceProjectId" required onChange={event => void chooseProject(event.target.value)}><option value="">Choose a project</option>{projects.map(project => <option key={project.id} value={project.id}>{project.title} · {project.gridSize} × {project.gridSize} · {project.frames} frame(s)</option>)}</select></label> : <div className="challenge-image-source">
          <label>Choose an image from your device<input name="referenceFile" type="file" accept="image/*" onChange={event => void loadFile(event.target.files[0])} /></label>
          <div className="challenge-paste" ref={pasteRef} tabIndex="0" role="button" aria-label="Paste an image copied from your browser" onClick={() => pasteRef.current?.focus()} onPaste={event => { const file = [...event.clipboardData?.items || []].find(item => item.type.startsWith('image/'))?.getAsFile(); if (file) { event.preventDefault(); void loadFile(file); } else note('Copy the image itself in your browser, then paste it here.'); }} onDragOver={event => event.preventDefault()} onDrop={event => { event.preventDefault(); void loadFile(event.dataTransfer.files[0]); }}>Or copy an image in your browser, click here, and press Ctrl+V</div>
          <p className="challenge-muted">{imageName}</p>
          <label>Image framing<select name="imageFit" value={fit} onChange={event => { setFit(event.target.value); invalidate(); }}><option value="cover">Crop to square</option><option value="contain">Fit whole image</option></select></label>
          <label>Pixel colours<select name="imageColours" value={colours} onChange={event => { setColours(event.target.value); invalidate(); }}><option value="8">8 colours</option><option value="16">16 colours</option><option value="32">32 colours</option><option value="0">No limit · keep original colours</option></select></label>
          <button className="btn btn--cyan" type="button" disabled={!image} onClick={convert}>Convert to pixel art</button>
          <canvas className="challenge-reference" ref={previewRef} width="256" height="256" aria-label="Converted reference preview" hidden={!converted} />
          <p className="challenge-muted">{imageStatus}</p>
        </div>}</div>}
      <p className="challenge-muted">Each verified account can submit one frozen, single-frame entry. Drawing and voting times use your local time zone. Regular hosts can run up to three active challenges and create five per day.</p>
      <button className="btn btn--sun" type="submit" disabled={busy}>{busy ? 'Creating challenge…' : 'Create challenge'}</button>
      <p className="challenge-form-feedback" role="status" aria-live="polite" hidden={!feedback}>{feedback}</p>
    </form>
  </details>;
}

function ChallengeList({ challenges, signedIn, note }) {
  const order = { drawing: 0, voting: 1, upcoming: 2, finished: 3 };
  const sorted = [...challenges].sort((a, b) => order[a.phase] - order[b.phase] || new Date(b.startsAt) - new Date(a.startsAt));
  return <><div className="gallery-toolbar"><h2 className="gallery-section-title">Open quests</h2><span className="challenge-muted">{challenges.length} challenge{challenges.length === 1 ? '' : 's'}</span></div>
    {!challenges.length && <p className="gallery-empty">No challenges are scheduled yet. Check back soon.</p>}
    {signedIn ? <CreateForm note={note} /> : <button className="btn btn--sun" onClick={openAccount}>Sign in to host a text or image challenge</button>}
    <div className="challenge-grid">{sorted.map(challenge => <button key={challenge.id} className="gallery-panel challenge-card" type="button" onClick={() => go(challenge.id)}><span className="challenge-phase">{challenge.phase} · {challenge.kind}</span><h2>{challenge.title}</h2><p>{challenge.topic}</p><span className="gallery-meta">{challenge.entryCount}/{challenge.maxEntries} entries · {challenge.gridSize} × {challenge.gridSize}</span><span className="gallery-meta">{challenge.phase === 'drawing' ? `Draw until ${formatDate(challenge.endsAt)}` : ['voting', 'review'].includes(challenge.phase) ? `Results lock ${formatDate(challenge.votingEndsAt)}` : `Starts ${formatDate(challenge.startsAt)}`}</span></button>)}</div>
  </>;
}

function Entries({ challenge, entries, hasMore, mine, signedIn, refresh, note, requireAccount }) {
  async function vote(entry) {
    if (!requireAccount()) return;
    try { await accountRequest(`/challenges/${id}/vote`, { method: 'PUT', body: JSON.stringify({ entryId: entry.id }) }); await refresh(); note('Vote saved. You can change it until voting closes.'); }
    catch (error) { note(error.message); }
  }
  async function disqualify(entry) {
    const reason = prompt('Reason for disqualification'); if (!reason?.trim()) return;
    try { await accountRequest(`/challenges/${id}/entries/${entry.id}/disqualify`, { method: 'POST', body: JSON.stringify({ reason }) }); await refresh(); note('Entry disqualified.'); }
    catch (error) { note(error.message); }
  }
  return <><h2 className="gallery-section-title">{challenge.phase === 'finished' ? 'Final standings' : challenge.phase === 'review' ? 'Entries under review' : 'Vote for your favourite'}</h2>
    {!entries.length && <p className="gallery-empty">No eligible entries were submitted.</p>}
    <div className="challenge-grid">{entries.map(entry => <article className="gallery-panel challenge-entry" key={entry.id}><img src={entry.thumbnail} alt={`Art by ${entry.author.displayName}`} /><strong>{entry.rank ? `#${entry.rank} · ` : ''}{entry.author.displayName}</strong><span className="gallery-meta">Submitted {formatDate(entry.submittedAt)}</span>
      {challenge.phase === 'finished' && <><span className="challenge-result">{challenge.kind === 'reference' ? `${(entry.score / 100).toFixed(2)}% accuracy` : `${entry.votes} vote${entry.votes === 1 ? '' : 's'}`}</span>{challenge.kind === 'reference' && entry.scoreDetails && <small className="challenge-muted">Placement {(entry.scoreDetails.placement * 100).toFixed(1)}% · colour {(entry.scoreDetails.color * 100).toFixed(1)}% · {entry.scoreDetails.counts.exact} exact cells</small>}</>}
      {challenge.phase === 'voting' && entry.author.id !== currentAccount()?.id && <button className={`btn ${mine?.voteEntryId === entry.id ? 'btn--lime' : 'btn--sun'}`} onClick={() => vote(entry)}>{mine?.voteEntryId === entry.id ? 'Your vote ✓' : 'Vote for this art'}</button>}
      {currentAccount()?.moderator && challenge.phase !== 'finished' && <button className="btn btn--danger btn--sm" onClick={() => disqualify(entry)}>Disqualify</button>}
    </article>)}</div>
    <div className="gallery-pagination">{page > 1 && <button className="btn btn--ghost" onClick={() => go(id, page - 1)}>← Previous</button>}{hasMore && <button className="btn btn--ghost" onClick={() => go(id, page + 1)}>Next →</button>}</div>
  </>;
}

function ChallengeDetail({ data, refresh, note, requireAccount }) {
  const { challenge, mine, entries, hasMore } = data;
  const [signedIn] = useState(Boolean(currentAccount()));
  return <><button className="btn btn--ghost" onClick={() => go()}>← All challenges</button>
    <section className="gallery-panel challenge-details"><div><span className="challenge-phase">{challenge.phase} · {challenge.kind}</span><h2>{challenge.title}</h2><p>{challenge.topic}</p>{challenge.referenceThumbnail && <><h3 className="gallery-section-title">Reference to recreate</h3><img className="challenge-reference" src={challenge.referenceThumbnail} alt={`Reference for ${challenge.title}`} /></>}</div>
      <div><h3 className="gallery-section-title">Quest rules</h3><div className="challenge-rules"><span>Canvas: {challenge.gridSize} × {challenge.gridSize}, one frame</span><span>Entry cap: {challenge.entryCount} / {challenge.maxEntries}</span><span>Starts: {formatDate(challenge.startsAt)}</span><span>Drawing ends: {formatDate(challenge.endsAt)}</span><span>{challenge.kind === 'creative' ? 'Voting' : 'Review'} ends: {formatDate(challenge.votingEndsAt)}</span><span>{challenge.rules.ranking}</span></div>
        <h3 className="gallery-section-title">Allowed colours</h3><div className="challenge-palette">{challenge.palette.slice(0, 32).map((color, index) => <span className="challenge-swatch" style={{ backgroundColor: color }} title={color} key={`${color}-${index}`} />)}{challenge.palette.length > 32 && <span className="challenge-muted">+ {challenge.palette.length - 32} more colours</span>}</div>
        {challenge.phase !== 'finished' && <Countdown challenge={challenge} refresh={refresh} />}
        {challenge.phase === 'drawing' && <div className="gallery-actions">{mine?.entry ? <p className="challenge-result">Entry submitted. Your pixels are frozen for this round.</p> : challenge.entryCount >= challenge.maxEntries ? <p className="challenge-muted">This challenge has reached its entry limit.</p> : <button className="btn btn--sun" onClick={() => { if (requireAccount()) location.assign(`blank.html?challenge=${encodeURIComponent(id)}`); }}>Open canvas to enter</button>}</div>}
        {mine?.entry && <><p className="challenge-muted">Your entry was accepted {formatDate(mine.entry.submittedAt)}.</p>{mine.entry.disqualifiedAt ? <p className="challenge-muted">Disqualified: {mine.entry.disqualificationReason}</p> : challenge.kind === 'reference' && <p className="challenge-result">Your accuracy: {(mine.entry.score / 100).toFixed(2)}%</p>}</>}
      </div></section>
    {['voting', 'review', 'finished'].includes(challenge.phase) && <Entries challenge={challenge} entries={entries} hasMore={hasMore} mine={mine} signedIn={signedIn} refresh={refresh} note={note} requireAccount={requireAccount} />}
  </>;
}

export default function ChallengesPage() {
  const [data, setData] = useState(null), [error, setError] = useState(''), [notice, setNotice] = useState(''), [version, setVersion] = useState(0);
  const guideRef = useRef(null);
  const requireAccount = () => { if (currentAccount()) return true; openAccount(); setNotice('Sign in to join this challenge.'); return false; };
  const refresh = useCallback(async () => {
    setError('');
    try {
      if (!id) { setData(await publicGet('/challenges')); return; }
      const { challenge } = await publicGet(`/challenges/${encodeURIComponent(id)}`);
      const mine = currentAccount() ? await accountRequest(`/challenges/${id}/mine`).catch(() => null) : null;
      const entryData = ['voting', 'review', 'finished'].includes(challenge.phase) ? await publicGet(`/challenges/${id}/entries?page=${page}`) : { entries: [], hasMore: false };
      setData({ challenge, mine, entries: entryData.entries, hasMore: entryData.hasMore });
    } catch (cause) { setError(cause.message); }
  }, []);
  useEffect(() => {
    initAccount({ galleryOnly: true, saveLocal: () => {}, beforeSignOut: async () => {} });
    let active = true;
    const changed = () => { setVersion(value => value + 1); void refresh(); };
    window.addEventListener('pixelverse:account', changed);
    accountReady.then(() => { if (active) void refresh(); });
    return () => { active = false; window.removeEventListener('pixelverse:account', changed); };
  }, [refresh]);
  useEffect(() => {
    if (!data || guideRef.current) return;
    guideRef.current = createOnboarding(challengeTours);
    const frame = requestAnimationFrame(() => guideRef.current?.maybeStart(id ? 'challenge-details' : 'challenges'));
    return () => cancelAnimationFrame(frame);
  }, [Boolean(data)]);
  useEffect(() => () => guideRef.current?.destroy(), []);
  return <><header className="topbar gallery-topbar"><a href="index.html" className="topbar__back" title="Back to home">←</a><a href="index.html" className="topbar__brand">PIXEL<span className="logo__accent">VERSE</span></a><span className="topbar__crumb">/ CHALLENGES</span><div className="topbar__spacer" /><a className="btn btn--ghost" href="gallery.html">Gallery</a><a className="btn btn--ghost" href="town-square.html">Town Square</a><button className="btn btn--ghost" type="button" data-account-open="">Account</button></header>
    <main className="gallery-main"><div className="gallery-hero"><p className="gallery-kicker">TIMED PIXEL QUESTS</p><h1>Challenges</h1><p>Draw for a prompt, beat the clock, and see where your pixels place.</p></div><p id="challenge-status" role="status" className="gallery-status" hidden={!notice && !error}>{notice || error}</p><div id="challenge-view">{error ? <p className="gallery-empty">Could not load this challenge.</p> : !data ? <p className="gallery-empty">Loading challenges…</p> : id ? <ChallengeDetail data={data} refresh={refresh} note={setNotice} requireAccount={requireAccount} key={version} /> : <ChallengeList challenges={data.challenges} signedIn={Boolean(currentAccount())} note={setNotice} key={version} />}</div></main>
  </>;
}
