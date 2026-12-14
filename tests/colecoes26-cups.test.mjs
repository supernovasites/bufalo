import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const root=new URL('../',import.meta.url),dir='campanhas/boasfestas26/colecoes26/';
const read=p=>fs.readFileSync(new URL(p,root));
const data=JSON.parse(read(dir+'colecoes.json')),html=read(dir+'index.html').toString();
test('all collections contain Guará and Ravi, with precise illustrative colors and product links',()=>{
 let illustrative=0;
 for(const c of data.collections){
  const cups=c.products.filter(p=>[5,6].includes(p.product_index));assert.deepEqual(cups.map(p=>p.name),['Guará','Ravi']);
  const section=html.match(new RegExp(`<section class="color-collection" id="colecao-${c.id}"[\\s\\S]*?</section>`))[0];
  assert.equal((section.match(/<article /g)||[]).length,c.products.length);
  for(const p of cups){
   const card=[...section.matchAll(/<article\b[\s\S]*?<\/article>/g)].map(m=>m[0]).find(s=>s.includes(`data-product-index="${p.product_index}"`));
   assert.ok(card.includes(p.image));assert.ok(card.includes(`na cor ${c.name}`));
   const links=[...card.matchAll(/href="([^"]+)"/g)].map(m=>new URL(m[1].replaceAll('&amp;','&')));assert.equal(links.length,2);
   for(const url of links){assert.equal(url.origin+url.pathname,p.url);assert.equal(url.searchParams.get('utm_campaign'),'boasfestas26');}
   if(p.illustrative){illustrative++;assert.equal(p.collection_color.toLowerCase(),c.hex.toLowerCase());assert.equal(p.sku,null);assert.equal(p.available,null);assert.ok(card.includes('Imagem ilustrativa da cor'));assert.ok(card.includes('Ver produto na loja'));assert.ok(card.includes('data-availability="check_store"'));for(const link of links)assert.equal(link.searchParams.has('sku'),false);assert.deepEqual(read(dir+p.image),read('dist/'+dir+p.image));}
   else if(p.available){assert.ok(p.sku);for(const link of links)assert.equal(link.searchParams.get('sku'),p.sku);}
   if(p.available!==false||p.show_offer){assert.ok(card.includes('BOASFESTAS10'));assert.ok(card.includes((p.price*.9).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})));}
   if(p.show_offer){assert.equal(p.available,false);assert.ok(card.includes('Indisponível nesta cor'));assert.ok(card.includes('Comprar com desconto'));assert.ok(card.includes('data-product-card'));}
   else if(p.available===false){assert.equal(p.price,null);assert.ok(card.includes('Indisponível nesta cor'));assert.ok(card.includes('Consultar na loja'));assert.ok(!card.includes('buy-link'));}
  }
 }
 assert.equal(illustrative,10);
});
