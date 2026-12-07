import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {modelCard} from '../scripts/grouped-live-products.mjs';
test('Carabinho Kids includes every store model using existing variant cards',()=>{
 const data=JSON.parse(fs.readFileSync('live/catalog-data.json','utf8')),category=data.categories.find(c=>c.id==='live-carabinho-kids');
 assert.equal(category.products.length,7);assert.equal(new Set(category.products).size,7);
 const html=fs.readFileSync('live/index.html','utf8');const start=html.indexOf('id="live-carabinho-kids"'),end=html.indexOf('<section class="live-category-group"',start);const section=html.slice(start,end<0?undefined:end);
 assert.equal((section.match(/<article /g)||[]).length,7);
 for(const url of category.products){const product=data.products.find(p=>p.url===url);assert(product.cards.length);assert(section.includes(modelCard(product)));for(const option of product.cards){assert.equal(option.stock,'in_stock');assert(option.image.startsWith('https://cdn.awsli.com.br/'));assert(option.price>0);assert(option.sku||option.skus?.length);}}
 assert.equal(html,fs.readFileSync('dist/live/index.html','utf8'));
});
