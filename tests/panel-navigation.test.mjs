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
