(() => {
'use strict';
const products=[...document.querySelectorAll('[data-product-card]')].map(card=>card.dataset.productName);if(!products.length)return;
const toast=document.createElement('aside');toast.id='gift-inspiration-toast';toast.hidden=true;toast.setAttribute('aria-label','Sugestão de presente ilustrativa');
const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('aria-hidden','true');const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d','M13 2c1 5-3 6-3 9 0 1 1 2 2 2 2 0 3-2 3-4 3 3 5 6 4 9-1 3-4 4-7 4s-7-2-7-6c0-4 3-7 4-8-1 4 1 5 2 4-1-4 3-6 2-10Z');path.setAttribute('fill','#db783c');icon.append(path);
const text=document.createElement('span'),label=document.createElement('small');label.textContent='Sugestão de presente · exemplo ilustrativo';toast.append(icon,text,label);document.body.append(toast);
const choose=list=>list[Math.floor(Math.random()*list.length)];let names=[];
function schedule(){setTimeout(()=>{if(!document.hidden&&!document.querySelector('dialog[open]')){text.textContent='Sugestão para '+choose(names)+': '+choose(products);toast.hidden=false;setTimeout(()=>{toast.hidden=true;},2000);}schedule();},5000+Math.floor(Math.random()*10001));}
fetch('present-names.json').then(response=>response.json()).then(data=>{names=data.filter(name=>typeof name==='string'&&name.length<24&&!/\s/.test(name));if(names.length)schedule();}).catch(()=>{});
})();
