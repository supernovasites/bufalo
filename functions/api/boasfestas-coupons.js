import {couponState,consumeCoupon} from '../_lib/boasfestas-coupons.js';
import {ensureHomepageStats,belemDay} from '../_lib/home-analytics.js';
import {campaignEnabled} from '../_lib/campaigns.js';
const json=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store'}});
export async function onRequest({request,env}){
 if(!env.LIVE_DB)return json({error:'Cupons indisponíveis.'},503);
 if(request.method==='GET'){
 await ensureHomepageStats(env.LIVE_DB);
 const visits=await env.LIVE_DB.prepare("SELECT COUNT(DISTINCT visitor) AS total FROM site_unique_visits WHERE day=? AND page IN ('/campanhas/boasfestas26/','/boasfestas26/','/boasfestas26','/campanhas/boasfestas26/duonatal/','/campanhas/boasfestas26/duonatal','/campanhas/boasfestas26/colecoes26/','/campanhas/boasfestas26/colecoes26','/campanhas/boasfestas26/tulipaconfraria26/','/campanhas/boasfestas26/tulipaconfraria26')").bind(belemDay()).first();
 return json({...await couponState(env.LIVE_DB),visits_today:visits.total});
 }
 if(request.method!=='POST')return json({error:'Método não permitido.'},405);
 if(request.headers.get('Origin')!==new URL(request.url).origin)return json({error:'Origem inválida.'},403);
 if(!await campaignEnabled(env.LIVE_DB,'boasfestas26'))return json({error:'Ofertas indisponíveis.'},409);
 let input;try{const raw=await request.text();if(raw.length>200)throw Error();input=JSON.parse(raw);}catch{return json({error:'Dados inválidos.'},400);}
 const result=await consumeCoupon(env.LIVE_DB,input.id);return json(result,result.status||200);
}
