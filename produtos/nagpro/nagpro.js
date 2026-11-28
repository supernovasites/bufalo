const hero = document.querySelector('#hero-video');
const heroToggle = document.querySelector('#hero-toggle');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

async function playHero() {
  hero.src ||= hero.dataset.src;
  try { await hero.play(); } catch { heroToggle.textContent = 'Reproduzir vídeo'; }
}
hero.addEventListener('playing', () => { heroToggle.textContent = 'Pausar vídeo'; });
hero.addEventListener('pause', () => { heroToggle.textContent = 'Reproduzir vídeo'; });
heroToggle.hidden = false;
heroToggle.textContent = 'Reproduzir vídeo';
heroToggle.addEventListener('click', () => {
  if (hero.paused) playHero();
  else hero.pause();
});
reducedMotion.addEventListener('change', ({matches}) => { if (matches) hero.pause(); });
if (!reducedMotion.matches) playHero();

const endpoint = '/api/nagpro-performance';
function record(event) {
  return fetch(endpoint, {method: 'POST', keepalive: true, body: event})
    .then(response => response.ok)
    .catch(() => false);
}
const visit = record('visit');
function recordAfterVisit(event) {
  visit.then(recorded => { if (recorded) record(event); });
}
document.querySelectorAll('[data-event]').forEach(link => {
  link.addEventListener('click', () => recordAfterVisit(link.dataset.event));
});
document.querySelectorAll('#duvidas details').forEach(details => {
  details.addEventListener('toggle', () => { if (details.open) recordAfterVisit('faq'); });
});
document.querySelectorAll('.nag-video').forEach(details => {
  const video = details.querySelector('video');
  details.addEventListener('toggle', () => { if (!details.open) video.pause(); });
});
