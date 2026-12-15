import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {featuredLiveCollections} from '../scripts/featured-live-collections.mjs';
import {purchaseUrl} from '../scripts/grouped-live-products.mjs';
const {collections}=JSON.parse(readFileSync(new URL('../live/featured-collections.json',import.meta.url)));
test('featured products each have one card with every variant and the live coupon',()=>{
 const html=readFileSync(new URL('../live/index.html',import.meta.url),'utf8'),generated=featuredLiveCollections();assert.ok(html.replace(/\r\n/g,'\n').includes(generated));assert.ok(!html.includes('id="black-bufalo"'));
 for(const c of collections){const section=generated.match(new RegExp('<section[^>]*id="'+c.id+'"[\\s\\S]*?</section>'))[0];assert.equal((section.match(/<article /g)||[]).length,1);assert.equal((section.match(/class="model-thumbnail"/g)||[]).length,c.cards.length>1?c.cards.length:0);for(const o of c.cards){if(c.cards.length>1){assert.ok(section.includes('data-option-key="'+o.key+'"'));assert.ok(section.includes('data-price="'+o.price+'"'));}if(o.sku)assert.ok(section.includes('sku='+o.sku));}if(section.includes('data-offer-challenge=')){assert.ok(!section.includes('__LIVE_COUPON__'));}else{assert.ok(section.includes('data-discount="10"'));assert.ok(section.includes('__LIVE_COUPON__'));}}
 assert.ok(readFileSync(new URL('../dist/live/index.html',import.meta.url),'utf8').includes(generated));
});
test('purchase URLs preserve specific SKU or product URL and all live campaign parameters',()=>{for(const c of collections)for(const o of c.cards){const url=new URL(purchaseUrl(c,o));assert.equal(url.searchParams.get('sku'),o.sku||null);assert.equal(url.pathname,new URL(o.url||c.url).pathname);assert.equal(url.searchParams.get('utm_campaign'),'LiveshopBG');assert.equal(url.searchParams.get('utm_content'),o.key);}});

test('live places the grouped chopeiras and accessories immediately after Tulipa without category duplicates',()=>{
 const html=readFileSync(new URL('../live/index.html',import.meta.url),'utf8');
 assert.deepEqual(collections.map(c=>c.id),['live-acai-bowl','live-tulipa-confraria','live-ontap-35l','live-ontap-2l','live-mestre-7l','live-mestre-spritz','live-ampolas-co2','live-bag-tiracolo']);
 assert.deepEqual(collections.slice(2).map(c=>c.cards.length),[1,5,1,5,1,2]);
 for(const c of collections.slice(2)){
   assert.equal((html.match(new RegExp('data-model-url="'+c.url+'"','g'))||[]).length,1);
 }
 for(const [id,colors] of [['live-ontap-35l',['laranja']],['live-ontap-2l',['verde','chiclete','royal','urucum','mostarda']]]){
   const c=collections.find(c=>c.id===id);
   assert.deepEqual(c.cards.map(o=>new URL(purchaseUrl(c,o)).pathname.split('-').at(-1)),colors);
 }
 const ampola=collections.find(c=>c.id==='live-ampolas-co2');
 assert.equal(ampola.cards[0].label,'Modelo único');
});
