import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {test} from 'node:test';
const created=[];
function element(tag){const el={tag,attributes:{},children:[],events:{},setAttribute(k,v){this.attributes[k]=v},append(...children){this.children.push(...children)},replaceChildren(...children){this.children=children},addEventListener(k,fn){this.events[k]=fn}};created.push(el);return el;}
const context={window:{},document:{createElement:element}};
vm.runInNewContext(readFileSync(new URL('../painel/page-previews.js',import.meta.url),'utf8'),context);
const previews=context.window.BufaloPagePreviews;
test('every monitored page has a thumbnail, without embedding administrative pages',()=>{
 const html=readFileSync(new URL('../painel/index.html',import.meta.url),'utf8');
 const options=html.match(/<select id="click-page"[\s\S]*?<\/select>/)[0];
 for(const [,path] of options.matchAll(/value="([^"]+)"/g)){
  if(path==='nagpro')continue;
  const node=previews.create(path,path);
  assert.equal(node.children.length,1,path);
  assert.ok(['img','iframe'].includes(node.children[0].tag),path);
 }
 for(const path of ['https://example.com/','//example.com/','/../painel/','/%2e%2e/painel/','/blog/admin/','/painel/','/api/test','/live/?x=1'])assert.equal(previews.describe(path).path,null,path);
});
test('aliases use the correct snapshot and a missing image falls back to the page',()=>{
 const node=previews.create('/cooler','Cooler');
 const img=node.children[0];
 assert.match(img.src,/previews\/cooler.webp/);
 img.events.error();
 assert.equal(node.children[0].src,'/produtos/cooler/');
});
test('live previews cannot run tracking scripts, forms or navigation',()=>{
 const iframe=previews.create('/','Homepage').children[0];
 assert.equal(iframe.tag,'iframe');
 assert.equal(iframe.attributes.sandbox,'');
 assert.equal(iframe.attributes.inert,'');
 assert.equal(iframe.tabIndex,-1);
 assert.equal(iframe.loading,'lazy');
 assert.equal(iframe.referrerPolicy,'no-referrer');
});