(() => {
  'use strict';
  const popup=document.getElementById('delivery-notice');
  if(!popup||typeof popup.showModal!=='function')return;
  let previousFocus,previousOverflow;
  const open=()=>{
    if(popup.open)return;
    if(document.querySelector('dialog[open]'))return;
    previousFocus=document.activeElement;
    previousOverflow=document.body.style.overflow;
    popup.showModal();
    document.body.style.overflow='hidden';
  };
  popup.querySelector('#delivery-notice-acknowledge').addEventListener('click',()=>popup.close());
  popup.addEventListener('close',()=>{
    document.body.style.overflow=previousOverflow;
    previousFocus?.focus({preventScroll:true});
  });
  // Open on every visit; acknowledgement applies to this page view only.
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',open,{once:true});
  else open();
})();
