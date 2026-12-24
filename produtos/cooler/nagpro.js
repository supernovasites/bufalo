(()=>{
 'use strict';
 const data=JSON.parse(document.querySelector('#cooler-products').textContent),money=cents=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(cents/100),popup=document.querySelector('#cooler-popup');
 const endpoint='/api/nagpro-performance';
 const record=event=>fetch(endpoint,{method:'POST',keepalive:true,body:event}).then(r=>r.ok).catch(()=>false),visit=record('visit');
 const track=event=>visit.then(ok=>{if(ok)record(event);});
 document.addEventListener('click',event=>{const link=event.target.closest('[data-event]');if(link)track(link.dataset.event);});
 document.querySelectorAll('#duvidas details').forEach(details=>details.addEventListener('toggle',()=>{if(details.open)track('faq');}));
 function selectModel(card,slug){
  const hard=card.classList.contains('hard-card'),product=(hard?data.hard:data.soft).find(p=>p.slug===slug);if(!product)return;
  card.dataset.productId=product.id;
  const img=card.querySelector('[data-product-image] img');img.src=product.image;img.alt=product.name+' '+product.capacity;
  card.querySelector('[data-product-title]').textContent=product.name+' '+product.capacity;
  card.querySelector('[data-product-description]').textContent=product.description;
  card.querySelector('[data-model-label]').textContent=hard?product.capacity:product.name+' '+product.capacity;
  card.querySelectorAll('[data-model]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.model===slug)));
  const specs=product.specs.map(text=>{const li=document.createElement('li');li.textContent=text;return li;});card.querySelector('[data-product-specs]').replaceChildren(...specs);
  card.querySelector('[data-product-note]').textContent=hard?'Medidas externas: '+product.dimensions+'. Confira o espaço para abrir a tampa.':'Cor: '+product.color+'. Formato flexível e alça de ombro para acompanhar o seu caminho.';
  card.querySelector('[data-full-price]').textContent=money(product.priceCents);card.querySelector('[data-discount-price]').textContent=money(Math.round(product.priceCents*(100-data.discountPercent)/100));
  const link=card.querySelector('[data-product-link]'),isNagpro4=product.slug==='nagpro4';
  link.textContent='Quero meu '+product.name;
  if(isNagpro4){link.href='/produtos/cooler/avise-me/?modelo=nagpro4';link.target='_self';link.dataset.coolerAvailability='';delete link.dataset.event;}
  else{link.href=product.url;link.target='_blank';link.dataset.event='store';delete link.dataset.coolerAvailability;}
  const notice=card.querySelector('.availability-button');if(notice){notice.href='/produtos/cooler/avise-me/?modelo='+product.slug;notice.hidden=isNagpro4;}
  const video=card.querySelector('video');if(video){video.pause();video.poster='/produtos/cooler/media/'+product.video+'.webp';video.querySelector('source').src='/produtos/cooler/media/'+product.video+'.mp4';video.dataset.changed='true';if(card.querySelector('.nag-video').open){video.load();video.dataset.changed='false';}}
 }
 document.querySelectorAll('.cooler-card').forEach(card=>card.querySelectorAll('[data-model]').forEach(button=>button.addEventListener('click',()=>selectModel(card,button.dataset.model))));
 document.querySelectorAll('.nag-video').forEach(details=>details.addEventListener('toggle',()=>{const video=details.querySelector('video');if(!details.open)video.pause();else if(video.dataset.changed==='true'){video.load();video.dataset.changed='false';}}));
 const hero=document.querySelector('#hero-video'),reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 async function playHero(){if(!hero||reducedMotion||document.hidden||!hero.paused)return;hero.muted=true;try{await hero.play();}catch{}}
 if(hero){if(reducedMotion){hero.autoplay=false;hero.pause();}hero.addEventListener('canplay',playHero);window.addEventListener('pageshow',playHero);playHero();}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)document.querySelectorAll('video').forEach(video=>video.pause());else playHero();});
 let savedOverflow='',savedScroll={left:0,top:0};
 function openOffer(){if(!popup||typeof popup.showModal!=='function'||document.querySelector('dialog[open]'))return;savedOverflow=document.body.style.overflow;savedScroll={left:window.scrollX,top:window.scrollY};popup.showModal();document.body.style.overflow='hidden';window.scrollTo(savedScroll.left,savedScroll.top);}
 function closeOffer(){if(popup?.open)popup.close();}
 popup?.querySelector('[data-popup-close]').addEventListener('click',closeOffer);
 popup?.addEventListener('close',()=>{document.body.style.overflow=savedOverflow;window.scrollTo(savedScroll.left,savedScroll.top);});
 popup?.addEventListener('click',event=>{const box=popup.getBoundingClientRect();if(event.target===popup&&(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom))closeOffer();});
 document.querySelectorAll('[data-open-offer]').forEach(button=>button.addEventListener('click',openOffer));
 async function copyCoupon(button){
  const original=button.textContent;button.disabled=true;
  try{
   try{await navigator.clipboard.writeText(data.coupon);}catch{const input=document.createElement('textarea');input.value=data.coupon;input.setAttribute('readonly','');input.style.cssText='position:fixed;opacity:0;pointer-events:none';(button.closest('dialog')||document.body).append(input);try{input.select();if(!document.execCommand('copy'))throw Error('Copy unavailable');}finally{input.remove();}}
   button.textContent='Cupom copiado!';document.querySelector('#coupon-status').textContent='Cupom COOLER20 copiado. Aplique na compra na loja.';if(popup?.open)setTimeout(closeOffer,600);
  }catch{const message='Use o código COOLER20 na compra na loja.';document.querySelector('#coupon-status').textContent=message;if(button.closest('dialog'))popup.querySelector('.popup-feedback').textContent=message;button.textContent='COOLER20 · tente copiar novamente';}
  finally{button.disabled=false;setTimeout(()=>{button.textContent=original;},2500);}
 }
 document.querySelectorAll('[data-copy-coupon]').forEach(button=>button.addEventListener('click',()=>copyCoupon(button)));
 setTimeout(openOffer,600);
 // Real per-page visitors, with the same 90-second online window used by /chopeira.
 const shortcut=document.querySelector('.cooler-shortcut'),label=shortcut?.querySelector('[data-shortcut-label]'),icon=shortcut?.querySelector('[data-shortcut-icon]'),started=Date.now();let visitor,stats=null,updatedAt=0,heartbeatTimer,paintTimer,controller;
 try{visitor=localStorage.getItem('bg-cooler-activity-visitor');}catch{}
 if(!/^[a-f0-9-]{36}$/i.test(visitor||'')){visitor=crypto.randomUUID();try{localStorage.setItem('bg-cooler-activity-visitor',visitor);}catch{}}
 async function heartbeat(){if(document.hidden)return;controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),8000);try{const response=await fetch('/api/cooler-activity',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({visitor}),signal:controller.signal});const value=response.ok?await response.json():null;stats=value?.available?value:null;updatedAt=Date.now();}catch{stats=null;}finally{clearTimeout(timeout);}}
 function paint(){if(!label)return;const elapsed=(Date.now()-started)/1000,showCount=elapsed>=15&&(elapsed-15)%15<4&&!document.hidden&&!document.querySelector('dialog[open]')&&stats&&Date.now()-updatedAt<90000&&Number.isSafeInteger(stats.todayVisitors)&&stats.todayVisitors>0;const iconMode=showCount?'viewers':'help';if(icon&&icon.dataset.icon!==iconMode){icon.dataset.icon=iconMode;icon.innerHTML=showCount?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>':'?';}label.textContent=showCount?stats.todayVisitors.toLocaleString('pt-BR')+' '+(stats.todayVisitors===1?'pessoa viu':'pessoas viram')+' os coolers hoje':'Tirar dúvidas!';shortcut.setAttribute('aria-label',showCount?label.textContent+'. Tirar dúvidas sobre os coolers.':'Tirar dúvidas sobre os coolers');}
 function start(){clearInterval(heartbeatTimer);clearInterval(paintTimer);heartbeat();paint();heartbeatTimer=setInterval(heartbeat,30000);paintTimer=setInterval(paint,1000);}
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)heartbeat();paint();});addEventListener('pagehide',()=>{clearInterval(heartbeatTimer);clearInterval(paintTimer);controller?.abort();});addEventListener('pageshow',event=>{if(event.persisted)start();});start();
})();

