(() => {
  'use strict';
  const section = document.getElementById('ontap-possibilities');
  if (!section) return;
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
