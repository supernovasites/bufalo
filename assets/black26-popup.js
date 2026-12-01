(() => {
  'use strict';
  const popup = document.getElementById('black26-popup');
  if (!popup) return;

  // Campaign days follow Belem time, regardless of the visitor's timezone.
  const day = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Belem', weekday: 'short'
  }).format(new Date());
  const weekend = day === 'Sat' || day === 'Sun';
  const images = [
    ['black-bufalo-acai-bowl', 'Black Búfalo: Açaí Bowl. Grátis colher personalizada.'],
    ['black-bufalo-tulipa-confraria', 'Black Búfalo: Tulipa Confraria.'],
    ['black-bufalo-pitaya', 'Black Búfalo: coleção Rosa Pitaya. Até 30% OFF.']
  ];
  let currentImage = Math.floor(Math.random() * images.length);
  try {
    const previous = sessionStorage.getItem('bufalo_black26_banner');
    if (previous !== null && /^\d+$/.test(previous) && Number(previous) < images.length) currentImage = (Number(previous) + 1) % images.length;
    sessionStorage.setItem('bufalo_black26_banner', String(currentImage));
  } catch {}
  const image = popup.querySelector('img');
  const showImage = () => {
    const [file, description] = images[currentImage];
    image.alt = description;
    image.src = '/assets/campaigns/black26/' + file + '.webp';
  };
  if (weekend) {
    image.src = '/assets/campaigns/bufalo-weekend.jpg';
    image.alt = 'Oferta Búfalo Weekend';
    popup.setAttribute('aria-label', 'Oferta Búfalo Weekend');
    popup.querySelector('#black26-popup-copy').textContent = 'Aproveite as ofertas Búfalo Weekend nas chopeiras.';
    popup.querySelectorAll('a').forEach(link => {
      link.href = '/boasfestas26';
      link.setAttribute('aria-label', 'Ver lançamentos');
    });
  } else {
    image.src = '/campanhas/boasfestas26/media/boasfestas-popup.webp';
    image.alt = 'Surti Duo Flow para presentear nas Boas Festas.';
    popup.setAttribute('aria-label', 'Presente de Boas Festas com desconto');
    popup.querySelector('#black26-popup-copy').textContent = 'Lançamentos com 10% OFF';

    popup.querySelectorAll('a').forEach(link => {
      link.href = '/boasfestas26';
      link.setAttribute('aria-label', 'Ver lançamentos');
    });
  }

  let previousOverflow, previousScroll;
  const restoreScroll = () => { if (previousScroll) window.scrollTo({...previousScroll, behavior: 'instant'}); };
  popup.querySelector('[data-black26-close]').addEventListener('click', () => popup.close());
  popup.addEventListener('click', event => {
    const bounds = popup.getBoundingClientRect();
    if (event.target === popup && (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom)) popup.close();
  });
  popup.addEventListener('close', () => {
    document.body.style.overflow = previousOverflow || '';
    restoreScroll();
  });
  setTimeout(() => {
    if (document.querySelector('dialog[open]')) return;
    previousOverflow = document.body.style.overflow;
    previousScroll = {left: window.scrollX, top: window.scrollY};
    popup.showModal();
    document.body.style.overflow = 'hidden';
    restoreScroll();
  }, 600);
})();
