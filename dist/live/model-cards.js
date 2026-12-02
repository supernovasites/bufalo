(() => {
  const money=value=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(value);
  document.querySelectorAll('.variant-model-card').forEach(card=>{
    const rail=card.querySelector('.model-thumbnails'),next=card.querySelector('.model-variant-next');
    if(!rail)return;
    const thumbs=[...rail.querySelectorAll('.model-thumbnail')];
    thumbs.forEach(button=>button.addEventListener('click',()=>{
      const data=button.dataset,base=Number(data.price),image=card.querySelector('.product-image img');
      image.src=data.image;image.alt=card.dataset.productName+' — '+data.color;
      card.querySelector('[data-model-color]').textContent=data.color;
      card.dataset.variantKey=data.optionKey;card.dataset.basePrice=String(base);card.dataset.originalPrice=String(base);
      card.querySelector('.old s').textContent=money(base);
      card.querySelector('.price').textContent=money(Math.round(base*(100-Number(card.dataset.discount||10)))/100);
      const sizes=card.querySelector('.live-card-sizes');sizes.textContent='Tamanhos: '+data.sizes;sizes.hidden=!data.sizes;
      card.querySelector('.card-image-note').hidden=data.illustrative!=='true';
      card.querySelector('.old [data-price-from]').hidden=data.priceFrom!=='true';
      card.querySelectorAll('a.product-photo-link,a.product-cta').forEach(link=>link.href=data.href);
      thumbs.forEach(thumb=>thumb.setAttribute('aria-pressed',String(thumb===button)));
    }));
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const update=()=>{next.disabled=rail.scrollLeft+rail.clientWidth>=rail.scrollWidth-2;};
    next.addEventListener('click',()=>rail.scrollBy({left:Math.max(rail.clientWidth*.7,140),behavior:reduced.matches?'instant':'smooth'}));
    rail.addEventListener('scroll',update,{passive:true});new ResizeObserver(update).observe(rail);update();
    let drag=null,block=false;
    rail.addEventListener('pointerdown',event=>{event.stopPropagation();if(event.pointerType!=='mouse'||event.button!==0)return;block=false;drag={x:event.clientX,left:rail.scrollLeft,moved:false};});
    rail.addEventListener('pointermove',event=>{if(!drag)return;const dx=event.clientX-drag.x;if(Math.abs(dx)>5||drag.moved){drag.moved=true;block=true;rail.setPointerCapture(event.pointerId);rail.scrollLeft=drag.left-dx;rail.classList.add('is-dragging');}});
    const finish=()=>{drag=null;rail.classList.remove('is-dragging');};
    rail.addEventListener('pointerup',finish);rail.addEventListener('pointercancel',finish);rail.addEventListener('lostpointercapture',finish);
    rail.addEventListener('pointerleave',()=>{if(drag&&!drag.moved)finish();});
    rail.addEventListener('click',event=>{if(block){event.preventDefault();event.stopImmediatePropagation();block=false;}},true);
    rail.addEventListener('dragstart',event=>event.preventDefault());
  });
})();
