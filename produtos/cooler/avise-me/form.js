(()=>{'use strict';
const $=id=>document.getElementById(id),form=$('availability-form'),model=$('model'),phone=$('phone'),button=$('submit'),feedback=$('feedback');
const images={
 nagpro4:['NagPRO 4','https://cdn.awsli.com.br/800x800/1237/1237589/produto/348351397/cooler-18--5--g3n64xfqia.png'],
 nagpro6:['NagPRO 6','https://cdn.awsli.com.br/800x800/1237/1237589/produto/348094223/nagpuri-42l-frseyomzqq.png'],
 nagpro8:['Super NagPRO 8','https://cdn.awsli.com.br/800x800/1237/1237589/produto/348363232/-----editar---camping--14--03bj6qu4vx.png']
};
const requested=new URLSearchParams(location.search).get('modelo');if(Object.hasOwn(images,requested))model.value=requested;
function render(){const image=$('product-image');image.src=images[model.value][1];image.alt=images[model.value][0];size();}
const allowed=['https://bufalogrowler.com.br','https://www.bufalogrowler.com.br','https://loja.bufalogrowler.com.br'];
let parentOrigin=location.origin;try{const ref=new URL(document.referrer).origin;if(allowed.includes(ref))parentOrigin=ref;}catch{}
function size(){if(parent!==window)parent.postMessage({type:'bg-cooler-waitlist-size',height:Math.ceil(document.body.getBoundingClientRect().height)},parentOrigin);}
function digits(value){let d=value.replace(/\D/g,'');if(d.length>11&&d.startsWith('55'))d=d.slice(2);return d.slice(0,11);}
function mask(value){const d=digits(value);if(d.length<3)return d?'('+d:'';const n=d.slice(2);return '('+d.slice(0,2)+') '+n.slice(0,1)+(n.length>1?'.'+n.slice(1,5):'')+(n.length>5?'-'+n.slice(5):'');}
let id=crypto.randomUUID(),busy=false;
model.addEventListener('change',render);phone.addEventListener('input',()=>{phone.value=mask(phone.value);phone.setCustomValidity('');});
form.addEventListener('submit',async e=>{e.preventDefault();if(busy)return;const number=digits(phone.value);
 if(!/^[1-9]{2}9\d{8}$/.test(number)){phone.setCustomValidity('Informe um celular com DDD e 9 dígitos.');phone.reportValidity();return;}
 if(!form.reportValidity())return;busy=true;button.disabled=true;button.textContent='Enviando…';feedback.hidden=true;
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
 try{const response=await fetch('/api/cooler-waitlist',{method:'POST',headers:{'Content-Type':'application/json'},signal:controller.signal,body:JSON.stringify({id,model:model.value,name:$('name').value.trim(),phone:number,device:matchMedia('(max-width:767px)').matches?'mobile':matchMedia('(max-width:1024px)').matches?'tablet':'desktop',consent:$('consent').checked,website:$('website').value})});
 const data=await response.json();if(!response.ok||!data.ok)throw Error(data.error||'Não foi possível salvar.');form.hidden=true;feedback.className='success';feedback.textContent='Cadastro recebido! Avisaremos pelo WhatsApp quando este modelo estiver disponível.';
 }catch(error){feedback.className='error';feedback.textContent=error.name==='AbortError'?'Não foi possível confirmar. Tente novamente.':error.message||'Tente novamente.';}
 finally{clearTimeout(timer);feedback.hidden=false;busy=false;button.disabled=false;button.textContent='Avise-me';size();}
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&parent!==window)parent.postMessage({type:'bg-cooler-waitlist-close'},parentOrigin);});
render();if(typeof ResizeObserver==='function')new ResizeObserver(size).observe(document.body);addEventListener('load',size);
})();
