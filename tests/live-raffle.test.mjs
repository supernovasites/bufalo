import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {onRequest} from '../functions/live/_middleware.js';
import {participantNames} from '../lib/live-raffle.js';
const origin='https://www.bufalogrowler.com.br';
function database(){
 const sql=new DatabaseSync(':memory:');
 sql.exec(readFileSync(new URL('../migrations/0001_live.sql',import.meta.url),'utf8'));
 return {sql,prepare(query){const statement=sql.prepare(query);let values=[];return {bind(...args){values=args;return this;},async first(){return statement.get(...values)||null;},async run(){return statement.run(...values);}};}};
}
async function admin(db){const token='c'.repeat(64);const hash=Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))).toString('hex');db.sql.prepare('INSERT INTO live_sessions(token,expires) VALUES (?,?)').run(hash,Date.now()+60000);return 'admin_session='+token;}
async function call(db,path='/live/api/raffle',body,cookie='',from=origin){return onRequest({request:new Request(origin+path,{method:body===undefined?'GET':'POST',headers:{Origin:from,Cookie:cookie,'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)}),env:{LIVE_DB:db},next:async()=>new Response('<html>private</html>',{headers:{'Content-Type':'text/html'}})});}
async function action(db,cookie,state,action,extra={}){const response=await call(db,'/live/api/raffle/admin',{action,revision:state.revision,...extra},cookie);assert.equal(response.status,200,await response.clone().text());return response.json();}
test('raffle pages and private state require the painel session, including aliases',async()=>{
 const db=database(),cookie=await admin(db);
 for(const path of ['/live/sorteio','/live/sorteio/','/live/sorteio.html','/live/sorteio/index.html']){
  const denied=await call(db,path);assert.equal(denied.status,302);assert.equal(denied.headers.get('Location'),origin+'/painel/');
  const allowed=await call(db,path,undefined,cookie);assert.equal(allowed.status,200);assert.match(allowed.headers.get('Cache-Control'),/no-store/);assert.match(allowed.headers.get('X-Robots-Tag'),/noindex/);
 }
 assert.equal((await call(db,'/live/api/raffle/admin')).status,401);
 assert.equal((await call(db,'/live/api/raffle/admin',{action:'clear-winner',slot:1,revision:0})).status,401);
 assert.equal((await call(db,'/live/api/raffle/admin',{action:'draw',revision:0,names:'Ana'},cookie,'https://other.test')).status,403);
 db.sql.close();
});
test('three confirmed results are published in order; pending names and participant lists stay private',async()=>{
 const db=database(),cookie=await admin(db);
 let state=await(await call(db,'/live/api/raffle/admin',undefined,cookie)).json();
 for(let slot=1;slot<=3;slot++){
  state=await action(db,cookie,state,'draw',{names:'Ana\nBruno\nCarla'});
  let publicState=await(await call(db)).json();assert.equal(publicState.winners.length,slot-1);assert.ok(!('participants' in publicState));assert.ok(!('candidate' in publicState));
  const candidate=state.candidate;
  const reloaded=await(await call(db,'/live/api/raffle/admin',undefined,cookie)).json();assert.equal(reloaded.candidate,candidate);
  state=await action(db,cookie,state,'confirm');assert.equal(state.winners.at(-1).slot,slot);assert.equal(state.winners.at(-1).name,candidate);
  publicState=await(await call(db)).json();assert.deepEqual(publicState.winners,state.winners);
 }
 assert.equal(new Set(state.winners.map(w=>w.name)).size,3);
 assert.equal((await call(db,'/live/api/raffle/admin',{action:'draw',revision:state.revision,names:'Outra pessoa'},cookie)).status,409);
 for(const slot of [1,2,3])state=await action(db,cookie,state,'clear-winner',{slot});assert.deepEqual(state.winners,[]);assert.equal(state.candidate,null);assert.deepEqual((await(await call(db)).json()).winners,[]);
 db.sql.close();
});
test('reroll does not publish, clearing names invalidates the candidate, empty input is rejected',async()=>{
 const db=database(),cookie=await admin(db);let state=await(await call(db,'/live/api/raffle/admin',undefined,cookie)).json();
 state=await action(db,cookie,state,'draw',{names:'Ana\nBruno'});state=await action(db,cookie,state,'draw',{names:'Carla'});assert.equal(state.candidate,'Carla');assert.deepEqual((await(await call(db)).json()).winners,[]);
 state=await action(db,cookie,state,'clear-participants');assert.deepEqual(state.participants,[]);assert.equal(state.candidate,null);
 assert.equal((await call(db,'/live/api/raffle/admin',{action:'confirm',revision:state.revision},cookie)).status,409);
 assert.equal((await call(db,'/live/api/raffle/admin',{action:'draw',revision:state.revision,names:' \n'},cookie)).status,400);
 db.sql.close();
});
test('concurrent and stale confirmations cannot fill two slots or undo a reset',async()=>{
 const db=database(),cookie=await admin(db);let state=await(await call(db,'/live/api/raffle/admin',undefined,cookie)).json();
 state=await action(db,cookie,state,'draw',{names:'Ana\nBruno'});
 const confirmations=await Promise.all([1,2].map(()=>call(db,'/live/api/raffle/admin',{action:'confirm',revision:state.revision},cookie)));
 assert.deepEqual(confirmations.map(r=>r.status).sort(),[200,409]);
 let latest=await(await call(db,'/live/api/raffle/admin',undefined,cookie)).json();assert.equal(latest.winners.length,1);
 latest=await action(db,cookie,latest,'clear-winner',{slot:1});
 assert.equal((await call(db,'/live/api/raffle/admin',{action:'confirm',revision:state.revision},cookie)).status,409);
 assert.deepEqual((await(await call(db)).json()).winners,[]);db.sql.close();
});
test('names are normalized, bounded and migrations preserve existing results',async()=>{
 assert.deepEqual(participantNames(' Ana Silva \nana   silva\nBruno'),['ana silva','Bruno']);
 assert.throws(()=>participantNames('a'.repeat(121)));assert.throws(()=>participantNames(Array(5002).fill('Ana').join('\n')));
 const db=database(),cookie=await admin(db);let state=await(await call(db,'/live/api/raffle/admin',undefined,cookie)).json();
 state=await action(db,cookie,state,'draw',{names:'<script>alert(1)</script>'});state=await action(db,cookie,state,'confirm');
 const migration=readFileSync(new URL('../migrations/0015_live_raffle.sql',import.meta.url),'utf8');db.sql.exec(migration);db.sql.exec(migration);assert.deepEqual((await(await call(db)).json()).winners,state.winners);db.sql.close();
});
test('clearing each slot preserves the other winners and the next confirmation refills that exact slot',async()=>{
 for(const slot of [1,2,3]){
  const db=database(),cookie=await admin(db);let state=await(await call(db,'/live/api/raffle/admin',undefined,cookie)).json();
  for(let i=0;i<3;i++){state=await action(db,cookie,state,'draw',{names:'Ana\nBruno\nCarla\nDaniel'});state=await action(db,cookie,state,'confirm');}
  const preserved=state.winners.filter(w=>w.slot!==slot),participants=state.participants;
  state=await action(db,cookie,state,'clear-winner',{slot});
  assert.deepEqual(state.winners,preserved);assert.deepEqual(state.participants,participants);assert.deepEqual((await(await call(db)).json()).winners,preserved);
  assert.equal((await call(db,'/live/api/raffle/admin',{action:'clear-winner',slot,revision:state.revision},cookie)).status,409);
  for(const badSlot of [0,4,'1',null,1.5])assert.equal((await call(db,'/live/api/raffle/admin',{action:'clear-winner',slot:badSlot,revision:state.revision},cookie)).status,400);
  assert.equal((await call(db,'/live/api/raffle/admin',{action:'clear-winners',revision:state.revision},cookie)).status,400);
  state=await action(db,cookie,state,'draw',{names:participants.join('\n')});state=await action(db,cookie,state,'confirm');
  assert.equal(state.winners.at(-1).slot,slot);assert.equal(new Set(state.winners.map(w=>w.slot)).size,3);assert.deepEqual(state.winners.filter(w=>w.slot!==slot),preserved);db.sql.close();
 }
});
test('public markup removes acai and hero purchase buttons and distributed files match source',()=>{
 const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
 const html=read('live/index.html');assert.ok(!html.includes('id="acai-pre-venda"'));assert.ok(!html.includes('class="hero-actions"'));assert.ok(!html.includes('class="button hero-link"'));
 for(const slot of [1,2,3])assert.ok(html.includes(`class="winner-time">${slot}º sorteio</span>`));
 assert.doesNotMatch(read('live/raffle-public.js'),/schedule/);
 for(const file of ['live/index.html','live/homepage-shell.js','live/admin.html','live/raffle.css','live/raffle-public.js','live/sorteio/index.html','live/sorteio/sorteio.css','live/sorteio/sorteio.js','painel/index.html'])assert.equal(read(file),read('dist/'+file));
 assert.match(read('live/raffle-public.js'),/name.textContent=text/);
 assert.match(read('painel/index.html'),/href="\/live\/sorteio\/"/);
 assert.ok(!read('live/admin.html').includes('href="/live/sorteio/"'));
 const raffleHtml=read('live/sorteio/index.html');assert.ok(!raffleHtml.includes('placeholder='));assert.ok(!raffleHtml.includes('id="clear-winners"'));
 for(const slot of [1,2,3])assert.ok(raffleHtml.includes(`data-clear-slot="${slot}"`));
});

test('schedule updates publish all three times, validate input and preserve the draw',async()=>{
 const db=database(),cookie=await admin(db);
 let state=await(await call(db,'/live/api/raffle/admin',undefined,cookie)).json();
 assert.deepEqual(state.schedule,['15:15','16:00','16:40']);
 state=await action(db,cookie,state,'draw',{names:'Ana'});
 const before=state;
 state=await action(db,cookie,state,'schedule',{schedule:['17:05','18:00','23:59']});
 assert.equal(state.candidate,before.candidate);assert.deepEqual(state.participants,before.participants);assert.deepEqual(state.winners,before.winners);
 assert.deepEqual((await(await call(db)).json()).schedule,['17:05','18:00','23:59']);
 for(const schedule of [[],['24:00','16:00','17:00'],['1:00','16:00','17:00'],['12:60','16:00','17:00'],[null,'16:00','17:00']])assert.equal((await call(db,'/live/api/raffle/admin',{action:'schedule',revision:state.revision,schedule},cookie)).status,400);
 assert.equal((await call(db,'/live/api/raffle/admin',{action:'schedule',revision:before.revision,schedule:['12:00','13:00','14:00']},cookie)).status,409);
 state=await action(db,cookie,state,'confirm');assert.deepEqual(state.schedule,['17:05','18:00','23:59']);
 db.sql.close();
});
test('existing raffle database gains schedules without losing a winner',async()=>{
 const db=database(),cookie=await admin(db);
 db.sql.exec(`CREATE TABLE live_raffle(id INTEGER PRIMARY KEY,revision INTEGER DEFAULT 0,participants TEXT DEFAULT '[]',candidate TEXT,winners TEXT DEFAULT '[]');INSERT INTO live_raffle(id,winners) VALUES(1,'[{"slot":1,"name":"Ana"}]');`);
 const state=await(await call(db,'/live/api/raffle/admin',undefined,cookie)).json();
 assert.deepEqual(state.schedule,['15:15','16:00','16:40']);assert.equal(state.winners[0].name,'Ana');db.sql.close();
});

test('raffle product photos require admin, validate images and publish independently per slot',async()=>{
 const db=database(),cookie=await admin(db);
 const upload=(slot,bytes,type='image/png',auth=cookie,source=origin)=>onRequest({request:new Request(origin+'/live/api/raffle/photo/'+slot,{method:'POST',headers:{Origin:source,Cookie:auth,'Content-Type':type},body:bytes}),env:{LIVE_DB:db},next:async()=>new Response('next')});
 const png=new Uint8Array([137,80,78,71,13,10,26,10,0,0,0,0]);
 assert.equal((await upload(1,png,'image/png','')).status,401);
 assert.equal((await upload(1,png,'image/png',cookie,'https://other.test')).status,403);
 assert.equal((await upload(1,png,'image/svg+xml')).status,415);
 assert.equal((await upload(1,new Uint8Array(12))).status,400);
 assert.equal((await upload(1,png)).status,200);assert.equal((await upload(2,png)).status,200);
 const state=await(await call(db)).json();assert.equal(state.photos.length,2);assert.equal(state.photos[0].slot,1);assert.equal(state.photos[1].slot,2);
 const photo=await call(db,'/live/api/raffle/photo/1');assert.equal(photo.status,200);assert.equal(photo.headers.get('Content-Type'),'image/png');assert.deepEqual(new Uint8Array(await photo.arrayBuffer()),png);
 assert.equal((await call(db,'/live/api/raffle/photo/3')).status,404);
 assert.ok(!JSON.stringify(state).includes('photo_type'));assert.deepEqual(state.winners,[]);
 assert.equal((await upload(1,png)).status,200);assert.notEqual((await(await call(db)).json()).photos[0].url,state.photos[0].url);
 const remove=(auth=cookie,source=origin)=>upload(1,JSON.stringify({action:'remove'}),'application/json',auth,source);
 assert.equal((await remove('')).status,401);assert.equal((await remove(cookie,'https://other.test')).status,403);
 assert.equal((await remove()).status,200);assert.equal((await call(db,'/live/api/raffle/photo/1')).status,404);
 assert.deepEqual((await(await call(db)).json()).photos.map(photo=>photo.slot),[2]);
 assert.equal((await remove()).status,200);
 db.sql.close();
});

test('numbered draws have product photos below the winners and no schedule controls',()=>{
 const html=readFileSync('live/sorteio/index.html','utf8');
 assert(html.indexOf('id="raffle-products"')>html.indexOf('id="candidate"'));
 assert(html.indexOf('id="raffle-products"')>html.indexOf('class="result-grid"'));
 assert.doesNotMatch(html,/type="time"|schedule-|Salvar horários/);
 assert.doesNotMatch(readFileSync('live/sorteio/sorteio.js','utf8'),/schedule|displayTime/i);
 for(const slot of [1,2,3])assert.ok(html.includes(`data-slot="${slot}"><p>${slot}º sorteio</p>`));
 for(const slot of [1,2,3])for(const id of ['product-photo-','product-preview-','photo-status-'])assert(html.includes('id="'+id+slot+'"'));
});
