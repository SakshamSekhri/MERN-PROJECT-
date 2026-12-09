import React, { useEffect, useRef, useState } from 'react';
import { accountRequest } from '../js/views/accountModal.js';

export default function PublishDialog({ source, onClose }) {
  const [title, setTitle] = useState(source.title || 'Untitled artwork');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');
  const [visibility, setVisibility] = useState('public');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const titleRef = useRef(null);

  useEffect(() => {
    titleRef.current?.focus();
    const escape = event => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [onClose]);

  async function publish(event) {
    event.preventDefault();
    setBusy(true);
    setStatus('Publishing…');
    try {
      const project = source.getProject?.();
      const result = await accountRequest('/gallery', { method: 'POST', body: JSON.stringify({
        title, description, tags: tags.split(',').map(tag => tag.trim()).filter(Boolean), visibility,
        ...(source.roomVersionId ? { roomVersionId: source.roomVersionId } : { project }),
      }) });
      onClose();
      location.assign(`gallery.html?art=${encodeURIComponent(result.artwork.id)}`);
    } catch (error) { setStatus(error.message); setBusy(false); }
  }

  return <div className="pv-account">
    <div className="pv-account__backdrop" onClick={onClose} />
    <section className="pv-account__dialog" role="dialog" aria-modal="true" aria-label="Publish artwork">
      <header><span>PIXELVERSE / PUBLISH</span><button type="button" className="btn btn--ghost pv-account__close" aria-label="Close publish" onClick={onClose}>×</button></header>
      <p className="pv-account__status" role="status" hidden={!status}>{status}</p>
      <div className="pv-account__content"><p className="pv-account__hint">Publishing creates a fixed copy. Later canvas edits will not alter this post.</p>
        <form className="pv-account__form" onSubmit={publish}>
          <label className="pv-account__field"><span>Title</span><input ref={titleRef} name="title" maxLength="120" required value={title} onChange={event => setTitle(event.target.value)} /></label>
          <label className="pv-account__field"><span>Description</span><textarea name="description" maxLength="2000" rows="4" value={description} onChange={event => setDescription(event.target.value)} /></label>
          <label className="pv-account__field"><span>Tags · up to five, separated by commas</span><input name="tags" maxLength="150" placeholder="pixel-art, fantasy, animation" value={tags} onChange={event => setTags(event.target.value)} /></label>
          <label className="pv-account__field"><span>Visibility</span><select name="visibility" value={visibility} onChange={event => setVisibility(event.target.value)}><option value="public">Public gallery</option><option value="unlisted">Unlisted link</option><option value="private">Private</option></select></label>
          <button className="btn btn--sun" type="submit" disabled={busy}>Publish fixed copy</button>
        </form>
      </div>
    </section>
  </div>;
}
