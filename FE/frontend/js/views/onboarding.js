import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import OnboardingView, { seenTour, visibleTourTarget } from '../../react/OnboardingView.jsx';

export function createOnboarding(tours) {
  const requested = new URLSearchParams(location.search).get('tour');
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  const controller = {};
  flushSync(() => root.render(React.createElement(OnboardingView, { tours, controller })));
  let timer;

  function start(id) { clearTimeout(timer); return controller.start(id); }
  function close(markSeen = true) { clearTimeout(timer); controller.close(markSeen); }
  function maybeStart(id, attempts = 0) {
    if (controller.isActive() || (requested && requested !== id) || (!requested && seenTour(id))) return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (controller.isActive() || (!requested && seenTour(id))) return;
      const tour = tours.find(item => item.id === id);
      if (!tour?.steps.some(step => visibleTourTarget(step.target))) return;
      if (document.body.classList.contains('is-modal-open') || document.querySelector('.forge-overlay')) {
        if (attempts < 5) maybeStart(id, attempts + 1);
        return;
      }
      start(id);
    }, 550);
  }
  function destroy() { clearTimeout(timer); root.unmount(); host.remove(); document.body.classList.remove('pv-tour-open'); }
  return { start, maybeStart, close, isActive: () => controller.isActive(), destroy };
}
