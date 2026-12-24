(()=>{'use strict';
const site='https://bufalogrowler.com.br',origins=['https://bufalogrowler.com.br','https://www.bufalogrowler.com.br','https://loja.bufalogrowler.com.br'];
const base=origins.slice(0,2).includes(location.origin)?location.origin:site;
const models=['nagpro4','nagpro6','nagpro8'];
function openNotice(model,trigger){
 if(!models.includes(model)||document.querySelector('dialog[open]'))return;
 const dialog=document.createElement('dialog');dialog.className='bg-cooler-notice';dialog.setAttribute('aria-label','Avise-me · caixa térmica');
 const style=document.createElement('style');style.textContent='.bg-cooler-notice{box-sizing:border-box;padding:0;border:0;border-radius:10px;background:#fff;color:#17363a;width:min(400px,calc(100vw - 24px));max-width:none;max-height:none;margin:auto;overflow:visible;box-shadow:0 24px 90px #0005}.bg-cooler-notice::backdrop{background:#071b2099}.bg-cooler-notice iframe{display:block;width:100%;height:min(var(--form-height,600px),calc(100dvh - 90px));border:0;border-radius:10px;background:white}.bg-cooler-notice button{position:absolute;right:0;top:-43px;padding:8px 14px;border:1px solid #dce0df;border-radius:999px;background:white;color:#17363a;font:700 13px Arial;cursor:pointer}';
 const close=document.createElement('button');close.type='button';close.textContent='Fechar ×';
 const frame=document.createElement('iframe');frame.title='Cadastro de aviso de disponibilidade';frame.src=base+'/produtos/cooler/avise-me/?modelo='+model;
 if(typeof dialog.showModal!=='function'){location.href=frame.src;return;}
 dialog.append(close,frame);document.head.append(style);document.body.append(dialog);
 const overflow=document.body.style.overflow;
 const receive=e=>{if(e.origin!==base||e.source!==frame.contentWindow)return;
  if(e.data?.type==='bg-cooler-waitlist-size'&&Number.isFinite(e.data.height)&&e.data.height>0&&e.data.height<3000)dialog.style.setProperty('--form-height',Math.ceil(e.data.height)+'px');
  if(e.data?.type==='bg-cooler-waitlist-close'&&dialog.open)dialog.close();
 };
 addEventListener('message',receive);close.addEventListener('click',()=>dialog.close());
 dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();});
 dialog.addEventListener('close',()=>{document.body.style.overflow=overflow;removeEventListener('message',receive);dialog.remove();style.remove();trigger?.focus({preventScroll:true});},{once:true});
 dialog.showModal();document.body.style.overflow='hidden';
}
function init(){
 document.addEventListener('click',e=>{const link=e.target.closest('[data-cooler-availability]');if(!link)return;
  const model=new URL(link.href,location.href).searchParams.get('modelo');if(!models.includes(model))return;e.preventDefault();openNotice(model,link);
 });
 // Optional Loja Integrada installation on the NagPRO product pages.
 if(location.origin==='https://loja.bufalogrowler.com.br'){
  const model=location.pathname.split('/').filter(Boolean)[0];
  if(!models.includes(model)||document.querySelector('[data-cooler-availability]'))return;
  const title=document.querySelector('h1');if(!title)return;
  const link=document.createElement('a');link.dataset.coolerAvailability='';link.href=base+'/produtos/cooler/avise-me/?modelo='+model;link.textContent='Avise-me quando chegar';
  link.style.cssText='display:inline-block;padding:12px 18px;margin:12px 0;background:#17363a;color:white;border-radius:7px;font-weight:700;text-decoration:none';
  title.insertAdjacentElement('afterend',link);
 }
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
