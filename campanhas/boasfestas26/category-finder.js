(() => {
  'use strict';
  const root = document.getElementById('festive-finder');
  if (!root) return;
  const toggle = root.querySelector('button');
  const links = root.querySelector('nav');
  const symbol = toggle.querySelector('span');
  function setOpen(open) {
    links.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    symbol.textContent = open ? '−' : '＋';
  }
  toggle.addEventListener('click', () => setOpen(links.hidden));
  links.addEventListener('click', event => {
    if (event.target.closest('a')) { setOpen(false); toggle.focus({preventScroll:true}); }
  });
  document.addEventListener('click', event => { if (!root.contains(event.target)) setOpen(false); });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !links.hidden) { setOpen(false); toggle.focus({preventScroll:true}); }
  });
})();
