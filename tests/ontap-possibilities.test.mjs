import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const base='produtos/chopeira/';
const code=fs.readFileSync(base+'ontap-possibilities.js','utf8');
function setup(storage=new Map(),random=()=>0.5,blocked=false){
 const make=()=>({listeners:{},addEventListener(n,fn){this.listeners[n]=fn;},setAttribute(){},removeAttribute(){}});
 const cards=Array.from({length:5},(_,i)=>{const video={...make(),id:'video-'+i,paused:true,pause(){this.paused=true;},async play(){this.paused=false;this.listeners.play();},focus(){}};const button={...make(),hidden:true,disabled:false};const status={textContent:''};return{video,button,status,querySelector:q=>q==='video'?video:q==='[role="status"]'?status:button};});
 const grid={children:cards.slice(),querySelectorAll:()=>cards,append(...nodes){this.children=nodes;}};
 const section={querySelector:()=>grid,querySelectorAll:q=>q==='video'?cards.map(c=>c.video):grid.children};
 const document={hidden:false,getElementById:()=>section,addEventListener(){}};
 vm.runInNewContext(code,{document,Math:{random,floor:Math.floor},sessionStorage:{getItem(k){if(blocked)throw Error();return storage.get(k)},setItem(k,v){if(blocked)throw Error();storage.set(k,v)}}});
 return{cards,grid,order:grid.children.map(c=>c.video.id).join(',')};
}
test('all five videos remain present and every reload changes the prior order',()=>{
 const storage=new Map();let previous='video-0,video-1,video-2,video-3,video-4';
 for(let i=0;i<10;i++){const result=setup(storage);assert.notEqual(result.order,previous);assert.equal(new Set(result.grid.children).size,5);previous=result.order;}
 assert.doesNotThrow(()=>setup(new Map(),()=>0.5,true));
});
test('play remains explicit with sound and pauses the other video',async()=>{
 const {cards}=setup();await cards[0].button.listeners.click();assert.equal(cards[0].video.muted,false);assert.equal(cards[0].video.volume,1);assert.equal(cards[0].button.hidden,true);await cards[1].button.listeners.click();assert(cards[0].video.paused);assert.equal(cards[1].video.paused,false);
});
test('five accessible cards, lightweight assets, horizontal mobile layout and publication parity',()=>{
 const html=fs.readFileSync(base+'index.html','utf8');const section=html.match(/<section class="ontap-possibilities"[\s\S]*?<\/section>/)[0];assert.equal((section.match(/data-ontap-video-card/g)||[]).length,5);
 for(const id of ['cheruti-stout-licor43','cheruti-corona-aperol'])for(const ext of ['mp4','jpg']){const p=base+'media/possibilidades/'+id+'.'+ext;assert(section.includes(id+'.'+ext));assert(fs.statSync(p).size<25*1024*1024);assert.deepEqual(fs.readFileSync(p),fs.readFileSync('dist/'+p));}
 assert(fs.readFileSync(base+'ontap-possibilities.css','utf8').includes('grid-auto-flow:column'));
 for(const file of ['index.html','ontap-possibilities.css','ontap-possibilities.js'])assert.equal(fs.readFileSync(base+file,'utf8'),fs.readFileSync('dist/'+base+file,'utf8'));
});
