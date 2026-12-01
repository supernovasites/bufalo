(() => {
  const button=document.getElementById('copy-daily-live-coupon');
  const code=document.getElementById('daily-live-coupon');
  const feedback=document.getElementById('feedback');
  if(!button||!code)return;
  button.addEventListener('click',async()=>{
    const coupon=code.textContent.trim();
    try{
      try{await navigator.clipboard.writeText(coupon);}
      catch{
        const field=document.createElement('textarea');field.value=coupon;field.setAttribute('readonly','');field.style.cssText='position:fixed;opacity:0';document.body.append(field);
        let copied=false;try{field.select();copied=document.execCommand('copy');}finally{field.remove();button.focus({preventScroll:true});}
        if(!copied)throw Error('Copy failed');
      }
      button.textContent='Copiado!';
      feedback.textContent='Cupom '+coupon+' copiado. Use no carrinho para obter 10% de desconto.';
      window.bufaloAnalytics?.track('coupon_copy',{coupon,placement:'live_purchase_bar'});
    }catch{feedback.textContent='Não foi possível copiar. Digite '+coupon+' no carrinho.';}
  });
})();
