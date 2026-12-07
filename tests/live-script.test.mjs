import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {handleLiveScript} from '../lib/live-script.js';
function database(){const sql=new DatabaseSync(':memory:');return{sql,prepare(q){const st=sql.prepare(q);let args=[];return{bind(...a){args=a;return this;},async run(){return st.run(...args);},async first(){return st.get(...args);}};}};}
const origin='https://www.bufalogrowler.com.br';
const request=(body,source=origin)=>new Request(origin+'/live/api/script',{method:body?'POST':'GET',headers:{Origin:source,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
test('script is private, persists edited products, retains structure and rejects stale writes',async()=>{
 const db=database();const call=(body,auth=true,source=origin)=>handleLiveScript(request(body,source),db,async()=>auth);
 assert.equal((await call(undefined,false)).status,401);
 let state=await(await call()).json();assert.equal(state.blocks.length,16);assert.equal(state.blocks.filter(b=>b.raffleSlot).length,3);
 state.blocks[0].items=['Nova pauta'];state.blocks.find(b=>b.raffleSlot===1).items=['Novo prêmio'];
 state.blocks.find(b=>b.raffleSlot===1).time='12:00';
 assert.equal((await call(state,true,'https://other.test')).status,403);
 const saved=await(await call(state)).json();assert.equal(saved.revision,1);assert.deepEqual(saved.blocks[0].items,['Nova pauta']);assert.equal(saved.blocks.find(b=>b.raffleSlot===1).time,'');
 assert.equal((await call(state)).status,409);
 const reload=await(await call()).json();assert.equal(reload.blocks.find(b=>b.raffleSlot===1).items[0],'Novo prêmio');
 reload.blocks[0].id='other';assert.equal((await call(reload)).status,400);db.sql.close();
});
test('admin exposes script editor and copy popup and removes Manada photo manager',()=>{
 const html=readFileSync('live/admin.html','utf8');assert(html.includes('id="live-script-form"'));assert(html.includes('id="script-dialog"'));assert(!html.includes('Fotos da manada'));assert(!html.includes('id="gallery-slots"'));
 for(const f of ['admin.html','script-admin.js','script-admin.css'])assert.equal(readFileSync('live/'+f,'utf8'),readFileSync('dist/live/'+f,'utf8'));
 const js=readFileSync('live/script-admin.js','utf8');assert(js.includes("request('/live/api/raffle')"));assert(js.includes('navigator.clipboard.writeText'));
});
