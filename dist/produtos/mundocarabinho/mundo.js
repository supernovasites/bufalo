(()=>{'use strict';
 const backdrops={'Turquesa e rosa':'#def2ee','Rosé':'#f4dfe6','Marinho e lima':'#e0e7f2','Lima e azul':'#eaf1cd','Azul royal':'#e0e8f7','Rosa chiclete':'#f8dfe8','Verde água':'#dceee5','Rosa':'#f5deea','Azul':'#dcebf7','Azul claro':'#e7e9f8','Creme':'#f3eadb','Preto':'#e3e7e6','Areia':'#eee8df','Laranja':'#f9e3d3','Amarelo':'#f8efc8','Nuvem':'#f2e4ec','Pistache':'#e8eed7','Pitaya':'#f5dce9','Chocolate':'#ede1d8','Magenta':'#efdae5','Céu':'#deedf7','Verde':'#e1edda'};
 const backdrop=v=>backdrops[v?.name]||'#eef2e6';
 const money=value=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(value);
 function updatePrice(card,variant){card.querySelector('[data-full-price]').textContent=money(variant.price);card.querySelector('[data-price]').textContent=money(Math.round(variant.price*100*.9)/100)}
 document.querySelectorAll('[data-product-card]').forEach(card=>{
  const variants=JSON.parse(document.getElementById(card.dataset.variants).textContent),image=card.querySelector('.product-photo img'),photo=card.querySelector('.product-photo'),buy=card.querySelector('.buy-link'),buttons=[...card.querySelectorAll('[data-variant]')];
  buttons.forEach(button=>button.style.setProperty('--variant-backdrop',backdrop(variants[Number(button.dataset.variant)])));
  const selected=buttons.find(button=>button.getAttribute('aria-pressed')==='true');
  card.style.setProperty('--product-backdrop',backdrop(variants[Number(selected?.dataset.variant||0)]));
  buttons.forEach(button=>button.addEventListener('click',()=>{const v=variants[Number(button.dataset.variant)];if(!v?.available)return;card.style.setProperty('--product-backdrop',backdrop(v));const url=new URL(v.url);if(v.sku)url.searchParams.set('sku',v.sku);url.searchParams.set('utm_campaign','mundocarabinho');image.src='/produtos/mundocarabinho/'+v.image;image.alt=card.querySelector('h3').textContent+' · '+v.name;photo.href=buy.href=url.href;card.querySelector('[data-color]').textContent=v.name;updatePrice(card,v);buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));}));
 });
 const cards=[...document.querySelectorAll('[data-product-card]')],filters=[...document.querySelectorAll('[data-filter]')];filters.forEach(button=>button.addEventListener('click',()=>{cards.forEach(card=>card.hidden=button.dataset.filter!=='todos'&&card.dataset.category!==button.dataset.filter);filters.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));const count=cards.filter(c=>!c.hidden).length;document.querySelector('[data-result-count]').textContent=count+(count===1?' modelo para descobrir':' modelos para descobrir');}));
})();
