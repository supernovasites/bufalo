import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {featuredLiveCollections} from '../scripts/featured-live-collections.mjs';

test('featured collections retain every color, SKU and store price without a coupon in the published page', () => {
  const html = readFileSync(new URL('../live/index.html', import.meta.url), 'utf8');
  const generated = featuredLiveCollections();
  assert.ok(html.includes(generated));
  assert.ok(html.indexOf(generated) < html.indexOf('<section class="live-category-group" id="live-chopeiras"'));
  assert.ok(!html.includes('id="black-bufalo"'));
  assert.ok(!html.includes('href="#black-bufalo"'));
  assert.ok(!html.includes('id="black-cor-'));
  assert.ok(generated.indexOf('id="live-acai-bowl"') < generated.indexOf('id="live-tulipa-confraria"'));
  const {collections} = JSON.parse(readFileSync(new URL('../live/featured-collections.json', import.meta.url)));
  assert.deepEqual(collections.map(c => c.cards.length), [3, 4]);
  for (const collection of collections.filter(c=>c.theme!=='acai')) {
    for (const option of collection.cards) {
      assert.equal(html.split(`data-variant-key="${option.key}"`).length - 1, 1);
      const card = generated.match(new RegExp(`<article[^>]*data-variant-key="${option.key}"[\\s\\S]*?</article>`))[0];
      assert.ok(card.includes(`sku=${option.sku}`));
      assert.ok(card.includes(`data-base-price="${option.price}"`));
      assert.ok(card.includes(`data-original-price="${option.oldPrice || option.price}"`));
      assert.ok(!card.includes('with-coupon'));
      assert.ok(card.includes('data-discount="0"'));
      assert.ok(card.includes(option.price.toLocaleString('pt-BR', {style:'currency', currency:'BRL'})));
    }
  }
  assert.equal(html, readFileSync(new URL('../dist/live/index.html', import.meta.url), 'utf8'));
  assert.equal(readFileSync(new URL('../live/featured-collections.css', import.meta.url), 'utf8'), readFileSync(new URL('../dist/live/featured-collections.css', import.meta.url), 'utf8'));
});

 test('Açaí Bowl uses one card with three selectable SKU thumbnails',()=>{const html=featuredLiveCollections();const section=html.slice(0,html.indexOf('id="live-tulipa-confraria"'));assert.equal((section.match(/<article /g)||[]).length,1);assert.equal((section.match(/class="acai-thumbnail"/g)||[]).length,3);for(const sku of ['ACAIBW-MAG','ACAIBW-CRE','ACAIBW-PTO'])assert.ok(section.includes('sku='+sku));assert.ok(!section.includes('class="row-navigation"'));});
