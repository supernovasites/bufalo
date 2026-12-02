import {test} from 'node:test';
import assert from 'node:assert/strict';
import {modelCard} from '../scripts/grouped-live-products.mjs';

test('product families show their challenge price and route without revealing a coupon',()=>{
  for(const [name,discount,id] of [
    ['Búfalo Growler On Tap 3,5 L',25,'mestre'],
    ['Búfalo Growler On Tap 2 L',25,'mestre'],
    ['Mestre Búfalo On Tap · Combo 7 L',25,'mestre'],
    ['Growler Kundi 2L',25,'mestre'],
    ['Nag PRO 4 Cooler 18,9L',35,'nag'],
    ['Super Nag PRO 8 Cooler 71,5L com Rodinhas',35,'nag'],
    ['Wine Tote 14L Soft Cooler',30,'tote'],
    ['Pandhar 20L Soft Cooler Petróleo',30,'tote']
  ]){
    const html=modelCard({name,url:'https://example.com/product',cards:[{key:'one',price:100,image:'https://example.com/photo.png',label:'Preto'}]});
    assert.ok(html.includes(`data-discount="${discount}"`),name);
    assert.ok(html.includes((100-discount).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})),name);
    assert.ok(html.includes(`data-product-challenge="${id}"`),name);
    assert.ok(!html.includes('__LIVE_COUPON__'),name);
  }
});

test('accessories keep the normal live coupon instead of receiving a challenge offer',()=>{
  for(const name of ['Bag Tiracolo para Chopeira Búfalo','Kit 5 Ampolas de CO₂','Copo Tulipa Confraria 600ml']){
    const html=modelCard({name,url:'https://example.com/product',cards:[{key:'one',price:100,image:'https://example.com/photo.png',label:'Único'}]});
    assert.ok(html.includes('data-discount="10"'));
    assert.ok(html.includes('__LIVE_COUPON__'));
    assert.ok(!html.includes('data-product-challenge'));
  }
});
