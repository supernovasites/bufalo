import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {onRequest} from '../functions/painel/_middleware.js';

test('statistics aliases redirect to the unified report without caching and preserve query filters',async()=>{
  for(const path of ['/painel/estatisticas','/painel/estatisticas/','/painel/estatisticas/index','/painel/estatisticas/index.html']) {
    const response=await onRequest({request:new Request('https://www.bufalogrowler.com.br'+path+'?days=30'),env:{},next(){throw Error('Old page must not render');}});
    assert.equal(response.status,302);
    assert.equal(response.headers.get('Location'),'https://www.bufalogrowler.com.br/painel/desempenho/?days=30');
    assert.match(response.headers.get('Cache-Control'),/no-store/);
  }
});
test('unified report still requires an administrative session',async()=>{
  const response=await onRequest({request:new Request('https://www.bufalogrowler.com.br/painel/desempenho/'),env:{},next(){throw Error('Unauthenticated report');}});
  assert.equal(response.status,302);
  assert.equal(response.headers.get('Location'),'https://www.bufalogrowler.com.br/painel/');
});
test('one report tab contains all analytics and NagPRO controls and matches the published bundle',()=>{
  const panel=readFileSync('painel/index.html','utf8'), report=readFileSync('painel/desempenho/index.html','utf8');
  assert.equal((panel.match(/id="tab-desempenho"/g)||[]).length,1);
  assert.ok(!panel.includes('id="tab-estatisticas"'));
  assert.ok(!panel.includes('id="page-estatisticas"'));
  for(const id of ['homepage-analytics','click-page','click-days','click-device','survey-panel','nps-panel','faq-clicks-panel','nagpro-title','periodo','relatorio']) assert.ok(report.includes('id="'+id+'"'),id);
  assert.ok(!report.includes('Visão geral de desempenho'));
  const ids=[...report.matchAll(/\bid="([^"]+)"/g)].map(match=>match[1]);
  assert.equal(new Set(ids).size,ids.length);
  for(const file of ['index.html','desempenho/index.html','desempenho/desempenho.css','estatisticas/index.html']) assert.equal(readFileSync('painel/'+file,'utf8'),readFileSync('dist/painel/'+file,'utf8'));
});
