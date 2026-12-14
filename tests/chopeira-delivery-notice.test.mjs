import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const base='produtos/chopeira/';
test('notice opens each visit and acknowledgement restores page scrolling and focus',()=>{
 for(const readyState of ['loading','interactive']){
  const events={},popupEvents={};let click,focused=false,opens=0;
  const body={style:{overflow:'auto'}};
  const popup={open:false,showModal(){this.open=true;opens++;},close(){this.open=false;popupEvents.close();},querySelector:()=>({addEventListener(name,fn){click=fn;}}),addEventListener(name,fn){popupEvents[name]=fn;}};
  const document={body,readyState,activeElement:{focus(){focused=true;}},getElementById:()=>popup,querySelector:()=>null,addEventListener(name,fn){events[name]=fn;}};
  vm.runInNewContext(fs.readFileSync(base+'delivery-notice.js','utf8'),{document});
  if(readyState==='loading'){assert.equal(opens,0);events.DOMContentLoaded();}
  assert.equal(opens,1);assert.equal(popup.open,true);assert.equal(body.style.overflow,'hidden');
  click();assert.equal(popup.open,false);assert.equal(body.style.overflow,'auto');assert(focused);
 }
});
test('notice has a separate delivery sentence and acknowledgement button; distributed files match',()=>{
 const html=fs.readFileSync(base+'index.html','utf8');assert(html.includes('id="delivery-notice"'));assert(html.includes('>Estou ciente!</button>'));assert(html.includes('<p id="delivery-notice-description">Confira o prazo de entrega antes de finalizar sua compra.</p>'));
 for(const file of ['index.html','delivery-notice.js','delivery-notice.css','images/aviso-entrega-natal.png'])assert.deepEqual(fs.readFileSync(base+file),fs.readFileSync('dist/'+base+file));
});
