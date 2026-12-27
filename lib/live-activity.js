// One coupon claim per browser and configured batch, across all copy controls.
export const stockSchema = 'CREATE TABLE IF NOT EXISTS live_coupon_stock (id INTEGER PRIMARY KEY CHECK(id=1), total INTEGER NOT NULL CHECK(total>=0), generation TEXT NOT NULL)';
export const claimsSchema = 'CREATE TABLE IF NOT EXISTS live_coupon_claims (generation TEXT NOT NULL, visitor TEXT NOT NULL, PRIMARY KEY(generation,visitor))';
export async function ensureStock(db) {
  await db.prepare(stockSchema).run();
  await db.prepare(claimsSchema).run();
}
export async function couponStock(db, includeGeneration=false) {
  try {
    const row = await db.prepare('SELECT generation,total, (SELECT COUNT(*) FROM live_coupon_claims WHERE generation=s.generation) AS copied FROM live_coupon_stock s WHERE id=1').first();
    return row ? {...(includeGeneration?{generation:row.generation}:{}),total:row.total, copied:row.copied, remaining:Math.max(0,row.total-row.copied)} : {total:null,copied:0,remaining:null};
  } catch(error) {
    if (!String(error.message).includes('no such table: live_coupon_')) throw error;
    return {total:null,copied:0,remaining:null};
  }
}
export async function claimCoupon(db, visitor) {
  await ensureStock(db);
  const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(visitor))), b=>b.toString(16).padStart(2,'0')).join('');
  // The generation is selected in the same statement as the insert, including during admin resets.
  await db.prepare('INSERT OR IGNORE INTO live_coupon_claims (generation,visitor) SELECT generation,? FROM live_coupon_stock WHERE id=1').bind(hash).run();
}
export async function liveActivity(db, now=Date.now()) {
  const day = new Date(now-3*60*60*1000).toISOString().slice(0,10);
  let views=0;
  try {
    const row = await db.prepare("SELECT COUNT(DISTINCT visitor) AS views FROM site_unique_visits WHERE page='/live/' AND day=?").bind(day).first();
    views=Number(row?.views || 0);
  } catch(error) { if(!String(error.message).includes('no such table: site_unique_visits')) throw error; }
  return {stock:await couponStock(db),views,day};
}
