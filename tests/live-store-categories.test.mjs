import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const data=JSON.parse(readFileSync(new URL('../live/catalog-data.json',import.meta.url),'utf8'));
const html=readFileSync(new URL('../live/index.html',import.meta.url),'utf8');
const categoryMarkup=html.slice(html.indexOf('<section class="live-category-group"'),html.indexOf('<section class="ai-personalize"'));
const available=option=>option.stock==='in_stock' && option.imageAvailable!==false && Boolean(option.image);
const required=['chopeiras','nagpro','pandhar','cutelaria','mochilas','cadeiras','garrafas','carabinho-kids','copos-bg','camisas-shorts','souvenir-e-jogos','alcas-e-bags','tampas-e-acessorios','adesivos'];
test('all 14 requested source categories render with valid unique anchor IDs',()=>{
 assert.deepEqual(data.categories.map(c=>new URL(c.url).pathname.slice(1)),required);
 const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
 assert.equal(new Set(ids).size,ids.length);
 for(const c of data.categories){assert.ok(ids.includes(c.id));assert.ok(html.includes('data-category-source="'+c.url+'"'));}
 assert.ok(!html.includes('src="category-groups.js'));
});
test('every available color/model is rendered exactly once within each source category',()=>{
 const products=new Map(data.products.map(p=>[p.url,p]));
 const expected=new Map();
 for(const c of data.categories)for(const url of c.products)for(const option of products.get(url)?.cards.filter(available)||[])expected.set(option.key,(expected.get(option.key)||0)+1);
 const actual=new Map();for(const card of categoryMarkup.matchAll(/<article\b[\s\S]*?<\/article>/g)){const keys=[...card[0].matchAll(/data-option-key="([^"]+)"/g)];if(!keys.length)keys.push(card[0].match(/data-variant-key="([^"]+)"/));for(const m of keys)actual.set(m[1],(actual.get(m[1])||0)+1);}
 assert.deepEqual([...actual].sort(),[...expected].sort());
 assert.deepEqual(data.categories.find(c=>c.id==='live-carabinho-kids').products,
   ['https://loja.bufalogrowler.com.br/copo-carabinho-350ml']);
 assert.ok(!html.includes('id="live-garrafas-mais-modelos"'));
 for(const slug of ['buba-kids-355ml','garrafa-carabinho-500ml','kit-de-pratos-de-madeira','copo-stout-473ml','growler-de-vidro-1100ml','growler-de-vidro-1900ml','kit-bowl-de-madeira']){
   assert.ok(!html.includes(`data-variant-key="${slug}--`));
 }
 assert.equal(html,readFileSync(new URL('../dist/live/index.html',import.meta.url),'utf8'));
});
test('unavailable variants are excluded and each category card retains its verified store price',()=>{
 const audit=JSON.parse(readFileSync(new URL('../docs/live-catalog-exclusions-2026-10-13.json',import.meta.url),'utf8'));
 const excluded=new Set(audit.excluded.map(o=>o.sku));
 const keys=new Set();
 for(const product of data.products)for(const option of product.cards){
   if (!available(option)) {
     assert.ok(!html.includes('data-variant-key="'+option.key+'"'));
     continue;
   }
   assert.ok(option.skus.length);
   assert.ok(option.skus.every(sku=>!excluded.has(sku)));
   assert.ok(Number.isFinite(option.price)&&option.price>0);
   assert.ok(option.image.startsWith('https://cdn.awsli.com.br/'));
   assert.ok(!keys.has(option.key));keys.add(option.key);
 }
 for(const m of categoryMarkup.matchAll(/<article\b[^>]*data-variant-key="([^"]+)"[\s\S]*?<\/article>/g)){
   const option=data.products.flatMap(p=>p.cards).find(c=>c.key===m[1]);
   assert.ok(m[0].includes(option.price.toLocaleString('pt-BR',{style:'currency',currency:'BRL'})));
 }
});
