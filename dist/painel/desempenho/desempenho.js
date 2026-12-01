(() => {
'use strict';
const dashboard=document.getElementById('dashboard');
const page=document.getElementById('click-page');
const panel=document.getElementById('nagpro-analytics');
const selected=()=>!dashboard.hidden&&page.value==='nagpro';
const period = document.querySelector('#periodo');
const report = document.querySelector('#relatorio');
const feedback = document.querySelector('#status');
const daily = document.querySelector('#daily');
const fields = ['visitors', 'store', 'contact', 'faq'];
const number = new Intl.NumberFormat('pt-BR');
const date = new Intl.DateTimeFormat('pt-BR', {timeZone: 'UTC'});
let pending;

async function loadReport() {
  if (!selected()) return;
  pending?.abort();
  const {signal} = pending = new AbortController();
  feedback.textContent = 'Carregando desempenho…';
  report.hidden = true;
  try {
    const response = await fetch('/painel/api/desempenho/nagpro?dias=' + period.value, {signal, cache: 'no-store'});
    if (response.status === 401) {
      location.replace('/painel/');
      return;
    }
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    if (signal.aborted || !selected()) return;
    for (const field of fields) document.getElementById(field).textContent = number.format(data.totals[field]);
    daily.replaceChildren(...data.daily.map(day => {
      const row = document.createElement('tr');
      const label = document.createElement('th');
      label.scope = 'row';
      label.textContent = date.format(new Date(day.day));
      row.append(label);
      for (const field of fields) row.insertCell().textContent = number.format(day[field]);
      return row;
    }));
    daily.closest('.performance-table').hidden = data.daily.length === 0;
    feedback.textContent = data.daily.length ? '' : 'Nenhuma atividade registrada neste período.';
    report.hidden = false;
  } catch (error) {
    if (!signal.aborted) feedback.textContent = error.message || 'Não foi possível carregar o desempenho.';
  }
}
period.addEventListener('change', loadReport);
let loaded=false;
function onSession(){
  panel.hidden=!selected();
  if(selected()&&!loaded){loaded=true;loadReport();}
  if(!selected()){loaded=false;pending?.abort();report.hidden=true;daily.replaceChildren();for(const field of fields)document.getElementById(field).textContent='';}
}
page.addEventListener('change',onSession);
new MutationObserver(onSession).observe(dashboard,{attributes:true,attributeFilter:['hidden']});
onSession();
})();
