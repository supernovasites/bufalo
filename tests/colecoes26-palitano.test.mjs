import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const root=new URL('../',import.meta.url),dir='campanhas/boasfestas26/colecoes26/';
const read=p=>fs.readFileSync(new URL(p,root)),html=read(dir+'index.html').toString(),data=JSON.parse(read(dir+'colecoes.json'));
test('Palitano royal blue and green preserve original product destination without fictitious SKU',()=>{
 for(const id of ['verde','azul-royal']){
  const c=data.collections.find(c=>c.id===id),p=c.products.find(p=>p.name==='Palitano');assert.ok(p);assert.equal(p.collection_color,c.hex);assert.equal(p.sku,null);assert.equal(p.illustrative,true);assert.equal(p.available,null);
  const block=html.match(new RegExp(`<section class="color-collection" id="colecao-${id}"[\\s\\S]*?</section>`))[0],cards=[...block.matchAll(/<article\b[\s\S]*?<\/article>/g)].map(m=>m[0]);assert.equal(cards.length,c.products.length);
  const card=cards.find(s=>s.includes('data-product-index="4"'));assert.ok(card.includes(p.image));assert.ok(card.includes('Imagem ilustrativa da cor'));assert.ok(card.includes('R$ 324,00'));
  for(const m of card.matchAll(/href="([^"]+)"/g)){const url=new URL(m[1].replaceAll('&amp;','&'));assert.equal(url.pathname,'/growler-palitano-14l');assert.equal(url.searchParams.has('sku'),false);}
  assert.deepEqual(read(dir+p.image),read('dist/'+dir+p.image));
 }
});
