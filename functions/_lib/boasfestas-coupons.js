export const COUPON_CODE='BOASFESTAS10';
export async function ensureCoupons(db){
 await db.prepare("CREATE TABLE IF NOT EXISTS boasfestas_coupons(id INTEGER PRIMARY KEY CHECK(id=1),remaining INTEGER NOT NULL CHECK(remaining>=0),copied INTEGER NOT NULL DEFAULT 0,expires_at TEXT NOT NULL,version INTEGER NOT NULL DEFAULT 0)").run();
 await db.prepare("CREATE TABLE IF NOT EXISTS boasfestas_coupon_copies(id TEXT PRIMARY KEY,created_at TEXT NOT NULL)").run();
 await db.prepare("INSERT OR IGNORE INTO boasfestas_coupons(id,remaining,copied,expires_at,version) VALUES(1,100,0,'2026-12-07T03:00:00.000Z',0)").run();
}
export async function couponState(db){await ensureCoupons(db);const row=await db.prepare('SELECT * FROM boasfestas_coupons WHERE id=1').first();return {...row,code:COUPON_CODE,server_now:new Date().toISOString(),active:Date.parse(row.expires_at)>Date.now()&&row.remaining>0};}
export async function consumeCoupon(db,id){
 if(typeof id!=='string'||!/^[a-f0-9-]{36}$/.test(id))return {error:'Identificador inválido.',status:400};
 await ensureCoupons(db);const now=new Date().toISOString();
 const result=await db.batch([
 db.prepare('INSERT OR IGNORE INTO boasfestas_coupon_copies(id,created_at) SELECT ?,? WHERE EXISTS(SELECT 1 FROM boasfestas_coupons WHERE id=1 AND remaining>0 AND expires_at>?)').bind(id,now,now),
 db.prepare('UPDATE boasfestas_coupons SET remaining=remaining-1,copied=copied+1,version=version+1 WHERE id=1 AND changes()=1 AND remaining>0')
 ]);
 const state=await couponState(db);const copied=!!result[0].meta.changes||!!await db.prepare('SELECT id FROM boasfestas_coupon_copies WHERE id=?').bind(id).first();
 return {...state,accepted:copied,...(!copied?{error:'Os cupons acabaram ou as ofertas expiraram.',status:409}:{})};
}
export async function updateCoupons(db,input){
 if(!input||!['add','reset','expiry'].includes(input.action)||!Number.isSafeInteger(input.version))return {error:'Dados inválidos.',status:400};
 if(input.action!=='expiry'&&(!Number.isSafeInteger(input.quantity)||input.quantity<0||input.quantity>100000))return {error:'Informe uma quantidade entre 0 e 100.000.',status:400};
 if(input.action==='expiry'&&(!/^\d{4}-\d{2}-\d{2}$/.test(input.date||'')||!Number.isFinite(Date.parse(input.date))||new Date(input.date).toISOString().slice(0,10)!==input.date))return {error:'Informe uma data válida.',status:400};
 await ensureCoupons(db);const query=input.action==='add'?'remaining=remaining+?':input.action==='reset'?'remaining=?,copied=0':'expires_at=?';
 const value=input.action==='expiry'?new Date(Date.parse(input.date+'T00:00:00-03:00')+86400000).toISOString():input.quantity;
 const result=await db.prepare('UPDATE boasfestas_coupons SET '+query+',version=version+1 WHERE id=1 AND version=?').bind(value,input.version).run();
 if(!result.meta.changes)return {error:'O saldo foi atualizado. Recarregue antes de salvar novamente.',status:409};
 return couponState(db);
}
