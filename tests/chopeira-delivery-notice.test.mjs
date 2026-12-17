import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const base='produtos/chopeira/';
test('sold out opens, switches to signup and restores focus and scrolling on close',()=>{
const events={},buttons={},dialogs={};let focused=false;
const button=id=>buttons[id]||=( {addEventListener(name,fn){this[name]=fn;}} );
for(const id of ['delivery-notice','chopeira-waitlist'])dialogs[id]={open:false,showModal(){this.open=true;},close(){this.open=false;queueMicrotask(()=>this.closed());},querySelector(){return button(id+'close');},addEventListener(name,fn){if(name==='close')this.closed=fn;}};
const form={addEventListener(){}};
const document={readyState:'interactive',body:{style:{overflow:'auto'}},activeElement:{focus(){focused=true;}},getElementById(id){return dialogs[id]||({'waitlist-form':form,'waitlist-feedback':{}})[id]||button(id);},querySelector(){return Object.values(dialogs).find(d=>d.open);}};
vm.runInNewContext(fs.readFileSync(base+'delivery-notice.js','utf8'),{document,queueMicrotask});
assert(dialogs['delivery-notice'].open);assert.equal(document.body.style.overflow,'hidden');
buttons['waitlist-open'].click();assert(dialogs['chopeira-waitlist'].open);assert(!dialogs['delivery-notice'].open);
buttons['chopeira-waitlistclose'].click();
return new Promise(resolve=>queueMicrotask(()=>{assert.equal(document.body.style.overflow,'auto');assert(focused);resolve();}));
});
test('sold out, accessible close buttons and required fields are published',()=>{
const html=fs.readFileSync(base+'index.html','utf8');assert(html.includes('SOLD OUT'));assert.equal((html.match(/data-notice-close/g)||[]).length,2);
for(const field of ['name','phone','email'])assert(html.includes('id="waitlist-'+field+'"'));
for(const p of ['index.html','delivery-notice.js','delivery-notice.css'])assert.equal(fs.readFileSync(base+p,'utf8'),fs.readFileSync('dist/'+base+p,'utf8'));
});
