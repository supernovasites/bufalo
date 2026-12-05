(() => {
  'use strict';

  document.querySelectorAll('[data-product-card]').forEach(card => {
  const data = document.getElementById(card.dataset.variants);
  const image = card.querySelector('.product-photo img');
  const selectedColor = card.querySelector('.variants legend strong');
  const photoLink = card.querySelector('.product-photo');
  const buyLink = card.querySelector('.buy-link');
  const buttons = [...card.querySelectorAll('.swatch[data-variant]')];
  if (!buyLink) return;

  const couponButton = card.querySelector('.card-coupon-copy');
  const couponStatus = card.querySelector('.card-coupon-status');
  const couponCode = 'BOASFESTAS10';
  const copyCoupon = async () => {
    if(window.boasfestasCoupon)return window.boasfestasCoupon.copy();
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
  let copying = false;
  couponButton?.addEventListener('click', async event => {
    event.preventDefault();
    if (copying) return;
    copying = true;
    couponButton.disabled = true;
    try {
      await copyCoupon();
      const label = couponButton.querySelector('span');
      if (label) label.textContent = 'Cupom copiado';
      if (couponStatus) couponStatus.textContent = 'BOASFESTAS10 copiado.';
      window.setTimeout(() => {
        if (label) label.textContent = 'Copiar cupom';
        couponButton.disabled = false;
      }, 2200);
    } catch (error) {
      if (couponStatus) couponStatus.textContent = error.message || 'Não foi possível copiar o cupom. Tente novamente.';
      couponButton.disabled = false;
    } finally {
      copying = false;
    }
  });

  buyLink.addEventListener('click', async event => {
    event.preventDefault();
    if (copying) return;
    copying = true;
    const destination = buyLink.href;
    buyLink.setAttribute('aria-busy', 'true');
    try {
      await copyCoupon();
      if (couponStatus) couponStatus.textContent = 'BOASFESTAS10 copiado. Abrindo o produto…';
      window.location.assign(destination);
    } catch (error) {
      if (couponStatus) couponStatus.textContent = error.message || 'Não foi possível copiar o cupom. Toque em Comprar com desconto para tentar novamente.';
    } finally {
      copying = false;
      buyLink.removeAttribute('aria-busy');
    }
  });

  // Individual color cards share the same coupon flow without a variation picker.
  if (!data || !image || !selectedColor || !photoLink) return;
  let variants;
  try { variants = JSON.parse(data.textContent); } catch { return; }

  const productUrl = (sku, sourceUrl = card.dataset.productUrl) => {
    const url = new URL(sourceUrl);
    url.searchParams.set('sku', sku);
    url.searchParams.set('utm_campaign', 'boasfestas26');
    return url.href;
  };

  const rail = card.querySelector('.swatches');
  const nextColors = card.querySelector('.swatch-next');
  if (rail && nextColors) {
    const updateNextColors = () => {
      nextColors.disabled = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 2;
    };
    nextColors.addEventListener('click', () => {
      rail.scrollBy({ left: Math.max(rail.clientWidth * 0.7, 140), behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    });
    rail.addEventListener('scroll', updateNextColors, { passive: true });
    window.addEventListener('resize', updateNextColors);
    updateNextColors();
  }
  if (rail) {
    let drag = null, suppressClick = false;
    rail.addEventListener('pointerdown', event => {
      if (event.pointerType !== 'mouse' || event.button !== 0) return;
      suppressClick = false;
      drag = { x: event.clientX, scroll: rail.scrollLeft, moved: false };
    });
    rail.addEventListener('pointermove', event => {
      if (!drag) return;
      const distance = event.clientX - drag.x;
      if (Math.abs(distance) > 5) {
        drag.moved = true;
        rail.classList.add('is-dragging');
        rail.setPointerCapture(event.pointerId);
        rail.scrollLeft = drag.scroll - distance;
      }
    });
    const endDrag = () => {
      if (drag) suppressClick = drag.moved;
      drag = null;
      rail.classList.remove('is-dragging');
    };
    rail.addEventListener('pointerup', endDrag);
    rail.addEventListener('pointercancel', endDrag);
    rail.addEventListener('pointerleave', () => { if (drag && !drag.moved) endDrag(); });
    rail.addEventListener('click', event => {
      if (!suppressClick) return;
      suppressClick = false;
      event.preventDefault();
      event.stopImmediatePropagation();
    }, true);
  }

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
        image.alt = `${card.dataset.productName} · ${variant.name}`;
        image.style.opacity = '1';
      };
      nextImage.onerror = () => { if (revision === imageRevision) image.style.opacity = '1'; };
      nextImage.src = /^https:\/\//.test(variant.image) ? variant.image : `media/${variant.image}`;

      selectedColor.textContent = variant.name;
      if(Number.isInteger(variant.price_cents)){
        const money=c=>(c/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
        card.querySelector('.price-original s').textContent=money(variant.price_cents);
        card.querySelector('.duo-price-offer .price').textContent=money(Math.round(variant.price_cents*.9));
      }
      photoLink.href = productUrl(variant.sku, variant.url);
      buyLink.href = productUrl(variant.sku, variant.url);
      buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    });
  });
  });
})();
