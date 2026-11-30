(() => {
  'use strict';
  const popup = document.getElementById('boasfestas-popup');
  if (!popup || typeof popup.showModal !== 'function') return;

  const coupon = 'BOASFESTAS10';
  const status = popup.querySelector('.popup-status');
  let previousOverflow = '';
  let previousScroll = { left: 0, top: 0 };

  const closePopup = () => {
    if (popup.open) popup.close();
  };

  const copyText = async value => {
    if (navigator.clipboard?.writeText && window.isSecureContext) {
      await navigator.clipboard.writeText(value);
      return;
    }
    const field = document.createElement('textarea');
    field.value = value;
    field.setAttribute('readonly', '');
    field.style.position = 'fixed';
    field.style.opacity = '0';
    document.body.append(field);
    field.select();
    const copied = document.execCommand('copy');
    field.remove();
    if (!copied) throw new Error('Clipboard unavailable');
  };

  popup.querySelector('[data-popup-close]')?.addEventListener('click', closePopup);
  popup.querySelector('[data-popup-shop]')?.addEventListener('click', closePopup);
  const popupCopyButton = popup.querySelector('[data-copy-coupon]');
  popupCopyButton?.addEventListener('click', async () => {
    try {
      await copyText(coupon);
      if (popupCopyButton) popupCopyButton.textContent = coupon;
      if (status) status.textContent = `Cupom ${coupon} copiado.`;
    } catch {
      if (popupCopyButton) popupCopyButton.textContent = coupon;
      if (status) status.textContent = 'Não foi possível copiar. Use o código BOASFESTAS10.';
    }
  });

  const cardCopyButton = document.querySelector('[data-copy-card-coupon]');
  cardCopyButton?.addEventListener('click', async () => {
    const cardStatus = document.querySelector('.card-coupon-status');
    try {
      await copyText(coupon);
      if (cardCopyButton) cardCopyButton.textContent = coupon;
      if (cardStatus) cardStatus.textContent = `Cupom ${coupon} copiado!`;
    } catch {
      if (cardCopyButton) cardCopyButton.textContent = coupon;
      if (cardStatus) cardStatus.textContent = 'Não foi possível copiar. Use o código BOASFESTAS10.';
    }
  });

  popup.addEventListener('click', event => {
    if (event.target !== popup) return;
    const bounds = popup.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) closePopup();
  });
  popup.addEventListener('close', () => {
    document.body.style.overflow = previousOverflow;
    window.scrollTo(previousScroll.left, previousScroll.top);
  });

  window.setTimeout(() => {
    if (document.querySelector('dialog[open]')) return;
    previousOverflow = document.body.style.overflow;
    previousScroll = { left: window.scrollX, top: window.scrollY };
    popup.showModal();
    document.body.style.overflow = 'hidden';
    window.scrollTo(previousScroll.left, previousScroll.top);
  }, 600);
})();
