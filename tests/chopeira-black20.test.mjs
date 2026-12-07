import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const root=new URL('../',import.meta.url);
const read=p=>readFileSync(new URL(p,root),'utf8');
test('chopeira offers show regular and ONTAP10 prices without weekend overwrite',()=>{
 const html=read('produtos/chopeira/index.html');
 const offers=[...html.matchAll(/<div class="black20-offer" data-black20-original="([\d.]+)">([\s\S]*?)<\/div>/g)];
 assert.equal(offers.length,22);
 for(const [,original,body] of offers){
  const currency=n=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(n);
  if(Number(original)!==1650)assert.ok(body.includes('<s>'+currency(Number(original))+'</s>'));
  assert.ok(body.includes(currency(Math.round(Number(original)*90)/100)));
  if (!body.includes('class="mestre-price"')) assert.match(body,/type="button" aria-label="Copiar cupom ONTAP10"/);
 }
 assert.ok(!html.includes('src="kit-price.js'));
 for(const f of ['index.html','black20.js','black20.css'])assert.equal(read('produtos/chopeira/'+f),read('dist/produtos/chopeira/'+f));
});
test('Mestre kits show compact coupons beside each purchase and prices inside the cards',()=>{
 const html=read('produtos/chopeira/index.html');
 const section=html.slice(html.indexOf('id="kits-mestre"'),html.indexOf('<section class="personalize-growler"'));
 assert.equal((section.match(/class="black20-copy"/g)||[]).length,2);
 assert.doesNotMatch(section,/→/);
 assert.match(section,/ganhe a bolsa de transporte/);
 assert.equal((section.match(/class="mestre-gift-tag"/g)||[]).length,2);
 assert.doesNotMatch(section,/mestre-kit-slideshow/);
 const kit=html.match(/<section class="mestre-kit-sale" id="combo-55"[\s\S]*?<\/section>/)[0];
 assert.match(kit,/data-product-id="400891545"/);
 assert.match(kit,/R\$\s*1\.557,00/);
 assert.match(kit,/href="https:\/\/loja\.bufalogrowler\.com\.br\/mestre-bufalo-growler-spritz\?[^"]*" data-product-link="400891545"/);
});
test('copies exact coupon and announces success or a failed fallback',async()=>{
 for(const fail of [false,true]){
  let click,copied,removed=false;const status={};
  const button={parentElement:{querySelector:()=>status},addEventListener:(_,fn)=>click=fn,focus(){}};
  vm.runInNewContext(read('produtos/chopeira/black20.js'),{navigator:{clipboard:{writeText:async value=>{if(fail)throw Error();copied=value;}}},window:{},document:{querySelectorAll:()=>[button],body:{append(){}},createElement:()=>({style:{},setAttribute(){},select(){},remove(){removed=true;}}),execCommand:()=>false}});
  await click();
  if(fail){assert.equal(removed,true);assert.match(status.textContent,/Digite ONTAP10/);}else{assert.equal(copied,'ONTAP10');assert.match(status.textContent,/Cupom copiado/);}
 }
});

test('2L variants show 1245 regular and 1120.50 with coupon; removed campaign popup stays absent',()=>{
 const html=read('produtos/chopeira/index.html');
 assert.equal((html.match(/data-black20-original="1245"/g)||[]).length,6);
 assert.equal((html.match(/R\$\s*1\.120,50/g)||[]).length,6);
 assert.equal((html.match(/class="black20-condition"/g)||[]).length,20);
 assert.doesNotMatch(html,/<dialog class="black20-popup"/);
 assert.doesNotMatch(html,/src="black20-popup.js/);
 for(const f of ['black20-popup.js','images/404795468.webp']){
  if(f.endsWith('.js'))assert.equal(read('produtos/chopeira/'+f),read('dist/produtos/chopeira/'+f));
  else assert.deepEqual(readFileSync(new URL('produtos/chopeira/'+f,root)),readFileSync(new URL('dist/produtos/chopeira/'+f,root)));
 }
});
test('popup opens once per session without blocking on silent decorative video',()=>{
 let opened=0,timer;const storage=new Map(),handlers={};
 const popup={showModal(){opened++},querySelector(){return {addEventListener(){}}},addEventListener(e,fn){handlers[e]=fn}};
 const context={document:{getElementById:()=>popup,querySelector:()=>null,querySelectorAll:()=>[{paused:false,controls:false,muted:true}],body:{style:{overflow:''}},hidden:false},sessionStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},setTimeout:fn=>timer=fn};
 vm.runInNewContext(read('produtos/chopeira/black20-popup.js'),context);timer();assert.equal(opened,1);timer();assert.equal(opened,1);handlers.close();assert.equal(context.document.body.style.overflow,'');
});

