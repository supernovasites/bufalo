export const defaults = {coupon:'LIVEBG1609',live_date:'16/09',photo_version:null};
export const editionTable = 'CREATE TABLE IF NOT EXISTS live_edition (id INTEGER PRIMARY KEY CHECK(id=1), edition INTEGER NOT NULL CHECK(edition >= 1))';
async function liveEdition(db) {
  try {
    const row = await db.prepare('SELECT edition FROM live_edition WHERE id=1').first();
    return row?.edition ?? 30;
  } catch (error) {
    if (String(error.message).includes('no such table: live_edition')) return 30;
    throw error;
  }
}
export const momentTable = 'CREATE TABLE IF NOT EXISTS live_moment (id INTEGER PRIMARY KEY CHECK(id=1), slot INTEGER NOT NULL CHECK(slot BETWEEN 1 AND 5))';
export async function moment(db) {
  let selected;
  try { selected = await db.prepare('SELECT slot FROM live_moment WHERE id=1').first(); }
  catch(error) { if(!String(error.message).includes('no such table: live_moment')) throw error; }
  if(selected && selected.slot >= 1 && selected.slot <= 3) {
    const row = await db.prepare('SELECT slot,photo_version FROM live_gallery WHERE slot=?').bind(selected.slot).first();
    if(row) return {slot:row.slot,photo_version:row.photo_version,url:'/live/api/gallery/'+row.slot+'?v='+encodeURIComponent(row.photo_version)};
  }
  const row = await db.prepare('SELECT photo_version FROM live_content WHERE id=1').first();
  return {slot:null,photo_version:row?.photo_version || null,url:row?.photo_version?'/live/api/photo?v='+encodeURIComponent(row.photo_version):null};
}
export async function gallery(db) { try { const result=await db.prepare('SELECT slot,photo_version FROM live_gallery WHERE slot BETWEEN 1 AND 3 ORDER BY slot').all(); return result.results; } catch { return []; } }
export const contactDefaults = {whatsapp_number:'5591991855455',whatsapp_message:'Boa tarde Victoria! Quero comprar na live com desconto, voce pode me ajuda ?'};
export async function contact(db) { try { return await db.prepare('SELECT whatsapp_number,whatsapp_message FROM live_contact WHERE id=1').first() || contactDefaults; } catch(error) { if(String(error.message).includes('no such table: live_contact'))return contactDefaults;throw error; } }
export const challengeIds = ['tote', 'nag', 'outdoor', 'mestre'];
export const holidayOfferTable = 'CREATE TABLE IF NOT EXISTS live_holiday_offer (id INTEGER PRIMARY KEY CHECK(id=1), coupon TEXT NOT NULL, discount INTEGER NOT NULL CHECK(discount BETWEEN 1 AND 100))';
async function holidayOffer(db) {
  try {
    const saved = await db.prepare('SELECT coupon,discount FROM live_holiday_offer WHERE id=1').first();
    if (saved) return saved;
  } catch (error) {
    if (!String(error.message).includes('no such table: live_holiday_offer')) throw error;
  }
  return {coupon:'', discount:null};
}

