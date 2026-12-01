(() => {
  document.querySelectorAll('#live-acai-bowl .acai-thumbnail').forEach(button => {
    button.addEventListener('click', () => {
      const card=button.closest('.product'), image=card.querySelector('.product-image img');
      image.src=button.dataset.image;
      image.alt='Açaí Bowl 500ml — '+button.dataset.color;
      card.querySelector('[data-acai-color]').textContent=button.dataset.color;
      card.querySelector('.banni-color').textContent=button.dataset.color;
      card.dataset.variantKey=button.dataset.acaiKey;
      card.dataset.basePrice=button.dataset.price;
      card.dataset.originalPrice=button.dataset.original;
      card.querySelector('.price').textContent=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(Math.round(Number(button.dataset.price)*90)/100);
      card.querySelector('.old s').textContent=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(Number(button.dataset.price));
      card.querySelectorAll('a').forEach(link=>link.href=button.dataset.href);
      card.querySelectorAll('.acai-thumbnail').forEach(thumb=>thumb.setAttribute('aria-pressed',String(thumb===button)));
    });
  });
})();
