import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {featuredLiveCollections} from '../scripts/featured-live-collections.mjs';
import {purchaseUrl} from '../scripts/grouped-live-products.mjs';
const {collections}=JSON.parse(readFileSync(new URL('../live/featured-collections.json',import.meta.url)));
test('featured products each have one card with every variant and the live coupon',()=>{
 const html=readFileSync(new URL('../live/index.html',import.meta.url),'utf8'),generated=featuredLiveCollections();assert.ok(html.includes(generated));assert.ok(!html.includes('id="black-bufalo"'));
 for(const c of collections){const section=generated.match(new RegExp('<section[^>]*id="'+c.id+'"[\\s\\S]*?</section>'))[0];assert.equal((section.match(/<article /g)||[]).length,1);assert.equal((section.match(/class="model-thumbnail"/g)||[]).length,c.cards.length);for(const o of c.cards){assert.ok(section.includes('data-option-key="'+o.key+'"'));assert.ok(section.includes('sku='+o.sku));assert.ok(section.includes('data-price="'+o.price+'"'));}assert.ok(section.includes('data-discount="10"'));assert.ok(section.includes('__LIVE_COUPON__'));}
 assert.equal(html,readFileSync(new URL('../dist/live/index.html',import.meta.url),'utf8'));
});
test('purchase URLs preserve specific SKU and all live campaign parameters',()=>{for(const c of collections)for(const o of c.cards){const url=new URL(purchaseUrl(c,o));assert.equal(url.searchParams.get('sku'),o.sku);assert.equal(url.searchParams.get('utm_campaign'),'LiveshopBG');assert.equal(url.searchParams.get('utm_content'),o.key);}});
