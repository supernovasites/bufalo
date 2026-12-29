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
const challengeKeys = ['boasfestas','tote','nag','outdoor','mestre','mochila'];
const localDay = now => new Date(now - 3*60*60*1000).toISOString().slice(0,10);

// Validate a complete play, not a page view or a coupon copy.
export function validCompletion({challenge,run,initial,swaps}) {
  if (!challengeKeys.includes(challenge) || typeof run !== 'string' ||
      !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(run)) return false;
  if (!Array.isArray(initial) || initial.length !== 9 || new Set(initial).size !== 9 ||
      !initial.every(tile=>Number.isInteger(tile) && tile>=0 && tile<9) ||
      !Array.isArray(swaps) || !swaps.length || swaps.length>13) return false;
  const board = initial.slice();
  const solved = () => board.every((tile,i)=>tile===i);
  for (const pair of swaps) {
    if (solved() || !Array.isArray(pair) || pair.length!==2 ||
        !pair.every(i=>Number.isInteger(i) && i>=0 && i<9) || pair[0]===pair[1]) return false;
    const [a,b]=pair;
    [board[a],board[b]]=[board[b],board[a]];
  }
  return solved();
}

export async function recordCompletion(db, {challenge,run}, now=Date.now()) {
  // A retry cannot increment twice, even if it arrives after midnight.
  await db.batch([
    db.prepare('CREATE TABLE IF NOT EXISTS live_puzzle_runs (run TEXT PRIMARY KEY, day TEXT NOT NULL, challenge TEXT NOT NULL)'),
    db.prepare('CREATE TABLE IF NOT EXISTS live_puzzle_totals (day TEXT, challenge TEXT, total INTEGER NOT NULL, PRIMARY KEY(day,challenge))'),
    db.prepare(`CREATE TRIGGER IF NOT EXISTS count_live_puzzle AFTER INSERT ON live_puzzle_runs BEGIN
      INSERT INTO live_puzzle_totals(day,challenge,total) VALUES(NEW.day,NEW.challenge,1)
      ON CONFLICT(day,challenge) DO UPDATE SET total=total+1;
    END`),
    db.prepare('INSERT OR IGNORE INTO live_puzzle_runs(run,day,challenge) VALUES(?,?,?)').bind(run,localDay(now),challenge)
  ]);
}

async function dailyTotals(db, day) {
  try {
    const {results}=await db.prepare('SELECT challenge,total FROM live_puzzle_totals WHERE day=?').bind(day).all();
    return Object.fromEntries(results.map(row=>[row.challenge,row.total]));
  } catch(error) {
    if(String(error.message).includes('no such table: live_puzzle_totals')) return {};
    console.error('Falha ao consultar conclusões',error.message);
    return null;
  }
}

export async function liveActivity(db, now=Date.now()) {
  const day = localDay(now);
  let views=0;
  try {
    const row = await db.prepare("SELECT COUNT(DISTINCT visitor) AS views FROM site_unique_visits WHERE page='/live/' AND day=?").bind(day).first();
    views=Number(row?.views || 0);
  } catch(error) { if(!String(error.message).includes('no such table: site_unique_visits')) throw error; }
  return {stock:await couponStock(db),views,day,completions:await dailyTotals(db,day)};
}
