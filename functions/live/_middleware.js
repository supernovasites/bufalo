import {validCpf} from '../../lib/cpf.js';
import {couponStock, ensureStock, claimCoupon, liveActivity, validCompletion, recordCompletion} from '../../lib/live-activity.js';
import {holidayOfferTable, backpackOfferTable, editionTable, moment, momentTable} from '../../lib/live-content.js';
import {manadacashEnabled, manadacashTable, content, gallery, validDate, photoResponse, savePhoto, readLimited, challengeIds, challengeTable, challengeDiscountTable} from '../../lib/live-content.js';
import {handleAuction} from '../../lib/live-auction.js';
import {handleRaffle} from '../../lib/live-raffle.js';
import {renderChallengeProductOffers} from '../../lib/live-product-offers.js';
const encoder = new TextEncoder();
const noCache = {'Cache-Control':'no-store, max-age=0','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin'};
const json = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), {status, headers:{...noCache,'Content-Type':'application/json; charset=utf-8',...headers}});

function liveShareMetadata(html, pageUrl, config) {
  const readAttr = (tag, name) => {
    const match = tag.matchAll(/\b([\w:-]+)=(?:"([^"]*)"|'([^']*)')/g);
    for (const item of match) if (item[1].toLowerCase() === name.toLowerCase()) return item[2] ?? item[3] ?? '';
    return '';
  };
  const date = config?.live_date || '';
  const edition = config?.edition ? String(config.edition) : '';
  let weekday = '';
  const dateMatch = /^(\d{2})\/(\d{2})$/.exec(date);
  if (dateMatch) {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {timeZone:'America/Belem',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(part => [part.type,part.value]));
    let year = Number(parts.year);
    const month = Number(dateMatch[2]), day = Number(dateMatch[1]);
    if (Date.UTC(year,month-1,day) < Date.UTC(Number(parts.year),Number(parts.month)-1,Number(parts.day))) year++;
    weekday = new Intl.DateTimeFormat('pt-BR', {weekday:'long',timeZone:'UTC'}).format(new Date(Date.UTC(year,month-1,day)));
  }
  const editionLabel = edition ? 'Live Show BG #'+edition : 'Live Show Búfalo Growler';
  const dayLabel = [weekday,date].filter(Boolean).join(', ');
  const imageUrl = new URL('/live/assets/live-share-current.jpg', pageUrl).href;
  const alt = [editionLabel,dayLabel,'às 15h','Garrafa Búfalo em cenário natalino'].filter(Boolean).join(' · ');
  const shareTitle = editionLabel+' · Búfalo Growler';
  const shareDescription = [dayLabel,'às 15h','Ofertas, sorteios e a Manada reunida.'].filter(Boolean).join(' · ');
  const values = {
    'og:image': imageUrl,
    'og:image:secure_url': imageUrl,
    'og:image:type': 'image/jpeg',
    'og:image:width': '1086',
    'og:image:height': '1448',
    'og:image:alt': alt,
    'og:title': shareTitle,
    'og:description': shareDescription,
    'twitter:image': imageUrl,
    'twitter:image:alt': alt,
    'twitter:title': shareTitle,
    'twitter:description': shareDescription
  };
  const escape = value => String(value ?? '').replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  return html.replace(/<meta\b[^>]*>/gi, tag => {
    const property = readAttr(tag, 'property');
    const name = readAttr(tag, 'name');
    const key = property || name;
    const value = values[key];
    if (value == null || value === '') return tag;
    return tag.replace(/\bcontent=(["'])(.*?)\1/i, (_, quote) => 'content='+quote+escape(value)+quote);
  });
}

const hex = bytes => Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2,'0')).join('');
async function sha(value) { return hex(await crypto.subtle.digest('SHA-256', encoder.encode(value))); }
async function state(db) { const row = await db.prepare('SELECT enabled FROM live_settings WHERE id = 1').first(); return {enabled: row ? !!row.enabled : true,manadacash_enabled:await manadacashEnabled(db),...await content(db)}; }
async function authenticated(request,db){const token=request.headers.get('Cookie')?.match(/(?:^|;\s*)admin_session=([a-f0-9]{64})(?:;|$)/)?.[1];if(!token)return false;return !!await db.prepare('SELECT token FROM live_sessions WHERE token = ? AND expires > ?').bind(await sha(token),Date.now()).first();}
async function handle(context) {
  const {request,env} = context;
  const url = new URL(request.url), path = url.pathname.replace(/\/$/,'');
  const adminPage = path === '/live/admin' || path === '/live/admin.html' || path.startsWith('/live/admin/') || path === '/live/sorteio' || path === '/live/sorteio.html' || path.startsWith('/live/sorteio/') || path === '/live/mesadj' || path === '/live/mesadj.html' || path.startsWith('/live/mesadj/');
  if (path.startsWith('/live/api/')) {
    if (!env.LIVE_DB) return json({error:'O painel ainda não foi configurado no servidor.'},503);
    const db = env.LIVE_DB;
    if(path==='/live/api/raffle'||path.startsWith('/live/api/raffle/'))return handleRaffle(request,db,()=>authenticated(request,db));
    if(path==='/live/api/auction'||path.startsWith('/live/api/auction/'))return handleAuction(request,db,()=>authenticated(request,db));
    const gallerySlot=path.match(/^\/live\/api\/gallery\/([1-3])$/)?.[1];
    if(/^\/live\/api\/gallery\/\d+$/.test(path)&&!gallerySlot)return json({error:'Escolha uma foto de 1 a 3.'},404);
    if(path==='/live/api/gallery' && request.method==='GET')return json({photos:await gallery(db),moment:await moment(db)});
    if(gallerySlot && ['GET','HEAD'].includes(request.method))return photoResponse(db,request,noCache,Number(gallerySlot));
    if(path==='/live/api/photo' && ['GET','HEAD'].includes(request.method)) return photoResponse(db,request,noCache);
    if (!['GET','POST'].includes(request.method)) return json({error:'Método não permitido.'},405);
    if(path==='/live/api/activity' && request.method==='GET'){
      if(url.searchParams.get('dj')==='1')return json({stock:await couponStock(db,true)});
      return json(await liveActivity(db));
    }
    if (request.method === 'POST' && request.headers.get('Origin') !== url.origin) return json({error:'Origem não permitida.'},403);
    if(gallerySlot && request.method==='POST') {
      if(!await authenticated(request,db))return json({error:'Entre no painel para continuar.'},401);
      const result=await savePhoto(db,request,Number(gallerySlot));return result.error?json({error:result.error},result.status):json(await state(db));
    }
    if(path==='/live/api/photo' && request.method==='POST') {
      if(!await authenticated(request,db))return json({error:'Entre no painel para continuar.'},401);
      const result=await savePhoto(db,request);return result.error?json({error:result.error},result.status):json(await state(db));
    }
    let body = {};
    if (request.method === 'POST') {
      if (!request.headers.get('Content-Type')?.startsWith('application/json')) return json({error:'Formato inválido.'},415);
      let raw; try{raw=new TextDecoder().decode(await readLimited(request,2048));}catch{return json({error:'Pedido muito grande.'},413);}
      try { body = JSON.parse(raw); } catch { return json({error:'Pedido inválido.'},400); }
      if(!body||typeof body!=='object'||Array.isArray(body))return json({error:'Pedido inválido.'},400);
    }
    if(path==='/live/api/completions' && request.method==='POST') {
      if(!validCompletion(body))return json({error:'Partida inválida.'},400);
      await recordCompletion(db,body);
      return json({ok:true});
    }
    if(path==='/live/api/activity' && request.method==='POST') {
      if(typeof body.visitor!=='string'||! /^[a-f0-9-]{36}$/.test(body.visitor)) return json({error:'Visitante inválido.'},400);
      await claimCoupon(db,body.visitor);
      return json(await liveActivity(db));
    }
    if(path==='/live/api/gallery/select' && request.method==='POST') {
      if(!await authenticated(request,db))return json({error:'Entre no painel para continuar.'},401);
      if(!Number.isInteger(body.slot)||body.slot<1||body.slot>3)return json({error:'Escolha uma foto de 1 a 3.'},400);
      if(!await db.prepare('SELECT slot FROM live_gallery WHERE slot=?').bind(body.slot).first())return json({error:'Carregue a foto antes de exibi-la.'},400);
      await db.prepare(momentTable).run();
      await db.prepare('INSERT INTO live_moment (id,slot) VALUES (1,?) ON CONFLICT(id) DO UPDATE SET slot=excluded.slot').bind(body.slot).run();
      return json({photos:await gallery(db),moment:await moment(db)});
    }
    if (path === '/live/api/register' && request.method === 'POST') {
      if (!env.LIVE_SHEET_WEBHOOK_URL || !env.LIVE_SUBMISSION_TOKEN) return json({error:'Cadastro indisponível no momento. Tente novamente mais tarde.'},503);
      const field = (value, limit, required = true) => typeof value === 'string' && value.trim().length <= limit && (!required || value.trim()) ? value.trim() : null;
      const member=body.tipo_cadastro==='member';
      if (body.tipo_cadastro && !['first','member'].includes(body.tipo_cadastro)) return json({error:'Tipo de cadastro inválido.'},400);
      const nome=field(body.nome,120), nascimento=member?'':field(body.data_nascimento,10), cpf=field(body.cpf,18), email=member?'':field(body.email,254), instagram=field(body.instagram,80,member)??'', cidade=field(body.cidade,100), whatsapp=member?'':field(body.whatsapp,22);
      if (!validCpf(cpf)) return json({error:'Informe um CPF válido. Confira os dígitos digitados.'},400);
      if (!nome || !cpf || cpf.replace(/\D/g,'').length!==11 || !cidade || (member ? !instagram : (!nome || !/^\d{4}-\d{2}-\d{2}$/.test(nascimento || '') || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !whatsapp || !/^\d{10,13}$/.test(whatsapp.replace(/\D/g,''))))) return json({error:'Confira os dados informados e tente novamente.'},400);
      const now=Date.now(), bucket=Math.floor(now/900000);
      const client=await sha('register:'+(request.headers.get('CF-Connecting-IP')||'local')+':'+bucket);
      const attempt=await db.prepare('INSERT INTO live_attempts (client,attempts,expires) VALUES (?,1,?) ON CONFLICT(client) DO UPDATE SET attempts=attempts+1 RETURNING attempts').bind(client,(bucket+1)*900000).first();
      if (attempt.attempts>10) return json({error:'Muitas tentativas de cadastro. Aguarde alguns minutos.'},429,{'Retry-After':'900'});
      const payload={nome,data_nascimento:nascimento,cpf,email,instagram,cidade,whatsapp,tipo_cadastro:member?'member':'first',token:env.LIVE_SUBMISSION_TOKEN};
      let result;
      // O Apps Script pode gravar antes de a resposta chegar. A consulta de CPF
      // sob lock no webhook torna esta repetição segura contra linhas duplicadas.
      for(let attempt=0;attempt<2;attempt++){
        try {
          const upstream=await fetch(env.LIVE_SHEET_WEBHOOK_URL,{method:'POST',headers:{'Content-Type':'text/plain; charset=utf-8'},body:JSON.stringify(payload),redirect:'follow',signal:AbortSignal.timeout(25000)});
          if (!upstream.ok) throw new Error('upstream_status');
          result=JSON.parse(new TextDecoder().decode(await readLimited(upstream,2048)));
          if(result?.ok===true || result?.error==='invalid_fields')break;
        } catch { /* Reconsulta o mesmo CPF antes de retornar uma resposta incerta. */ }
        if(attempt===0)await new Promise(resolve=>setTimeout(resolve,1000));
      }
      if(result?.ok!==true && result?.error!=='invalid_fields')return json({error:'Não conseguimos confirmar a resposta da planilha. Seu cadastro pode ter sido recebido. Aguarde um momento e tente novamente com o mesmo CPF.',code:'confirmation_pending'},502);
      if (result?.ok!==true) return json({error:result?.error==='invalid_fields'?'Confira os dados informados e tente novamente.':'Não foi possível salvar o cadastro agora. Tente novamente.'},result?.error==='invalid_fields'?400:502);
      return json({ok:true,alreadyRegistered:result.alreadyRegistered===true});
    }
    if (path === '/live/api/login' && request.method === 'POST') return json({error:'Acesse pelo Painel administrativo.'},401);
    if (!await authenticated(request,db)) return json({error:'Entre no painel para continuar.'},401);
    if(path==='/live/api/coupon-stock') {
      if(request.method==='POST') {
        if(!Number.isSafeInteger(body.total)||body.total<0||body.total>1000000) return json({error:'Informe uma quantidade inteira de 0 a 1.000.000.'},400);
        await ensureStock(db);
        await db.prepare('INSERT INTO live_coupon_stock (id,total,generation) VALUES (1,?,?) ON CONFLICT(id) DO UPDATE SET total=excluded.total,generation=excluded.generation').bind(body.total,crypto.randomUUID()).run();
      }
      return json(await couponStock(db));
    }
    if(path==='/live/api/challenges' && request.method==='POST') {
      const coupons = challengeIds.map(id => typeof body[id] === 'string' ? body[id].trim().toUpperCase() : '');
      if(coupons.some(coupon => !/^[A-Z0-9_-]{3,24}$/.test(coupon)))return json({error:'Informe os cupons com 3 a 24 letras, números, hífen ou sublinhado.'},400);
      const hasDiscounts = body.discounts !== undefined;
      if(hasDiscounts && (!body.discounts || typeof body.discounts !== 'object' || Array.isArray(body.discounts) || challengeIds.some(id => !Number.isInteger(body.discounts[id]) || body.discounts[id] < 1 || body.discounts[id] > 100)))return json({error:'Informe um desconto inteiro de 1% a 100% para cada desafio.'},400);
      const withHoliday = body.boasfestas !== undefined || body.discounts?.boasfestas !== undefined;
      const holidayCoupon = typeof body.boasfestas === 'string' ? body.boasfestas.trim().toUpperCase() : '';
      const holidayDiscount = body.discounts?.boasfestas;
      if (withHoliday && (!/^[A-Z0-9_-]{3,24}$/.test(holidayCoupon) || !Number.isInteger(holidayDiscount) || holidayDiscount < 1 || holidayDiscount > 100)) {
        return json({error:'Informe o cupom Boas Festas e um desconto inteiro de 1% a 100%.'},400);
      }
      const withBackpack = body.mochila !== undefined || body.discounts?.mochila !== undefined;
      const backpackCoupon = typeof body.mochila === 'string' ? body.mochila.trim().toUpperCase() : '';
      const backpackDiscount = body.discounts?.mochila;
      if (withBackpack && (!/^[A-Z0-9_-]{3,24}$/.test(backpackCoupon) || !Number.isInteger(backpackDiscount) || backpackDiscount < 1 || backpackDiscount > 100)) {
        return json({error:'Informe o cupom da mochila e um desconto inteiro de 1% a 100%.'},400);
      }
      await db.prepare(challengeTable).run();
      const couponStatement = db.prepare('INSERT INTO live_challenge_coupons (id,tote,nag,outdoor,mestre) VALUES (1,?,?,?,?) ON CONFLICT(id) DO UPDATE SET tote=excluded.tote,nag=excluded.nag,outdoor=excluded.outdoor,mestre=excluded.mestre').bind(...coupons);
      if(hasDiscounts) {
        await db.prepare(challengeDiscountTable).run();
        const discountStatement = db.prepare('INSERT INTO live_challenge_discounts (id,tote,nag,outdoor,mestre) VALUES (1,?,?,?,?) ON CONFLICT(id) DO UPDATE SET tote=excluded.tote,nag=excluded.nag,outdoor=excluded.outdoor,mestre=excluded.mestre').bind(...challengeIds.map(id => body.discounts[id]));
        const writes = [couponStatement, discountStatement];
        if (withHoliday) {
          await db.prepare(holidayOfferTable).run();
          writes.push(db.prepare('INSERT INTO live_holiday_offer (id,coupon,discount) VALUES (1,?,?) ON CONFLICT(id) DO UPDATE SET coupon=excluded.coupon,discount=excluded.discount').bind(holidayCoupon,holidayDiscount));
        }
        if (withBackpack) {
          await db.prepare(backpackOfferTable).run();
          writes.push(db.prepare('INSERT INTO live_backpack_offer (id,coupon,discount) VALUES (1,?,?) ON CONFLICT(id) DO UPDATE SET coupon=excluded.coupon,discount=excluded.discount').bind(backpackCoupon,backpackDiscount));
        }
        await db.batch(writes);
      } else await couponStatement.run();
      return json(await state(db));
    }
    if(path==='/live/api/manadacash' && request.method==='POST') {
      if(typeof body.enabled !== 'boolean') return json({error:'Estado inválido.'},400);
      await db.prepare(manadacashTable).run();
      await db.prepare('INSERT INTO live_manadacash (id,enabled) VALUES (1,?) ON CONFLICT(id) DO UPDATE SET enabled=excluded.enabled').bind(body.enabled?1:0).run();
      return json(await state(db));
    }
    if(path==='/live/api/contact' && request.method==='POST') {
      const number=typeof body.whatsapp_number==='string'?body.whatsapp_number.trim():'';
      const message=typeof body.whatsapp_message==='string'?body.whatsapp_message.trim():'';
      if(!/^[1-9][0-9]{9,14}$/.test(number))return json({error:'Digite somente números, com código do país e DDD. Ex.: 5591991855455.'},400);
      if(!message || message.length>1000)return json({error:'Digite uma mensagem de até 1.000 caracteres.'},400);
      await db.prepare('CREATE TABLE IF NOT EXISTS live_contact (id INTEGER PRIMARY KEY CHECK(id=1), whatsapp_number TEXT NOT NULL, whatsapp_message TEXT NOT NULL)').run();
      await db.prepare('INSERT INTO live_contact (id,whatsapp_number,whatsapp_message) VALUES (1,?,?) ON CONFLICT(id) DO UPDATE SET whatsapp_number=excluded.whatsapp_number,whatsapp_message=excluded.whatsapp_message').bind(number,message).run();
      return json(await state(db));
    }
    if(path==='/live/api/content' && request.method==='POST') {
      const coupon=typeof body.coupon==='string'?body.coupon.trim().toUpperCase():'';
      if(!/^[A-Z0-9_-]{3,24}$/.test(coupon))return json({error:'Use de 3 a 24 letras, números, hífen ou sublinhado no cupom.'},400);
      if(!validDate(body.live_date))return json({error:'Informe uma data válida no formato DD/MM.'},400);
      const saveContent = db.prepare('INSERT INTO live_content (id,coupon,live_date) VALUES (1,?,?) ON CONFLICT(id) DO UPDATE SET coupon=excluded.coupon,live_date=excluded.live_date').bind(coupon,body.live_date);
      if (body.edition === undefined) {
        await saveContent.run();
      } else {
        if (!Number.isSafeInteger(body.edition) || body.edition < 1) return json({error:'Informe um número inteiro positivo para a LiveShow.'},400);
        await db.prepare(editionTable).run();
        const saveEdition = db.prepare('INSERT INTO live_edition (id,edition) VALUES (1,?) ON CONFLICT(id) DO UPDATE SET edition=excluded.edition').bind(body.edition);
        await db.batch([saveContent, saveEdition]);
      }
      return json(await state(db));
    }
    if (path === '/live/api/logout' && request.method === 'POST') return json({ok:true});
    if (path === '/live/api/state') {
      if (request.method === 'POST') {
        if (typeof body.enabled !== 'boolean') return json({error:'Estado inválido.'},400);
        await db.prepare('INSERT INTO live_settings (id,enabled) VALUES (1,?) ON CONFLICT(id) DO UPDATE SET enabled=excluded.enabled').bind(body.enabled?1:0).run();
      }
      return json(await state(db));
    }
    return json({error:'Página não encontrada.'},404);
  }
  if (['/live','/live/index','/live/index.html'].includes(path)) {
    if (!env.LIVE_DB) return new Response('Live temporariamente indisponível. Volte em instantes.',{status:503,headers:noCache});
    if (!(await state(env.LIVE_DB)).enabled) {
      const assetUrl = new URL('/live/encerrada',url);
      const result = await env.ASSETS.fetch(new Request(assetUrl,request));
      return new Response(request.method === 'HEAD'?null:result.body,{status:200,headers:{...noCache,'Content-Type':'text/html; charset=utf-8'}});
    }
  }
  if (adminPage) { if (!env.LIVE_DB || !(await authenticated(request,env.LIVE_DB))) return Response.redirect(new URL('/painel/',url),302); }
  const result = await context.next();
  const headers = new Headers(result.headers);
  if (['/live','/live/index','/live/index.html','/live/admin','/live/admin.html'].includes(path)) {
    for(const [key,value] of Object.entries(noCache)) headers.set(key,value);
  }
  if (adminPage) { headers.set('X-Robots-Tag','noindex, nofollow'); headers.set('Cache-Control','no-store, max-age=0'); }
  if (['/live','/live/index','/live/index.html'].includes(path) && result.status===200 && headers.get('Content-Type')?.includes('text/html')) {
    const config=await content(env.LIVE_DB);
    let html=await result.text();
    html=liveShareMetadata(html,request.url,config);
    html=renderChallengeProductOffers(html,config.challenge_discounts);
    if(!await manadacashEnabled(env.LIVE_DB)) html=html.replace(/<section\b[^>]*\bid="cadastro-live"[^>]*>[\s\S]*?<\/section>/, '');
    html=html.replaceAll('__LIVE_EDITION__', String(config.edition));
    html=html.replaceAll('__LIVE_COUPON__',config.coupon).replaceAll('__LIVE_DATE__',config.live_date).replaceAll('__LIVE_DATE_DOTTED__',config.live_date.replace('/','.'));
    for(const id of [...challengeIds,'mochila','boasfestas']) {
      const coupon = config.challenge_coupons[id] || (id === 'boasfestas' ? '' : config.coupon);
      const escaped = coupon.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll("'",'&#39;');
      html=html.replaceAll('__LIVE_CHALLENGE_'+id.toUpperCase()+'_COUPON__',escaped);
      const discount = config.challenge_discounts[id] ?? (id === 'boasfestas' ? 0 : 20);
      html=html.replaceAll('__LIVE_CHALLENGE_'+id.toUpperCase()+'_DISCOUNT__',String(discount));
    }
    const whatsapp=new URL('https://wa.me/'+config.whatsapp_number);
    whatsapp.searchParams.set('text',config.whatsapp_message);
    whatsapp.searchParams.set('utm_source','pagina_live');whatsapp.searchParams.set('utm_medium','referral');whatsapp.searchParams.set('utm_campaign','LiveshopBG');whatsapp.searchParams.set('utm_content','comprar_whatsapp');
    html=html.replace(/(<a\b[^>]*class="button whatsapp"[^>]*\bhref=")[^"]*(")/,(_,before,after)=>before+whatsapp.href.replaceAll('&','&amp;')+after);
    const selectedMoment=await moment(env.LIVE_DB);
    if(selectedMoment.url)html=html.replace(/<img id="momento-image"[^>]*>/,tag=>tag.replace(/src="[^"]*"/,'src="'+selectedMoment.url+'"').replace(/alt="[^"]*"/,'alt="Foto da manada no Momento BG"'));
    headers.delete('Content-Length');headers.delete('ETag');
    return new Response(request.method==='HEAD'?null:html,{status:200,headers});
  }
  return new Response(result.body,{status:result.status,headers});
}
export async function onRequest(context) {
  try { return await handle(context); }
  catch { return json({error:'Não foi possível acessar o controle da live. Tente novamente em instantes.'},503); }
}

