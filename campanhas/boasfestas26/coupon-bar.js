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
let visits=null;
function showActivity(){
  if(!Number.isSafeInteger(visits)||visits<0)return;
  activityText.textContent=visits.toLocaleString('pt-BR')+' '+(visits===1?'pessoa viu':'pessoas viram')+' as ofertas hoje';
  activity.hidden=false;

}

let busy=false;
function draw(data){
  if(Object.hasOwn(data,'visits_today')){
    visits=Number.isSafeInteger(data.visits_today)&&data.visits_today>=0?data.visits_today:null;
    showActivity();
  }
  if(remaining) remaining.textContent='Cupons ilimitados';
  if(timer) timer.textContent='Sem limite para copiar';
}
async function refresh(){
  try{
    const response=await fetch('/api/boasfestas-coupons',{cache:'no-store'});
    if(!response.ok)throw Error('Não foi possível atualizar o cupom.');
    draw(await response.json());
  }catch{ /* Visitor statistics must not interfere with coupon copying. */ }
}
async function copy(){
  if(busy)throw Error('Aguarde a cópia atual.');
  busy=true;
  try{
    if(navigator.clipboard?.writeText&&window.isSecureContext)await navigator.clipboard.writeText('BOASFESTAS10');
    else{
      const field=document.createElement('textarea');
      field.value='BOASFESTAS10';field.setAttribute('readonly','');field.style.cssText='position:fixed;opacity:0';
      document.body.append(field);field.select();
      const copied=document.execCommand('copy');field.remove();
      if(!copied)throw Error('Não foi possível copiar o cupom.');
    }
    if(feedback)feedback.textContent='Cupom BOASFESTAS10 copiado!';
  }finally{busy=false;}
}
window.boasfestasCoupon={copy};
refresh();
setInterval(refresh,30000);
})();