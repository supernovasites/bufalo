(() => {
  let visitor;
  try {
    visitor=localStorage.getItem('bg-scroll-user-v2') || crypto.randomUUID();
    localStorage.setItem('bg-scroll-user-v2',visitor);
  } catch { visitor=crypto.randomUUID(); }
  let latest, busy=false, pending=false;
  const stockHost=document.querySelector('.daily-live-coupon');
  const stockLabel=document.createElement('span');
  stockLabel.className='live-stock-label';
  stockLabel.hidden=true;
  stockHost?.append(stockLabel);
  function render(data) {
    latest=data;
    if(Number.isInteger(data.stock?.remaining)) stockLabel.textContent=data.stock.remaining.toLocaleString('pt-BR')+' cupons restantes';
    else stockHost?.classList.remove('show-stock');
    const views=document.querySelector('.live-view-count');
    if(views) views.textContent=data.views.toLocaleString('pt-BR')+' pessoas hoje';
  }
  async function refresh(claim=false) {
    if(busy) { if(claim) pending=true; return; }
    busy=true;
    try {
      const response=await fetch('/live/api/activity',{
        method:claim?'POST':'GET',cache:'no-store',credentials:'same-origin',
        ...(claim?{headers:{'Content-Type':'application/json'},body:JSON.stringify({visitor}),keepalive:true}:{})
      });
      if(!response.ok) throw Error('activity');
      render(await response.json());
    } catch { /* Keep the last confirmed count; retry on the next refresh. */ if(claim) pending=true; }
    finally { busy=false; }
  }
  const copySelector='#copy-daily-live-coupon,.selection .with-coupon,.reward-coupon button';
  function record(event) {
    const target=event.target.closest?.(copySelector);
    if(!target || target.disabled) return;
    if(event.type==='keydown' && (!target.matches('.with-coupon') || !['Enter',' '].includes(event.key) || event.repeat)) return;
    refresh(true);
  }
  document.addEventListener('click',record,true);
  document.addEventListener('keydown',record,true);
  let couponTimer, viewsTimer;
  function clearDisplays() {
    clearTimeout(couponTimer);clearTimeout(viewsTimer);
    stockHost?.classList.remove('show-stock'); stockLabel.hidden=true;
    document.querySelector('.live-cash-floating')?.classList.remove('show-views');
  }
  // Intervals measure the time between display starts: 10s/3s and 15s/5s.
  setInterval(()=>{
    if(document.hidden || !Number.isInteger(latest?.stock?.remaining)) return;
    stockLabel.hidden=false; stockHost?.classList.add('show-stock');
    couponTimer=setTimeout(()=>{stockHost?.classList.remove('show-stock');stockLabel.hidden=true;},3000);
  },10000);
  setInterval(()=>{
    if(document.hidden || !latest || latest.views<1) return;
    const cash=document.querySelector('.live-cash-floating');
    if(!cash?.classList.contains('is-visible')) return;
    let label=cash.querySelector('.live-view-count');
    if(!label) { label=document.createElement('span');label.className='live-view-count';label.setAttribute('aria-hidden','true');cash.append(label); }
    label.textContent=latest.views.toLocaleString('pt-BR')+' pessoas hoje';
    cash.classList.add('show-views');
    viewsTimer=setTimeout(()=>cash.classList.remove('show-views'),5000);
  },15000);
  setInterval(()=>{if(!document.hidden) { const claim=pending;pending=false;refresh(claim); }},5000);
  document.addEventListener('visibilitychange',()=>{clearDisplays();if(!document.hidden)refresh();});
  const bar=document.querySelector('.purchase-bar');
  if(bar && typeof ResizeObserver!=='undefined') new ResizeObserver(()=>{
    document.documentElement.style.setProperty('--live-bar-height',bar.getBoundingClientRect().height+'px');
  }).observe(bar);
  refresh();
})();
