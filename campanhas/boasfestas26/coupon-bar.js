(() => {
'use strict';
const bar=document.getElementById('boasfestas-coupon-bar');if(!bar)return;
let state=null,offset=0,busy=false;
const remaining=bar.querySelector('[data-coupon-remaining]'),timer=bar.querySelector('[data-coupon-timer]'),feedback=bar.querySelector('[data-coupon-feedback]'),button=bar.querySelector('[data-bar-copy]');
function draw(data){state=data;offset=Date.parse(data.server_now)-Date.now();remaining.textContent=data.remaining+' cupons restantes';if(data.visits_today!==undefined)bar.querySelector('[data-coupon-visits]').textContent=Number(data.visits_today).toLocaleString('pt-BR');tick();}
function tick(){if(!state)return;const seconds=Math.max(0,Math.ceil((Date.parse(state.expires_at)-Date.now()-offset)/1000));const minutes=Math.floor(seconds/60);timer.textContent=seconds?String(minutes).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0'):'Ofertas encerradas';const disabled=!seconds||state.remaining===0;button.disabled=disabled||busy;document.querySelectorAll('[data-product-card] .buy-link').forEach(link=>link.setAttribute('aria-disabled',String(disabled)));}
async function refresh(){try{const r=await fetch('/api/boasfestas-coupons',{cache:'no-store'});if(!r.ok)throw Error();draw(await r.json());}catch{feedback.textContent='Não foi possível atualizar o saldo.';}}
async function copy(){if(busy)throw Error('Aguarde a cópia atual.');busy=true;try{
 if(!state)await refresh();if(!state||state.remaining<=0||Date.parse(state.expires_at)<=Date.now()+offset)throw Error('Os cupons acabaram ou as ofertas expiraram.');
 if(navigator.clipboard?.writeText&&window.isSecureContext)await navigator.clipboard.writeText('BOASFESTAS10');else{const field=document.createElement('textarea');field.value='BOASFESTAS10';field.style.cssText='position:fixed;opacity:0';document.body.append(field);field.select();const done=document.execCommand('copy');field.remove();if(!done)throw Error('Não foi possível copiar o cupom.');}
 const id=crypto.randomUUID();let response;for(let attempt=0;attempt<2;attempt++){try{response=await fetch('/api/boasfestas-coupons',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id})});break;}catch(error){if(attempt)throw error;}}
 const data=await response.json();if(!response.ok){if(data.remaining!==undefined)draw(data);throw Error(data.error||'Não foi possível atualizar o cupom.');}draw(data);feedback.textContent='Cupom BOASFESTAS10 copiado!';
 }finally{busy=false;tick();}}
window.boasfestasCoupon={copy};button.onclick=()=>copy().catch(error=>{feedback.textContent=error.message;});refresh();setInterval(tick,1000);setInterval(refresh,30000);
})();
