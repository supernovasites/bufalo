import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const root=new URL('../',import.meta.url),base='campanhas/boasfestas26/colecoes26/';
const read=p=>fs.readFileSync(new URL(p,root),'utf8');
const data=JSON.parse(read(base+'colecoes.json')),html=read(base+'index.html');
test('green and royal blue precede black in data, navigation and sections',()=>{
 assert.deepEqual(data.collections.slice(0,3).map(c=>c.id),['verde','azul-royal','preto']);
 const sections=[...html.matchAll(/<section class="color-collection" id="colecao-([^"]+)"/g)].map(m=>m[1]);
 const nav=[...html.match(/<nav class="color-navigation"[\s\S]*?<\/nav>/)[0].matchAll(/href="#colecao-([^"]+)"/g)].map(m=>m[1]);
 assert.deepEqual(sections,data.collections.map(c=>c.id));assert.deepEqual(nav,sections);
 assert.deepEqual([...html.matchAll(/COLEÇÃO (\d{2})/g)].map(m=>Number(m[1])),[1,2,3,4,5,6,7,8,9]);
});
test('each new color has unique official models with matching SKUs, photos, prices and coupon actions',()=>{
 for(const c of data.collections.slice(0,2)){
  assert.deepEqual(c.products.slice(0,3).map(p=>p.name),['Murrah','Harpuri','Jafarabadi']);
  const block=html.match(new RegExp(`<section class="color-collection" id="colecao-${c.id}"[\\s\\S]*?</section>`))[0];
  const cards=[...block.matchAll(/<article\b[\s\S]*?<\/article>/g)].map(m=>m[0]);assert.equal(cards.length,c.products.length);
  c.products.slice(0,3).forEach((p,i)=>{const card=cards[i];assert.ok(card.includes(p.image));assert.equal(p.source_image,p.image);assert.ok(p.official_color.startsWith(c.id==='verde'?'San Felix':'Resolution Blue'));
   const hrefs=[...card.matchAll(/href="([^"]+)"/g)].map(m=>new URL(m[1].replaceAll('&amp;','&')));assert.equal(hrefs.length,2);
   for(const href of hrefs){assert.equal(href.searchParams.get('sku'),p.sku);assert.equal(href.searchParams.get('utm_campaign'),'boasfestas26');}
   assert.ok(card.includes((p.price*.9).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})));assert.ok(card.includes('card-coupon-copy'));assert.ok(card.includes('Comprar com desconto'));assert.ok(card.includes('data-product-card'));
  });
 }
 const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length);
});
test('published files match sources and rails adapt to the model count',()=>{
 for(const name of ['index.html','colecoes.json','colecoes26.css'])assert.equal(read(base+name),read('dist/'+base+name));
 const css=read(base+'colecoes26.css');assert.ok(css.includes('repeat(var(--desktop-columns,5),minmax(0,1fr))'));assert.ok(css.includes('repeat(var(--product-count,5),230px)'));
});

