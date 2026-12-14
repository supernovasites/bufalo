import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const base=new URL('../campanhas/boasfestas26/colecoes26/',import.meta.url);
const data=JSON.parse(fs.readFileSync(new URL('colecoes.json',base),'utf8'));
const html=fs.readFileSync(new URL('index.html',base),'utf8');
test('Guará and Ravi appear once in each corresponding existing collection',()=>{
 const expected={verde:['Guará'],'azul-royal':['Guará'],preto:['Guará','Ravi'],creme:['Ravi'],turquesa:['Guará','Ravi'],rosa:['Guará','Ravi'],chocolate:[],magenta:[],azul:['Guará']};
 for(const c of data.collections){
  const cups=c.products.filter(p=>p.product_index>=5);assert.deepEqual(cups.map(p=>p.name),expected[c.id]);
  const section=html.match(new RegExp(`<section class="color-collection" id="colecao-${c.id}"[\\s\\S]*?</section>`))[0];
  assert.equal((section.match(/<article /g)||[]).length,c.products.length);
  for(const p of cups){
   const card=[...section.matchAll(/<article\b[\s\S]*?<\/article>/g)].map(m=>m[0]).find(s=>s.includes(`data-product-index="${p.product_index}"`));
   assert.ok(card.includes(p.image));assert.ok(card.includes(`na cor ${c.name}`));
   if(p.available){assert.ok(p.sku);assert.ok(card.includes('sku='+p.sku));assert.ok(card.includes('Comprar com desconto'));assert.ok(card.includes('BOASFESTAS10'));assert.ok(card.includes((p.price*.9).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})));}
   else {assert.equal(p.price,null);assert.ok(card.includes('Indisponível nesta cor'));assert.ok(!card.includes('buy-link'));assert.ok(!card.includes('card-coupon-copy'));assert.ok(!card.includes('Comprar com desconto'));}
  }
 }
});
