(()=>{'use strict';
 const fallback={code:'BOASFESTAS10',percent:10,version:0};let settings={...fallback},observer,busy=false;const states=new WeakMap();
 const valid=value=>value&&typeof value.code==='string'&&/^[A-Z0-9_-]{1,40}$/.test(value.code)&&Number.isInteger(value.percent)&&value.percent>=1&&value.percent<=99;
 const money=cents=>(cents/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
 function parsePrice(text){const prices=[...text.matchAll(/R\$\s*([\d.]+,\d{2})/g)];return prices.length?Math.round(Number(prices.at(-1)[1].replaceAll('.','').replace(',','.'))*100):null;}
 const discount=(cents,percent)=>Math.round(cents*(100-percent)/100);
 function render(){
  observer?.disconnect();
  try{for(const price of document.querySelectorAll('.card .price')){
   const card=price.closest('.card'),owned=price.querySelector('[data-home-discount]');let record=states.get(price);
   if(!record||!owned&&price.innerHTML!==record.markup){const preserved=owned?Number(price.dataset.homeBaseCents):null,base=Number.isSafeInteger(preserved)&&preserved>0?preserved:parsePrice(price.textContent);if(!Number.isSafeInteger(base)||base<=0)continue;record={base,markup:null};}
   const signature=record.base+'|'+settings.code+'|'+settings.percent;if(owned&&record.signature===signature){record.markup=price.innerHTML;states.set(price,record);continue;}
   const old=document.createElement('del'),current=document.createElement('strong'),copy=document.createElement('button');old.className='home-original-price';old.textContent=money(record.base);old.setAttribute('aria-label','Preço sem cupom: '+money(record.base));current.className='home-discount-price';current.dataset.homeDiscount='';current.textContent=money(discount(record.base,settings.percent));current.setAttribute('aria-label','Preço com cupom: '+current.textContent);copy.type='button';copy.className='home-card-coupon';copy.dataset.homeCopy='';copy.setAttribute('aria-label','Copiar cupom '+settings.code);copy.title='Copiar cupom';copy.textContent='Desconto usando o cupom '+settings.code;
   price.classList.add('home-coupon-price');price.dataset.homeBaseCents=String(record.base);price.replaceChildren(old,current,copy);card.querySelectorAll('.installments').forEach(item=>item.hidden=true);record.markup=price.innerHTML;record.signature=signature;states.set(price,record);
  }}finally{observer?.observe(document.body,{subtree:true,childList:true,characterData:true});}
 }
 function apply(value){if(!valid(value))return;settings={code:value.code,percent:value.percent,version:value.version};render();window.dispatchEvent(new CustomEvent('bufalo:home-coupon',{detail:{...settings}}));}
 async function refresh(){if(busy||document.hidden)return;busy=true;try{const response=await fetch('/api/home-coupon',{cache:'no-store',credentials:'omit'});if(response.ok)apply(await response.json());}catch{}finally{busy=false;}}
 async function copyCoupon(button){const code=settings.code;button.disabled=true;try{try{await navigator.clipboard.writeText(code);}catch{const input=document.createElement('textarea');input.value=code;input.style.cssText='position:fixed;opacity:0';document.body.append(input);try{input.select();if(!document.execCommand('copy'))throw Error('copy');}finally{input.remove();}}button.textContent='Cupom copiado!';}catch{button.textContent='Tentar copiar '+code;}finally{button.disabled=false;setTimeout(()=>{if(button.isConnected)button.textContent='Desconto usando o cupom '+settings.code;},1800);}}
 window.BufaloHomeCoupon={get:()=>({...settings}),refresh};
 function mount(){try{const initial=JSON.parse(document.getElementById('home-coupon-config')?.textContent||'null');if(valid(initial))settings=initial;}catch{}observer=new MutationObserver(render);render();refresh();document.addEventListener('click',event=>{const button=event.target.closest?.('[data-home-copy]');if(button)copyCoupon(button);});document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});window.addEventListener('focus',refresh);window.addEventListener('storage',event=>{if(event.key==='bufalo-home-coupon-version')refresh();});setInterval(refresh,30000);}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
