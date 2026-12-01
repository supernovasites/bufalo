(() => {
  'use strict';
  document.querySelectorAll('.black20-copy').forEach(button => {
    button.addEventListener('click', async () => {
      const status = button.parentElement.querySelector('.black20-status');
      try {
        try { await navigator.clipboard.writeText('ONTAP10'); }
        catch {
          const field = document.createElement('textarea');
          field.value = 'ONTAP10'; field.setAttribute('readonly', '');
          field.style.cssText = 'position:fixed;opacity:0';
          document.body.append(field);
          let copied = false;
          try { field.select(); copied = document.execCommand('copy'); }
          finally { field.remove(); button.focus({preventScroll:true}); }
          if (!copied) throw new Error('Copy failed');
        }
        status.textContent = 'Cupom copiado! Use ONTAP10 no carrinho.';
        window.bufaloAnalytics?.track('coupon_copy', {coupon:'ONTAP10'});
      } catch { status.textContent = 'Não foi possível copiar. Digite ONTAP10 no carrinho.'; }
    });
  });
})();
