import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const base='produtos/chopeira/';

test('sold out and waitlist modals are removed from the published chopeira page',()=>{
  const html=fs.readFileSync(base+'index.html','utf8');
  assert.doesNotMatch(html,/SOLD OUT|id="delivery-notice"|id="chopeira-waitlist"|id="waitlist-open"|delivery-notice\.(?:js|css)/);
  assert.equal(html,fs.readFileSync('dist/'+base+'index.html','utf8'));
  assert.match(html,/hero-video\.js/);
  assert.match(html,/activity-popup\.js/);
  assert.match(html,/class="faq-shortcut"/);
});

test('retained waitlist script safely does nothing without its dialogs',()=>{
  const document={getElementById(){return null;}};
  assert.doesNotThrow(()=>vm.runInNewContext(fs.readFileSync(base+'delivery-notice.js','utf8'),{document}));
});
