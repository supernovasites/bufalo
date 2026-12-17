(() => {
  'use strict';
  const popup = document.getElementById('black26-popup');
  if (!popup) return;

  const currentCoupon=()=>window.BufaloHomeCoupon?.get()||{code:'BOASFESTAS10',percent:10};
  function paintCoupon(){const value=currentCoupon(),title=popup.querySelector('#black26-popup-copy'),code=popup.querySelector('[data-home-popup-code]');if(title)title.textContent='Seu presente com '+value.percent+'% OFF';if(code)code.textContent=value.code;}
  paintCoupon();window.addEventListener('bufalo:home-coupon',paintCoupon);
  const copyButton = popup.querySelector('[data-copy-boasfestas]');
  copyButton.addEventListener('click', async () => {
    copyButton.disabled = true;
    try {
      try {
        await navigator.clipboard.writeText(currentCoupon().code);
      } catch {
        const field = document.createElement('textarea');
        field.value = currentCoupon().code;
        field.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
        popup.appendChild(field);
        try {
          field.select();
          if (!document.execCommand('copy')) throw new Error('Copy failed');
        } finally { field.remove(); }
      }
      popup.close();
    } catch {
      copyButton.textContent = 'Tentar copiar cupom novamente';
    } finally { copyButton.disabled = false; }
  });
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
