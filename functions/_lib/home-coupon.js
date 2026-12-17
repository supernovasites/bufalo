export const DEFAULT_HOME_COUPON=Object.freeze({code:'BOASFESTAS10',percent:10,version:0,updated_at:null});
async function ensure(db){
 await db.prepare("CREATE TABLE IF NOT EXISTS home_coupon_settings(id INTEGER PRIMARY KEY CHECK(id=1),code TEXT NOT NULL,percent INTEGER NOT NULL CHECK(percent BETWEEN 1 AND 99),version INTEGER NOT NULL DEFAULT 0,updated_at TEXT)").run();
 await db.prepare("CREATE TABLE IF NOT EXISTS home_coupon_audit(id INTEGER PRIMARY KEY AUTOINCREMENT,previous_code TEXT NOT NULL,previous_percent INTEGER NOT NULL,code TEXT NOT NULL,percent INTEGER NOT NULL,changed_at TEXT NOT NULL)").run();
 await db.prepare('INSERT OR IGNORE INTO home_coupon_settings(id,code,percent,version) VALUES(1,?,?,0)').bind(DEFAULT_HOME_COUPON.code,DEFAULT_HOME_COUPON.percent).run();
}
export async function homeCouponState(db){await ensure(db);const row=await db.prepare('SELECT code,percent,version,updated_at FROM home_coupon_settings WHERE id=1').first();return row;}
export async function saveHomeCoupon(db,payload){
 if(!payload||typeof payload.code!=='string'||!/^[A-Za-z0-9_-]{1,40}$/.test(payload.code.trim())||!Number.isInteger(payload.percent)||payload.percent<1||payload.percent>99||!Number.isSafeInteger(payload.version)||payload.version<0)return {error:'Informe um código de até 40 letras, números, hífen ou sublinhado e um desconto inteiro de 1% a 99%.',status:400};
 const current=await homeCouponState(db);if(current.version!==payload.version)return {error:'O cupom foi alterado em outra sessão. Atualize antes de salvar.',status:409};
 const code=payload.code.trim().toUpperCase(),percent=payload.percent;if(code===current.code&&percent===current.percent)return current;
 const stamp=new Date().toISOString();const result=await db.batch([
  db.prepare('UPDATE home_coupon_settings SET code=?,percent=?,version=version+1,updated_at=? WHERE id=1 AND version=?').bind(code,percent,stamp,payload.version),
  db.prepare('INSERT INTO home_coupon_audit(previous_code,previous_percent,code,percent,changed_at) SELECT ?,?,?,?,? WHERE changes()>0').bind(current.code,current.percent,code,percent,stamp)
 ]);
 if(!result[0].meta.changes)return {error:'O cupom foi alterado em outra sessão. Atualize antes de salvar.',status:409};
 return homeCouponState(db);
}
