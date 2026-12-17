import assert from 'node:assert/strict';import vm from 'node:vm';import {readFile} from 'node:fs/promises';
const source=await readFile(new URL('../assets/home-coupon.js',import.meta.url),'utf8');
class Element{
 constructor(tag,text=''){this.tag=tag;this.text=text;this.children=[];this.dataset={};this.attributes={};this.isConnected=true;this.classList={add(){}};}
 setAttribute(k,v){this.attributes[k]=v;}
 get innerHTML(){return this.raw??this.children.map(c=>'<'+c.tag+(c.dataset.homeDiscount!==undefined?' data-home-discount':'')+'>'+c.textContent+'</'+c.tag+'>').join('');}
 set innerHTML(value){this.raw=value;this.children=[];}
 get textContent(){return this.raw!==undefined?this.raw.replace(/<[^>]*>/g,''):this.children.length?this.children.map(c=>c.textContent).join(''):this.text;}
 set textContent(value){this.raw=undefined;this.children=[];this.text=value;}
 replaceChildren(...items){this.raw=undefined;this.children=items;}
 querySelector(selector){return selector==='[data-home-discount]'?(this.children.find(c=>c.dataset.homeDiscount!==undefined)||(this.raw?.includes('data-home-discount')?{}:null)):null;}
 closest(selector){return selector==='.card'?this.card:selector==='[data-home-copy]'&&this.dataset.homeCopy!==undefined?this:null;}
}
const prices=[];function card(raw){const price=new Element('p'),installment={hidden:false};price.innerHTML=raw;price.card={querySelectorAll:()=>[installment]};prices.push(price);return {price,installment};}
const first=card('R$ 100,00'),sale=card('<span class="old-price"><s>R$ 150,00</s></span>R$ 120,00'),docEvents={},events={};let observer,apiData={code:'BOASFESTAS10',percent:10,version:0},copied;
const document={readyState:'complete',body:{},hidden:false,getElementById:()=>({textContent:JSON.stringify(apiData)}),querySelectorAll:()=>prices,createElement:tag=>new Element(tag),addEventListener:(name,fn)=>docEvents[name]=fn};
const window={addEventListener:(name,fn)=>events[name]=fn,dispatchEvent(){}};
const context=vm.createContext({document,window,navigator:{clipboard:{writeText:async text=>{copied=text;}}},MutationObserver:class{constructor(callback){observer=this;this.callback=callback;}disconnect(){}observe(){}},CustomEvent:class{constructor(type,init){this.type=type;this.detail=init.detail;}},fetch:async()=>({ok:true,json:async()=>({...apiData})}),setInterval(){},setTimeout(){},WeakMap,Number,Math,JSON,String});
vm.runInContext(source,context);await new Promise(setImmediate);
const values=price=>price.children.map(c=>c.textContent.replace(/\u00a0/g,' '));assert.deepEqual(values(first.price),['R$ 100,00','R$ 90,00','Desconto usando o cupom BOASFESTAS10']);assert.deepEqual(values(sale.price).slice(0,2),['R$ 120,00','R$ 108,00']);assert.equal(first.installment.hidden,true);
const clone=card(first.price.innerHTML);clone.price.dataset.homeBaseCents=first.price.dataset.homeBaseCents;observer.callback();assert.equal(values(clone.price)[1],'R$ 90,00','Cloning a rendered card must not double the discount');
first.price.innerHTML='<span class="old-price"><s>R$ 99,00</s></span>R$ 80,00';observer.callback();assert.equal(values(first.price)[0],'R$ 80,00');assert.equal(values(first.price)[1],'R$ 72,00','A color change must use the new variation price');
apiData={code:'NOVO20',percent:20,version:1};await window.BufaloHomeCoupon.refresh();assert.equal(values(first.price)[1],'R$ 64,00');assert.equal(values(sale.price)[1],'R$ 96,00');assert.equal(values(clone.price)[1],'R$ 80,00');assert.equal(values(first.price)[2],'Desconto usando o cupom NOVO20');assert.doesNotMatch(values(first.price)[2],/%|OFF/);
await window.BufaloHomeCoupon.refresh();observer.callback();assert.equal(values(sale.price)[1],'R$ 96,00','Revalidation must keep the original base price');
const added=card('R$ 1.450,00');observer.callback();assert.equal(values(added.price)[1],'R$ 1.160,00','New category cards inherit the current configuration');
docEvents.click({target:first.price.children[2]});await new Promise(setImmediate);observer.callback();assert.equal(copied,'NOVO20');assert.equal(first.price.children[2].textContent,'Cupom copiado!','Mutation handling must preserve the copy confirmation');
apiData={code:'<invalid>',percent:200,version:2};await window.BufaloHomeCoupon.refresh();assert.equal(values(sale.price)[1],'R$ 96,00','Malformed settings cannot render unsafe coupon content');
console.log('PASS: original/discount/coupon display, sale-price bases, cloned cards, color changes, new categories, runtime percentage changes, no compounded discounts and copy of the current code.');
