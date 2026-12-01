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
  document.querySelectorAll('[data-acai-buy]').forEach(button=>{
    let pending=false;
    button.addEventListener('click',async event=>{
      event.preventDefault();if(pending)return;pending=true;
      const card=button.closest('.product'),coupon=card.querySelector('[data-live-acai-coupon]').textContent.trim(),status=card.querySelector('.acai-copy-status'),destination=button.href;
      try{
        try{await navigator.clipboard.writeText(coupon);}
        catch{const field=document.createElement('textarea');field.value=coupon;field.style.cssText='position:fixed;opacity:0';document.body.append(field);let copied=false;try{field.select();copied=document.execCommand('copy');}finally{field.remove();button.focus({preventScroll:true});}if(!copied)throw Error('Copy failed');}
        button.textContent='Cupom copiado!';status.textContent='Abrindo a loja…';
        window.bufaloAnalytics?.track('coupon_copy',{coupon,placement:'live_acai_card'});
        window.setTimeout(()=>window.location.assign(destination),1000);
      }catch{pending=false;status.textContent='Não foi possível copiar. Use '+coupon+' no carrinho.';}
    });
  });
})();
