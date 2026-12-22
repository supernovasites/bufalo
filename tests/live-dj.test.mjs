import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {onRequest} from '../functions/live/_middleware.js';
import {onRequest as globalMiddleware} from '../functions/_middleware.js';
const read=file=>readFileSync(new URL('../'+file,import.meta.url));
test('DJ page, aliases and audio require the painel session and are not cached',async()=>{
 const sql=new DatabaseSync(':memory:');sql.exec(read('migrations/0001_live.sql').toString());
 const token='e'.repeat(64),hash=Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))).toString('hex');
 sql.prepare('INSERT INTO live_sessions(token,expires) VALUES (?,?)').run(hash,Date.now()+60000);
 const db={prepare(query){const statement=sql.prepare(query);let values=[];return{bind(...args){values=args;return this;},async first(){return statement.get(...values)||null;}};}};
 for(const pathname of ['/live/mesadj','/live/mesadj/','/live/mesadj.html','/live/mesadj/index.html','/live/mesadj/mesadj.js','/live/mesadj/sons/celebracao.mp3','/live/mesadj/sons/contagem-bateria.mp3','/live/mesadj/sons/fundo-chaves.mp3','/live/mesadj/sons/trilha-live.m4a']){
  for(const handler of [globalMiddleware,onRequest]){
   const request=new Request('https://www.bufalogrowler.com.br'+pathname);
   const denied=await handler({request,env:{LIVE_DB:db},next:()=>{throw new Error('Unauthenticated asset reached static serving');}});
   assert.equal(denied.status,302);assert.equal(denied.headers.get('Location'),'https://www.bufalogrowler.com.br/painel/');
  }
  const allowed=await onRequest({request:new Request('https://www.bufalogrowler.com.br'+pathname,{headers:{Cookie:'admin_session='+token}}),env:{LIVE_DB:db},next:async()=>new Response('content')});
  assert.equal(allowed.status,200);assert.match(allowed.headers.get('Cache-Control'),/no-store/);assert.match(allowed.headers.get('X-Robots-Tag'),/noindex/);
 }
 sql.prepare('UPDATE live_sessions SET expires=0').run();
 const expired=await onRequest({request:new Request('https://www.bufalogrowler.com.br/live/mesadj/sons/celebracao.mp3',{headers:{Cookie:'admin_session='+token}}),env:{LIVE_DB:db}});assert.equal(expired.status,302);sql.close();
});
function element(extra={}){
 return {textContent:'',value:'0',disabled:false,listeners:{},classList:{toggle(){}},addEventListener(type,handler){this.listeners[type]=handler;},replaceChildren(){},append(){},setAttribute(){},...extra};
}
test('DJ can mix tracks, multiply individual and master levels, pause, restart and stop all',async()=>{
 const master=element({value:'80'}),level=element(),feedback=element(),stopAll=element(),keys={},windowEvents={};
 const cards=Array.from({length:14},(_,index)=>{
  const controls=new Map();
  const audio=element({paused:true,ended:false,error:null,currentTime:0,duration:60,readyState:1,volume:1,loop:false,async play(){this.paused=false;this.listeners.play?.();},pause(){this.paused=true;this.listeners.pause?.();}});
  controls.set('audio',audio);controls.set('h2',element({textContent:'Track '+index}));
  for(const name of ['.play','.restart','.stop','.seek','.volume','.loop','.track-status','.track-level','.elapsed','.duration'])controls.set(name,element());
  controls.get('.volume').value=index===2?'60':index===3?'40':'100';controls.get('.loop').checked=index===0;
  return element({dataset:index===0?{loopEnd:'30'}:{},querySelector:selector=>controls.get(selector),closest:()=>({getAttribute:()=>index<6?'background-title':'effects-title'}),controls});
 });
 vm.runInNewContext(read('live/mesadj/mesadj.js').toString(),{
  document:{getElementById:id=>({'master-volume':master,'master-level':level,feedback,'stop-all':stopAll}[id]),querySelectorAll:()=>cards,createTextNode:text=>text,createElement:()=>element(),addEventListener:(event,handler)=>{keys[event]=handler;}},window:{addEventListener:(event,handler)=>{windowEvents[event]=handler;}}
 });
 const control=(index,name)=>cards[index].controls.get(name),audio=index=>control(index,'audio');
 assert.ok(cards.every(card=>card.controls.get('audio').paused));assert.ok(Math.abs(audio(0).volume-.008)<1e-9);assert.ok(Math.abs(audio(2).volume-.008)<1e-9);assert.ok(cards.every((card,index)=>Math.abs(card.controls.get('audio').volume-(index<6?.008:.16))<1e-9));
 assert.equal(control(0,'.volume').max,'1');assert.equal(control(3,'.volume').max,'1');assert.equal(control(4,'.volume').max,'1');assert.equal(control(5,'.volume').max,'1');assert.equal(control(6,'.volume').max,'20');assert.equal(control(6,'.track-level').textContent,'20%');
 await control(0,'.play').listeners.click();await control(1,'.play').listeners.click();assert.equal(audio(0).paused,true);assert.equal(audio(1).paused,false); await control(6,'.play').listeners.click(); await control(7,'.play').listeners.click(); assert.equal(audio(1).paused,false);assert.equal(audio(6).paused,false);assert.equal(audio(6).paused,false); await control(0,'.play').listeners.click();assert.equal(audio(1).paused,true);assert.equal(audio(6).paused,false);
 control(0,'.play').listeners.click();assert.equal(audio(0).paused,true);
 audio(0).currentTime=20;await control(0,'.restart').listeners.click();assert.equal(audio(0).currentTime,0);assert.equal(audio(0).paused,false);
 await control(3,'.play').listeners.click();assert.equal(audio(3).currentTime,0);audio(3).currentTime=24;control(3,'.play').listeners.click();await control(3,'.play').listeners.click();assert.equal(audio(3).currentTime,24);await control(3,'.restart').listeners.click();assert.equal(audio(3).currentTime,0);control(3,'.stop').listeners.click();assert.equal(audio(3).currentTime,0);
 await control(0,'.restart').listeners.click();
 assert.equal(audio(0).loop,true);
 audio(0).currentTime=29.9;audio(0).listeners.timeupdate();assert.equal(audio(0).currentTime,29.9);
 audio(0).currentTime=30;audio(0).listeners.timeupdate();assert.equal(audio(0).currentTime,0);assert.equal(audio(0).paused,false);
 assert.equal(control(0,'.duration').textContent,'0:30');
 audio(0).currentTime=30.4;audio(0).listeners.timeupdate();assert.equal(audio(0).currentTime,0);
 control(0,'.seek').value='50';control(0,'.seek').listeners.input();assert.equal(audio(0).currentTime,15);
 audio(0).pause();audio(0).currentTime=30;audio(0).listeners.timeupdate();assert.equal(audio(0).currentTime,30);assert.equal(audio(0).paused,true);
 await control(0,'.play').listeners.click();assert.equal(audio(0).currentTime,0);assert.equal(audio(0).paused,false);
 control(0,'.loop').checked=false;control(0,'.loop').listeners.change();
 audio(0).currentTime=31;audio(0).listeners.timeupdate();assert.equal(audio(0).currentTime,31);assert.equal(control(0,'.duration').textContent,'1:00');
 audio(1).currentTime=31;audio(1).listeners.timeupdate();assert.equal(audio(1).currentTime,31);
 master.value='50';master.listeners.input();assert.equal(audio(2).volume,.005);assert.equal(level.textContent,'50%');
 control(0,'.volume').value='40';control(0,'.volume').listeners.input();assert.equal(audio(0).volume,.005); control(0,'.volume').value='1';control(0,'.volume').listeners.input();assert.equal(audio(0).volume,.005);
 control(6,'.volume').value='100';control(6,'.volume').listeners.input();assert.equal(audio(6).volume,.1);control(6,'.volume').value='10';control(6,'.volume').listeners.input();assert.equal(audio(6).volume,.05);control(6,'.volume').value='0';control(6,'.volume').listeners.input();assert.equal(audio(6).volume,0);control(0,'.seek').value='50';control(0,'.seek').listeners.input();assert.equal(audio(0).currentTime,30);
 control(0,'.loop').checked=true;control(0,'.loop').listeners.change();assert.equal(audio(0).loop,true);
 stopAll.listeners.click();assert.ok(cards.every((card,index)=>{const a=card.controls.get('audio');return a.paused&&a.currentTime===(0);}));
 keys.keydown({key:'1',target:{closest:()=>null},preventDefault(){}});await new Promise(setImmediate);assert.equal(audio(0).paused,false);
 keys.keydown({key:'Escape',target:{closest:()=>null},preventDefault(){}});assert.equal(audio(0).paused,true);
 keys.keydown({key:'2',target:{closest:()=>null},preventDefault(){}});await new Promise(setImmediate);assert.equal(audio(1).paused,false);
 for(let digit=1;digit<=6;digit++){
  keys.keydown({key:String(digit),code:'Digit'+digit,target:{closest:()=>null},preventDefault(){}});await new Promise(setImmediate);assert.equal(audio(digit-1).paused,false);audio(digit-1).currentTime=20;keys.keydown({key:String(digit),code:'Digit'+digit,target:{closest:()=>null},preventDefault(){}});await new Promise(setImmediate);assert.equal(audio(digit-1).currentTime,0);stopAll.listeners.click();
 }
 for(let digit=1;digit<=8;digit++){
  keys.keydown({key:['!','@','#','$','%','^','&','*'][digit-1],code:'Digit'+digit,shiftKey:true,target:{closest:()=>null},preventDefault(){}});await new Promise(setImmediate);assert.equal(audio(digit+5).paused,false);
  audio(digit+5).currentTime=1;keys.keydown({key:String(digit),code:'Digit'+digit,shiftKey:true,target:{closest:()=>null},preventDefault(){}});await new Promise(setImmediate);assert.equal(audio(digit+5).paused,false);assert.equal(audio(digit+5).currentTime,0);
 }
 audio(6).currentTime=1.5;audio(13).currentTime=2;keys.keydown({key:' ',code:'Space',target:{closest:()=>null},preventDefault(){}});assert.ok(cards.every(card=>card.controls.get('audio').paused));assert.equal(audio(6).currentTime,1.5);assert.equal(audio(13).currentTime,2);await control(6,'.play').listeners.click();assert.equal(audio(6).currentTime,1.5);
 keys.keydown({key:'9',code:'Digit9',shiftKey:true,target:{closest:()=>null},preventDefault(){throw new Error('Unassigned shortcut');}});
 keys.keydown({key:'7',code:'Digit7',target:{closest:()=>null},preventDefault(){throw new Error('Effects require Shift');}});
 stopAll.listeners.click();assert.equal(audio(3).paused,true);assert.equal(audio(3).currentTime,0);
 keys.keydown({key:'1',target:{closest:()=>true},preventDefault(){}});assert.equal(audio(0).paused,true);
 await control(0,'.play').listeners.click();windowEvents.pagehide();assert.equal(audio(0).paused,true);
 audio(0).play=async()=>{throw new Error('blocked');};await control(0,'.play').listeners.click();assert.match(feedback.textContent,/Não foi possível tocar/);assert.equal(audio(0).paused,true);
 audio(1).error={code:4};audio(1).listeners.error();assert.equal(control(1,'.play').disabled,true);assert.match(control(1,'.track-status').textContent,/indisponível/);
});
test('bundled DJ audio and distributed files match the source, with no automatic playback',()=>{
 const html=read('live/mesadj/index.html').toString();assert.ok(!html.includes('data-track="celebracao"'));assert.ok(!html.includes('data-track="contagem"'));assert.ok(!html.includes('autoplay'));assert.ok(html.includes('data-track="risadinha-pode-crer"'));assert.ok(html.includes('>Risadinha Pode crer</h2>'));assert.match(html,/data-track="cris-anuncia-pos-live"/);assert.ok(!html.includes('data-start-at="10"'));assert.ok(html.includes('/sons/cris-anuncia-pos-live-completa.mp3'));assert.ok(html.includes('>Cris anuncia Pos Live</h2>'));assert.match(html,/data-track="foguinho" data-loop-end="30"/);assert.match(html,/<input class="loop" type="checkbox" checked> Repetir primeiros 30 segundos/);assert.equal((html.match(/data-loop-end=/g)||[]).length,1);assert.equal((html.match(/<audio /g)||[]).length,21);assert.ok(!html.includes('data-track="espera-sorteio"'));for(const id of ['explosao-curta','explosao','vencedor-sfx','risadinha'])assert.ok(!html.includes('data-track="'+id+'"'));
 for(const match of html.matchAll(/<audio[^>]+src="([^"]+)"/g)){const path=match[1].slice(1);assert.ok(read(path).length>0);assert.deepEqual(read(path),read('dist/'+path));}
 for(const file of ['index.html','mesadj.css','mesadj.js','sons/celebracao.mp3','sons/contagem-bateria.mp3','sons/fundo-chaves.mp3','sons/trilha-live.m4a','sons/trilha-espera-sorteio.mp3'])assert.deepEqual(read('live/mesadj/'+file),read('dist/live/mesadj/'+file));
 const panel=read('painel/index.html').toString();
 assert.match(panel,/role="tab" id="tab-dj"[^>]*>Mesa de DJ<\/button>/);
 assert.match(panel,/iframe data-src="\/live\/mesadj\/" title="Mesa de DJ"/);
});

