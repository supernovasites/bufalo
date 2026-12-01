import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {onRequest} from '../functions/painel/_middleware.js';

test('statistics aliases redirect to the unified report without caching and preserve query filters',async()=>{
  for(const path of ['/painel/estatisticas','/painel/estatisticas/','/painel/estatisticas/index','/painel/estatisticas/index.html','/painel/desempenho','/painel/desempenho/','/painel/desempenho/index.html']) {
    const response=await onRequest({request:new Request('https://www.bufalogrowler.com.br'+path+'?days=30'),env:{},next(){throw Error('Old page must not render');}});
    assert.equal(response.status,302);
    assert.equal(response.headers.get('Location'),'https://www.bufalogrowler.com.br/painel/?days=30');
    assert.match(response.headers.get('Cache-Control'),/no-store/);
  }
});
test('unified report still requires an administrative session',async()=>{
  for(const path of ['/painel/api/site-analytics','/painel/api/desempenho/nagpro']){
    const response=await onRequest({request:new Request('https://www.bufalogrowler.com.br'+path),env:{LIVE_DB:{}},next(){throw Error('Unauthenticated report');}});
    assert.equal(response.status,401);
  }
});
test('initial page contains all analytics and NagPRO controls with no separate report tab',()=>{
  const panel=readFileSync('painel/index.html','utf8'), report=panel;
  assert.ok(!panel.includes('id="tab-desempenho"'));
  assert.ok(!panel.includes('id="page-desempenho"'));
  assert.ok(!panel.includes('home-summary.js'));
  assert.ok(!panel.includes('id="tab-estatisticas"'));
  assert.ok(!panel.includes('id="page-estatisticas"'));
  for(const id of ['homepage-analytics','click-page','click-days','click-device','survey-panel','nps-panel','faq-clicks-panel','nagpro-title','periodo','relatorio']) assert.ok(report.includes('id="'+id+'"'),id);
  assert.ok(!report.includes('Visão geral de desempenho'));
  const ids=[...report.matchAll(/\bid="([^"]+)"/g)].map(match=>match[1]);
  assert.equal(new Set(ids).size,ids.length);
  for(const file of ['index.html','desempenho/index.html','desempenho/desempenho.css','desempenho/desempenho.js','home-analytics.js','chopeira-nps.js','estatisticas/index.html']) assert.equal(readFileSync('painel/'+file,'utf8'),readFileSync('dist/painel/'+file,'utf8'));
});
