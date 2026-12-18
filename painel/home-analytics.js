(() => {
  'use strict';
  const root = document.getElementById('homepage-analytics');
  const dash = document.getElementById('dashboard');
  if (!root || !dash) return;
  const $ = id => document.getElementById(id);
  const number = n => Number(n || 0).toLocaleString('pt-BR');
  const sectionNames = {
    'botoes-flutuantes':'Botões flutuantes','homepage':'Homepage','cabecalho':'Cabeçalho','rodape':'Rodapé','navegacao':'Navegação',
    'banner-principal':'Banner principal','aventura':'Vídeo aventura','lancamentos':'Lançamentos',
    'mais-vendidos':'Os mais pedidos','categorias':'Compre por categoria','acessorios':'Tampas e acessórios',
    'ofertas-do-mes':'Achados do mês','momentos-bufalo':'Bons encontros',
    'camping-bufalo':'Explore com a Búfalo','blog':'Blog Búfalo','moda-bufalo':'Vista Búfalo',
    'manada-instagram':'Instagram','mc-converter':'ManadaCash'
  };
  const sectionTitle = key => sectionNames[key] || (key.startsWith('popup-') ? 'Popup: ' + key.slice(6).replace(/-/g,' ') : key.replace(/-/g,' '));
  $('click-page').value = '/';
  $('click-days').value = '1';
  const today = new Intl.DateTimeFormat('en-CA',{timeZone:'America/Belem',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  for (const id of ['click-start','click-end']) { $(id).value = today; $(id).max = today; }
  function dateControls() {
    const custom = $('click-days').value === 'custom' && $('click-page').value !== 'nagpro';
    $('click-start-label').hidden = !custom;
    $('click-end-label').hidden = !custom;
  }
  dateControls();
  const pageName = page => {
    const option = [...$('click-page').options].find(option=>option.value===page);
    if(option)return option.textContent;
    return ({'/mundocarabinho/':'Mundo Carabinho','/blog/artigo/':'Artigo do blog','/live/encerrada/':'Live encerrada','/manadaone/encerrada/':'Manada One encerrada'})[page] || page.split('/').filter(Boolean).at(-1)?.replace(/\.html$/,'').replace(/[-_]/g,' ').replace(/^./,letter=>letter.toUpperCase()) || 'Homepage';
  };
  let loaded = false, currentData = null, currentRequest = 0;
  function make(tag,cls,text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
  }
  function setStatus(text, error) {
    $('click-status').textContent = text;
    $('click-status').style.color = error ? '#a32920' : '';
  }
  function bars(list, container) {
    const node = $(container);
    node.replaceChildren();
    if (!list.length) { node.append(make('p','','Sem cliques neste período.')); return; }
    const max = Math.max(1,...list.map(r => Number(r.clicks)));
    list.forEach(item => {
      const row = make('div','metric-bar-row');
      row.append(make('span','',sectionTitle(item.section)),make('strong','',number(item.clicks)));
      const track = make('div','metric-bar-track');
      const fill = make('div','metric-bar-fill');
      fill.style.width = (100 * Number(item.clicks) / max).toFixed(1) + '%';
      track.append(fill); row.append(track); node.append(row);
    });
  }
  function drawDaily(rows) {
    const root = $('click-daily');
    root.replaceChildren();
    if (!rows.length) { root.append(make('span','','Ainda sem dados.')); return; }
    const max = Math.max(1,...rows.map(row=>Number(row.clicks)));
    rows.forEach(row => {
      const day = make('div','metrics-day');
      const bar = make('div','metrics-day-bar');
      bar.style.height = (5 + 95 * Number(row.clicks)/max) + '%';
      day.title = row.day + ': ' + number(row.clicks) + ' cliques / ' + number(row.views) + ' visitas';
      day.setAttribute('aria-label',day.title);
      day.append(bar,make('span','',row.day.slice(5).replace('-','/')));
      root.append(day);
    });
  }
  const faqTopicLabels = [
    ['faq-personalizacao','Como personalizar?'],
    ['faq-apresentacao','Conheça a linha de chopeiras Búfalo'],
    ['faq-capsula-litros','Quantos litros uma cápsula de CO₂ consegue servir?'],
    ['faq-capsula-preco','Quanto custa a cápsula? Ela é reutilizável?'],
    ['faq-growler-termico','Posso usar o growler como garrafão térmico?'],
    ['faq-tempo-termico','Por quanto tempo a cerveja fica gelada?'],
    ['faq-mestre-7l','Como funciona o kit Mestre Cervejeiro de 7 L?'],
    ['faq-mestre-55l','Como funciona o kit Mestre de 5,5 L?'],
    ['faq-growler-avulso','Posso comprar growlers separadamente?'],
    ['faq-garantia','A chopeira Búfalo tem garantia?'],
    ['faq-pos-venda','Como funciona o suporte e o pós-venda?'],
    ['faq-atendimento','Ainda tenho dúvidas. Como falar com a equipe?']
  ];
  function drawFaqTopics(data) {
    const panel = $('faq-clicks-panel');
    panel.hidden = data.page !== '/produtos/chopeira/';
    if (panel.hidden) return;
    const totals = new Map();
    (data.elements || []).filter(item => item.section === 'tirar-duvidas').forEach(item => {
      const key = item.element || item.label;
      if (!key) return;
      const row = totals.get(key) || {label:item.label || item.element, clicks:0};
      row.clicks += Number(item.clicks || 0);
      totals.set(key,row);
    });
    const knownKeys = new Set(faqTopicLabels.map(([key]) => key));
    const topics = faqTopicLabels.map(([key,label]) => {
      const tracked = totals.get(key);
      return {label:tracked?.label || label,clicks:tracked?.clicks || 0};
    });
    const additional = [...totals.entries()]
      .filter(([key]) => !knownKeys.has(key))
      .map(([,item]) => item)
      .sort((a,b)=>b.clicks-a.clicks || a.label.localeCompare(b.label,'pt-BR'));
    topics.push(...additional);
    topics.sort((a,b)=>b.clicks-a.clicks || faqTopicLabels.findIndex(([,label])=>label===a.label)-faqTopicLabels.findIndex(([,label])=>label===b.label) || a.label.localeCompare(b.label,'pt-BR'));
    $('faq-click-total').textContent = number(topics.reduce((sum,item)=>sum+item.clicks,0));
    const list = $('faq-click-topics');
    list.replaceChildren();
    const max = Math.max(1,...topics.map(item=>item.clicks));
    topics.forEach(item => {
      const row = make('div','metric-bar-row');
      row.append(make('span','',item.label),make('strong','',number(item.clicks)));
      const track = make('div','metric-bar-track');
      const fill = make('div','metric-bar-fill');
      fill.style.width = (100 * item.clicks / max).toFixed(1) + '%';
      track.append(fill); row.append(track); list.append(row);
    });
  }
  function updateElements() {
    const data = currentData;
    if (!data) return;
    const value = $('click-section').value;
    const list = value === 'all' ? data.elements : data.elements.filter(item=>item.section === value);
    const body = $('click-items');
    body.replaceChildren();
    if (!list.length) {
      const td = make('td','','Nenhum clique registrado nesta seleção.');
      td.colSpan = 6;
      const tr = make('tr');tr.append(td);body.append(tr);return;
    }
    list.forEach((item,index)=>{
      const tr = make('tr');
      tr.append(make('td','',String(index+1)),make('td','',item.day ? item.day.split('-').reverse().join('/') : '—'),make('td','',item.page || '/'),make('td','',sectionTitle(item.section)));
      const name = make('td','',item.label || item.element);
      if(item.target)name.append(make('small','',item.target));
      tr.append(name,make('td','',number(item.clicks)));
      body.append(tr);
    });
  }
  function render(data) {
    currentData = data;
    const name = pageName(data.page);
    $('stats-page-title').textContent = 'Desempenho da ' + name;
    $('stats-views-title').textContent = 'Acessos únicos à ' + name;
    $('scroll-title').textContent = 'Rolagem da ' + name;
    const pageList = $('stats-pages'); pageList.replaceChildren();
    const pages = [...data.pages].sort((a,b)=>Number(b.views)-Number(a.views)||a.page.localeCompare(b.page));
    if (!pages.length) pageList.append(make('p','','Nenhum acesso registrado neste período.'));
    pages.forEach((item,index)=>{
      const title=pageName(item.page);
      const row=make('button','metric-bar-row page-ranking-card');
      row.type='button';
      row.setAttribute('aria-pressed',String(data.page===item.page));
      const clickRate=Number(item.views)>0?(Number(item.clicks)/Number(item.views)).toLocaleString('pt-BR',{style:'percent',minimumFractionDigits:1,maximumFractionDigits:1}):'—';
      const clickRateLabel=clickRate;
      row.setAttribute('aria-label','Ver desempenho de '+title+': '+number(item.views)+' acessos únicos, '+number(item.clicks)+' cliques em cards de produtos e taxa de cliques por acesso de '+clickRateLabel);
      const selectPage=()=>{
        const select=$('click-page');
        if(![...select.options].some(option=>option.value===item.page)){const option=make('option','',title);option.value=item.page;select.append(option);}
        select.value=item.page;
        select.dispatchEvent(new Event('change'));
      };
      row.onclick=selectPage;
      const heading=make('span','page-ranking-title',(index+1)+'. '+title);
      const values=make('span','page-ranking-values');
      const access=make('span','page-ranking-value page-ranking-access');
      access.append(make('strong','',number(item.views)),make('small','',Number(item.views)===1?'acesso único':'acessos únicos'));
      const clicks=make('span','page-ranking-value page-ranking-clicks');
      clicks.append(make('strong','',number(item.clicks)),make('small','',Number(item.clicks)===1?'clique em card':'cliques em cards'));
      const rate=make('span','page-ranking-value page-ranking-rate');
      rate.append(make('strong','',clickRateLabel),make('small','','taxa de cliques por acesso'));
      values.append(access,clicks,rate);
      row.append(heading,window.BufaloPagePreviews.create(item.page,title),values);
      pageList.append(row);
    });
    $('click-total').textContent = number(data.clicks);
    $('click-views').textContent = number(data.views);
    $('click-rate').textContent = data.views ? (data.clicks / data.views).toLocaleString('pt-BR',{maximumFractionDigits:2}) : '—';
    const scroll = $('scroll-milestones');
    scroll.replaceChildren();
    const scrollRows = data.scroll || [25,50,75,100].map(percent=>({percent,visits:0}));
    const scrollTotal = scrollRows.reduce((total,item)=>total + Number(item.visits || 0),0);
    scrollRows.forEach(item=>{
      const card = make('div','metric');
      card.append(make('span','metric-label',item.percent + '% — ' + (item.sections?.length ? item.sections.join(' / ') : 'Seção ainda não registrada')),make('strong','',number(item.visits)),make('small','',(scrollTotal ? 100 * Number(item.visits || 0) / scrollTotal : 0).toLocaleString('pt-BR',{maximumFractionDigits:1}) + '% dos usuários nesta faixa'));
      scroll.append(card);
    });
    const product = $('top-product');
    product.replaceChildren();
    const products = data.topProducts || (data.topProduct ? [data.topProduct] : []);
    if (products.length) {
      const list = make('ol','top-products-list');
      products.slice(0,5).forEach((item,index) => {
        const row = make('li','metric-bar-row');
        const link = make('a','top-product-link',(index+1) + '. ' + item.label);
        link.href = 'https://' + item.target;
        link.target = '_blank'; link.rel = 'noopener';
        row.append(link,make('span','top-product-count',number(item.clicks) + ' cliques')); list.append(row);
      });
      product.append(list);
    } else product.append(make('p','','Nenhum clique em produto registrado nesta seleção.'));
    bars(data.sections,$('click-sections').id);
    drawFaqTopics(data);
    drawDaily(data.daily);
    const control = $('click-section');
    const previous = control.value;
    control.replaceChildren(new Option('Todas as seções','all'),...data.sections.map(item=>new Option(sectionTitle(item.section),item.section)));
    if ([...control.options].some(x=>x.value===previous)) control.value=previous;
    updateElements();
    const devices = data.devices.map(item => ({section:({desktop:'Computador',tablet:'Tablet',mobile:'Celular'})[item.device] || item.device,clicks:item.clicks}));
    const el = $('click-devices');
    el.replaceChildren();
    if (devices.length) devices.forEach(item=>{
      const row = make('div','metric-bar-row');
      row.append(make('span','',item.section),make('strong','',number(item.clicks)));
      const track = make('div','metric-bar-track'),fill=make('div','metric-bar-fill');
      fill.style.width = (data.clicks ? 100*Number(item.clicks)/data.clicks : 0) + '%';
      track.append(fill);row.append(track);el.append(row);
    });
    else el.append(make('p','','Sem dados por dispositivo.'));
    setStatus('Atualizado: ' + new Date().toLocaleString('pt-BR',{timeZone:'America/Belem'}) + ' · Horário de Belém (UTC−3).');
  }
  const surveyReasons={'produto-caro':'Preço do produto alto','frete-caro':'Frete caro','prazo-longo':'Prazo de entrega longo','outro':'Outro motivo'};
  let surveyOffset=0, surveyRequest=0;
  async function loadSurvey() {
    const requestId=++surveyRequest;
    const panel=$('survey-panel');
    panel.hidden=$('click-page').value!=='/produtos/chopeira/';
    if(panel.hidden){$('survey-rows').replaceChildren();$('survey-summary').replaceChildren();return;}
    $('survey-status').textContent='Carregando respostas…';
    $('survey-rows').replaceChildren();$('survey-summary').replaceChildren();
    $('survey-prev').disabled=true;$('survey-next').disabled=true;
    const params=new URLSearchParams({days:$('click-days').value,device:$('click-device').value,offset:String(surveyOffset)});
    if($('click-days').value==='custom'){params.set('start',$('click-start').value);params.set('end',$('click-end').value);}
    try {
      const response=await fetch('/painel/api/chopeira-surveys?'+params,{cache:'no-store',credentials:'same-origin'});
      const data=await response.json();
      if(requestId!==surveyRequest)return;
      if(response.status===401){location.href='/painel/';return;}
      if(!response.ok)throw new Error(data.error||'Não foi possível consultar as respostas.');
      const body=$('survey-rows');body.replaceChildren();
      data.rows.forEach(item=>{
        const tr=make('tr');const phone=make('td');
        const link=make('a','', '+'+item.phone);link.href='https://wa.me/'+item.phone;link.target='_blank';link.rel='noopener noreferrer';phone.append(link);
        const attendance=make('td','survey-attendance');
        attendance.append(make('span','survey-badge'+(item.responded_at?' responded':''),item.responded_at?'Respondido':'Pendente'),make('p','',item.attendance_result||'Nenhum retorno registrado.'));
        if(item.responded_at)attendance.append(make('small','', (item.staff_name?item.staff_name+' · ':'')+new Date(item.responded_at).toLocaleString('pt-BR',{timeZone:'America/Belem'})));
        tr.append(make('td','',new Date(item.created_at).toLocaleString('pt-BR',{timeZone:'America/Belem'})),make('td','',item.name),phone,make('td','',item.reasons.map(key=>surveyReasons[key]||key).join(', ')),make('td','',item.other||'—'),attendance);body.append(tr);
      });
      if(!data.rows.length){const tr=make('tr'),td=make('td','','Nenhuma resposta neste período.');td.colSpan=6;tr.append(td);body.append(tr);}
      const summary=$('survey-summary');summary.replaceChildren();
      data.summary.forEach(item=>{const row=make('div','metric-bar-row');row.append(make('span','',surveyReasons[item.reason]||item.reason),make('strong','',number(item.total)));summary.append(row);});
      $('survey-status').textContent=number(data.total)+' respostas'+(data.total?' · Exibindo '+(data.offset+1)+' a '+(data.offset+data.rows.length):'')+'. Uma pessoa pode selecionar vários motivos.';
      $('survey-prev').disabled=surveyOffset===0;$('survey-next').disabled=surveyOffset+data.limit>=data.total;
    }catch(error){if(requestId===surveyRequest)$('survey-status').textContent=error.message;}
  }
  $('survey-prev').addEventListener('click',()=>{surveyOffset=Math.max(0,surveyOffset-50);loadSurvey();});
  $('survey-next').addEventListener('click',()=>{surveyOffset+=50;loadSurvey();});
  async function load() {
    if (dash.hidden) return;
    const nagpro=$('click-page').value==='nagpro';
    $('site-report').hidden=nagpro;
    for(const id of ['click-days','click-device'])$(id).closest('label').hidden=nagpro;
    $('click-reload').hidden=nagpro;
    dateControls();
    if(nagpro){++currentRequest;++surveyRequest;$('click-reload').disabled=false;return;}
    surveyOffset=0;loadSurvey();
    const id = ++currentRequest;
    $('click-reload').disabled=true;
    setStatus('Carregando dados de cliques…');
    try {
      const params = new URLSearchParams({days:$('click-days').value,device:$('click-device').value,page:$('click-page').value});
      if ($('click-days').value === 'custom') {
        const start = $('click-start').value, end = $('click-end').value;
        if (!start || !end || start > end || end > today) throw new Error('Selecione um intervalo válido, até hoje.');
        params.set('start',start); params.set('end',end);
      }
      const response = await fetch('/painel/api/site-analytics?' + params,{cache:'no-store',credentials:'same-origin'});
      const json = await response.json();
      if (response.status === 401) { location.href='/painel/'; return; }
      if (!response.ok) throw new Error(json.error || 'Não foi possível consultar o relatório.');
      if (id === currentRequest) render(json);
    } catch (error) { if (id === currentRequest) setStatus(error.message,true); }
    finally { if (id === currentRequest) $('click-reload').disabled=false; }
  }
  $('click-page').addEventListener('change',()=>{ $('click-section').value='all'; load(); });
  $('click-days').addEventListener('change',()=>{dateControls();load();});
  $('click-start').addEventListener('change',load);
  $('click-end').addEventListener('change',load);
  $('click-device').addEventListener('change',load);
  $('click-section').addEventListener('change',updateElements);
  $('click-reload').addEventListener('click',load);
  function onSession() {
    if (!dash.hidden && !loaded) {loaded=true;load();}
    if (dash.hidden) {
      loaded=false;currentData=null;++currentRequest;++surveyRequest;
      for(const id of ['stats-pages','scroll-milestones','top-product','faq-click-topics','click-sections','click-daily','click-devices','click-items','survey-rows','survey-summary']) $(id).replaceChildren();
      for(const id of ['click-total','click-views','click-rate']) $(id).textContent='—';
      $('click-reload').disabled=false;
    }
  }
  new MutationObserver(onSession).observe(dash,{attributes:true,attributeFilter:['hidden']});
  onSession();
})();
