import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

test('NagPRO loads only after selection and discards responses after leaving its report',async()=>{
 const nodes=new Map(),node=id=>{
  if(!nodes.has(id))nodes.set(id,{hidden:false,value:'',textContent:'',listeners:{},addEventListener(name,fn){this.listeners[name]=fn;},replaceChildren(){},closest(){return {hidden:false};}});
  return nodes.get(id);
 };
 node('click-page').value='/';node('periodo').value='7';let observer,hold=false,release;
 const calls=[],data={totals:{visitors:15,store:10,contact:4,faq:3},daily:[]};
 const fetch=(url,options)=>{calls.push({url,signal:options.signal});return hold?new Promise(resolve=>{release=resolve;}):Promise.resolve(Response.json(data));};
 vm.runInNewContext(readFileSync('painel/desempenho/desempenho.js','utf8'),{
  document:{getElementById:node,querySelector:selector=>node(selector.slice(1))},fetch,Intl,Date,AbortController,
  MutationObserver:class{constructor(fn){observer=fn;}observe(){}},location:{replace(){throw Error('Unexpected login redirect');}}
 });
 assert.equal(calls.length,0);assert.equal(node('nagpro-analytics').hidden,true);
 node('click-page').value='nagpro';node('click-page').listeners.change();await new Promise(setImmediate);
 assert.equal(node('nagpro-analytics').hidden,false);assert.equal(node('relatorio').hidden,false);assert.equal(node('visitors').textContent,'15');assert.match(calls[0].url,/dias=7$/);
 node('periodo').value='30';await node('periodo').listeners.change();assert.match(calls.at(-1).url,/dias=30$/);
 node('click-page').value='/';node('click-page').listeners.change();assert.equal(node('nagpro-analytics').hidden,true);
 hold=true;node('click-page').value='nagpro';node('click-page').listeners.change();
 node('click-page').value='/live/';node('click-page').listeners.change();assert.equal(calls.at(-1).signal.aborted,true);
 release(Response.json(data));await new Promise(setImmediate);assert.equal(node('nagpro-analytics').hidden,true);assert.equal(node('relatorio').hidden,true);assert.equal(node('visitors').textContent,'');
 node('dashboard').hidden=true;observer();assert.equal(node('nagpro-analytics').hidden,true);
});

test('page selector keeps NagPRO hidden by default and separates the two reports',()=>{
 const html=readFileSync('painel/index.html','utf8');
 assert.match(html,/<option value="nagpro">NagPRO<\/option>/);
 assert.match(html,/<section id="nagpro-analytics"[^>]* hidden>/);
 assert.ok(html.includes('id="site-report"'));
 for(const file of ['index.html','home-analytics.js','desempenho/desempenho.js'])assert.equal(readFileSync('painel/'+file,'utf8'),readFileSync('dist/painel/'+file,'utf8'));
});
