(() => {
  'use strict';
  const root = document.getElementById('site-access-summary'), dash = document.getElementById('dashboard');
  if (!root || !dash) return;
  const $ = id => document.getElementById(id);
  const number = value => Number(value || 0).toLocaleString('pt-BR');
  const pageName = page => ({'/':'Homepage','/produtos/chopeira/':'Chopeira','/campanhas/black26/':'Black26','/live/':'Live','/blog/':'Blog'})[page] || page;
  const chartIds = ['summary-pages','summary-daily','summary-devices','summary-page-clicks'];
  let requestId = 0, loaded = false;
  function make(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }
  function bars(id, rows) {
    const list = $(id); list.replaceChildren();
    if (!rows.length) { list.append(make('p','','Nenhuma atividade registrada neste período.')); return; }
    const max = Math.max(1, ...rows.map(row => row.value));
    rows.forEach(item => {
      const row = make('div','metric-bar-row');
      row.append(make('span','',item.label),make('strong','',number(item.value)));
      const track = make('div','metric-bar-track'), fill = make('div','metric-bar-fill');
      fill.style.width = 100 * item.value / max + '%';
      track.append(fill); row.append(track); list.append(row);
    });
  }
  function dailyChart(data) {
    const list = $('summary-daily'); list.replaceChildren();
    if (!data.daily?.length) { list.append(make('p','','Nenhuma atividade registrada neste período.')); return; }
    const byDay = new Map(data.daily.map(row => [row.day,row]));
    const rows = [];
    // Represent days without activity so the timeline has no hidden gaps.
    for (let day = new Date(data.start + 'T00:00:00Z'); day.toISOString().slice(0,10) <= data.end; day.setUTCDate(day.getUTCDate()+1)) {
      const key = day.toISOString().slice(0,10);
      rows.push(byDay.get(key) || {day:key,views:0,clicks:0});
    }
    const max = Math.max(1,...rows.flatMap(row => [Number(row.views),Number(row.clicks)]));
    rows.forEach(item => {
      const day = make('div','summary-day'), bars = make('div','summary-day-bars');
      day.title = item.day.split('-').reverse().join('/') + ': ' + number(item.views) + ' acessos · ' + number(item.clicks) + ' cliques';
      day.setAttribute('aria-label', day.title);
      for (const key of ['views','clicks']) {
        const bar = make('i'); bar.style.height = 100 * Number(item[key] || 0) / max + '%'; bars.append(bar);
      }
      day.append(bars,make('span','',item.day.slice(5).split('-').reverse().join('/'))); list.append(day);
    });
  }
  function clear() {
    chartIds.forEach(id => $(id).replaceChildren());
    for (const id of ['summary-views','summary-clicks','summary-count']) $(id).textContent = '—';
  }
  async function load() {
    if (dash.hidden) return;
    const id = ++requestId;
    clear(); $('summary-reload').disabled = true;
    $('summary-status').textContent = 'Carregando desempenho…';
    try {
      const response = await fetch('/painel/api/site-analytics?days=' + $('summary-days').value + '&device=all&page=all', {cache:'no-store',credentials:'same-origin'});
      const data = await response.json();
      if (id !== requestId || dash.hidden) return;
      if (response.status === 401) { showLogin(); message('Sua sessão expirou. Entre novamente.',true); return; }
      if (!response.ok) throw Error(data.error || 'Não foi possível consultar o desempenho.');
      const pages = [...data.pages];
      $('summary-views').textContent = number(data.views);
      $('summary-clicks').textContent = number(data.clicks);
      $('summary-count').textContent = number(pages.filter(page => Number(page.views) > 0).length);
      const rank = key => pages.filter(page => Number(page[key]) > 0).sort((a,b) => Number(b[key])-Number(a[key]) || a.page.localeCompare(b.page)).slice(0,5).map(page => ({label:pageName(page.page),value:Number(page[key])}));
      bars('summary-pages',rank('views'));
      bars('summary-page-clicks',rank('clicks'));
      bars('summary-devices',(data.devices || []).filter(item => Number(item.clicks)>0).map(item => ({label:({mobile:'Celular',desktop:'Computador',tablet:'Tablet'})[item.device] || item.device,value:Number(item.clicks)})));
      dailyChart(data);
      $('summary-status').textContent = 'Atualizado: ' + new Date().toLocaleString('pt-BR',{timeZone:'America/Belem'});
    } catch (error) { if (id === requestId) { clear(); $('summary-status').textContent = error.message; } }
    finally { if (id === requestId) $('summary-reload').disabled = false; }
  }
  $('summary-days').addEventListener('change',load);
  $('summary-reload').addEventListener('click',load);
  const session = () => {
    if (!dash.hidden && !loaded) { loaded = true; load(); }
    if (dash.hidden) { loaded = false; ++requestId; clear(); $('summary-reload').disabled = false; }
  };
  new MutationObserver(session).observe(dash,{attributes:true,attributeFilter:['hidden']});
  session();
})();
