import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {onRequest as panel} from '../functions/painel/_middleware.js';
import {onRequest as manada} from '../functions/manadaone/_middleware.js';
import {sha} from '../functions/_lib/team-auth.js';

test('Campaigns and the existing Manada One page share the same activation setting',async t=>{
 const sql=new DatabaseSync(':memory:');t.after(()=>sql.close());
 sql.exec('CREATE TABLE live_sessions(token TEXT PRIMARY KEY,expires INTEGER);CREATE TABLE manadaone_settings(id INTEGER PRIMARY KEY,enabled INTEGER NOT NULL);INSERT INTO manadaone_settings VALUES(1,0);');
 const token='a'.repeat(64);sql.prepare('INSERT INTO live_sessions VALUES(?,?)').run(await sha(token),Date.now()+60000);
 const db={prepare(query){const statement=sql.prepare(query);let args=[];return {bind(...values){args=values;return this;},async first(){return statement.get(...args)||null;},async run(){return statement.run(...args);}};}};
 const origin='https://www.bufalogrowler.com.br',env={LIVE_DB:db,ASSETS:{fetch:async()=>new Response('Agradecimento')}};
 const request=(path,body)=>new Request(origin+path,{method:body?'POST':'GET',headers:{Cookie:'admin_session='+token,Origin:origin,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
 const list=()=>panel({request:request('/painel/api/campaigns'),env});
 assert.equal((await (await list()).json()).campaigns.find(c=>c.slug==='manadaone').enabled,false);
 for(const enabled of [true,false]){
  const response=await panel({request:request('/painel/api/campaigns',{slug:'manadaone',enabled}),env});assert.equal(response.status,200);
  assert.equal((await (await manada({request:request('/manadaone/api/state'),env})).json()).enabled,enabled);
  const page=await manada({request:request('/manadaone/'),env,next:async()=>new Response('Benefícios')});
  assert.equal(await page.text(),enabled?'Benefícios':'Agradecimento');
 }
 assert.equal(sql.prepare("SELECT COUNT(*) n FROM campaign_settings WHERE slug='manadaone'").get().n,0);
 await manada({request:request('/manadaone/api/state',{enabled:true}),env});
 assert.equal((await (await list()).json()).campaigns.find(c=>c.slug==='manadaone').enabled,true);
});
