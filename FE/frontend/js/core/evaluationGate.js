import '../../css/evaluationGate.css';

export const finalFeaturesEnabled = import.meta.env.VITE_SHOW_FINAL_FEATURES !== 'false';

export function applyEvaluationGate() {
  if (finalFeaturesEnabled) return;
  document.querySelectorAll('[data-eval2-text]').forEach(element => {
    element.textContent = element.dataset.eval2Text;
  });
  document.querySelectorAll('video[data-pixelverse-tour]').forEach(video => {
    video.poster = '/tutorial/pixelverse-tour-evaluation-2-poster.png?v=20261124-image-export';
    video.querySelector('source').src = '/tutorial/pixelverse-tour-evaluation-2.mp4?v=20261124-image-export';
    video.querySelector('track').src = '/tutorial/pixelverse-tour-evaluation-2.vtt?v=20261124-image-export';
    video.load();
  });
}

if (!finalFeaturesEnabled) {
  document.documentElement.classList.add('pv-evaluation-two');
  const page = location.pathname.split('/').at(-1);
  const params = new URLSearchParams(location.search);
  if (page === 'town-square.html' || page === 'challenges.html' || page === 'changelog.html') {
    location.replace(new URL('gallery.html', location.href));
  } else if ((page === 'blank.html' || page === 'image.html') &&
    (params.has('room') || params.has('challenge'))) {
    location.replace(new URL('blank.html', location.href));
  }
  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', applyEvaluationGate, { once: true });
  else applyEvaluationGate();
}
