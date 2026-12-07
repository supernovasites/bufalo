import {readLimited} from './live-content.js';
import {scriptTemplate} from './live-script-template.js';
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
export async function handleLiveScript(request,db,authenticated){
  if(!await authenticated())return json({error:'Entre no painel para continuar.'},401);
  if(!['GET','POST'].includes(request.method))return json({error:'Método não permitido.'},405);
  if(request.method==='POST'&&request.headers.get('Origin')!==new URL(request.url).origin)return json({error:'Origem inválida.'},403);
  await db.prepare('CREATE TABLE IF NOT EXISTS live_script(id INTEGER PRIMARY KEY CHECK(id=1),revision INTEGER NOT NULL DEFAULT 0,blocks TEXT NOT NULL)').run();
  await db.prepare('INSERT OR IGNORE INTO live_script(id,blocks) VALUES(1,?)').bind(JSON.stringify(scriptTemplate)).run();
  const row=await db.prepare('SELECT * FROM live_script WHERE id=1').first();
  if(request.method==='GET')return json({revision:row.revision,blocks:JSON.parse(row.blocks)});
  let body;try{body=JSON.parse(new TextDecoder().decode(await readLimited(request,80000)));}catch{return json({error:'Roteiro inválido ou muito grande.'},400);}
  if(!Number.isSafeInteger(body?.revision)||!Array.isArray(body.blocks)||body.blocks.length!==scriptTemplate.length)return json({error:'Roteiro inválido.'},400);
  const blocks=[];
  for(const [index,input] of body.blocks.entries()){
    const template=scriptTemplate[index];
    if(input.id!==template.id||typeof input.host!=='string'||input.host.length>100||typeof input.title!=='string'||!input.title.trim()||input.title.length>180||typeof input.time!=='string'||(input.time&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(input.time))||!Array.isArray(input.items)||input.items.length>40||input.items.some(item=>typeof item!=='string'||item.length>1500))return json({error:'Confira os campos do roteiro.'},400);
    blocks.push({id:template.id,host:input.host.trim(),title:input.title.trim(),items:input.items.map(item=>item.trim()).filter(Boolean),time:template.raffleSlot?'':input.time,...(template.raffleSlot?{raffleSlot:template.raffleSlot}:{})});
  }
  const updated=await db.prepare('UPDATE live_script SET blocks=?,revision=revision+1 WHERE id=1 AND revision=? RETURNING revision').bind(JSON.stringify(blocks),body.revision).first();
  if(!updated)return json({error:'O roteiro foi alterado em outra janela. Recarregue antes de salvar.'},409);
  return json({revision:updated.revision,blocks});
}
