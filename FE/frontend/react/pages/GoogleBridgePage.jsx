import React, { useEffect, useRef, useState } from 'react';

const allowedOrigin = /^http:\/\/(?:localhost|127\.0\.0\.1):(?:5173|5174|5501)$/;

export default function GoogleBridgePage() {
  const button = useRef(null);
  const [status, setStatus] = useState('Loading Google sign-in…');

  useEffect(() => {
    const returnUrl = new URLSearchParams(location.search).get('returnUrl');
    const linkCode = location.hash.startsWith('#link-intent=')
      ? decodeURIComponent(location.hash.slice('#link-intent='.length)) : null;
    if (linkCode) history.replaceState(null, '', location.pathname + location.search);

    let destination;
    try { destination = new URL(returnUrl); } catch { /* A PixelVerse page URL is required. */ }
    if (!destination || !allowedOrigin.test(destination.origin) ||
      !/\/(?:blank|image|gallery|challenges)\.html$/.test(destination.pathname) ||
      location.origin !== 'http://localhost:5173') {
      setStatus('This return page is not recognized. Go back to PixelVerse and start sign-in again.');
      return;
    }

    let active = true, script, promptTimer;
    const controller = new AbortController();
    async function loadGoogle() {
      try {
        const response = await fetch('/api/auth/config', { signal: controller.signal });
        const config = await response.json();
        if (!response.ok || !config.googleClientId) throw new Error('Google sign-in is unavailable.');
        if (!active) return;
        script = document.createElement('script');
        script.src = 'https://accounts.google.com/gsi/client';
        script.async = true;
        script.onload = () => {
          if (!active || !button.current) return;
          window.google.accounts.id.initialize({
            client_id: config.googleClientId,
            use_fedcm_for_button: true,
            callback: async ({ credential }) => {
              if (typeof credential !== 'string' || !active) return;
              setStatus('Completing sign-in…');
              try {
                const result = await fetch(linkCode ? '/api/auth/complete-google-link' : '/api/auth/google-transfer', {
                  method: 'POST', headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ credential, audienceOrigin: destination.origin, ...(linkCode ? { code: linkCode } : {}) }),
                });
                const data = await result.json().catch(() => ({}));
                if (!result.ok) throw new Error(data.error || `Google sign-in failed (HTTP ${result.status}).`);
                if (!linkCode && !data.code) throw new Error('Google sign-in did not receive a return code.');
                destination.hash = linkCode ? 'google-linked' : `google-transfer=${encodeURIComponent(data.code)}`;
                setStatus('Returning to your canvas…');
                location.replace(destination.href);
              } catch (error) { if (active) setStatus(error.message); }
            },
          });
          window.google.accounts.id.renderButton(button.current, {
            theme: 'filled_black', size: 'large', width: 260,
            click_listener: () => {
              const promptMessage = 'Choose your Google account in the browser prompt.';
              setStatus(promptMessage);
              clearTimeout(promptTimer);
              promptTimer = setTimeout(() => {
                if (active) setStatus(current => current === promptMessage
                  ? 'No Google prompt appeared? Open PixelVerse at http://localhost:5173 in Chrome or Edge and try again.' : current);
              }, 12000);
            },
          });
          setStatus('Choose your Google account to continue.');
        };
        script.onerror = () => { if (active) setStatus('Google sign-in could not load. Try again.'); };
        document.head.appendChild(script);
      } catch (error) { if (active && error.name !== 'AbortError') setStatus(error.message); }
    }
    void loadGoogle();
    return () => { active = false; controller.abort(); clearTimeout(promptTimer); script?.remove(); };
  }, []);

  return <main className="pv-account">
    <section className="pv-account__dialog" aria-label="PixelVerse Google sign-in">
      <header><span>PIXELVERSE / ACCOUNT</span></header>
      <div className="pv-account__content">
        <h3>Continue with Google</h3>
        <p id="google-bridge-status" role="status">{status}</p>
        <div className="pv-account__google"><div id="google-bridge-button" ref={button} /></div>
      </div>
    </section>
  </main>;
}