test('2L colors are individual linked variants starting pink then black; chocolate 3.5L is present',()=>{
 const html=read('produtos/chopeira/index.html');
 const cards=[...html.matchAll(/<section class="ontap-product[^"]*" id="(ontap-2l-[^"]+)"[\s\S]*?<\/section>/g)];
 assert.deepEqual(cards.map(c=>c[1]),['ontap-2l-rosa','ontap-2l-preta','ontap-2l-azul','ontap-2l-verde','ontap-2l-mostarda','ontap-2l-urucum']);
 for(const c of cards){assert.match(c[0],/bufalo-growler-on-tap-2l-chopeira-termica-portatil-/);assert.match(c[0],/-oficial.png/);}
 assert.match(html,/id="ontap-35-chocolate"/);
 const data=JSON.parse(read('produtos/chopeira/products.json'));
 assert.equal(data.products.filter(p=>p.slug.startsWith('ontap-2l-')).length,6);
 assert.ok(data.products.every(p=>p.specs?.length));
 assert.match(html,/Aproveite 10% OFF/);
 assert.doesNotMatch(html,/Black20|20%|black20-popup-weekend-original/);
});


test('kit color changes keep the ONTAP10 discount and cent rounding',()=>{
 const source=read('produtos/chopeira/chopeira.js');
 const start=source.indexOf('(() => {',source.indexOf('const milestones'));
 const end=source.indexOf('/* Prévia interativa',start);
 let click;const original={},discount={},photo={},label={},link={href:'https://loja.bufalogrowler.com.br/kit'},offer={dataset:{},querySelector:s=>s==='s'?original:discount};
 const button={dataset:{color:'Preto',image:'kit.png',sku:'kit-preto',price:'1830'},addEventListener:(_,fn)=>click=fn,setAttribute(){}};
 const card={querySelector:s=>({'h3':{textContent:'Kit'},'.mestre-photo':photo,'[data-product-link]':link,'.black20-offer':offer})[s]||null};
 const group={closest:s=>s==='.mestre-kit-sale'?card:null,querySelectorAll:()=>[button],querySelector:()=>label};
 vm.runInNewContext(source.slice(start,end),{Intl,URL,document:{querySelectorAll:()=>[group]}});
 click();assert.equal(discount.textContent,new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(1647));assert.equal(new URL(link.href).searchParams.get('sku'),'kit-preto');
});

test('glass growlers appear in the accessories rail with matching product links and coupon prices',()=>{
 const html=read('produtos/chopeira/index.html');
 for(const [id,slug,price] of [['vidro-1900','growler-de-vidro-1900ml',95],['vidro-1100','growler-de-vidro-1100ml',35]]){const card=html.match(new RegExp('<section[^>]*aria-labelledby="part-title-'+id+'"[\\s\\S]*?</section>'))?.[0];assert.ok(card);assert.ok(card.includes('href="https://loja.bufalogrowler.com.br/'+slug+'"'));assert.ok(card.includes('data-black20-original="'+price+'"'));assert.ok(card.includes('ONTAP10'));assert.ok(card.includes('cdn.awsli.com.br/800x800/'));}
});
