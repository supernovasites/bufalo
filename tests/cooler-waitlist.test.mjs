import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {randomUUID} from 'node:crypto';
import {onRequest} from '../functions/api/cooler-waitlist.js';
import {teamRouter} from '../functions/_lib/retorno-router.js';
import {coolerContacts,saveCoolerAttendance} from '../functions/_lib/cooler-waitlist.js';
import {readFileSync} from 'node:fs';
function database(){
 const sql=new DatabaseSync(':memory:');
 return {sql,async batch(statements){return Promise.all(statements.map(s=>s.run()));},prepare(query){const statement=sql.prepare(query);let args=[];return {bind(...v){args=v;return this;},async run(){const r=statement.run(...args);return {meta:{changes:Number(r.changes)}};},async first(){return statement.get(...args);},async all(){return {results:statement.all(...args)};}};}};
}
const origin='https://bufalogrowler.com.br';
const payload=model=>({id:randomUUID(),model,name:'Cliente Teste',phone:'91999991234',device:'mobile',consent:true,website:''});
const submit=(db,data,headers={Origin:origin})=>onRequest({request:new Request(origin+'/api/cooler-waitlist',{method:'POST',headers,body:JSON.stringify(data)}),env:{LIVE_DB:db}});
test('validates origin, consent and model; stores all models without duplicate retries',async()=>{
 const db=database(),first=payload('nagpro4');
 assert.equal((await submit(db,first,{Origin:'https://other.example'})).status,403);
 assert.equal((await submit(db,{...first,consent:false})).status,400);
 assert.equal((await submit(db,{...first,model:'invalid'})).status,400);
 assert.equal((await submit(db,{...first,phone:'123'})).status,400);
 for(const p of [first,first,payload('nagpro6'),payload('nagpro8')])assert.equal((await submit(db,p)).status,200);
 const all=await coolerContacts(db,0,'all');assert.equal(all.total,3);assert.equal(all.counts.pending,3);
 assert.deepEqual(new Set(all.contacts.map(c=>c.product)),new Set(['nagpro4','nagpro6','nagpro8']));
 assert.equal(all.contacts.find(c=>c.id===first.id).phone,'5591999991234');
 const saved=await saveCoolerAttendance(db,{id:first.id,result:'Avisado pelo WhatsApp.'},{name:'Equipe Teste'});
 assert.equal(saved.staff_name,'Equipe Teste');assert.equal((await coolerContacts(db,0,'pending')).total,2);
 assert.equal((await coolerContacts(db,0,'responded')).contacts[0].attendance_result,'Avisado pelo WhatsApp.');
 assert.equal((await saveCoolerAttendance(db,{id:randomUUID(),result:'Teste'},{name:'Equipe'})).status,404);
 db.sql.close();
});
test('report and attendance require team authentication',async()=>{
 const db=database(),env={LIVE_DB:db,PANEL_USERNAME:'TestAdmin',PANEL_PASSWORD:'synthetic-return-password',PANEL_NAME:'Test Admin'};
 const route=(path,method='GET',body,cookie)=>teamRouter({request:new Request(origin+path,{method,headers:{...(method==='POST'?{Origin:origin}:{}),...(cookie?{Cookie:cookie}:{})},body:body===undefined?undefined:JSON.stringify(body)}),env});
 assert.equal((await route('/retorno/api/cooler-contacts')).status,401);
 assert.equal((await route('/retorno/api/cooler-attendance','POST',{id:randomUUID(),result:'Teste'})).status,401);
 const login=await route('/retorno/api/login','POST',{username:env.PANEL_USERNAME,password:env.PANEL_PASSWORD});
 assert.equal(login.status,200);const cookie=login.headers.get('set-cookie').split(';')[0];
 const contact=payload('nagpro4');assert.equal((await submit(db,contact)).status,200);
 const report=await route('/retorno/api/cooler-contacts');assert.equal(report.status,401);
 const authorized=await route('/retorno/api/cooler-contacts','GET',undefined,cookie);assert.equal((await authorized.json()).products[0].contacts[0].product_name,'NagPRO 4 · 18,9 L');
 assert.equal((await route('/retorno/api/cooler-attendance','POST',{id:contact.id,result:'Avisado'},cookie)).status,200);
 db.sql.close();
});
test('model selector and popup are connected to the report',()=>{
 const html=readFileSync('produtos/cooler/index.html','utf8'),js=readFileSync('produtos/cooler/nagpro.js','utf8');
 assert.match(html,/data-cooler-availability/);assert.match(html,/modelo=nagpro4/);assert.match(js,/notice.href=.*product.slug/);
 assert.match(readFileSync('retorno/index.html','utf8'),/retornocaixastermicas/);
 assert.match(readFileSync('retorno/retornocaixastermicas/index.html','utf8'),/data-return-type="cooler"/);
});
