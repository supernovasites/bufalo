(() => {
'use strict';
const bar=document.getElementById('boasfestas-coupon-bar');
const remaining=bar?.querySelector('[data-coupon-remaining]');
const timer=bar?.querySelector('[data-coupon-timer]');
const feedback=bar?.querySelector('[data-coupon-feedback]');
let state=null,offset=0,busy=false;
function draw(data){
  state=data;
  offset=Date.parse(data.server_now)-Date.now();
  if(remaining) remaining.textContent=data.remaining+' cupons';
  if(timer){const seconds=Math.max(0,Math.ceil(Date.parse(data.expires_at)-Date.now()-offset));const days=Math.ceil(seconds/86400);timer.textContent=seconds?days+' '+(days===1?'dia':'dias'):'Ofertas encerradas';}
}
async function refresh(){
  try{
    const response=await fetch('/api/boasfestas-coupons',{cache:'no-store'});
    if(!response.ok)throw Error('Não foi possível atualizar o cupom.');
    draw(await response.json());
  }catch(error){if(feedback)feedback.textContent=error.message;}
}
async function copy(){
  if(busy)throw Error('Aguarde a cópia atual.');
  busy=true;
  try{
    if(!state)await refresh();
    if(!state||state.remaining<=0||Date.parse(state.expires_at)<=Date.now()+offset)throw Error('Os cupons acabaram ou as ofertas expiraram.');
    if(navigator.clipboard?.writeText&&window.isSecureContext)await navigator.clipboard.writeText('BOASFESTAS10');
    else{
      const field=document.createElement('textarea');
      field.value='BOASFESTAS10';field.setAttribute('readonly','');field.style.cssText='position:fixed;opacity:0';
      document.body.append(field);field.select();
      const copied=document.execCommand('copy');field.remove();
      if(!copied)throw Error('Não foi possível copiar o cupom.');
    }
    const id=crypto.randomUUID?.()||String(Date.now())+'-'+Math.random().toString(16).slice(2);
    const response=await fetch('/api/boasfestas-coupons',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id})});
    const data=await response.json();
    if(!response.ok){if(data.remaining!==undefined)draw(data);throw Error(data.error||'Não foi possível registrar o cupom.');}
    draw(data);
    if(feedback)feedback.textContent='Cupom BOASFESTAS10 copiado!';
  }finally{busy=false;}
}
window.boasfestasCoupon={copy};
refresh();
setInterval(refresh,30000);
})();