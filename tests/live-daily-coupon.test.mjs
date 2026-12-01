import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
test('daily live coupon copies the configured code and reports clipboard failures',async()=>{
 const script=readFileSync(new URL('../live/daily-coupon.js',import.meta.url),'utf8');
 for(const fail of [false,true]){let click,copied,removed=false;const button={addEventListener:(_,fn)=>click=fn,focus(){}},code={textContent:'LIVEBG2511'},feedback={};const nodes={'copy-daily-live-coupon':button,'daily-live-coupon':code,feedback};
 vm.runInNewContext(script,{window:{},navigator:{clipboard:{writeText:async value=>{if(fail)throw Error();copied=value;}}},document:{getElementById:id=>nodes[id],body:{append(){}},createElement:()=>({style:{},setAttribute(){},select(){},remove(){removed=true}}),execCommand:()=>false}});await click();if(fail){assert.ok(removed);assert.match(feedback.textContent,/Digite LIVEBG2511/);}else{assert.equal(copied,'LIVEBG2511');assert.match(feedback.textContent,/10%/);assert.equal(button.textContent,'Copiado!');}}
});
test('live dock offers 10% coupon and admin keeps existing configurable field IDs',()=>{
 const html=readFileSync(new URL('../live/index.html',import.meta.url),'utf8'),admin=readFileSync(new URL('../live/admin.html',import.meta.url),'utf8');assert.match(html,/id="daily-live-coupon">__LIVE_COUPON__/);assert.ok(!html.includes('10% OFF · CUPOM DA LIVE'));assert.match(html,/id="live-timer"/);for(const id of ['live-edition','live-date','daily-coupon'])assert.equal((admin.match(new RegExp('id="'+id+'"','g'))||[]).length,1);for(const file of ['index.html','daily-coupon.js','admin.html','admin.css','catalog-navigation.css'])assert.equal(readFileSync(new URL('../live/'+file,import.meta.url),'utf8'),readFileSync(new URL('../dist/live/'+file,import.meta.url),'utf8'));
});
