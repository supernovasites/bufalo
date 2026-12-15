import {test} from 'node:test';
import assert from 'node:assert/strict';
import {modelCard} from '../scripts/grouped-live-products.mjs';
import {renderChallengeProductOffers} from '../lib/live-product-offers.js';
import {readFileSync} from 'node:fs';

test('product families show their challenge price and route without revealing a coupon',()=>{
  for(const [name,discount,id] of [
    ['Búfalo Growler On Tap 3,5 L',25,'mestre'],
    ['Búfalo Growler On Tap 2 L',25,'mestre'],
    ['Mestre Búfalo On Tap · Combo 7 L',25,'mestre'],
    ['Growler Kundi 2L',25,'mestre'],
    ['Nag PRO 4 Cooler 18,9L',35,'nag'],
    ['Super Nag PRO 8 Cooler 71,5L com Rodinhas',35,'nag'],
    ['Wine Tote 14L Soft Cooler',30,'tote'],
    ['Pandhar 20L Soft Cooler Petróleo',30,'tote'],
    ['Combo Cutelaria Cimo Ax Machado + Facão Colosso + Faca',41,'outdoor'],
    ['Machado Ax Carbono 90Mm CB Madeira',41,'outdoor'],
    ['Mochila Marajó Dry 25L',17,'mochila']
  ]){
    const template=modelCard({name,url:'https://example.com/product',cards:[{key:'one',price:100,image:'https://example.com/photo.png',label:'Preto'}]});
    assert.ok(template.includes(`data-offer-challenge="${id}"`));
    const html=renderChallengeProductOffers(template,{[id]:discount});
    assert.ok(html.includes(`data-discount="${discount}"`),name);
    assert.ok(html.includes((100-discount).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})),name);
    assert.ok(html.includes(`data-product-challenge="${id}"`),name);
    assert.ok(!html.includes('__LIVE_COUPON__'),name);
  }
});

test('all challenge card values are replaced by admin configuration, including boundaries and legacy defaults',()=>{
  const template=modelCard({name:'Wine Tote 14L Soft Cooler',url:'https://example.com/product',cards:[{key:'one',price:950,image:'https://example.com/photo.png',label:'Preto'}]});
  for(const discount of [1,19,47,100]){
    const html=renderChallengeProductOffers(template,{tote:discount});
    assert.ok(html.includes(`data-discount="${discount}"`));
    assert.ok(html.includes(`Desbloquear ${discount}% no desafio`));
    assert.ok(html.includes(`Preço com ${discount}% de desconto ao concluir o desafio.`));
    assert.ok(html.includes((Math.round(950*(100-discount))/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})));
  }
  assert.ok(renderChallengeProductOffers(template,{}).includes('data-discount="20"'));
});

test('accessories keep the normal live coupon instead of receiving a challenge offer',()=>{
  for(const name of ['Bag Tiracolo para Chopeira Búfalo','Kit 5 Ampolas de CO₂','Copo Tulipa Confraria 600ml']){
    const html=modelCard({name,url:'https://example.com/product',cards:[{key:'one',price:100,image:'https://example.com/photo.png',label:'Único'}]});
    assert.ok(html.includes('data-discount="10"'));
    assert.ok(html.includes('__LIVE_COUPON__'));
    assert.ok(!html.includes('data-product-challenge'));
  }
});

for(const [category,next,challenge] of [['live-cutelaria','live-mochilas','outdoor'],['live-mochilas','live-cadeiras','mochila']])test(`every ${category} card routes to its challenge and keeps its coupon hidden`,()=>{
  const html=readFileSync(new URL('../live/index.html',import.meta.url),'utf8');
  const section=html.slice(html.indexOf(`id="${category}"`),html.indexOf(`id="${next}"`));
  const cards=[...section.matchAll(/<article\b[\s\S]*?<\/article>/g)];
  assert.ok(cards.length>0);
  for(const [card] of cards){
    assert.ok(card.includes(`data-offer-challenge="${challenge}"`));
    assert.ok(card.includes(`href="#puzzle-${challenge}"`));
    assert.ok(card.includes(`data-product-challenge="${challenge}"`));
    assert.ok(!card.includes('__LIVE_COUPON__'));
  }
});

// Cutelaria has a 15% static fallback, while the admin configuration remains authoritative.
test('all cutelaria cards render the 15% challenge price in source and deployment',()=>{
 for(const file of ['../live/index.html','../dist/live/index.html']){
  const html=readFileSync(new URL(file,import.meta.url),'utf8');
  const section=html.slice(html.indexOf('<section class="live-category-group" id="live-cutelaria"'),html.indexOf('<section class="live-category-group" id="live-mochilas"'));
  const cards=[...section.matchAll(/<article\b[\s\S]*?<\/article>/g)];assert.ok(cards.length>0);
  for(const [card] of cards){
   const base=Number(card.match(/data-base-price="([^"]+)"/)[1]);
   assert.ok(card.includes('data-discount="15"'));
   assert.ok(card.includes('<p class="price">'+(Math.round(base*85)/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})+'</p>'));
   assert.ok(card.includes('Desbloquear 15% no desafio'));
  }
 }
 const card=modelCard({name:'Produto da cutelaria',challengeId:'outdoor',url:'https://example.com/product',cards:[{key:'one',price:100,image:'https://example.com/image.png',label:'Único'}]});
 assert.ok(card.includes('data-discount="15"'));
 assert.ok(renderChallengeProductOffers(card,{outdoor:25}).includes('data-discount="25"'));
});
