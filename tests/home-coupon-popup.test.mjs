import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {test} from 'node:test';
const code=readFileSync('assets/black26-popup.js','utf8');
function setup(writeText, fallback=true, coupon=null){
 const handlers={},button={disabled:false,addEventListener:(n,f)=>handlers.copy=f};
 let copies=0,closed=0;
 const popup={querySelector:s=>s==='[data-copy-boasfestas]'?button:{addEventListener(){}},addEventListener(){},appendChild(){},close(){closed++},showModal(){},getBoundingClientRect(){return {}}};
 const document={getElementById:()=>popup,body:{style:{}},querySelector:()=>false,createElement:()=>({style:{},select(){},remove(){}}),execCommand:()=>{copies++;return fallback}};
 vm.runInNewContext(code,{document,navigator:{clipboard:{writeText}},window:{addEventListener(){},BufaloHomeCoupon:coupon?{get:()=>coupon}:undefined},setTimeout(){}});
 return {click:handlers.copy,button,get closed(){return closed},get copies(){return copies}};
}
test('closes only after clipboard resolves',async()=>{let done;let value;const state=setup(v=>{value=v;return new Promise(r=>done=r)});const pending=state.click();assert.equal(state.closed,0);assert.equal(state.button.disabled,true);done();await pending;assert.equal(value,'BOASFESTAS10');assert.equal(state.closed,1);assert.equal(state.button.disabled,false)});
test('fallback copies and closes',async()=>{const state=setup(()=>Promise.reject());await state.click();assert.equal(state.copies,1);assert.equal(state.closed,1)});
test('failed copying leaves popup open for retry',async()=>{const state=setup(()=>Promise.reject(),false);await state.click();assert.equal(state.closed,0);assert.equal(state.button.disabled,false);assert.match(state.button.textContent,/Tentar/)});
test('copies the current homepage coupon after a configuration change',async()=>{let copied;const coupon={code:'PROMO20',percent:20},state=setup(code=>{copied=code},true,coupon);coupon.code='NOVO15';coupon.percent=15;await state.click();assert.equal(copied,'NOVO15');assert.equal(state.closed,1)});
