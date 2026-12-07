import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync('campanhas/boasfestas26/coupon-bar.js','utf8');
for(const scenario of ['expired','offline','pending','fallback','clipboard-failure']){
 const writes=[],requests=[];
 const feedback={textContent:''};
 const element=()=>({setAttribute(){},append(){},select(){},remove(){},style:{}});
 const window={isSecureContext:scenario!=='fallback'};
 const document={getElementById:()=>({querySelector:selector=>selector==='[data-coupon-feedback]'?feedback:null}),createElement:element,createElementNS:element,body:{append(){}},execCommand:()=>{writes.push('BOASFESTAS10');return true}};
 const navigator={clipboard:{async writeText(code){if(scenario==='clipboard-failure')throw Error('denied');writes.push(code)}}};
 runInNewContext(source,{window,document,navigator,setInterval(){},fetch:async(url,options)=>{
 requests.push(options);
 if(scenario==='offline')throw Error('offline');
 if(scenario==='pending')return new Promise(()=>{});
 return {ok:true,json:async()=>({remaining:0,expires_at:'2020-01-01',server_now:new Date().toISOString(),visits_today:0})};
 }});
 if(scenario==='clipboard-failure'){
  await assert.rejects(window.boasfestasCoupon.copy());assert.equal(feedback.textContent,'');
 }else{
  for(let i=0;i<105;i++)await window.boasfestasCoupon.copy();
  assert.equal(writes.length,105);assert(writes.every(code=>code==='BOASFESTAS10'));
  assert.equal(feedback.textContent,'Cupom copiado');
 }
 assert.equal(requests.length,1);assert.equal(requests[0].method,undefined);
}
for(const page of ['index.html','duonatal/index.html','tulipaconfraria26/index.html','colecoes26/index.html']){
 const html=readFileSync('campanhas/boasfestas26/'+page,'utf8');
 assert(html.includes('coupon-bar.js?v=20261207-copied-message'));
 assert(html.includes('card-coupon-copy'));assert(html.includes('boasfestas-products.js'));
}
console.log('PASS: unlimited repeated copies, expired/zero balance, offline/pending API, fallback, truthful failure feedback, and all four page integrations.');

for(const rel of ['coupon-bar.js','boasfestas-products.js','popup.js','index.html','duonatal/index.html','tulipaconfraria26/index.html','colecoes26/index.html']) assert.equal(readFileSync('dist/campanhas/boasfestas26/'+rel,'utf8'),readFileSync('campanhas/boasfestas26/'+rel,'utf8'),'Published file differs: '+rel);
console.log('PASS: published dist coupon scripts and all four pages match corrected sources.');
