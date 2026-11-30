(() => {
  'use strict';

  const data = document.getElementById('duo-variants');
  const image = document.getElementById('duo-image');
  const selectedColor = document.getElementById('selected-color');
  const photoLink = document.getElementById('product-photo-link');
  const buyLink = document.getElementById('product-buy');
  const buttons = [...document.querySelectorAll('.swatch[data-variant]')];
  if (!data || !image || !selectedColor || !photoLink || !buyLink) return;

  let variants;
  try { variants = JSON.parse(data.textContent); } catch { return; }

  const couponButton = document.querySelector('[data-copy-card-coupon]');
  const couponStatus = document.querySelector('.card-coupon-status');
  const couponCode = 'BOASFESTAS10';
  const copyCoupon = async () => {
    if (navigator.clipboard?.writeText && window.isSecureContext) {
      await navigator.clipboard.writeText(couponCode);
      return;
    }
    const field = document.createElement('textarea');
    field.value = couponCode;
    field.setAttribute('readonly', '');
    field.style.cssText = 'position:fixed;opacity:0';
    document.body.append(field);
    field.select();
    const copied = document.execCommand('copy');
    field.remove();
    if (!copied) throw new Error('Clipboard unavailable');
  };
  couponButton?.addEventListener('click', async () => {
    try {
      await copyCoupon();
      couponButton.textContent = couponCode;
      if (couponStatus) couponStatus.textContent = 'Cupom ' + couponCode + ' copiado.';
    } catch {
      couponButton.textContent = couponCode;
      if (couponStatus) couponStatus.textContent = 'Não foi possível copiar. Use o código ' + couponCode + '.';
    }
  });

  const productUrl = sku => {
    const url = new URL('https://loja.bufalogrowler.com.br/surti-duo-flow-900ml');
    url.searchParams.set('sku', sku);
    return url.href;
  };

  let imageRevision = 0;
  buttons.forEach(button => {
    button.addEventListener('click', () => {
      const variant = variants[Number(button.dataset.variant)];
      if (!variant) return;

      const revision = ++imageRevision;
      image.style.opacity = '0.35';
      const nextImage = new Image();
      nextImage.onload = () => {
        if (revision !== imageRevision) return;
        image.src = nextImage.src;
        image.alt = `Garrafa Surti Duo Flow 900 ml · ${variant.name}`;
        image.style.opacity = '1';
      };
      nextImage.onerror = () => { if (revision === imageRevision) image.style.opacity = '1'; };
      nextImage.src = `media/${variant.image}`;

      selectedColor.textContent = variant.name;
      photoLink.href = productUrl(variant.sku);
      buyLink.href = productUrl(variant.sku);
      buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    });
  });
})();
