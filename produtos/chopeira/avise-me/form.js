(()=>{'use strict';
const $=id=>document.getElementById(id),form=$('availability-form'),phone=$('phone'),button=$('submit'),feedback=$('feedback'),parentOrigin='https://loja.bufalogrowler.com.br';
let busy=false;const id=crypto.randomUUID();
function localDigits(value){let digits=value.replace(/\D/g,'');if(digits.length>11&&digits.startsWith('55'))digits=digits.slice(2);return digits.slice(0,11);}
function maskPhone(value){const d=localDigits(value);if(!d)return '';if(d.length<3)return '('+d;const number=d.slice(2),middle=number.slice(1,number.length>8?5:4),last=number.slice(number.length>8?5:4);return '('+d.slice(0,2)+') '+number[0]+(middle?'.'+middle:'')+(last?'-'+last:'');}
function reportSize(){if(parent!==window)parent.postMessage({type:'bg-chopeira-waitlist-size',height:Math.ceil(document.body.getBoundingClientRect().height)},parentOrigin);}
phone.addEventListener('input',()=>{phone.value=maskPhone(phone.value);phone.setCustomValidity('');});
form.addEventListener('submit',async event=>{event.preventDefault();if(busy)return;const digits=localDigits(phone.value);if(!/^[1-9]{2}9\d{8}$/.test(digits)){phone.setCustomValidity('Informe o WhatsApp celular com DDD e 9 dígitos, por exemplo (91) 9.9999-9999.');phone.reportValidity();return;}if(!form.reportValidity())return;
busy=true;button.disabled=true;button.textContent='Enviando…';feedback.hidden=true;const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
try{const response=await fetch('/api/chopeira-survey',{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json'},signal:controller.signal,body:JSON.stringify({id,name:$('name').value.trim(),phone:digits,reasons:['proximo-lote'],other:'',device:matchMedia('(max-width:767px)').matches?'mobile':matchMedia('(max-width:1024px)').matches?'tablet':'desktop',consent:true,website:$('website').value})});const result=await response.json();if(!response.ok||result.ok!==true)throw Error(result.error||'Não foi possível salvar. Tente novamente.');form.hidden=true;feedback.className='success';feedback.textContent='Cadastro recebido! Avisaremos pelo WhatsApp quando a chopeira estiver disponível.';
}catch(error){feedback.className='error';feedback.textContent=error.name==='AbortError'?'Não foi possível confirmar o cadastro. Tente novamente.':error.message||'Não foi possível salvar. Tente novamente.';
}finally{clearTimeout(timer);feedback.hidden=false;busy=false;button.disabled=false;button.textContent='Avise-me';reportSize();}});
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&parent!==window)parent.postMessage({type:'bg-chopeira-waitlist-close'},parentOrigin);});
if(typeof ResizeObserver==='function')new ResizeObserver(reportSize).observe(document.body);addEventListener('load',reportSize);reportSize();
})();
