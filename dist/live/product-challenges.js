(() => {
  document.addEventListener('click', event => {
    const link = event.target.closest('a[data-product-challenge]');
    if (!link) return;
    const id = link.dataset.productChallenge;
    const tab = document.getElementById('tab-' + id);
    const panel = document.getElementById('puzzle-' + id);
    if (!tab || !panel) return;
    event.preventDefault();
    tab.click();
    const heading = document.getElementById('photo-gallery-title');
    (heading || panel).scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});
    tab.focus({preventScroll:true});
  });
})();