test('new background music uses the real deck configuration, 1% ceiling and shortcuts 6–8',async()=>{
 const html=read('live/mesadj/index.html').toString(),groups=[...html.matchAll(/<section class="sound-group" aria-labelledby="([^"]+)">([\s\S]*?)<\/section>/g)];
 const master=element({value:'100'}),feedback=element(),keys={};
 const cards=groups.flatMap(([,group,body])=>[...body.matchAll(/<article class="deck"([^>]*)>([\s\S]*?)<\/article>/g)].map(([,attrs,markup])=>{
  const controls=new Map(),audio=element({paused:true,ended:false,currentTime:0,duration:120,readyState:1,volume:1,async play(){this.paused=false;},pause(){this.paused=true;}});
  controls.set('audio',audio);controls.set('h2',element({textContent:markup.match(/<h2>(.*?)<\/h2>/)[1]}));
  for(const selector of ['.play','.restart','.stop','.seek','.volume','.loop','.track-status','.track-level','.elapsed','.duration'])controls.set(selector,element());
  return element({dataset:{shortcut:attrs.match(/data-shortcut="([^"]+)"/)?.[1],maxVolume:attrs.match(/data-max-volume="([^"]+)"/)?.[1]},querySelector:key=>controls.get(key),closest:()=>({getAttribute:()=>group}),controls,track:attrs.match(/data-track="([^"]+)"/)[1],group});
 }));
 vm.runInNewContext(read('live/mesadj/mesadj.js').toString(),{document:{getElementById:id=>id==='master-volume'?master:feedback,querySelectorAll:()=>cards,createTextNode:t=>t,createElement:()=>element(),addEventListener:(name,fn)=>keys[name]=fn},window:{addEventListener(){}}});
 const press=async(key,shiftKey=false)=>{keys.keydown({key,code:'Digit'+key,shiftKey,target:{closest:()=>null},preventDefault(){}});await new Promise(setImmediate);};
 for(const [key,id]of [['6','jean-roch-can-you-feel-it'],['7','california-the-oc'],['8','feliz-navidad']]){
  const card=cards.find(c=>c.track===id);assert.equal(card.group,'background-title');assert.equal(card.controls.get('.volume').max,'1');assert.equal(card.controls.get('audio').volume,.01);
  card.controls.get('.volume').value='100';card.controls.get('.volume').listeners.input();assert.equal(card.controls.get('audio').volume,.01);
  await press(key);assert.equal(card.controls.get('audio').paused,false);assert.equal(cards.filter(c=>c.group!=='effects-title'&&!c.controls.get('audio').paused).length,1);
 }
 for(const [key,id] of [['m','mariah-carey-all-i-want-for-christmas-is-you'],['t','tempo-perdido'],['n','trilha-fundo-natal26']]){await press(key);const card=cards.find(c=>c.track===id);assert.equal(card.controls.get('audio').paused,false);assert.equal(card.controls.get('audio').volume,.01);}
 await press('9');assert.equal(cards.find(c=>c.track==='blink-182-i-miss-you').controls.get('audio').paused,false);
 await press('0');assert.equal(cards.find(c=>c.track==='game-of-thrones-main-theme').controls.get('audio').paused,false);
 await press('1',true);assert.equal(cards.find(c=>c.track==='caixa-registradora').controls.get('audio').paused,false);
});
