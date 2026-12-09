import React, { useLayoutEffect, useRef } from 'react';

export default function ModalShell({ section, label, closeLabel, onClose, onReady }) {
  const contentRef = useRef(null);
  const statusRef = useRef(null);
  useLayoutEffect(() => {
    onReady?.({ content: contentRef.current, status: statusRef.current });
  }, []);
  return <>
    <div className="pv-account__backdrop" onClick={onClose} />
    <section className="pv-account__dialog" role="dialog" aria-modal="true" aria-label={label}>
      <header>
        <span>PIXELVERSE / {section}</span>
        <button type="button" className="btn btn--ghost pv-account__close" aria-label={closeLabel} onClick={onClose}>×</button>
      </header>
      <p ref={statusRef} className="pv-account__status" role="status" hidden />
      <div ref={contentRef} className="pv-account__content" />
    </section>
  </>;
}
