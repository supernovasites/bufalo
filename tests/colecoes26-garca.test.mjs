import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const root=new URL('../',import.meta.url),dir='campanhas/boasfestas26/colecoes26/';
const read=p=>fs.readFileSync(new URL(p,root)),html=read(dir+'index.html').toString(),data=JSON.parse(read(dir+'colecoes.json'));
test('Garça keeps eight official color cards and is absent from the black collection',()=>{
 assert.equal(data.collections.length,9);
 for(const c of data.collections){const models=c.products.filter(p=>p.name==='Garça');if(c.id==='preto'){assert.equal(models.length,0);assert.ok(!html.includes('id="product-preto-garca"'));continue;}assert.equal(models.length,1);const p=models[0];assert.equal(p.price,195);
  const section=html.match(new RegExp(`<section class="color-collection" id="colecao-${c.id}"[\\s\\S]*?</section>`))[0],cards=[...section.matchAll(/<article\b[\s\S]*?<\/article>/g)].map(m=>m[0]);assert.equal(cards.length,c.products.length);
  const card=cards.find(s=>s.includes('data-product-index="7"'));assert.ok(card.includes(p.image));assert.ok(card.includes('500 ml'));assert.ok(card.includes('R$ 175,50'));assert.ok(card.includes('BOASFESTAS10'));
  for(const m of card.matchAll(/href="([^"]+)"/g)){const url=new URL(m[1].replaceAll('&amp;','&'));assert.equal(url.pathname,'/garrafa-garca-500ml');assert.equal(url.searchParams.get('utm_campaign'),'boasfestas26');assert.equal(url.searchParams.get('sku'),p.sku);}
  assert.ok(p.sku);assert.equal(p.available,true);assert.ok(!p.illustrative);
 }
 assert.equal((html.match(/data-product-index="7"/g)||[]).length,8);
});
