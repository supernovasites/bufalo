(() => {
'use strict';
const popup=document.getElementById('delivery-notice'),signup=document.getElementById('chopeira-waitlist');
if(!popup||!signup||typeof popup.showModal!=='function')return;
let previousFocus,previousOverflow,requestId;
for(const dialog of [popup,signup]){
dialog.querySelector('[data-notice-close]').addEventListener('click',()=>dialog.close());
dialog.addEventListener('close',()=>{if(popup.open||signup.open)return;document.body.style.overflow=previousOverflow;previousFocus?.focus({preventScroll:true});});
}
document.getElementById('waitlist-open').addEventListener('click',()=>{popup.close();signup.showModal();});
const form=document.getElementById('waitlist-form'),feedback=document.getElementById('waitlist-feedback');
const phoneInput=document.getElementById('waitlist-phone');
phoneInput.addEventListener('input',()=>{
let digits=phoneInput.value.replace(/\D/g,'');
if(digits.length===13&&digits.startsWith('55'))digits=digits.slice(2);
digits=digits.slice(0,11);
phoneInput.value=digits.length<=2?(digits?'('+digits:''):'('+digits.slice(0,2)+') '+digits.slice(2,3)+(digits.length>3?'.'+digits.slice(3,7):'')+(digits.length>7?'-'+digits.slice(7):'');
});
form.addEventListener('submit',async event=>{
event.preventDefault();if(!form.reportValidity())return;
const button=form.querySelector('[type="submit"]');button.disabled=true;feedback.textContent='Salvando seu cadastro…';requestId ||= crypto.randomUUID();
try{
const response=await fetch('/api/chopeira-waitlist',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:requestId,product:form.dataset.product,name:form.elements.name.value,phone:form.elements.phone.value,email:form.elements.email.value,observation:form.elements.observation.value,consent:form.elements.consent.checked,device:matchMedia('(max-width: 600px)').matches?'mobile':matchMedia('(max-width: 1024px)').matches?'tablet':'desktop'})});
const data=await response.json();if(!response.ok)throw new Error(data.error||'Não foi possível salvar. Tente novamente.');
requestId=undefined;
const title=document.createElement('h2');title.id='waitlist-title';title.tabIndex=-1;title.textContent='Cadastro realizado!';
const message=document.createElement('p');message.textContent='Você terá prioridade para comprar no próximo lote. Avisaremos assim que a chopeira estiver disponível.';
const done=document.createElement('button');done.type='button';done.className='waitlist-done';done.textContent='Entendi';done.addEventListener('click',()=>signup.close());
signup.querySelector('.waitlist-content').replaceChildren(title,message,done);title.focus({preventScroll:true});
}catch(error){feedback.textContent=error.message;}finally{button.disabled=false;}
});
const start=()=>{if(document.querySelector('dialog[open]'))return;previousFocus=document.activeElement;previousOverflow=document.body.style.overflow;popup.showModal();document.body.style.overflow='hidden';};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
