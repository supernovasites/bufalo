(() => {
  'use strict';
  const section = document.getElementById('ontap-possibilities');
  if (!section) return;
  const grid = section.querySelector('.ontap-video-grid');
  const cards = [...grid.querySelectorAll('[data-ontap-video-card]')];
  const orderKey = 'bg-ontap-video-order';
  let previousOrder = cards.map(card => card.querySelector('video').id).join(',');
  try { previousOrder = sessionStorage.getItem(orderKey) || previousOrder; } catch {}
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  const order = () => cards.map(card => card.querySelector('video').id).join(',');
  if (cards.length > 1 && order() === previousOrder) cards.push(cards.shift());
  grid.append(...cards);
  try { sessionStorage.setItem(orderKey, order()); } catch {}
  const videos = [...section.querySelectorAll('video')];
  section.querySelectorAll('[data-ontap-video-card]').forEach(card => {
    const video = card.querySelector('video');
    const button = card.querySelector('[data-ontap-video-play]');
    const status = card.querySelector('[role="status"]');
    if (!video || !button) return;
    video.controls = false;
    button.hidden = false;
    const recover = () => {
      button.hidden = false;
      button.disabled = false;
      button.removeAttribute('aria-busy');
      if (status) status.textContent = 'Não foi possível iniciar o vídeo. Toque para tentar novamente.';
    };
    button.addEventListener('click', async () => {
      if (button.disabled) return;
      button.disabled = true;
      button.setAttribute('aria-busy', 'true');
      if (status) status.textContent = '';
      video.muted = false;
      video.defaultMuted = false;
      video.volume = 1;
      video.controls = true;
      try {
        // Invoked directly inside the gesture so mobile browsers allow audible playback.
        await video.play();
        button.hidden = true;
        video.focus({preventScroll:true});
      } catch { recover(); }
      finally { button.disabled = false; button.removeAttribute('aria-busy'); }
    });
    video.addEventListener('play', () => videos.forEach(other => { if (other !== video) other.pause(); }));
    video.addEventListener('error', recover);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) videos.forEach(video => video.pause());
  });
})();
