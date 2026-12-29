(() => {
  let visitor;
  try {
    visitor=localStorage.getItem('bg-scroll-user-v2') || crypto.randomUUID();
    localStorage.setItem('bg-scroll-user-v2',visitor);
  } catch { visitor=crypto.randomUUID(); }
  let latest, busy=false, pending=false, couponTimer;
  const stockHost=document.querySelector('.daily-live-coupon');
  const stockLabel=document.createElement('span');
  stockLabel.className='live-stock-label';
  stockLabel.hidden=true;
  stockHost?.append(stockLabel);
  function render(data) {
    latest=data;
    if(data.completions) document.querySelectorAll('[data-puzzle-count]').forEach(badge=>{
      const count=data.completions[badge.dataset.puzzleCount] ?? 0;
      const label=count.toLocaleString('pt-BR')+(count===1?' conclusão hoje':' conclusões hoje');
      if(badge.textContent!==label) badge.textContent=label;
      badge.hidden=false;
    });
    if(Number.isInteger(data.stock?.remaining)) stockLabel.textContent=data.stock.remaining.toLocaleString('pt-BR')+' cupons restantes';
    else stockHost?.classList.remove('show-stock');
    const views=document.querySelector('.live-view-count');
    if(views) views.textContent=data.views.toLocaleString('pt-BR')+' pessoas Online';
  }
  function showStock() {
    if(document.hidden) return;
    clearTimeout(couponTimer);
    if(!Number.isInteger(latest?.stock?.remaining)) stockLabel.textContent='Atualizando saldo…';
    stockLabel.hidden=false;
    stockHost?.classList.add('show-stock');
    couponTimer=setTimeout(clearDisplays,3000);
  }
  async function refresh(claim=false) {
    if(busy) { if(claim) pending=true; return; }
    busy=true;
    let success=false;
    try {
      const response=await fetch('/live/api/activity',{
        method:claim?'POST':'GET',cache:'no-store',credentials:'same-origin',
        ...(claim?{headers:{'Content-Type':'application/json'},body:JSON.stringify({visitor}),keepalive:true}:{})
      });
      if(!response.ok) throw Error('activity');
      render(await response.json());
      success=true;
      if(claim && Number.isInteger(latest?.stock?.remaining)) showStock();
    } catch { /* Keep the last confirmed count; retry on the next refresh. */ if(claim) pending=true; }
    finally {
      busy=false;
      if(success && pending) { pending=false;refresh(true); }
    }
  }
  document.addEventListener('live:puzzle-complete',()=>refresh());
  const copySelector='#copy-daily-live-coupon,.selection .with-coupon,.reward-coupon button';
  function record(event) {
    const target=event.target.closest?.(copySelector);
    if(!target || target.disabled) return;
    if(event.type==='keydown' && (!target.matches('.with-coupon') || !['Enter',' '].includes(event.key) || event.repeat)) return;
    showStock();
    refresh(true);
  }
  document.addEventListener('click',record,true);
  document.addEventListener('keydown',record,true);
  function clearDisplays() {
    clearTimeout(couponTimer);
    stockHost?.classList.remove('show-stock'); stockLabel.hidden=true;
  }
  // Show coupon balance for 3 seconds every 10 seconds.
  setInterval(()=>{
    if(document.hidden || !Number.isInteger(latest?.stock?.remaining)) return;
    showStock();
  },10000);
  setInterval(()=>{if(!document.hidden) { const claim=pending;pending=false;refresh(claim); }},5000);
  document.addEventListener('visibilitychange',()=>{clearDisplays();if(!document.hidden)refresh();});
  const bar=document.querySelector('.purchase-bar');
  if(bar && typeof ResizeObserver!=='undefined') new ResizeObserver(()=>{
    document.documentElement.style.setProperty('--live-bar-height',bar.getBoundingClientRect().height+'px');
  }).observe(bar);
  refresh();
})();
