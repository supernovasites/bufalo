import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {onRequest} from '../functions/live/_middleware.js';
import {liveActivity} from '../lib/live-activity.js';
const origin='https://bufalogrowler.com.br';
function database(){
 const sql=new DatabaseSync(':memory:');
 for(const name of ['0001_live.sql','0002_live_content.sql','0003_live_gallery.sql','0010_live_contact.sql']) sql.exec(readFileSync(new URL('../migrations/'+name,import.meta.url),'utf8'));
 return {sql,prepare(query){let values=[];return {bind(...args){values=args;return this;},async first(){return sql.prepare(query).get(...values)||null;},async run(){return sql.prepare(query).run(...values);}}}};
}
async function call(db,path,body,cookie='',requestOrigin=origin){return onRequest({request:new Request(origin+'/live/api/'+path,{method:body===undefined?'GET':'POST',headers:{Origin:requestOrigin,'Content-Type':'application/json',Cookie:cookie},body:body===undefined?undefined:JSON.stringify(body)}),env:{LIVE_DB:db}});}
async function login(db){const token='a'.repeat(64),hash=Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))).toString('hex');db.sql.prepare('INSERT INTO live_sessions(token,expires) VALUES (?,?)').run(hash,Date.now()+60000);return 'admin_session='+token;}
const visitor=n=>n.toString(16).padStart(8,'0')+'-0000-4000-8000-000000000000';
test('shared coupon stock deduplicates visitors, clamps at zero, resets only on explicit admin save',async()=>{
 const db=database(),cookie=await login(db);
 assert.equal((await (await call(db,'activity')).json()).stock.remaining,null);
 assert.equal((await call(db,'coupon-stock',{total:2})).status,401);
 for(const total of [-1,0.5,'5',1000001,null])assert.equal((await call(db,'coupon-stock',{total},cookie)).status,400);
 assert.equal((await call(db,'coupon-stock',{total:2},cookie,'https://else.test')).status,403);
 assert.equal((await call(db,'coupon-stock',{total:2},cookie)).status,200);
 await Promise.all(Array.from({length:10},()=>call(db,'activity',{visitor:visitor(1)})));
 assert.deepEqual((await (await call(db,'activity')).json()).stock,{total:2,copied:1,remaining:1});
 await Promise.all([2,3,4].map(n=>call(db,'activity',{visitor:visitor(n)})));
 assert.deepEqual((await (await call(db,'activity')).json()).stock,{total:2,copied:4,remaining:0});
 assert.equal((await call(db,'activity',{visitor:visitor(5)},'', 'https://else.test')).status,403);
 assert.equal((await call(db,'activity',{visitor:'bad'})).status,400);
 await call(db,'content',{coupon:'TEST10',live_date:'02/12'},cookie);
 assert.equal((await (await call(db,'activity')).json()).stock.remaining,0);
 await call(db,'coupon-stock',{total:3},cookie);
 assert.deepEqual((await (await call(db,'activity')).json()).stock,{total:3,copied:0,remaining:3});
 await call(db,'activity',{visitor:visitor(1)});
 assert.equal((await (await call(db,'activity')).json()).stock.remaining,2);
 db.sql.close();
});
test('daily audience uses distinct real live visitors and the UTC-3 day boundary',async()=>{
 const db=database();db.sql.exec('CREATE TABLE site_unique_visits(page TEXT,visitor TEXT,day TEXT,device TEXT)');
 const insert=db.sql.prepare('INSERT INTO site_unique_visits VALUES (?,?,?,?)');
 for(const row of [['/live/','a','2026-12-01','mobile'],['/live/','a','2026-12-01','desktop'],['/live/','b','2026-12-01','mobile'],['/','c','2026-12-01','mobile'],['/live/','d','2026-12-02','mobile']])insert.run(...row);
 assert.equal((await liveActivity(db,Date.parse('2026-12-02T02:59:59Z'))).views,2);
 const after=await liveActivity(db,Date.parse('2026-12-02T03:00:00Z'));assert.equal(after.views,1);assert.equal(after.day,'2026-12-02');db.sql.close();
});

import vm from 'node:vm';
test('coupon display follows 10s/3s while audience stays visible at the top',async()=>{
 const intervals=new Map(),timeouts=new Map(),events={},requests=[];
 const classes=()=>{const values=new Set();return {add:v=>values.add(v),remove:v=>values.delete(v),contains:v=>values.has(v)};};
 const stock={classList:classes(),append(node){this.label=node;}},cash={classList:classes(),label:{textContent:''}};cash.classList.add('is-visible');
 const document={hidden:false,querySelector:selector=>selector==='.daily-live-coupon'?stock:selector==='.live-cash-floating'?cash:selector==='.live-view-count'?cash.label:null,createElement:()=>({hidden:false,setAttribute(){}}),addEventListener:(type,fn)=>events[type]=fn};
 const context={document,localStorage:{getItem:()=>visitor(1),setItem(){}},crypto,fetch:async(url,options)=>{requests.push(options);return {ok:true,json:async()=>({stock:{remaining:options.method==='POST'?7:8},views:42})};},setInterval:(fn,ms)=>intervals.set(ms,fn),setTimeout:(fn,ms)=>timeouts.set(ms,fn),clearTimeout(){}};
 vm.runInNewContext(readFileSync(new URL('../live/activity.js',import.meta.url),'utf8'),context);
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(stock.label.hidden,true);
 intervals.get(10000)();assert.equal(stock.classList.contains('show-stock'),true);assert.match(stock.label.textContent,/8 cupons restantes/);
 timeouts.get(3000)();assert.equal(stock.classList.contains('show-stock'),false);assert.equal(stock.label.hidden,true);
 assert.equal(intervals.has(15000),false);assert.equal(timeouts.has(5000),false);assert.equal(cash.label.textContent,'42 pessoas Online');
 for(const selector of ['#copy-daily-live-coupon','.selection .with-coupon','.reward-coupon button']){
  timeouts.get(3000)();
  events.click({type:'click',target:{closest:matched=>matched.includes(selector)?{disabled:false}:null}});
  assert.equal(stock.label.hidden,false);assert.equal(stock.classList.contains('show-stock'),true);
  await new Promise(resolve=>setImmediate(resolve));
  assert.match(stock.label.textContent,/7 cupons restantes/);
  timeouts.get(3000)();assert.equal(stock.label.hidden,true);
 }
 assert.equal(requests.filter(r=>r.method==='POST').length,3);
 document.hidden=true;events.visibilitychange();intervals.get(10000)();assert.equal(stock.classList.contains('show-stock'),false);assert.equal(cash.label.textContent,'42 pessoas Online');
 const html=readFileSync(new URL('../live/index.html',import.meta.url),'utf8');assert.match(html,/<p class="live-menu-label">Ache Fácil <span class="live-view-count"/);
 const launcher=readFileSync(new URL('../live/manadacash-floating.js',import.meta.url),'utf8');assert.match(launcher,/button.className='live-cash-floating is-visible'/);assert.doesNotMatch(launcher,/scrollY>400/);
});
