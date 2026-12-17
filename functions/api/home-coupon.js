import {homeCouponState} from '../_lib/home-coupon.js';
export async function onRequest({request,env}){
 const headers={'Cache-Control':'no-store, max-age=0','Content-Type':'application/json; charset=utf-8','X-Content-Type-Options':'nosniff'};
 if(request.method!=='GET')return new Response(JSON.stringify({error:'Método não permitido.'}),{status:405,headers:{...headers,Allow:'GET'}});
 if(!env.LIVE_DB)return new Response(JSON.stringify({error:'Configuração indisponível.'}),{status:503,headers});
 try{return new Response(JSON.stringify(await homeCouponState(env.LIVE_DB)),{headers});}catch{return new Response(JSON.stringify({error:'Configuração indisponível.'}),{status:503,headers});}
}
