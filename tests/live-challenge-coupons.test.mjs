import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {onRequest} from '../functions/live/_middleware.js';
const origin = 'https://bufalogrowler.com.br';
const ids = ['tote','nag','outdoor','mestre'];
function database() {
  const sql = new DatabaseSync(':memory:');
  for (const name of ['0001_live.sql','0002_live_content.sql','0003_live_gallery.sql','0010_live_contact.sql']) sql.exec(readFileSync(new URL('../migrations/'+name,import.meta.url),'utf8'));
  return {sql, async batch(statements) {
    sql.exec('BEGIN');
    try { const results=[];for(const statement of statements)results.push(await statement.run());sql.exec('COMMIT');return results; }
    catch(error) {sql.exec('ROLLBACK');throw error;}
  }, prepare(query) {
    let values = [];
    const statement = sql.prepare(query);
    return {bind(...args) {values=args;return this;}, async first() {return statement.get(...values) || null;}, async all() {return {results:statement.all(...values)};}, async run() {return statement.run(...values);}};
  }};
}
async function login(db) {
  const token = 'a'.repeat(64);
  const hash = Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))).toString('hex');
  db.sql.prepare('INSERT INTO live_sessions(token,expires) VALUES (?,?)').run(hash,Date.now()+60000);
  return 'admin_session='+token;
}
async function call(db,path,body,cookie='',requestOrigin=origin) {
  const request = new Request(origin+path,{method:body?'POST':'GET',headers:{Origin:requestOrigin,'Content-Type':'application/json',Cookie:cookie},body:body?JSON.stringify(body):undefined});
  return onRequest({request,env:{LIVE_DB:db},next:async()=>new Response(readFileSync(new URL('../live/index.html',import.meta.url),'utf8'),{headers:{'Content-Type':'text/html'}})});
}
test('four coupons persist, normalize and render independently in the live',async()=>{
  const db=database(),cookie=await login(db);
  const response=await call(db,'/live/api/challenges',{tote:' tote13 ',nag:'nag13',outdoor:'CIMO_13',mestre:'MESTRE-13'},cookie);
  assert.equal(response.status,200);
  const expected={tote:'TOTE13',nag:'NAG13',outdoor:'CIMO_13',mestre:'MESTRE-13',mochila:'ESTANQUE20'};
  assert.deepEqual((await response.json()).challenge_coupons,expected);
  assert.deepEqual((await (await call(db,'/live/api/state',undefined,cookie)).json()).challenge_coupons,expected);
  const html=await (await call(db,'/live/')).text();
  for(const id of ids)assert.ok(html.includes(`data-challenge-${id}-coupon="${expected[id]}"`));
  assert.ok(!html.includes('__LIVE_CHALLENGE_'));
  db.sql.close();
});
test('before configuration all challenges use the daily coupon without requiring migration',async()=>{
  const db=database();
  const html=await (await call(db,'/live/')).text();
  for(const id of ids)assert.ok(html.includes(`data-challenge-${id}-coupon="LIVEBG1609"`));
  db.sql.close();
});
test('reject unauthenticated, cross-origin and invalid coupons without saving',async()=>{
  const db=database(),cookie=await login(db),valid=Object.fromEntries(ids.map(id=>[id,'TEST13']));
  assert.equal((await call(db,'/live/api/challenges',valid)).status,401);
  assert.equal((await call(db,'/live/api/challenges',valid,cookie,'https://other.test')).status,403);
  for(const bad of ['', 'AB', 'x'.repeat(25), '<script>', null])assert.equal((await call(db,'/live/api/challenges',{...valid,nag:bad},cookie)).status,400);
  assert.equal(db.sql.prepare("SELECT COUNT(*) AS count FROM sqlite_master WHERE name='live_challenge_coupons'").get().count,0);
  db.sql.close();
});
test('daily coupon changes preserve configured challenge coupons',async()=>{
  const db=database(),cookie=await login(db);
  await call(db,'/live/api/challenges',Object.fromEntries(ids.map(id=>[id,'CUSTOM13'])),cookie);
  const response=await call(db,'/live/api/content',{coupon:'LIVE20',live_date:'14/10'},cookie);
  assert.equal(response.status,200);
  assert.equal((await response.json()).challenge_coupons.tote,'CUSTOM13');
  db.sql.close();
});
test('admin loads and publishes all five challenge settings',async()=>{
  const ids=['tote','nag','outdoor','mestre','mochila'];
  const elements=new Map();
  for(const id of ['puzzle-form','puzzle-feedback','save-puzzle',...ids.flatMap(id=>['puzzle-coupon-'+id,'puzzle-coupon-preview-'+id,'puzzle-discount-'+id,'puzzle-discount-preview-'+id])])elements.set(id,{value:'',disabled:true,textContent:'',addEventListener(type,handler){this[type]=handler;}});
  const saved={tote:'TOTE13',nag:'NAG13',outdoor:'CIMO13',mestre:'MESTRE13',mochila:'ESTANQUE20'};
  const requests=[];
  const context={document:{getElementById:id=>elements.get(id)},window:{location:{replace(){}}},fetch:async(url,options)=>{
    requests.push({url,options});
    const body=options.body?JSON.parse(options.body):null;
    return {ok:true,status:200,json:async()=>({coupon:'LIVE20',challenge_coupons:body || saved,challenge_discounts:body?.discounts || {tote:25,nag:30,outdoor:35,mestre:40}})};
  }};
  vm.runInNewContext(readFileSync(new URL('../live/puzzle-admin.js',import.meta.url),'utf8'),context);
  await new Promise(resolve=>setImmediate(resolve));
  for(const id of ids)assert.equal(elements.get('puzzle-coupon-'+id).value,saved[id]);
  elements.get('puzzle-coupon-nag').value='novo13';
  elements.get('puzzle-discount-nag').value='45';
  await elements.get('puzzle-form').submit({preventDefault(){}});
  assert.equal(requests[1].url,'/live/api/challenges');
  assert.equal(JSON.parse(requests[1].options.body).nag,'NOVO13');
  assert.equal(JSON.parse(requests[1].options.body).discounts.nag,45);
  assert.equal(JSON.parse(requests[1].options.body).mochila,'ESTANQUE20');
  assert.equal(elements.get('puzzle-discount-preview-nag').textContent,'45% OFF');
  assert.equal(elements.get('puzzle-coupon-preview-nag').textContent,'NOVO13');
  assert.equal(elements.get('save-puzzle').disabled,false);
});

