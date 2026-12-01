import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

async function mount(role, search='', authenticated=true) {
  const nodes=new Map(), calls={reset:0,clear:0};
  const node=id=>{
    if(!nodes.has(id))nodes.set(id,{hidden:false,value:'',disabled:false,textContent:'',classList:{toggle(){}},listeners:{},addEventListener(name,fn){this.listeners[name]=fn;}});
    return nodes.get(id);
  };
  const location={search};
  const fetch=async url=>Response.json(url.endsWith('/session')?{authenticated,user:{role}}:url.endsWith('/login')?{user:{role}}:{campaigns:[{slug:'cirio',enabled:true},{slug:'acaibowl',enabled:true}]});
  vm.runInNewContext(readFileSync(new URL('../painel/painel.js',import.meta.url),'utf8'),{
    document:{getElementById:node},location,URLSearchParams,fetch,
    window:{panelTabs:{reset(){calls.reset++;},clear(){calls.clear++;}}}
  });
  await new Promise(setImmediate);
  return {node,location,calls};
}

test('administrator always opens the initial tab, including a return query',async()=>{
  const app=await mount('A','?next=/retorno/retornochopeira/');
  assert.equal(app.location.href,undefined);
  assert.equal(app.node('dashboard').hidden,false);
  assert.equal(app.calls.reset,1);
});
test('administrator login resets to initial tab and logout clears embedded tools',async()=>{
  const app=await mount('A','?next=/retorno/',false);
  assert.equal(app.node('dashboard').hidden,true);
  await app.node('login-form').listeners.submit({preventDefault(){},submitter:{disabled:false}});
  assert.equal(app.calls.reset,1);
  assert.equal(app.location.href,undefined);
  const clears=app.calls.clear;
  await app.node('logout').listeners.click();
  assert.equal(app.node('dashboard').hidden,true);
  assert.equal(app.calls.clear,clears+1);
});
test('collaborators retain authorized returns and cannot redirect elsewhere',async()=>{
  assert.equal((await mount('C','?next=/retorno/retornonps/')).location.href,'/retorno/retornonps/');
  assert.equal((await mount('C','?next=/painel/usuarios/')).location.href,'/retorno/');
  assert.equal((await mount('C','?next=https://example.com')).location.href,'/retorno/');
});

test('login stays hidden while restoring a session and during temporary network errors',async()=>{
 const nodes=new Map(),node=id=>{if(!nodes.has(id))nodes.set(id,{hidden:true,value:'7',textContent:'',classList:{toggle(){}},listeners:{},addEventListener(name,fn){this.listeners[name]=fn;}});return nodes.get(id);};
 let fail,reply;
 const fetch=url=>url.endsWith('/session')?new Promise((resolve,reject)=>{reply=resolve;fail=reject;}):Promise.resolve(Response.json({campaigns:[],pages:[]}));
 vm.runInNewContext(readFileSync(new URL('../painel/painel.js',import.meta.url),'utf8'),{document:{getElementById:node},location:{search:''},URLSearchParams,fetch,window:{}});
 assert.equal(node('login').hidden,true);assert.equal(node('session-loading').hidden,false);
 fail(Error('offline'));await new Promise(setImmediate);
 assert.equal(node('login').hidden,true);assert.equal(node('session-retry').hidden,false);
 const retried=node('session-retry').listeners.click();reply(Response.json({authenticated:true,user:{role:'A'}}));await retried;
 assert.equal(node('login').hidden,true);assert.equal(node('dashboard').hidden,false);assert.equal(node('session-loading').hidden,true);
 const html=readFileSync('painel/index.html','utf8');assert.match(html,/<section id="login" class="login" hidden>/);
 const tabs=[...html.matchAll(/role="tab" id="([^"]+)"/g)].map(match=>match[1]);assert.equal(tabs.at(-1),'tab-usuarios');
});
