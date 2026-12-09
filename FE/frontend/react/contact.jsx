import React, { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { apiBase } from '../js/core/apiBase.js';
import { finalFeaturesEnabled } from '../js/core/evaluationGate.js';

function ContactPage() {
  const formRef = useRef(null);
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState(null);

  async function sendMessage(event) {
    event.preventDefault();
    const form = formRef.current;
    if (!form.reportValidity()) return;
    const fields = new FormData(form);
    const body = Object.fromEntries(['name', 'email', 'category', 'message', 'website']
      .map(key => [key, String(fields.get(key) ?? '').trim()]));
    setSending(true);
    setResult(null);
    try {
      const response = await fetch(`${apiBase}/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Your message could not be sent. Please try again.');
      form.reset();
      setResult({ kind: 'success', message: 'Message sent. Thanks for reaching out!' });
    } catch (error) {
      setResult({ kind: 'error', message: error.message || 'Your message could not be sent. Please try again.' });
    } finally {
      setSending(false);
    }
  }

  return <>
    <header className="topbar gallery-topbar">
      <a href="index.html" className="topbar__back" title="Back to home">←</a>
      <a href="index.html" className="topbar__brand">PIXEL<span className="logo__accent">VERSE</span></a>
      <span className="topbar__crumb">/ CONTACT</span>
      <div className="topbar__spacer" />
      <a className="btn btn--ghost" href="gallery.html">Gallery</a>
      <a className="btn btn--sun" href="blank.html">Create art</a>
    </header>
    <main className="gallery-main">
      <div className="gallery-hero">
        <p className="gallery-kicker">PLAYER SUPPORT</p>
        <h1>Contact PixelVerse</h1>
        <p>Found a bug or have an idea? Send a message to the PixelVerse team.</p>
      </div>
      <div className="contact-layout">
        <section className="gallery-panel" aria-labelledby="contact-heading">
          <h2 id="contact-heading" className="gallery-section-title">Send a message</h2>
          <form id="contact-form" className="contact-form" ref={formRef} onSubmit={sendMessage}>
            <label htmlFor="contact-name">Your name</label>
            <input id="contact-name" name="name" autoComplete="name" minLength="2" maxLength="80" required />
            <label htmlFor="contact-email">Email for a reply</label>
            <input id="contact-email" name="email" type="email" autoComplete="email" maxLength="254" required />
            <label htmlFor="contact-category">What is this about?</label>
            <select id="contact-category" name="category" required defaultValue="">
              <option value="">Choose a category</option>
              <option value="bug">A bug</option>
              <option value="account">My account</option>
              <option value="feedback">Feedback or an idea</option>
              <option value="other">Something else</option>
            </select>
            <label htmlFor="contact-message">Your message</label>
            <textarea id="contact-message" name="message" rows="8" minLength="10" maxLength="4000" required placeholder="Tell us what happened or what you would like to see." />
            <div className="contact-honeypot" aria-hidden="true">
              <label htmlFor="contact-website">Website</label>
              <input id="contact-website" name="website" tabIndex="-1" autoComplete="off" />
            </div>
            <p className="contact-hint">For bugs, include the page and steps to reproduce it. Please do not send passwords or app passwords.</p>
            {result && <p id="contact-status" className="contact-status" role="status" aria-live="polite" data-kind={result.kind}>{result.message}</p>}
            <button id="contact-submit" className="btn btn--sun" type="submit" disabled={sending}>{sending ? 'Sending…' : 'Send message'}</button>
          </form>
        </section>
        <aside className="contact-side" aria-label="More ways to get help">
          <div className="gallery-panel">
            <span className="gallery-badge">NEED A HAND?</span>
            <h2>Keep creating</h2>
            <p>Follow the drawing and saving guides, including what to do when cloud services are unavailable.</p>
            <a className="btn btn--ghost" href="guides.html">Read guides</a>
          </div>
          <div className="gallery-panel">
            <span className="gallery-badge">COMMUNITY</span>
            <h2>Explore PixelVerse</h2>
            <p>{finalFeaturesEnabled ? 'Browse shared art and see the current drawing challenges.' : 'Browse shared art in the Gallery.'}</p>
            <div className="contact-links">
              <a href="gallery.html">Gallery →</a>
              {finalFeaturesEnabled && <><a href="town-square.html">Town Square →</a><a href="challenges.html">Challenges →</a></>}
            </div>
          </div>
        </aside>
      </div>
    </main>
  </>;
}

createRoot(document.getElementById('root')).render(<ContactPage />);
