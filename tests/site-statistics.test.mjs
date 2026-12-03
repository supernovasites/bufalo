import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {DatabaseSync} from 'node:sqlite';
const urlFor=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const libUrl=urlFor(fs.readFileSync('functions/_lib/home-analytics.js','utf8'));
const {homepageStats,ensureHomepageStats,belemDay}=await import(libUrl);
const endpoint=await import(urlFor(fs.readFileSync('functions/api/home-analytics.js','utf8').replace("'../_lib/home-analytics.js'",JSON.stringify(libUrl))));
const sql=new DatabaseSync(':memory:');
const db={prepare(q){const stmt=sql.prepare(q);let params=[];return {bind(...p){params=p;return this},async run(){return stmt.run(...params)},async all(){return {results:stmt.all(...params)}}}}};
await ensureHomepageStats(db);
const visitor='12345678-1234-1234-1234-123456789abc';
sql.prepare("INSERT INTO homepage_interactions VALUES (?,?,?,?,?,?,?,?)").run(belemDay(),'mobile','view','homepage','page-load','Homepage','/',5);
async function post(payload){
 const request=new Request('https://bufalogrowler.com.br/api/home-analytics',{method:'POST',headers:{Origin:'https://bufalogrowler.com.br','User-Agent':'test-browser'},body:JSON.stringify({visitor,device:'mobile',section:'homepage',key:'page-load',label:'Visita',target:'/',...payload})});
 return endpoint.onRequestPost({request,env:{LIVE_DB:db}});
}
for(const page of ['/','/live/','/produtos/chopeira/'])assert.equal((await post({page,kind:'view'})).status,204);
for(const page of ['/live/','/produtos/chopeira/'])assert.equal((await post({page,kind:'click',key:'buy',label:'Comprar'})).status,204);
for(const [page,marks] of [['/live/',[25,75,50,75]],['/produtos/chopeira/',[50,100,25]]])for(const percent of marks)assert.equal((await post({page,kind:'scroll',visitor,key:'scroll-'+percent})).status,204);
assert.equal((await post({page:'/painel/',kind:'view'})).status,400);
assert.equal((await post({page:'/live/?email=private',kind:'view'})).status,400);
assert.equal((await post({page:'/live/',kind:'product',key:'product-test',target:'loja.bufalogrowler.com.br/copo',label:'Copo teste'})).status,204);
assert.equal((await post({page:'/produtos/chopeira/',kind:'scroll-section',key:'scroll-50',label:'Chopeiras OnTap'})).status,204);
const chopeira=await homepageStats(db,7,'mobile','/produtos/chopeira/');
assert.equal(chopeira.views,1);
assert.equal(chopeira.clicks,1);
assert.equal(chopeira.scroll.find(x=>x.percent===100).visits,1);
assert.deepEqual(chopeira.scroll.find(x=>x.percent===50).sections,['Chopeiras OnTap']);
const home=await homepageStats(db,7,'all','/');
assert.equal(home.views,1);
assert.equal(home.clicks,0);
assert.ok(home.scroll.every(x=>x.visits===0 && x.sections.length===0));
const all=await homepageStats(db,7,'all','all');
assert.equal(all.views,3);assert.equal(all.clicks,2);assert.equal(all.pages.length,3);assert.equal(all.scroll.find(x=>x.percent===75).visits,1);assert.equal(all.scroll.find(x=>x.percent===100).visits,1);
assert.equal((await post({page:'/live/',kind:'scroll-section',key:'scroll-75',label:'Desafio da Manada'})).status,204);
const live=await homepageStats(db,7,'mobile','/live/');
assert.deepEqual(live.scroll.find(x=>x.percent===75).sections,['Desafio da Manada']);
assert.equal(live.views,1);assert.equal(live.clicks,1);assert.equal(live.topProduct.label,'Copo teste');assert.equal(live.elements[0].page,'/live/');
assert.equal((await homepageStats(db,7,'desktop','all')).views,0);
// Public aliases share one report; Black26 stays isolated from Homepage and Chopeira.
for(const page of ['/black26','/black26/','/campanhas/black26/'])assert.equal((await post({page,kind:'view'})).status,204);
assert.equal((await post({page:'/black26/',kind:'click',key:'banner',label:'Ver cores'})).status,204);
assert.equal((await post({page:'/black26/',kind:'product',key:'tulipa',label:'Tulipa Confraria Dourado',target:'loja.bufalogrowler.com.br/copo-tulipa-confraria-600ml'})).status,204);
assert.equal((await post({page:'/black26/',kind:'scroll-section',key:'scroll-50',label:'Ofertas Black Búfalo'})).status,204);
assert.equal((await post({page:'/black26/',kind:'scroll',visitor,key:'scroll-50'})).status,204);
const black=await homepageStats(db,7,'mobile','/campanhas/black26/');
assert.equal(black.views,1);assert.equal(black.clicks,1);assert.equal(black.topProduct.label,'Tulipa Confraria Dourado');
assert.equal(black.scroll.find(x=>x.percent===50).visits,1);
assert.deepEqual(black.scroll.find(x=>x.percent===50).sections,['Ofertas Black Búfalo']);
assert.equal((await homepageStats(db,7,'all','/')).views,1);
assert.equal((await homepageStats(db,7,'all','/produtos/chopeira/')).views,1);
const tracker=fs.readFileSync('assets/home-clicks.js','utf8');
for(const path of ['/','/live/','/produtos/chopeira/','/campanhas/black26/','/black26/','/chopeira/','/catalogo/','/mundocarabinho/','/produtos/mundocarabinho/']){
 const events=[],listeners={},window={scrollY:0,addEventListener:(n,f)=>listeners[n]=f};
 vm.runInNewContext(tracker,{window,document:{documentElement:{scrollHeight:5000},body:{scrollHeight:5000},readyState:'complete',addEventListener(){}},location:{hostname:'bufalogrowler.com.br',pathname:path},innerWidth:400,innerHeight:1000,navigator:{sendBeacon:(u,b)=>{events.push(b.data);return true}},Blob:class{constructor(p){this.data=JSON.parse(p[0])}},localStorage:{getItem:()=>visitor,setItem(){}},requestAnimationFrame:f=>f(),URL});
 assert.equal(events[0].page,({'/mundocarabinho/':'/produtos/mundocarabinho/','/black26/':'/campanhas/black26/','/chopeira/':'/produtos/chopeira/'})[path]||path);window.scrollY=3000;listeners.scroll();assert.equal(events[1].key,'scroll-75');assert.equal(events.length,2);
}
for(const path of ['campanhas/black26/index.html','produtos/chopeira/index.html'])assert.ok(fs.readFileSync(path,'utf8').includes('/assets/home-clicks.js'));
const report=fs.readFileSync('painel/index.html','utf8');
for(const match of fs.readFileSync('painel/home-analytics.js','utf8').matchAll(/\$\('([^']+)'\)/g))assert.ok(report.includes('id="'+match[1]+'"')||match[1]==='dashboard',match[1]);
assert.ok(report.includes('id="click-items"'));
const middleware=fs.readFileSync('functions/_middleware.js','utf8');
assert.ok(middleware.includes("'/painel/estatisticas'"));
assert.ok(middleware.includes('HTMLRewriter'));
console.log('PASS: legacy history, all pages, page/device filters, product leader, exclusive unique scroll per page, invalid/admin path rejection, tracker coverage and report controls.');

// Inclusive date boundaries apply to totals and the page ranking.
const {analyticsRange}=await import(libUrl);
const yesterday=belemDay(Date.now()-86400000);
assert.deepEqual(analyticsRange('yesterday'),{start:yesterday,end:yesterday});
assert.throws(()=>analyticsRange('custom','2026-02-30','2026-03-01'));
assert.throws(()=>analyticsRange('custom',belemDay(),yesterday));
assert.deepEqual(analyticsRange('custom',yesterday,belemDay()),{start:yesterday,end:belemDay()});
for(let n=0;n<5;n++) assert.equal((await post({page:'/live/',kind:'view'})).status,204);
assert.equal((await post({page:'/live/',kind:'view',visitor:''})).status,400);
const hash=sql.prepare('SELECT visitor FROM site_unique_visits LIMIT 1').get().visitor;
sql.prepare('INSERT INTO site_unique_visits VALUES (?,?,?,?)').run('/live/',hash,yesterday,'mobile');
const returning=await homepageStats(db,7,'all','/live/');
assert.equal(returning.views,2);
assert.equal(returning.pages.find(row=>row.page==='/live/').views,2);
assert.equal(returning.devices.find(row=>row.device==='mobile').views,2);
assert.equal(returning.daily.find(row=>row.day===yesterday).views,1);
assert.equal(returning.daily.find(row=>row.day===belemDay()).views,1);

const previous=await homepageStats(db,1,'mobile','/live/',analyticsRange('yesterday'));
assert.equal(previous.views,1);
assert.equal(previous.pages.find(x=>x.page==='/live/').views,1);
assert.equal((await homepageStats(db,1,'mobile','/live/')).views,1);
console.log('PASS: today, yesterday, inclusive date ranges and invalid dates.');

// Every measured public page uses the same daily uniqueness rule.
for (const page of ['/', '/produtos/chopeira/', '/campanhas/black26/', '/live/', '/catalogo/', '/produtos/copos/', '/produtos/garrafas/', '/blog/']) {
  for (let reload=0;reload<3;reload++) assert.equal((await post({page,kind:'view'})).status,204);
  sql.prepare('INSERT OR IGNORE INTO site_unique_visits VALUES (?,?,?,?)').run(page,hash,yesterday,'mobile');
  const report=await homepageStats(db,7,'all',page);
  assert.equal(report.views,2,page);
  assert.equal(report.pages.find(row=>row.page===page).views,2,page);
  assert.equal((await homepageStats(db,1,'all',page)).views,1,page);
  assert.equal((await homepageStats(db,1,'all',page,analyticsRange('yesterday'))).views,1,page);
}
assert.equal(belemDay(Date.parse('2026-11-07T02:59:59Z')),'2026-11-06');
assert.equal(belemDay(Date.parse('2026-11-07T03:00:00Z')),'2026-11-07');
console.log('PASS: daily unique access across all measured pages and Belém midnight boundary.');

for(const page of ['/mundocarabinho','/mundocarabinho/','/produtos/mundocarabinho/'])assert.equal((await post({page,kind:'view'})).status,204);
assert.equal((await post({page:'/mundocarabinho/',kind:'click',key:'collection',label:'Explorar coleção'})).status,204);
assert.equal((await post({page:'/mundocarabinho/',kind:'product',key:'baby',label:'Garrafa Baby',target:'loja.bufalogrowler.com.br/baby'})).status,204);
assert.equal((await post({page:'/mundocarabinho/',kind:'scroll',key:'scroll-50'})).status,204);
assert.equal((await post({page:'/mundocarabinho/',kind:'scroll-section',key:'scroll-50',label:'Coleção Carabinho'})).status,204);
const kids=await homepageStats(db,7,'mobile','/produtos/mundocarabinho/');assert.equal(kids.views,1);assert.equal(kids.clicks,1);assert.equal(kids.topProduct.label,'Garrafa Baby');assert.equal(kids.scroll.find(s=>s.percent===50).visits,1);assert.deepEqual(kids.scroll.find(s=>s.percent===50).sections,['Coleção Carabinho']);
console.log('PASS: Mundo Carabinho aliases, unique views, clicks, products and scroll statistics.');
const panelSource=fs.readFileSync('painel/home-analytics.js','utf8');
const options=[...report.matchAll(/<option value="([^"]+)"[^>]*>([^<]+)<\/option>/g)].map(m=>({value:m[1],textContent:m[2]}));
const select={options,value:'/',append(option){this.options.push(option)},dispatchEvent(){this.changed=true}};
const nameSource=panelSource.slice(panelSource.indexOf('const pageName ='),panelSource.indexOf('let loaded ='));
const names=vm.runInNewContext(nameSource+'pageName',{ $:()=>select });
assert.equal(names('/produtos/mundocarabinho/'),'Mundo Carabinho');assert.equal(names('/campanhas/boasfestas26/'),'Boas Festas 26');assert.equal(names('/blog/artigo/'),'Artigo do blog');assert(!names('/pagina-nova/').includes('/'));
const rows=[];const make=(tag,cls,text)=>({tag,textContent:text,setAttribute(){},append(...children){this.children=children}});
const loop=panelSource.slice(panelSource.indexOf('pages.forEach((item,index)=>{'),panelSource.indexOf("$('click-total').textContent"));
vm.runInNewContext(loop,{pages:[{page:'/produtos/mundocarabinho/',views:2,clicks:1}],pageList:{append:row=>rows.push(row)},make,pageName:names,number:String,data:{page:'/'},$:()=>select,Event:class{}});
rows[0].children[0].onclick();assert.equal(select.value,'/produtos/mundocarabinho/');assert(select.changed);
console.log('PASS: human page names and clickable page ranking selecting the report filter.');
