(() => {
  const $=id=>document.getElementById(id);
  if(!$('live-script-form'))return;
  let state,schedule,busy=false;
  const timeLabel=time=>time?time.replace(':','h').replace(/h00$/,'h'):'';
  async function request(url,body){
    const response=await fetch(url,{method:body?'POST':'GET',cache:'no-store',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined});
    if(response.status===401)throw Error('Entre no painel para continuar.');
    const data=await response.json();if(!response.ok)throw Error(data.error||'Não foi possível carregar o roteiro.');return data;
  }
  function field(labelText,type,value,id){
    const label=document.createElement('label');label.textContent=labelText;
    const input=document.createElement(type==='textarea'?'textarea':'input');
    if(type!=='textarea')input.type=type;else input.rows=4;
    input.id=id;input.value=value;input.maxLength=type==='textarea'?20000:180;label.append(input);return label;
  }
  function render(){
    $('script-blocks').replaceChildren();
    state.blocks.forEach((block,index)=>{
      const card=document.createElement('fieldset');card.className='script-block';
      const legend=document.createElement('legend');legend.textContent=String(index+1).padStart(2,'0')+' · '+block.title;card.append(legend);
      const top=document.createElement('div');top.className='script-fields';
      if(block.raffleSlot){const time=document.createElement('p');time.className='script-raffle-time';time.textContent=timeLabel(schedule[block.raffleSlot-1])+' · horário definido no sorteio';top.append(time);}
      else top.append(field('Horário do quadro (opcional)','time',block.time,'script-time-'+block.id));
      top.append(field('Apresentador','text',block.host,'script-host-'+block.id),field('Quadro','text',block.title,'script-title-'+block.id));card.append(top);
      card.append(field(block.raffleSlot?'Produto(s) sorteado(s) · um por linha':'Produtos e pautas · um por linha','textarea',block.items.join('\n'),'script-items-'+block.id));$('script-blocks').append(card);
    });
    $('script-save').disabled=false;$('script-preview').disabled=false;
  }
  function draft(){return state.blocks.map(block=>({...block,host:$('script-host-'+block.id).value,title:$('script-title-'+block.id).value,time:block.raffleSlot?'':$('script-time-'+block.id).value,items:$('script-items-'+block.id).value.split('\n').map(s=>s.trim()).filter(Boolean)}));}
  function formatted(blocks){return 'ROTEIRO DA LIVE BÚFALO\n\n'+blocks.map((block,index)=>{
    const time=block.raffleSlot?schedule[block.raffleSlot-1]:block.time;
    return [String(index+1).padStart(2,'0')+' · '+(time?timeLabel(time)+' · ':'')+block.title,block.host,...block.items.map(item=>'• '+item)].filter(Boolean).join('\n');
  }).join('\n\n');}
  $('live-script-form').addEventListener('submit',async event=>{
    event.preventDefault();if(busy||!state)return;busy=true;$('script-save').disabled=true;
    try{state=await request('/live/api/script',{revision:state.revision,blocks:draft()});$('script-feedback').textContent='Roteiro salvo. Produtos e pautas atualizados.';}
    catch(error){$('script-feedback').textContent=error.message;}finally{busy=false;$('script-save').disabled=false;}
  });
  $('script-preview').addEventListener('click',async()=>{
    if(busy||!state)return;busy=true;
    try{schedule=(await request('/live/api/raffle')).schedule;$('script-text').value=formatted(draft());$('script-copy-status').textContent='';$('script-dialog').showModal();}
    catch(error){$('script-feedback').textContent=error.message;}finally{busy=false;}
  });
  $('script-close').addEventListener('click',()=>$('script-dialog').close());
  $('script-copy').addEventListener('click',async()=>{
    try{await navigator.clipboard.writeText($('script-text').value);$('script-copy-status').textContent='Roteiro copiado!';}
    catch{$('script-text').focus();$('script-text').select();$('script-copy-status').textContent='Selecione e copie o texto com Ctrl+C.';}
  });
  Promise.all([request('/live/api/script'),request('/live/api/raffle')]).then(([data,raffle])=>{state=data;schedule=raffle.schedule;render();}).catch(error=>{$('script-feedback').textContent=error.message;});
})();
