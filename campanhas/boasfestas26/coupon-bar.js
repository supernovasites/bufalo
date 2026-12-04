(() => {
'use strict';
const bar=document.getElementById('boasfestas-coupon-bar');
const remaining=bar?.querySelector('[data-coupon-remaining]');
const timer=bar?.querySelector('[data-coupon-timer]');
const feedback=bar?.querySelector('[data-coupon-feedback]');
const activity=document.createElement('aside');
activity.id='boasfestas-offer-activity';
activity.hidden=true;
activity.setAttribute('role','status');
activity.setAttribute('aria-live','polite');
const eye=document.createElementNS('http://www.w3.org/2000/svg','svg');
eye.setAttribute('viewBox','0 0 24 24');
eye.setAttribute('aria-hidden','true');
eye.innerHTML='<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>';
const activityText=document.createElement('span');
activity.append(eye,activityText);
document.body.append(activity);
let visits=null,visitsUpdated=0,hideActivity;
function showActivity(){
  if(document.hidden||document.querySelector('dialog[open]')||!Number.isSafeInteger(visits)||visits<1||Date.now()-visitsUpdated>90000)return;
  activityText.textContent=visits.toLocaleString('pt-BR')+' '+(visits===1?'pessoa viu':'pessoas viram')+' as ofertas hoje';
  activity.hidden=false;
  clearTimeout(hideActivity);
  hideActivity=setTimeout(()=>{activity.hidden=true;},3000);
}
setInterval(showActivity,10000);
document.addEventListener('visibilitychange',()=>{if(document.hidden){activity.hidden=true;clearTimeout(hideActivity);}});
let state=null,offset=0,busy=false;
function draw(data){
  if(Object.hasOwn(data,'visits_today')){
    visits=Number.isSafeInteger(data.visits_today)&&data.visits_today>=0?data.visits_today:null;
    visitsUpdated=Date.now();
    if(!visits)activity.hidden=true;
  }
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