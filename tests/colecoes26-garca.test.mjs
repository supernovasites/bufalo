import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const root=new URL('../',import.meta.url),dir='campanhas/boasfestas26/colecoes26/';
const read=p=>fs.readFileSync(new URL(p,root)),html=read(dir+'index.html').toString(),data=JSON.parse(read(dir+'colecoes.json'));
test('Garça has one color-matched card per collection with real SKUs and one black illustrative image',()=>{
 assert.equal(data.collections.length,9);let generated=0;
 for(const c of data.collections){const models=c.products.filter(p=>p.name==='Garça');assert.equal(models.length,1);const p=models[0];assert.equal(p.price,195);
  const section=html.match(new RegExp(`<section class="color-collection" id="colecao-${c.id}"[\\s\\S]*?</section>`))[0],cards=[...section.matchAll(/<article\b[\s\S]*?<\/article>/g)].map(m=>m[0]);assert.equal(cards.length,c.products.length);
  const card=cards.find(s=>s.includes('data-product-index="7"'));assert.ok(card.includes(p.image));assert.ok(card.includes('500 ml'));assert.ok(card.includes('R$ 175,50'));assert.ok(card.includes('BOASFESTAS10'));
  for(const m of card.matchAll(/href="([^"]+)"/g)){const url=new URL(m[1].replaceAll('&amp;','&'));assert.equal(url.pathname,'/garrafa-garca-500ml');assert.equal(url.searchParams.get('utm_campaign'),'boasfestas26');assert.equal(url.searchParams.get('sku'),p.sku);}
  if(c.id==='preto'){generated++;assert.equal(p.illustrative,true);assert.equal(p.collection_color,c.hex);assert.ok(card.includes('Imagem ilustrativa da cor'));assert.deepEqual(read(dir+p.image),read('dist/'+dir+p.image));}else{assert.ok(p.sku);assert.equal(p.available,true);assert.ok(!p.illustrative);}
 }
 assert.equal(generated,1);assert.equal((html.match(/data-product-index="7"/g)||[]).length,9);
});
