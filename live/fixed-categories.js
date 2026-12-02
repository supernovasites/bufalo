(() => {
  const nav = document.querySelector('nav.live-catalog-nav');
  if (!nav) return;
  let drag = null;
  let suppressClick = false;
  nav.addEventListener('dragstart', event => event.preventDefault());
  nav.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    suppressClick = false;
    drag = {id:event.pointerId,x:event.clientX,scroll:nav.scrollLeft,moved:false};
  });
  nav.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.id) return;
    if (!drag.moved && Math.abs(event.clientX - drag.x) < 6) return;
    if (!drag.moved) {
      drag.moved = true;
      nav.setPointerCapture(event.pointerId);
      nav.classList.add('is-dragging');
    }
    event.preventDefault();
    nav.scrollLeft = drag.scroll - (event.clientX - drag.x);
  });
  const finish = event => {
    if (!drag || event.pointerId !== drag.id) return;
    suppressClick = drag.moved;
    if (nav.hasPointerCapture(event.pointerId)) nav.releasePointerCapture(event.pointerId);
    nav.classList.remove('is-dragging');
    drag = null;
  };
  nav.addEventListener('pointerup', finish);
  nav.addEventListener('pointercancel', finish);
  nav.addEventListener('click', event => {
    if (suppressClick) { event.preventDefault(); event.stopPropagation(); suppressClick = false; return; }
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    nav.querySelectorAll('a').forEach(item => item.removeAttribute('aria-current'));
    link.setAttribute('aria-current','location');
  }, true);
})();
