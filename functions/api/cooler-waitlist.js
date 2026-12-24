import {validateCoolerWaitlist,saveCoolerSignup} from '../_lib/cooler-waitlist.js';
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export async function onRequest({request,env}) {
  if(request.method!=='POST')return json({error:'Método não permitido.'},405);
  if(request.headers.get('Origin')!==new URL(request.url).origin)return json({error:'Origem não permitida.'},403);
  if(!env.LIVE_DB)return json({error:'Cadastro temporariamente indisponível.'},503);
  if(Number(request.headers.get('Content-Length')||0)>4096)return json({error:'Cadastro muito longo.'},413);
  try{
    const raw=await request.text();if(raw.length>4096)return json({error:'Cadastro muito longo.'},413);
    let payload;try{payload=JSON.parse(raw);}catch{return json({error:'Cadastro inválido.'},400);}
    const data=validateCoolerWaitlist(payload);
    if(!data)return json({error:'Confira o modelo, nome, WhatsApp com DDD e autorização de contato.'},400);
    await saveCoolerSignup(env.LIVE_DB,data);return json({ok:true});
  }catch{return json({error:'Não foi possível salvar. Tente novamente.'},503);}
}
