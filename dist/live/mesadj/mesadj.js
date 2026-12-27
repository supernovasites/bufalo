(() => {
  const master=document.getElementById('master-volume');
  const feedback=document.getElementById('feedback');
  const time=value=>Number.isFinite(value)?`${Math.floor(value/60)}:${String(Math.floor(value%60)).padStart(2,'0')}`:'—:—';
  const message=(text,error=false)=>{feedback.textContent=text;feedback.classList.toggle('error',error);};
  const cards=[...document.querySelectorAll('[data-track]')];
  const musicCount=cards.filter(card=>!card.dataset?.shortcut&&card.closest('.sound-group').getAttribute('aria-labelledby')!=='effects-title').length;
  // As proporções contam toques, não grupos. Os 20 finais cabem em 5x4 ou 4x5.
  function cashOffsets(span){
    const burst=Math.random()<0.5?4:5;
    const groups=[...Array(50).fill(1),...Array(6).fill(2),...Array(6).fill(3),...Array(20/burst).fill(burst)];
    for(let i=groups.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [groups[i],groups[j]]=[groups[j],groups[i]];
    }
    const random=(min,max)=>min+Math.floor(Math.random()*(max-min+1));
    const short=[], gaps=[];
    for(const size of groups){
      for(let i=1;i<size;i++)short.push(random(1000,5000));
    }
    // Ajusta as pausas proporcionalmente à folga disponível até cada limite.
    const sum=values=>values.reduce((a,b)=>a+b,0);
    const min=15000,max=240000;
    for(let i=1;i<groups.length;i++)gaps.push(random(min,max));
    const delta=span-5000-sum(short)-sum(gaps);
    const bound=delta>0?max:min;
    const room=bound*gaps.length-sum(gaps);
    const ratio=delta===0?0:delta/room;
    let elapsed=0;
    const times=[0];
    groups.forEach((size,index)=>{
      if(index){
        const gap=gaps[index-1];
        elapsed+=gap+(bound-gap)*ratio;
        times.push(Math.round(elapsed));
      }
      for(let i=1;i<size;i++){
        elapsed+=short.pop();
        times.push(Math.round(elapsed));
      }
    });
    return times;
  }
  function cashSequence(start,render){
    const count=100, span=2*60*60*1000;
    let timer, origin, pausedAt, played=0, running=false, version=0, offsets=[];
    function stop(){
      version++;
      clearTimeout(timer);
      running=false;
      pausedAt=null;
      played=0;
    }
    function pause(){
      if(!running)return;
      version++;
      clearTimeout(timer);
      running=false;
      pausedAt=Date.now();
    }
    async function next(){
      if(!running)return;
      const elapsed=Date.now()-origin;
      if(elapsed>=span){running=false;render();return;}
      // Se o navegador suspender a aba, não reproduza sons atrasados em rajada.
      const grouped=played>0&&offsets[played]-offsets[played-1]<=5000;
      const minimum=grouped?1000:15000;
      const delay=Math.max(offsets[played]-elapsed,played?minimum-(elapsed-last):0);
      if(delay>0){timer=setTimeout(next,delay);return;}
      const current=version;
      last=elapsed;
      const result=await start(true);
      if(current!==version)return;
      if(result!=='playing'){pause();render();return;}
      played++;
      if(played===count)running=false;
      else next();
      render();
    }
    let last=0;
    function begin(){
      stop();
      offsets=cashOffsets(span);
      origin=Date.now();
      running=true;
      next();
      render();
    }
    function resume(){
      if(pausedAt==null)return begin();
      origin+=Date.now()-pausedAt;
      pausedAt=null;
      running=true;
      next();
      render();
    }
    return {begin,resume,stop,pause,get active(){return running;},
      get label(){return running||pausedAt!=null||played ? (running?'Ativa':pausedAt!=null?'Pausada':played===count?'Concluída':'Encerrada')+' · '+played+'/'+count : '';}}
  }
  const tracks=cards.map((card,index)=>{
    const audio=card.querySelector('audio'),play=card.querySelector('.play'),restart=card.querySelector('.restart'),stop=card.querySelector('.stop'),seek=card.querySelector('.seek'),volume=card.querySelector('.volume'),loop=card.querySelector('.loop'),status=card.querySelector('.track-status'),name=card.querySelector('h2').textContent;
    const sequence=card.dataset.track==='caixa-registradora'?cashSequence(fromStart=>start(fromStart),()=>render()):null;
    let starting=false,playbackVersion=0;
    const startAt=Math.max(0,Number(card.dataset?.startAt)||0);
    const loopEnd=Number(card.dataset?.loopEnd)||0;
    const duration=()=>loop?.checked&&loopEnd>0?Math.min(loopEnd,audio.duration):audio.duration;
    const music=card.closest('.sound-group').getAttribute('aria-labelledby')!=='effects-title';
    const configuredMax=Number(card.dataset.maxVolume)||(music?2:20);
    const background=card.closest('.sound-group').getAttribute('aria-labelledby')==='background-title';
    const maxVolume=background?Math.min(card.dataset.track==='chaves'?2:1,configuredMax):configuredMax;
    volume.max=String(maxVolume);volume.step='0.1';volume.value=String(maxVolume);
    const updateVolume=()=>{const level=Math.max(0,Math.min(maxVolume,Number(volume.value)));audio.volume=Math.max(0,Math.min(100,Number(master.value)))/100*level/100;card.querySelector('.track-level').textContent=level.toLocaleString('pt-BR')+'%';};
    const updateTime=()=>{const end=duration();card.querySelector('.elapsed').textContent=time(audio.currentTime);card.querySelector('.duration').textContent=time(end);seek.value=Number.isFinite(end)&&end>0?audio.currentTime/end*100:0;};
    const render=()=>{
      const failed=Boolean(audio.error),ready=audio.readyState>=1&&!failed;
      [play,restart,stop,seek].forEach(control=>control.disabled=!ready);
      const playing=sequence?sequence.active:!audio.paused&&!audio.ended;
      card.classList.toggle('is-playing',playing);card.classList.toggle('has-error',failed);
      play.replaceChildren(document.createTextNode(playing?'Pausar ':'Tocar '));
      const shortcutIndex=cards.filter(card=>!card.dataset?.shortcut).indexOf(card);
      const key=document.createElement('kbd');key.textContent=card.dataset?.shortcut?card.dataset.shortcut.toUpperCase():music?String((shortcutIndex+1)%10):'Shift+'+String(shortcutIndex-musicCount+1);play.append(key);
      play.setAttribute('aria-label',(playing?'Pausar ':'Tocar ')+name);
      status.textContent=failed?'Áudio indisponível':!ready?'Carregando áudio…':playing?'Tocando agora':audio.currentTime>0&&!audio.ended?'Em pausa':'Pronto para tocar';
      if(ready&&sequence?.label)status.textContent=sequence.label;
      updateTime();
    };
    const start=async(fromBeginning=false)=>{
      if(starting||audio.readyState<1||audio.error)return;

      starting=true;
      const version=++playbackVersion;
      try{if(fromBeginning||audio.ended||audio.currentTime<startAt||(loop?.checked&&loopEnd>0&&audio.currentTime>=duration()))audio.currentTime=startAt;await audio.play();if(version!==playbackVersion)return;
        if(music)tracks.forEach(track=>{if(track.music&&track.audio!==audio)track.pause();});
        message(name+' tocando.');
        return 'playing';}
      catch{if(version===playbackVersion){message('Não foi possível tocar '+name+'. Tente novamente pelo botão Tocar.',true);return 'blocked';}}
      finally{starting=false;render();}
    };
    const halt=()=>{sequence?.stop();playbackVersion++;audio.pause();if(audio.readyState>=1)audio.currentTime=startAt;render();};
    const pause=()=>{sequence?.pause();playbackVersion++;audio.pause();render();};
    const restartTrack=()=>sequence?sequence.begin():start(true);
    const toggle=()=>{
      if(sequence)return sequence.active?pause():sequence.resume();
      if(!audio.paused){audio.pause();message(name+' pausado.');}else return start();};
    play.addEventListener('click',toggle);restart.addEventListener('click',restartTrack);stop.addEventListener('click',()=>{halt();message(name+' parado.');});
    volume.addEventListener('input',updateVolume);loop?.addEventListener('change',()=>{audio.loop=!!loop?.checked;if(loop?.checked&&loopEnd>0&&audio.currentTime>=duration())audio.currentTime=0;updateTime();});
    seek.addEventListener('input',()=>{const end=duration();if(Number.isFinite(end)&&end>0)audio.currentTime=Number(seek.value)/100*end;updateTime();});
    ['loadedmetadata','durationchange','play','pause','ended','emptied','canplay'].forEach(event=>audio.addEventListener(event,render));
    audio.addEventListener('loadedmetadata',()=>{if(startAt>0&&audio.currentTime<startAt)audio.currentTime=startAt;render();});
    audio.addEventListener('timeupdate',()=>{if(startAt>0&&!audio.paused&&audio.currentTime<startAt)audio.currentTime=startAt;if(loop?.checked&&loopEnd>0&&!audio.paused&&audio.currentTime>=duration())audio.currentTime=0;updateTime();});
    audio.addEventListener('error',()=>{render();message('Não foi possível carregar '+name+'. Atualize a página para tentar novamente.',true);});
    audio.loop=loop?.checked;updateVolume();render();
    return {shortcut:card.dataset?.shortcut,halt,pause,toggle,restart:restartTrack,updateVolume,music,audio};
  });
  master.addEventListener('input',()=>{document.getElementById('master-level').textContent=master.value+'%';tracks.forEach(track=>track.updateVolume());});
  const stopAll=()=>{tracks.forEach(track=>track.halt());message('Todos os sons foram parados.');};
  document.getElementById('stop-all').addEventListener('click',stopAll);
  document.addEventListener('keydown',event=>{
    if(event.repeat||event.ctrlKey||event.metaKey||event.altKey)return;
    if(event.key==='Escape'){event.preventDefault();stopAll();return;}
    if(event.target.closest('input,textarea,select,[contenteditable="true"]'))return;
    if(event.code==='Space'||event.key===' '){event.preventDefault();tracks.forEach(track=>track.pause());message('Todos os sons foram pausados.');return;}
    const letter=tracks.find(track=>track.shortcut===event.key.toLowerCase());
    if(letter&&!event.shiftKey){event.preventDefault();letter.restart();return;}
    const digit=/^Digit[0-9]$/.test(event.code)?Number(event.code.slice(-1))||10:/^[0-9]$/.test(event.key)?Number(event.key)||10:0;
    const index=digit>=1?(event.shiftKey?musicCount+digit-1:digit<=musicCount?digit-1:-1):-1;
    const track=tracks.filter(track=>!track.shortcut)[index];if(track){event.preventDefault();track.restart();}
  });
  // O lote pode ser criado e esgotado entre duas consultas.
  const cue=tracks.find((_,i)=>cards[i].dataset.track==='chaves');
  const indicator=document.getElementById('coupon-monitor');
  const retry=document.getElementById('coupon-retry');
  if(cue && indicator && retry){
    let previous, pending=false, timer, request;
    const show=text=>{if(indicator.textContent!==text)indicator.textContent=text;};
    async function trigger(){
      if(!pending)return;
      if(cue.audio.error||cue.audio.readyState<1){
        show('Cupons esgotados · aguardando áudio da faixa 2');
        return;
      }
      pending=false;
      retry.hidden=true;
      show('Cupons esgotados · iniciando faixa 2');
      const result=await cue.restart();
      if(result==='blocked'){
        show('Cupons esgotados · clique para liberar a faixa 2');
        retry.hidden=false;
      }else if(result==='playing')show('Cupons esgotados · faixa 2 acionada');
      else show('Cupons esgotados');
    }
    retry.addEventListener('click',()=>{pending=true;trigger();});
    cue.audio.addEventListener('loadedmetadata',()=>trigger());
    cue.audio.addEventListener('playing',()=>{retry.hidden=true;});
    function observe(stock){
      if(!Number.isInteger(stock?.remaining)) {
        show('Aguardando lote de cupons');
        return;
      }
      const changed=previous!==undefined && stock.generation!==previous.generation;
      const soldOut=stock.remaining===0 && stock.total>0;
      if(!soldOut){
        pending=false;
        retry.hidden=true;
        show(stock.total>0?'Monitor ativo · '+stock.remaining+' cupons restantes':'Lote de cupons inativo');
      }else if(changed || previous?.remaining>0){
        pending=true;
        trigger();
      }else if(!previous){
        show('Lote já esgotado · aguardando novo lote');
        retry.hidden=false;
      }
      previous=stock;
    }
    async function checkStock(){
      if(request)return;
      clearTimeout(timer);
      const current=new AbortController();
      request=current;
      const timeout=setTimeout(()=>current.abort(),8000);
      try{
        const response=await fetch('/live/api/activity?dj=1',{cache:'no-store',signal:current.signal});
        if(!response.ok)throw Error('saldo');
        const {stock}=await response.json();
        if(!current.signal.aborted)observe(stock);
      }catch{
        if(request===current)show('Saldo indisponível · reconectando');
      }finally{
        clearTimeout(timeout);
        if(request===current){
          request=null;
          timer=setTimeout(checkStock,1500);
        }
      }
    }
    window.addEventListener('pagehide',()=>{
      clearTimeout(timer);
      request?.abort();
      request=null;
      pending=false;
    });
    window.addEventListener('pageshow',event=>{if(event.persisted)checkStock();});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkStock();});
    checkStock();
  }
  window.addEventListener('pagehide',()=>tracks.forEach(track=>track.halt()));
})();
