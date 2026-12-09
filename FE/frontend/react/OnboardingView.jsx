import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';

const STORAGE_PREFIX = 'pixelverse-tour-v1:';
export function seenTour(id) { try { return localStorage.getItem(STORAGE_PREFIX + id) === 'done'; } catch { return false; } }
function rememberTour(id) { try { localStorage.setItem(STORAGE_PREFIX + id, 'done'); } catch { /* The guide still works without storage. */ } }
export function visibleTourTarget(selector) {
  const element = document.querySelector(selector);
  if (!element || !element.getClientRects().length || element.closest('[hidden]')) return null;
  if (element.closest('.view:not(.is-active)')) return null;
  const style = getComputedStyle(element);
  return style.visibility === 'hidden' || style.display === 'none' ? null : element;
}

export default function OnboardingView({ tours, controller }) {
  const [menuOpen, setMenuOpen] = useState(false), [available, setAvailable] = useState([]);
  const [active, setActive] = useState(null), [steps, setSteps] = useState([]), [index, setIndex] = useState(0);
  const [layout, setLayout] = useState(null);
  const activeRef = useRef(null), launcherRef = useRef(null), menuRef = useRef(null), cardRef = useRef(null), nextRef = useRef(null);

  function close(markSeen = true) {
    if (activeRef.current && markSeen) rememberTour(activeRef.current.id);
    activeRef.current = null;
    setActive(null); setSteps([]); setIndex(0); setLayout(null);
    document.body.classList.remove('pv-tour-open');
    requestAnimationFrame(() => launcherRef.current?.focus({ preventScroll: true }));
  }
  function start(id) {
    const tour = tours.find(item => item.id === id);
    if (!tour) return false;
    const availableSteps = tour.steps.filter(step => visibleTourTarget(step.target));
    if (!availableSteps.length) return false;
    activeRef.current = tour;
    setActive(tour); setSteps(availableSteps); setIndex(0); setMenuOpen(false);
    document.body.classList.add('pv-tour-open');
    return true;
  }
  function move(delta) {
    if (!activeRef.current) return;
    if (delta > 0 && index === steps.length - 1) { close(); return; }
    setIndex(value => Math.max(0, Math.min(steps.length - 1, value + delta)));
  }
  controller.start = start;
  controller.close = close;
  controller.isActive = () => Boolean(activeRef.current);

  function place() {
    if (!active || !steps[index] || !cardRef.current) return;
    const target = visibleTourTarget(steps[index].target);
    if (!target) { close(false); return; }
    const bounds = target.getBoundingClientRect(), width = window.innerWidth, height = window.innerHeight;
    const x = Math.max(6, bounds.left - 5), y = Math.max(6, bounds.top - 5);
    const right = Math.min(width - 6, bounds.right + 5), bottom = Math.min(height - 6, bounds.bottom + 5);
    const rect = (left, top, w, h) => ({ left, top, width: Math.max(0, w), height: Math.max(0, h) });
    const cardWidth = cardRef.current.offsetWidth, cardHeight = cardRef.current.offsetHeight, margin = 12;
    let left, top;
    if (width < 700) { left = Math.max(margin, (width - cardWidth) / 2); const bottomPosition = height - cardHeight - margin; top = bottomPosition < bottom + margin && y >= cardHeight + margin * 2 ? margin : bottomPosition; }
    else if (width - right >= cardWidth + 24) { left = right + 12; top = y; }
    else if (x >= cardWidth + 24) { left = x - cardWidth - 12; top = y; }
    else if (height - bottom >= cardHeight + 24) { left = x; top = bottom + 12; }
    else { left = x; top = y - cardHeight - 12; }
    setLayout({ shades: [rect(0, 0, width, y), rect(0, y, x, bottom - y), rect(right, y, width - right, bottom - y), rect(0, bottom, width, height - bottom)],
      focus: rect(x, y, right - x, bottom - y), card: { left: Math.max(margin, Math.min(left, width - cardWidth - margin)), top: Math.max(margin, Math.min(top, height - cardHeight - margin)) } });
  }
  useLayoutEffect(() => {
    if (!active || !steps[index]) return;
    const target = visibleTourTarget(steps[index].target);
    if (!target) { close(false); return; }
    target.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'auto' });
    const frame = requestAnimationFrame(() => { place(); nextRef.current?.focus({ preventScroll: true }); });
    return () => cancelAnimationFrame(frame);
  }, [active, index, steps]);
  useEffect(() => {
    let frame;
    const schedule = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(place); };
    window.addEventListener('resize', schedule); window.addEventListener('scroll', schedule, true);
    return () => { cancelAnimationFrame(frame); window.removeEventListener('resize', schedule); window.removeEventListener('scroll', schedule, true); };
  }, [active, index, steps]);
  useEffect(() => {
    const pointer = event => { if (menuOpen && !menuRef.current?.contains(event.target) && event.target !== launcherRef.current) setMenuOpen(false); };
    const key = event => {
      if (!activeRef.current) { if (event.key === 'Escape') setMenuOpen(false); return; }
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(); }
      if (event.key === 'ArrowRight') { event.preventDefault(); event.stopPropagation(); move(1); }
      if (event.key === 'ArrowLeft') { event.preventDefault(); event.stopPropagation(); move(-1); }
      if (event.key === 'Tab') {
        const controls = [...cardRef.current?.querySelectorAll('button:not(:disabled)') || []];
        const position = controls.indexOf(document.activeElement);
        if (event.shiftKey && position <= 0) { event.preventDefault(); controls.at(-1)?.focus(); }
        else if (!event.shiftKey && position === controls.length - 1) { event.preventDefault(); controls[0]?.focus(); }
      }
    };
    document.addEventListener('pointerdown', pointer); document.addEventListener('keydown', key, true);
    return () => { document.removeEventListener('pointerdown', pointer); document.removeEventListener('keydown', key, true); };
  }, [menuOpen, active, index, steps]);
  function toggleMenu() {
    if (!menuOpen) setAvailable(tours.filter(tour => tour.steps.some(step => visibleTourTarget(step.target))).map(tour => tour.id));
    setMenuOpen(value => !value);
  }
  const step = steps[index];
  return <><button ref={launcherRef} type="button" className="pv-tour-launcher" aria-label="Open PixelVerse guided tours" aria-expanded={menuOpen} hidden={Boolean(active)} onClick={toggleMenu}>? Guide</button>
    <div ref={menuRef} className="pv-tour-menu" hidden={!menuOpen} role="group" aria-label="Guided tours"><strong>CHOOSE A GUIDE</strong>{tours.map(tour => <button type="button" key={tour.id} data-tour-id={tour.id} hidden={!available.includes(tour.id)} onClick={() => start(tour.id)}>{tour.title}</button>)}<a href="guides.html">Read all guides →</a></div>
    <div className="pv-tour-layer" hidden={!active}>{[0, 1, 2, 3].map(i => <div key={i} className="pv-tour-shade" style={layout?.shades[i]} />)}<div className="pv-tour-focus" style={layout?.focus} /><section ref={cardRef} className="pv-tour-card" role="dialog" aria-modal="true" aria-label="PixelVerse guided tour" style={layout?.card}><span className="pv-tour-kicker">{active && `${active.title.toUpperCase()} · ${index + 1} / ${steps.length}`}</span><h2>{step?.title}</h2><p>{step?.text}</p><div className="pv-tour-actions"><button type="button" className="btn btn--ghost" disabled={index === 0} onClick={() => move(-1)}>Back</button><button type="button" className="btn btn--ghost" onClick={() => close()}>Skip</button><button ref={nextRef} type="button" className="btn btn--sun" onClick={() => move(1)}>{index === steps.length - 1 ? 'Finish' : 'Next'}</button></div></section></div>
  </>;
}
