import {DEFAULT_HOME_COUPON,homeCouponState} from './_lib/home-coupon.js';
import {campaignEnabled,campaignsForPath} from './_lib/campaigns.js';
import {teamRouter} from './_lib/retorno-router.js';
import {identity} from './_lib/team-auth.js';
const encoder=new TextEncoder();
const hex=bytes=>Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
const sha=value=>crypto.subtle.digest('SHA-256',encoder.encode(value)).then(hex);
async function authenticated(request,db){const token=request.headers.get('Cookie')?.match(/(?:^|;\s*)admin_session=([a-f0-9]{64})(?:;|$)/)?.[1];if(!token)return false;return !!await db.prepare('SELECT token FROM live_sessions WHERE token=? AND expires>?').bind(await sha(token),Date.now()).first();}
export async function onRequest(context){const {request,env}=context;const url=new URL(request.url);const path=url.pathname.replace(/\/$/,'');
const controlledCampaigns=campaignsForPath(path),campaign=controlledCampaigns.length>0;
for(const item of controlledCampaigns)if(!await campaignEnabled(env.LIVE_DB,item.slug))return new Response(null,{status:302,headers:{Location:new URL('/',url).href,'Cache-Control':'no-store, max-age=0'}});
const routed=await teamRouter(context);if(routed)return routed;
if(/^\/retorno(?:\/|$)/.test(path)){
 const user=await identity(request,env);
 const page=!/\.(?:css|js|png|jpg|jpeg|webp|svg|ico|woff2?)$/i.test(path);
 if(page){
  if(!user)return Response.redirect(new URL('/painel/?next='+encodeURIComponent(path==='\/retorno'?'\/retorno\/':path.replace(/\/index\.html$/,'')+'/'),url),302);
  if(user.must_change_password&&path!=='/retorno'&&path!=='/retorno/index.html')return Response.redirect(new URL('/retorno/',url),302);
 }
 const result=await context.next(),headers=new Headers(result.headers);headers.set('Cache-Control','no-store');headers.set('X-Robots-Tag','noindex, nofollow');return new Response(result.body,{status:result.status,headers});
}
const privatePath=/^\/(painel|live\/(admin|sorteio|mesadj)|blog\/admin|manadaone\/admin|mkt|midia)(?:\/|\.html$|$)/.test(path);
if(privatePath && request.headers.get('Cookie')?.includes('retorno_session=')){
  const user=await identity(request,env);
  if(user?.role==='C')return path.includes('/api/')?new Response(JSON.stringify({error:'Acesso restrito ao retorno de atendimentos.'}),{status:403,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}}):Response.redirect(new URL('/retorno/',url),302);
}
if(path==='/painel/usuarios'||path.startsWith('/painel/usuarios/')){
 const user=await identity(request,env);if(user?.role!=='A')return Response.redirect(new URL('/painel/',url),302);
}
if(['/painel/estatisticas','/live/admin','/live/sorteio','/live/sorteio.html','/live/mesadj','/live/mesadj.html','/blog/admin','/manadaone/admin'].some(prefix=>path===prefix||path.startsWith(prefix+'/'))){if(!env.LIVE_DB||!(await authenticated(request,env.LIVE_DB)))return Response.redirect(new URL('/painel/',url),302);}let result=await context.next();if(campaign){const headers=new Headers(result.headers);headers.set('Cache-Control','no-store, max-age=0');result=new Response(result.body,{status:result.status,statusText:result.statusText,headers});}if(['/assets/site-shell.js','/assets/site-shell.css','/assets/shop-assistant.js','/assets/product-search.js','/assets/product-references.json'].includes(path)){const headers=new Headers(result.headers);headers.set('Cache-Control','public, max-age=0, must-revalidate');return new Response(result.body,{status:result.status,statusText:result.statusText,headers});}if(result.ok && (result.headers.get('Content-Type') || '').includes('text/html') && !['/produtos/chopeira/avise-me','/produtos/chopeira/avise-me/index.html','/produtos/cooler/avise-me','/produtos/cooler/avise-me/index.html'].includes(path) && !/\/(admin|painel|retorno|mkt|midia|assets|api|mesadj|sorteio)(?:[/.]|$)/.test(url.pathname)){
  let homeConfig=null;
  if(['','/index.html'].includes(path)){
    homeConfig=DEFAULT_HOME_COUPON;
    try{if(env.LIVE_DB)homeConfig=await homeCouponState(env.LIVE_DB);}catch{}
    const headers=new Headers(result.headers);headers.set('Cache-Control','no-store, max-age=0');result=new Response(result.body,{status:result.status,headers});
  }
  return new HTMLRewriter().on('script[src*="/assets/home-clicks.js"]',{element(el){el.remove();}})
    .on('head',{element(el){el.append('<script defer src="/assets/home-clicks.js?v=20261203-mundocarabinho"></script>',{html:true});if(homeConfig)el.append('<script type="application/json" id="home-coupon-config">'+JSON.stringify(homeConfig).replaceAll('<','\\u003c')+'</script>',{html:true});}}).transform(result);
}return result;}

