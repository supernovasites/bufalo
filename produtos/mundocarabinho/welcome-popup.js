(()=>{'use strict';
 const popup=document.getElementById('carabinho-welcome');if(!popup||!popup.dataset.coupon)return;
 const copy=popup.querySelector('[data-copy-coupon]'),status=popup.querySelector('[data-coupon-status]');let previousOverflow='',previousFocus,timer,busy=false;
 function open(){if(popup.open||document.querySelector('dialog[open]'))return;previousFocus=document.activeElement;previousOverflow=document.body.style.overflow;popup.showModal();document.body.style.overflow='hidden'}
 function close(){clearTimeout(timer);if(popup.open)popup.close()}
 popup.querySelector('[data-close-welcome]').addEventListener('click',close);
 popup.addEventListener('click',event=>{if(event.target!==popup)return;const b=popup.getBoundingClientRect();if(event.clientX<b.left||event.clientX>b.right||event.clientY<b.top||event.clientY>b.bottom)close()});
 popup.addEventListener('close',()=>{clearTimeout(timer);document.body.style.overflow=previousOverflow;previousFocus?.focus({preventScroll:true})});
 async function copyText(text){if(navigator.clipboard?.writeText&&window.isSecureContext){await navigator.clipboard.writeText(text);return}const input=document.createElement('textarea');input.value=text;input.setAttribute('readonly','');input.style.cssText='position:fixed;opacity:0';document.body.append(input);input.select();const ok=document.execCommand('copy');input.remove();if(!ok)throw Error('Clipboard unavailable')}
 copy.addEventListener('click',async()=>{if(busy)return;busy=true;copy.disabled=true;try{await copyText(popup.dataset.coupon);copy.textContent='Cupom copiado!';status.textContent='Pronto! Use o cupom no carrinho da loja.';timer=setTimeout(close,1000)}catch{busy=false;copy.disabled=false;copy.textContent='Tentar copiar novamente';status.textContent='Não foi possível copiar. Cupom: '+popup.dataset.coupon}});
 window.setTimeout(open,600);
})();