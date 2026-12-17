import {homeCouponState,saveHomeCoupon} from '../_lib/home-coupon.js';
import {couponState,updateCoupons} from '../_lib/boasfestas-coupons.js';
import {adminNps} from '../_lib/chopeira-nps.js';
import { surveyResults, saveAttendance } from '../_lib/chopeira-survey.js';
import { nagproReport } from '../_lib/nagpro-performance.js';
import { campaigns, campaignSchema, campaignEnabled } from '../_lib/campaigns.js';
import { homepageStats, analyticsRange } from '../_lib/home-analytics.js';
const noCache = {'Cache-Control':'no-store, max-age=0','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin'};
const encoder = new TextEncoder();
const hex = bytes => Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2,'0')).join('');
const sha = value => crypto.subtle.digest('SHA-256', encoder.encode(value)).then(hex);
const json = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), {status, headers:{...noCache,'Content-Type':'application/json; charset=utf-8',...headers}});
const tokenFrom = request => request.headers.get('Cookie')?.match(/(?:^|;\s*)admin_session=([a-f0-9]{64})(?:;|$)/)?.[1];
const cookie = (request, token, maxAge) => `admin_session=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge===0?0:30*86400}${new URL(request.url).protocol === 'https:' ? '; Secure' : ''}`;
async function body(request) { try { const raw = await request.text(); if (raw.length > 2048) return null; return JSON.parse(raw); } catch { return null; } }
async function handler(context) {
  const {request,env} = context;
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/$/,'');
  if (['/painel/estatisticas','/painel/estatisticas/index','/painel/estatisticas/index.html','/painel/desempenho','/painel/desempenho/index','/painel/desempenho/index.html'].includes(path)) {
    return new Response(null,{status:302,headers:{...noCache,Location:new URL('/painel/'+url.search,url).href}});
  }
  if (path.startsWith('/painel/api/')) {
    if (!env.LIVE_DB) return json({error:'Painel temporariamente indisponível.'},503);
    const db = env.LIVE_DB;
    if (path === '/painel/api/chopeira-nps' || path === '/painel/api/chopeira-nps/photo') return adminNps(context);
    if (path === '/painel/api/login' && request.method === 'POST') {
      const payload = await body(request);
      const expectedUser = env.PANEL_USERNAME || 'Alexsos';
      const expectedHash = env.PANEL_PASSWORD ? await sha(env.PANEL_PASSWORD) : '095fdc1e44699663a46ea67708756b179a7c5e672b41c8213e187c6fbc31bfa7';
      if (!payload || typeof payload.username !== 'string' || typeof payload.password !== 'string' || payload.username !== expectedUser || await sha(payload.password) !== expectedHash) return json({error:'Usuário ou senha incorretos. Tente novamente.'},401);
      const token = Array.from(crypto.getRandomValues(new Uint8Array(32)), b => b.toString(16).padStart(2,'0')).join('');
      const expires = Date.now() + 30 * 24 * 60 * 60 * 1000;
      await db.batch([
        db.prepare('DELETE FROM live_sessions WHERE expires <= ?').bind(Date.now()),
        db.prepare('INSERT INTO live_sessions (token, expires) VALUES (?, ?)').bind(await sha(token), expires)
      ]);
      return json({ok:true},200,{'Set-Cookie':cookie(request,token)});
    }
    if (path === '/painel/api/logout' && request.method === 'POST') {
      const token = tokenFrom(request);
      if (token) await db.prepare('DELETE FROM live_sessions WHERE token = ?').bind(await sha(token)).run();
      return json({ok:true},200,{'Set-Cookie':cookie(request,'',0)});
    }
    if (path === '/painel/api/session' && request.method === 'GET') {
      const token = tokenFrom(request);
      const active = !!token && !!await db.prepare('SELECT token FROM live_sessions WHERE token = ? AND expires > ?').bind(await sha(token),Date.now()).first();
      return json({authenticated:active});
    }
    if(path==='/painel/api/home-coupon'){
      const token=tokenFrom(request);if(!token||!await db.prepare('SELECT token FROM live_sessions WHERE token=? AND expires>?').bind(await sha(token),Date.now()).first())return json({error:'Entre no painel para gerenciar o cupom da homepage.'},401);
      if(request.method==='GET')return json(await homeCouponState(db));
      if(request.method!=='POST')return json({error:'Método não permitido.'},405,{Allow:'GET, POST'});
      if(request.headers.get('Origin')!==url.origin)return json({error:'Origem não permitida.'},403);
      const result=await saveHomeCoupon(db,await body(request));return json(result,result.status||200);
    }
    if(path==='/painel/api/boasfestas-coupons'){
      const token=tokenFrom(request);if(!token||!await db.prepare('SELECT token FROM live_sessions WHERE token=? AND expires>?').bind(await sha(token),Date.now()).first())return json({error:'Entre no painel para gerenciar os cupons.'},401);
      if(request.method==='GET')return json(await couponState(db));
      if(request.method!=='POST')return json({error:'Método não permitido.'},405);
      if(request.headers.get('Origin')!==url.origin)return json({error:'Origem não permitida.'},403);
      const result=await updateCoupons(db,await body(request));return json(result,result.status||200);
    }
    if (path === '/painel/api/chopeira-surveys') {
      if (!['GET','POST'].includes(request.method)) return json({error:'Método não permitido.'},405);
      const token = tokenFrom(request);
      const active = !!token && !!await db.prepare('SELECT token FROM live_sessions WHERE token = ? AND expires > ?').bind(await sha(token),Date.now()).first();
      if (!active) return json({error:'Entre no painel para ver as respostas.'},401);
      if (request.method === 'POST') {
        if (request.headers.get('Origin') !== url.origin) return json({error:'Origem não permitida.'},403);
        const saved=await saveAttendance(db,await body(request));
        return json(saved,saved.status||200);
      }
      let range;
      try { range=analyticsRange(url.searchParams.get('days')||'1',url.searchParams.get('start'),url.searchParams.get('end')); }
      catch(error){ return json({error:error.message},400); }
      const device=url.searchParams.get('device')||'all', offset=Number(url.searchParams.get('offset')||0);
      if(!['all','mobile','tablet','desktop'].includes(device)||!Number.isSafeInteger(offset)||offset<0)return json({error:'Filtro inválido.'},400);
      return json(await surveyResults(db,range,device,offset));
    }
    if (['/painel/api/home-analytics','/painel/api/site-analytics'].includes(path)) {
      if (request.method !== 'GET') return json({error:'Método não permitido.'},405,{Allow:'GET'});
      const token = tokenFrom(request);
      const active = !!token && !!await db.prepare('SELECT token FROM live_sessions WHERE token = ? AND expires > ?').bind(await sha(token),Date.now()).first();
      if (!active) return json({error:'Entre no painel para ver as estatísticas.'},401);
      const period = url.searchParams.get('days') || '1';
      let range;
      try { range = analyticsRange(period,url.searchParams.get('start'),url.searchParams.get('end')); }
      catch (error) { return json({error:error.message},400); }
      const days = Math.round((Date.parse(range.end)-Date.parse(range.start))/86400000)+1;
      const device = url.searchParams.get('device') || 'all';
      if (!['all','mobile','tablet','desktop'].includes(device)) return json({error:'Filtro inválido.'},400);
      const page = url.searchParams.get('page') || (path.endsWith('/home-analytics') ? '/' : 'all');
      if (page !== 'all' && !/^\/[a-zA-Z0-9_./%-]{0,159}$/.test(page)) return json({error:'Página inválida.'},400);
      return json(await homepageStats(db,days,device,page,range));
    }
    if (path === '/painel/api/desempenho/nagpro') {
      const token = tokenFrom(request);
      const active = token && await db.prepare('SELECT token FROM live_sessions WHERE token = ? AND expires > ?').bind(await sha(token), Date.now()).first();
      if (!active) return json({error:'Entre no painel para consultar o desempenho.'},401);
      if (request.method !== 'GET') return json({error:'Método não permitido.'},405,{Allow:'GET'});
      const days = Number(url.searchParams.get('dias') ?? 7);
      if (![7, 30, 90].includes(days)) return json({error:'Selecione um período válido.'},400);
      return json(await nagproReport(db, days));
    }
    if (path === '/painel/api/campaigns') {
      const token = tokenFrom(request);
      const active = !!token && !!await db.prepare('SELECT token FROM live_sessions WHERE token = ? AND expires > ?').bind(await sha(token),Date.now()).first();
      if (!active) return json({error:'Entre no painel para gerenciar campanhas.'},401);
      if (!['GET','POST'].includes(request.method)) return json({error:'Método não permitido.'},405,{Allow:'GET, POST'});
      if (request.method === 'POST') {
        if (request.headers.get('Origin') !== url.origin) return json({error:'Origem não permitida.'},403);
        const payload = await body(request);
        if (!payload || !campaigns.some(campaign => campaign.slug === payload.slug) || typeof payload.enabled !== 'boolean') return json({error:'Informe uma campanha e um status válidos.'},400);
        await db.prepare(campaignSchema).run();
        if(payload.slug==='manadaone'){
          await db.prepare('CREATE TABLE IF NOT EXISTS manadaone_settings (id INTEGER PRIMARY KEY CHECK(id=1),enabled INTEGER NOT NULL DEFAULT 1 CHECK(enabled IN (0,1)))').run();
          await db.prepare('INSERT INTO manadaone_settings (id,enabled) VALUES (1,?) ON CONFLICT(id) DO UPDATE SET enabled=excluded.enabled').bind(payload.enabled?1:0).run();
        }else await db.prepare('INSERT INTO campaign_settings (slug, enabled) VALUES (?, ?) ON CONFLICT(slug) DO UPDATE SET enabled=excluded.enabled').bind(payload.slug,payload.enabled?1:0).run();
      } else {
        await db.prepare(campaignSchema).run();
      }
      return json({campaigns:await Promise.all(campaigns.map(async campaign => ({...campaign,enabled:await campaignEnabled(db,campaign.slug)})))});
    }
    return json({error:'Página não encontrada.'},404);
  }
  const result = await context.next();
  const headers = new Headers(result.headers);
  if (path.startsWith('/painel')) { headers.set('X-Robots-Tag','noindex, nofollow'); headers.set('Cache-Control','no-store, max-age=0'); }
  return new Response(result.body,{status:result.status,headers});
}
export async function onRequest(context) {
  try { return await handler(context); }
  catch { return json({error:'Não foi possível acessar o painel agora.'},503); }
}
