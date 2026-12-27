(() => {
  const master=document.getElementById('master-volume');
  const feedback=document.getElementById('feedback');
  const time=value=>Number.isFinite(value)?`${Math.floor(value/60)}:${String(Math.floor(value%60)).padStart(2,'0')}`:'—:—';
  const message=(text,error=false)=>{feedback.textContent=text;feedback.classList.toggle('error',error);};
  const cards=[...document.querySelectorAll('[data-track]')];
  const musicCount=cards.filter(card=>!card.dataset?.shortcut&&card.closest('.sound-group').getAttribute('aria-labelledby')!=='effects-title').length;
  const tracks=cards.map((card,index)=>{
    const audio=card.querySelector('audio'),play=card.querySelector('.play'),restart=card.querySelector('.restart'),stop=card.querySelector('.stop'),seek=card.querySelector('.seek'),volume=card.querySelector('.volume'),loop=card.querySelector('.loop'),status=card.querySelector('.track-status'),name=card.querySelector('h2').textContent;
    let starting=false,playbackVersion=0;
    const startAt=Math.max(0,Number(card.dataset?.startAt)||0);
    const loopEnd=Number(card.dataset?.loopEnd)||0;
    const duration=()=>loop.checked&&loopEnd>0?Math.min(loopEnd,audio.duration):audio.duration;
    const music=card.closest('.sound-group').getAttribute('aria-labelledby')!=='effects-title';
    const configuredMax=Number(card.dataset.maxVolume)||(music?2:20);
    const background=card.closest('.sound-group').getAttribute('aria-labelledby')==='background-title';
    const maxVolume=background?Math.min(1,configuredMax):configuredMax;
    volume.max=String(maxVolume);volume.step='0.1';volume.value=String(maxVolume);
    const updateVolume=()=>{const level=Math.max(0,Math.min(maxVolume,Number(volume.value)));audio.volume=Math.max(0,Math.min(100,Number(master.value)))/100*level/100;card.querySelector('.track-level').textContent=level.toLocaleString('pt-BR')+'%';};
    const updateTime=()=>{const end=duration();card.querySelector('.elapsed').textContent=time(audio.currentTime);card.querySelector('.duration').textContent=time(end);seek.value=Number.isFinite(end)&&end>0?audio.currentTime/end*100:0;};
    const render=()=>{
      const failed=Boolean(audio.error),ready=audio.readyState>=1&&!failed;
      [play,restart,stop,seek].forEach(control=>control.disabled=!ready);
      const playing=!audio.paused&&!audio.ended;
      card.classList.toggle('is-playing',playing);card.classList.toggle('has-error',failed);
      play.replaceChildren(document.createTextNode(playing?'Pausar ':'Tocar '));
      const shortcutIndex=cards.filter(card=>!card.dataset?.shortcut).indexOf(card);
      const key=document.createElement('kbd');key.textContent=card.dataset?.shortcut?card.dataset.shortcut.toUpperCase():music?String((shortcutIndex+1)%10):'Shift+'+String(shortcutIndex-musicCount+1);play.append(key);
      play.setAttribute('aria-label',(playing?'Pausar ':'Tocar ')+name);
      status.textContent=failed?'Áudio indisponível':!ready?'Carregando áudio…':playing?'Tocando agora':audio.currentTime>0&&!audio.ended?'Em pausa':'Pronto para tocar';
      updateTime();
    };
    const start=async(fromBeginning=false)=>{
      if(starting||audio.readyState<1||audio.error)return;
      if(music)tracks.forEach(track=>{if(track.music&&track.audio!==audio)track.pause();});
      starting=true;
      const version=++playbackVersion;
      try{if(fromBeginning||audio.ended||audio.currentTime<startAt||(loop.checked&&loopEnd>0&&audio.currentTime>=duration()))audio.currentTime=startAt;await audio.play();if(version===playbackVersion)message(name+' tocando.');}
      catch{if(version===playbackVersion)message('Não foi possível tocar '+name+'. Tente novamente pelo botão Tocar.',true);}
      finally{starting=false;render();}
    };
    const halt=()=>{playbackVersion++;audio.pause();if(audio.readyState>=1)audio.currentTime=startAt;render();};
    const pause=()=>{playbackVersion++;audio.pause();render();};
    const toggle=()=>{if(!audio.paused){audio.pause();message(name+' pausado.');}else return start();};
    play.addEventListener('click',toggle);restart.addEventListener('click',()=>start(true));stop.addEventListener('click',()=>{halt();message(name+' parado.');});
    volume.addEventListener('input',updateVolume);loop.addEventListener('change',()=>{audio.loop=loop.checked;if(loop.checked&&loopEnd>0&&audio.currentTime>=duration())audio.currentTime=0;updateTime();});
    seek.addEventListener('input',()=>{const end=duration();if(Number.isFinite(end)&&end>0)audio.currentTime=Number(seek.value)/100*end;updateTime();});
    ['loadedmetadata','durationchange','play','pause','ended','emptied','canplay'].forEach(event=>audio.addEventListener(event,render));
    audio.addEventListener('loadedmetadata',()=>{if(startAt>0&&audio.currentTime<startAt)audio.currentTime=startAt;render();});
    audio.addEventListener('timeupdate',()=>{if(startAt>0&&!audio.paused&&audio.currentTime<startAt)audio.currentTime=startAt;if(loop.checked&&loopEnd>0&&!audio.paused&&audio.currentTime>=duration())audio.currentTime=0;updateTime();});
    audio.addEventListener('error',()=>{render();message('Não foi possível carregar '+name+'. Atualize a página para tentar novamente.',true);});
    audio.loop=loop.checked;updateVolume();render();
    return {shortcut:card.dataset?.shortcut,halt,pause,toggle,restart:()=>start(true),updateVolume,music,audio};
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
  // Observe o saldo oficial mesmo quando a mesa estiver em outra aba.
  const endCue=tracks.find((_,i)=>cards[i].dataset.track==='chaves');
  if(endCue){
    let armed=false, timer, request;
    async function checkStock(){
      if(request)return;
      const current=new AbortController();
      request=current;
      const timeout=setTimeout(()=>current.abort(),10000);
      try{
        const response=await fetch('/live/api/activity',{cache:'no-store',signal:current.signal});
        if(!response.ok)return;
        const {stock}=await response.json();
        if(current.signal.aborted||!Number.isInteger(stock?.remaining))return;
        if(stock.remaining>0)armed=true;
        else if(armed&&stock.remaining===0){
          if(!stock.total){armed=false;return;}
          if(endCue.audio.readyState<1||endCue.audio.error)return;
          armed=false;
          endCue.restart();
        }
      }catch{
        // Uma falha na consulta não significa que os cupons acabaram.
      }finally{
        clearTimeout(timeout);
        if(request===current){
          request=null;
          timer=setTimeout(checkStock,3000);
        }
      }
    }
    window.addEventListener('pagehide',()=>{
      clearTimeout(timer);
      request?.abort();
      request=null;
      armed=false;
    });
    window.addEventListener('pageshow',event=>{if(event.persisted)checkStock();});
    checkStock();
  }
  window.addEventListener('pagehide',()=>tracks.forEach(track=>track.halt()));
})();