export const backpackOfferTable = 'CREATE TABLE IF NOT EXISTS live_backpack_offer (id INTEGER PRIMARY KEY CHECK(id=1), coupon TEXT NOT NULL, discount INTEGER NOT NULL CHECK(discount BETWEEN 1 AND 100))';
async function backpackOffer(db) {
  try {
    const saved = await db.prepare('SELECT coupon,discount FROM live_backpack_offer WHERE id=1').first();
    if (saved) return saved;
  } catch (error) {
    if (!String(error.message).includes('no such table: live_backpack_offer')) throw error;
  }
  return {coupon:'ESTANQUE20', discount:20};
}
export const challengeTable = 'CREATE TABLE IF NOT EXISTS live_challenge_coupons (id INTEGER PRIMARY KEY CHECK(id=1), tote TEXT NOT NULL, nag TEXT NOT NULL, outdoor TEXT NOT NULL, mestre TEXT NOT NULL)';
export const challengeDiscountTable = 'CREATE TABLE IF NOT EXISTS live_challenge_discounts (id INTEGER PRIMARY KEY CHECK(id=1), tote INTEGER NOT NULL CHECK(tote BETWEEN 1 AND 100), nag INTEGER NOT NULL CHECK(nag BETWEEN 1 AND 100), outdoor INTEGER NOT NULL CHECK(outdoor BETWEEN 1 AND 100), mestre INTEGER NOT NULL CHECK(mestre BETWEEN 1 AND 100))';
export async function challengeDiscounts(db) {
  try { return await db.prepare('SELECT tote,nag,outdoor,mestre FROM live_challenge_discounts WHERE id=1').first() || {}; }
  catch(error) { if(String(error.message).includes('no such table: live_challenge_discounts')) return {}; throw error; }
}
export async function challengeCoupons(db) {
  try { return await db.prepare('SELECT tote,nag,outdoor,mestre FROM live_challenge_coupons WHERE id=1').first() || {}; }
  catch(error) { if(String(error.message).includes('no such table: live_challenge_coupons')) return {}; throw error; }
}
export const manadacashTable = 'CREATE TABLE IF NOT EXISTS live_manadacash (id INTEGER PRIMARY KEY CHECK(id=1), enabled INTEGER NOT NULL CHECK(enabled IN (0,1)))';
export async function manadacashEnabled(db) {
  try { const row = await db.prepare('SELECT enabled FROM live_manadacash WHERE id=1').first(); return row ? !!row.enabled : true; }
  catch(error) { if(String(error.message).includes('no such table: live_manadacash')) return true; throw error; }
}
export async function content(db) {
  const backpack = await backpackOffer(db);
  const holiday = await holidayOffer(db);
  return {
    ...(await db.prepare('SELECT coupon,live_date,photo_version FROM live_content WHERE id=1').first() || defaults),
    edition:await liveEdition(db), ...await contact(db),
    challenge_coupons:{...await challengeCoupons(db), mochila:backpack.coupon, boasfestas:holiday.coupon},
    challenge_discounts:{...await challengeDiscounts(db), mochila:backpack.discount, boasfestas:holiday.discount},
    gallery:await gallery(db)
  };
}
export function validDate(value) { if(typeof value !== 'string' || !/^\d{2}\/\d{2}$/.test(value)) return false; const [d,m]=value.split('/').map(Number); return m>=1&&m<=12&&d>=1&&d<=[31,29,31,30,31,30,31,31,30,31,30,31][m-1]; }
export async function readLimited(request,limit) { const reader=request.body?.getReader(); if(!reader)return new Uint8Array();const chunks=[];let size=0;try {while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>limit){await reader.cancel();throw new Error('too_large');}chunks.push(value);}}finally{reader.releaseLock();}const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}return bytes; }
export async function photoResponse(db,request,headers,slot=null,table="live_gallery") { const row=slot?await db.prepare('SELECT photo,photo_type FROM '+table+' WHERE slot=?').bind(slot).first():await db.prepare('SELECT photo,photo_type FROM live_content WHERE id=1').first();if(!row?.photo)return new Response('Sem foto personalizada',{status:404,headers});const bytes=Uint8Array.from(atob(row.photo),c=>c.charCodeAt(0));return new Response(request.method==='HEAD'?null:bytes,{headers:{...headers,'Content-Type':row.photo_type,'Content-Security-Policy':"default-src 'none'"}}); }
export async function savePhoto(db,request,slot=null,table="live_gallery") { const type=request.headers.get('Content-Type')?.split(';')[0];if(!['image/jpeg','image/png','image/webp'].includes(type))return {error:'Envie uma foto JPG, PNG ou WebP.',status:415};let bytes;try{bytes=await readLimited(request,800000);}catch{return {error:'A foto precisa ter menos de 800 KB após a otimização.',status:413};}const jpeg=bytes[0]===255&&bytes[1]===216&&bytes[2]===255;const png=[137,80,78,71,13,10,26,10].every((b,i)=>bytes[i]===b);const webp=new TextDecoder().decode(bytes.slice(0,4))==='RIFF'&&new TextDecoder().decode(bytes.slice(8,12))==='WEBP';if(bytes.length<12||!(type==='image/jpeg'&&jpeg||type==='image/png'&&png||type==='image/webp'&&webp))return {error:'O arquivo não é uma imagem válida.',status:400};let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.slice(i,i+8192));if(slot)await db.prepare('INSERT INTO '+table+' (slot,photo,photo_type,photo_version) VALUES (?,?,?,?) ON CONFLICT(slot) DO UPDATE SET photo=excluded.photo,photo_type=excluded.photo_type,photo_version=excluded.photo_version').bind(slot,btoa(binary),type,crypto.randomUUID()).run();else await db.prepare('UPDATE live_content SET photo=?,photo_type=?,photo_version=? WHERE id=1').bind(btoa(binary),type,crypto.randomUUID()).run();return {ok:true}; }
