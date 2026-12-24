const retornoNext=new URLSearchParams(location.search).get('next');
const retornoTarget=['/retorno/','/retorno/retornochopeira/','/retorno/retornonps/','/retorno/retornocaixastermicas/'].includes(retornoNext)?retornoNext:null;
const $ = id => document.getElementById(id);
function message(text,error=false){$('feedback').textContent=text;$('feedback').classList.toggle('error',error);}
function showLogin(){ $('session-loading').hidden=true;clearCampaignAccesses(); $('login').hidden=false; $('dashboard').hidden=true; $('logout').hidden=true; window.panelTabs?.clear(); }
function showDashboard(){ $('session-loading').hidden=true; $('login').hidden=true; $('dashboard').hidden=false; $('logout').hidden=false; window.panelTabs?.reset(); loadCampaigns();loadCampaignAccesses(); }
async function api(path,body){const response=await fetch('/painel/api/'+path,{method:body===undefined?'GET':'POST',headers:body===undefined?{}:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),cache:'no-store'});const data=await response.json();if(!response.ok)throw new Error(data.error||'Não foi possível concluir. Tente novamente.');return data;}
$('login-form').addEventListener('submit',async event=>{event.preventDefault();const button=event.submitter;button.disabled=true;message('Validando acesso…');try{const logged=await api('login',{username:$('username').value,password:$('password').value});$('password').value='';if(retornoTarget||logged.user?.role==='C'){location.href=retornoTarget||'/retorno/';return;}showDashboard();message('Login ativo nos painéis administrativos.')}catch(error){message(error.message,true)}finally{button.disabled=false}});
$('logout').addEventListener('click',async()=>{try{await api('logout',{});showLogin();message('Você saiu do painel.')}catch(error){message(error.message,true)}});
const campaignControls=[{slug:'cirio',name:'página do Círio'},{slug:'acaibowl',name:'reserva do Açaí Bowl'},{slug:'boasfestas26',name:'página Boas Festas 26'},{slug:'black26',name:'página Black26'},{slug:'manadaone',name:'página Manada One'},{"slug":"chopeira","name":"página Chopeira"},{"slug":"cooler","name":"página Cooler NagPRO"},{"slug":"copos","name":"página Copos"},{"slug":"garrafas","name":"página Garrafas"},{"slug":"mundocarabinho","name":"página Mundo Carabinho"},{"slug":"ontap","name":"página On Tap"},{"slug":"colecoes26","name":"página Coleções 26"},{"slug":"duonatal","name":"página Duo Natal"},{"slug":"tulipaconfraria26","name":"página Tulipa Confraria 26"}];
const campaignStates=new Map(),pendingCampaigns=new Set();
function renderCampaigns(data){
  for(const control of campaignControls){
    const campaign=data.campaigns.find(item=>item.slug===control.slug);
    const enabled=campaign?.enabled;
    campaignStates.set(control.slug,enabled);
    for(const id of [control.slug+'-toggle',control.slug+'-status','campaign-card-'+control.slug])$(id).classList.toggle('is-inactive',enabled===false);
    $(control.slug+'-status').textContent=typeof enabled!=='boolean'?'Não foi possível carregar o status.':enabled?'Página ativa.':control.slug==='manadaone'?'Página desativada. A mensagem de agradecimento é exibida.':'Página desativada. Os visitantes são direcionados à homepage.';
    $(control.slug+'-toggle').textContent=(enabled?'Desativar ':'Reativar ')+control.name;
    $(control.slug+'-toggle').disabled=typeof enabled!=='boolean'||pendingCampaigns.has(control.slug);
  }
}
async function loadCampaigns(){
  for(const control of campaignControls){campaignStates.delete(control.slug);$(control.slug+'-toggle').disabled=true;$(control.slug+'-status').textContent='Carregando status…';}
  try{renderCampaigns(await api('campaigns'))}catch(error){for(const control of campaignControls)$(control.slug+'-status').textContent=error.message;message(error.message,true)}
}
for(const control of campaignControls)$(control.slug+'-toggle').addEventListener('click',async()=>{
  const enabled=campaignStates.get(control.slug);if(typeof enabled!=='boolean'||pendingCampaigns.has(control.slug))return;
  const button=$(control.slug+'-toggle');pendingCampaigns.add(control.slug);button.disabled=true;
  try{renderCampaigns(await api('campaigns',{slug:control.slug,enabled:!enabled}));message(campaignStates.get(control.slug)?'Página reativada.':control.slug==='manadaone'?'Página desativada. A mensagem de agradecimento é exibida.':'Página desativada. Os visitantes serão direcionados à homepage.')}
  catch(error){message(error.message,true)}
  finally{pendingCampaigns.delete(control.slug);button.disabled=typeof campaignStates.get(control.slug)!=='boolean'}
});
const campaignPages={cirio:'/campanhas/cirio/',acaibowl:'/reserva/acaibowl/',boasfestas26:'/campanhas/boasfestas26/',black26:'/campanhas/black26/',manadaone:'/manadaone/',"chopeira":"/produtos/chopeira/","cooler":"/produtos/cooler/","copos":"/produtos/copos/","garrafas":"/produtos/garrafas/","mundocarabinho":"/produtos/mundocarabinho/","ontap":"/chegou/ontap/","colecoes26":"/campanhas/boasfestas26/colecoes26/","duonatal":"/campanhas/boasfestas26/duonatal/","tulipaconfraria26":"/campanhas/boasfestas26/tulipaconfraria26/"};
let campaignAccessRequest=0;
function clearCampaignAccesses(){++campaignAccessRequest;for(const slug of Object.keys(campaignPages))$(slug+'-access').textContent='—';$('campaign-access-status').textContent='';$('campaign-access-reload').disabled=false;}
async function loadCampaignAccesses(){
 if($('dashboard').hidden)return;
 const id=++campaignAccessRequest;$('campaign-access-reload').disabled=true;$('campaign-access-status').textContent='Carregando acessos…';
 try{
  const data=await api('site-analytics?days='+$('campaign-access-days').value+'&device=all&page=all');
  if(id!==campaignAccessRequest||$('dashboard').hidden)return;
  for(const [slug,path] of Object.entries(campaignPages))$(slug+'-access').textContent=Number(data.pages.find(page=>page.page===path)?.views||0).toLocaleString('pt-BR');
  $('campaign-access-status').textContent='Acessos atualizados.';
 }catch(error){if(id===campaignAccessRequest){for(const slug of Object.keys(campaignPages))$(slug+'-access').textContent='—';$('campaign-access-status').textContent=error.message;}}
 finally{if(id===campaignAccessRequest)$('campaign-access-reload').disabled=false;}
}
$('campaign-access-days').addEventListener('change',loadCampaignAccesses);
$('campaign-access-reload').addEventListener('click',loadCampaignAccesses);
let checkingSession=false;
async function checkSession(){
 if(checkingSession)return;checkingSession=true;
 $('login').hidden=true;$('dashboard').hidden=true;$('logout').hidden=true;$('session-loading').hidden=false;$('session-retry').hidden=true;$('session-message').textContent='Carregando seu painel…';
 try{
  const data=await api('session');
  if(!data.authenticated){showLogin();return;}
  if(retornoTarget||data.user?.role==='C'){location.href=retornoTarget||'/retorno/';return;}
  showDashboard();message('Login ativo nos painéis administrativos.');
 }catch{ $('session-message').textContent='Não foi possível verificar sua sessão. Tente novamente.';$('session-retry').hidden=false; }
 finally{checkingSession=false;}
}
$('session-retry').addEventListener('click',checkSession);
checkSession();