test('backpack coupon starts at ESTANQUE20, is editable and survives legacy saves',async()=>{
  const db=database(),cookie=await login(db);
  const page=async()=> (await call(db,'/live/')).text();
  const coupons=Object.fromEntries(ids.map(id=>[id,'TEST25']));
  const discounts=Object.fromEntries(ids.map(id=>[id,25]));
  assert.match(await page(),/data-challenge-mochila-coupon="ESTANQUE20"/);
  const payload={...coupons,mochila:' neblina15 ',discounts:{...discounts,mochila:15}};
  assert.equal((await call(db,'/live/api/challenges',payload)).status,401);
  assert.equal((await call(db,'/live/api/challenges',payload,cookie)).status,200);
  await call(db,'/live/api/challenges',{...coupons,discounts},cookie);
  assert.equal((await call(db,'/live/api/challenges',{...payload,mochila:'?'},cookie)).status,400);
  assert.match(await page(),/data-challenge-mochila-coupon="NEBLINA15" data-challenge-mochila-discount="15"/);
  db.sql.close();
});
test('closed live returns the thank-you page without challenge coupons',async()=>{
  const db=database();
  db.sql.prepare('UPDATE live_settings SET enabled=0 WHERE id=1').run();
  const request=new Request(origin+'/live/');
  const response=await onRequest({request,env:{LIVE_DB:db,ASSETS:{fetch:async()=>new Response('Obrigado pela presença',{headers:{'Content-Type':'text/html'}})}},next:async()=>{throw new Error('Active live should not render');}});
  assert.equal(response.status,200);
  assert.equal(await response.text(),'Obrigado pela presença');
  db.sql.close();
});
test('migration can be applied repeatedly before or after first save',async()=>{
  const db=database(),cookie=await login(db);
  const migration=readFileSync(new URL('../migrations/0011_live_challenge_coupons.sql',import.meta.url),'utf8');
  db.sql.exec(migration);
  await call(db,'/live/api/challenges',Object.fromEntries(ids.map(id=>[id,'TEST13'])),cookie);
  db.sql.exec(migration);
  assert.equal(db.sql.prepare('SELECT mestre FROM live_challenge_coupons WHERE id=1').get().mestre,'TEST13');
  db.sql.close();
});

