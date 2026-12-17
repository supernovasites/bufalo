import {ensureSurvey,validateSurvey} from '../_lib/chopeira-survey.js';
import {belemDay} from '../_lib/home-analytics.js';
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export async function onRequest({request,env}){
if(request.method!=='POST')return json({error:'Método não permitido.'},405);
if(request.headers.get('Origin')!==new URL(request.url).origin)return json({error:'Origem não permitida.'},403);
if(!env.LIVE_DB)return json({error:'Cadastro temporariamente indisponível.'},503);
try{
const raw=await request.text();if(raw.length>4096)return json({error:'Cadastro muito longo.'},413);
let payload;try{payload=JSON.parse(raw);}catch{return json({error:'Cadastro inválido.'},400);}
if(payload?.product!==undefined&&payload.product!=='chopeira')return json({error:'Produto de interesse inválido.'},400);
const data=validateSurvey({...payload,reasons:['proximo-lote'],other:''});
const email=typeof payload?.email==='string'?payload.email.trim().toLowerCase():'';
if(!data||email.length>254||! /^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(email))return json({error:'Confira nome, telefone celular com DDD, e-mail e autorização de contato.'},400);
if(payload.observation!==undefined&&typeof payload.observation!=='string')return json({error:'Observação inválida.'},400);
const observation=(payload.observation||'').trim();
if(observation.length>500||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(observation))return json({error:'A observação deve ter até 500 caracteres.'},400);
await ensureSurvey(env.LIVE_DB);
await env.LIVE_DB.batch([
env.LIVE_DB.prepare('INSERT OR IGNORE INTO chopeira_surveys (id,name,phone,reasons,other,device,day,created_at,consent) VALUES (?,?,?,?,?,?,?,?,1)').bind(data.id,data.name,data.phone,JSON.stringify(data.reasons),observation,data.device,belemDay(),new Date().toISOString()),
env.LIVE_DB.prepare('INSERT OR IGNORE INTO chopeira_waitlist (survey_id,email) VALUES (?,?)').bind(data.id,email)
]);return json({ok:true});
}catch{return json({error:'Não foi possível salvar. Tente novamente.'},503);}
}
