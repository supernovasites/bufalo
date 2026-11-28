const hero = document.querySelector('#hero-video');
const heroToggle = document.querySelector('#hero-toggle');
let pausedByUser = false;

async function playHero() {
  if (pausedByUser || document.hidden || !hero.paused) return;
  hero.muted = true;
  try { await hero.play(); } catch { heroToggle.textContent = 'Reproduzir vídeo'; }
}

hero.addEventListener('playing', () => { heroToggle.textContent = 'Pausar vídeo'; });
hero.addEventListener('pause', () => { heroToggle.textContent = 'Reproduzir vídeo'; });
heroToggle.hidden = false;
heroToggle.textContent = hero.paused ? 'Reproduzir vídeo' : 'Pausar vídeo';
heroToggle.addEventListener('click', () => {
  pausedByUser = !hero.paused;
  if (pausedByUser) hero.pause();
  else playHero();
});
hero.addEventListener('canplay', playHero);
window.addEventListener('pageshow', playHero);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) hero.pause();
  else playHero();
});
playHero();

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