test('discounts persist with coupons, render separately and preserve legacy saves',async()=>{
  const db=database(),cookie=await login(db);
  const coupons=Object.fromEntries(ids.map(id=>[id,'TEST25']));
  const discounts={tote:25,nag:30,outdoor:35,mestre:40};
  const response=await call(db,'/live/api/challenges',{...coupons,discounts},cookie);
  assert.equal(response.status,200);
  assert.deepEqual((await response.json()).challenge_discounts,{...discounts,mochila:20});
  const html=await (await call(db,'/live/')).text();
  for(const id of ids)assert.ok(html.includes(`data-challenge-${id}-discount="${discounts[id]}"`));
  await call(db,'/live/api/challenges',coupons,cookie);
  assert.deepEqual((await (await call(db,'/live/api/state',undefined,cookie)).json()).challenge_discounts,{...discounts,mochila:20});
  db.sql.exec(readFileSync(new URL('../migrations/0012_live_challenge_discounts.sql',import.meta.url),'utf8'));
  assert.equal(db.sql.prepare('SELECT tote FROM live_challenge_discounts').get().tote,25);
  db.sql.close();
});

test('saving challenge settings updates every linked card price and button on the next page load',async()=>{
  const db=database(),cookie=await login(db);
  const coupons=Object.fromEntries(ids.map(id=>[id,'ADMIN_'+id.toUpperCase()]));
  for(const discounts of [{tote:11,nag:22,outdoor:33,mestre:44,mochila:55},{tote:47,nag:38,outdoor:29,mestre:16,mochila:12}]){
    const saved=await call(db,'/live/api/challenges',{...coupons,mochila:'ADMIN_MOCHILA',discounts},cookie);
    assert.equal(saved.status,200);
    const html=await (await call(db,'/live/')).text();
    const found=new Set();
    for(const match of html.matchAll(/<article\b[^>]*\bdata-offer-challenge="(\w+)"[^>]*>[\s\S]*?<\/article>/g)){
      const card=match[0],id=match[1],discount=discounts[id];
      const base=Number(card.match(/data-base-price="([^"]+)"/)[1]);
      found.add(id);
      assert.ok(card.includes(`data-discount="${discount}"`),id);
      assert.ok(card.includes(`Desbloquear ${discount}% no desafio`),id);
      assert.ok(card.includes(`<p class="price">${(Math.round(base*(100-discount))/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}</p>`),id);
      assert.ok(!card.includes('ADMIN_'), 'Coupon must stay in puzzle reward, not on card');
    }
    assert.deepEqual([...found].sort(),[...ids,'mochila'].sort());
  }
  db.sql.close();
});
test('invalid or incomplete discounts cannot overwrite saved coupons or percentages',async()=>{
  const db=database(),cookie=await login(db);
  const coupons=Object.fromEntries(ids.map(id=>[id,'OLD25']));
  const discounts=Object.fromEntries(ids.map(id=>[id,25]));
  await call(db,'/live/api/challenges',{...coupons,discounts},cookie);
  for(const bad of [0,101,-1,25.5,'25',null,undefined]){
    const response=await call(db,'/live/api/challenges',{...coupons,tote:'NEW25',discounts:{...discounts,tote:bad}},cookie);
    assert.equal(response.status,400);
  }
  for(const bad of [null,[],25])assert.equal((await call(db,'/live/api/challenges',{...coupons,discounts:bad},cookie)).status,400);
  assert.equal(db.sql.prepare('SELECT tote FROM live_challenge_coupons').get().tote,'OLD25');
  assert.equal(db.sql.prepare('SELECT tote FROM live_challenge_discounts').get().tote,25);
  db.sql.close();
});
test('unconfigured discounts default to 20 and coupon/discount writes roll back together',async()=>{
  const db=database(),cookie=await login(db);
  const html=await (await call(db,'/live/')).text();
  for(const id of ids)assert.ok(html.includes(`data-challenge-${id}-discount="20"`));
  const coupons=Object.fromEntries(ids.map(id=>[id,'OLD25']));
  const discounts=Object.fromEntries(ids.map(id=>[id,25]));
  await call(db,'/live/api/challenges',{...coupons,discounts},cookie);
  db.sql.exec("CREATE TRIGGER fail_discount BEFORE UPDATE ON live_challenge_discounts BEGIN SELECT RAISE(ABORT, 'simulated failure'); END;");
  const response=await call(db,'/live/api/challenges',{...coupons,tote:'NEW30',discounts:{...discounts,tote:30}},cookie);
  assert.equal(response.status,503);
  assert.equal(db.sql.prepare('SELECT tote FROM live_challenge_coupons').get().tote,'OLD25');
  assert.equal(db.sql.prepare('SELECT tote FROM live_challenge_discounts').get().tote,25);
  db.sql.close();
});
test('solving each live puzzle reveals its configured coupon, discount and product',()=>{
  const ids=['tote','nag','outdoor','mestre','mochila'];
  function element(){return {children:[],style:{},attributes:{},classList:{add(){},remove(){}},setAttribute(name,value){this.attributes[name]=value;},addEventListener(name,handler){this[name]=handler;},append(child){this.children.push(child);},replaceChildren(){this.children=[];},after(){},focus(){},scrollIntoView(){},querySelector(selector){return this.nodes[selector];},nodes:{}};}
  const tabs=ids.map(()=>element()),tablist=element(),root=element(),hosts={};
  for(const id of ids){const host=element();for(const selector of ['.puzzle-board','.move-count','.challenge-status','.challenge-reward'])host.nodes[selector]=element();host.nodes['.challenge-reward'].nodes.button=element();hosts[id]=host;}
  root.querySelectorAll=()=>tabs;
  root.querySelector=selector=>selector==='.challenge-tabs'?tablist:hosts[selector.match(/^#puzzle-(\w+)/)[1]]?.nodes[selector.split(' ')[1]] || hosts[selector.match(/^#puzzle-(\w+)/)[1]];
  const discounts={tote:25,nag:30,outdoor:35,mestre:40,mochila:20};
  const document={querySelector:()=>root,getElementById:()=>({textContent:'LIVE20'}),createElement:element,documentElement:{getAttribute:name=>{const id=name.split('-')[2];return name.endsWith('discount')?String(discounts[id]):id.toUpperCase()+'25';}}};
  vm.runInNewContext(readFileSync(new URL('../live/tourism-challenges-categories.js',import.meta.url),'utf8'),{document,Image:class {}});
  const prices={tote:'825,00',nag:'2.065,00',outdoor:'Consulte disponibilidade na loja',mestre:'1.098,00',mochila:'272,80'};
  for(const id of ids){
    const host=hosts[id];
    assert.ok(host.innerHTML.includes(discounts[id]+'% OFF'));
    assert.ok(host.innerHTML.includes('<code>'+id.toUpperCase()+'25</code>'));
    assert.ok(host.innerHTML.includes('Copiar cupom'));
    assert.ok(host.innerHTML.includes(prices[id]));
    assert.ok(!host.innerHTML.includes('3 cupons disponíveis!'));
    assert.ok(!host.innerHTML.includes('10 cupons disponíveis!'));
    const board=host.nodes['.puzzle-board'];
    assert.equal(host.nodes['.challenge-reward'].hidden,true);
    for(let index=0;index<9;index++){
      const tileIndex=board.children.findIndex(child=>child.attributes['aria-label'].startsWith('Peça '+(index+1)+','));
      if(tileIndex!==index){board.children[index].click();board.children[tileIndex].click();}
    }
    assert.equal(host.nodes['.challenge-reward'].hidden,false);
  }
});
