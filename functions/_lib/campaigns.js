export const campaigns = [
  {slug:'cirio',name:'Círio',path:'/campanhas/cirio/'},
  {slug:'acaibowl',name:'Reserva Açaí Bowl',path:'/reserva/acaibowl/'},
  {slug:'boasfestas26',name:'Boas Festas 26',path:'/campanhas/boasfestas26/'},
  {slug:'black26',name:'Black26',path:'/campanhas/black26/'},
  {slug:'manadaone',name:'Manada One',path:'/manadaone/'}
];
export const campaignSchema = 'CREATE TABLE IF NOT EXISTS campaign_settings (slug TEXT PRIMARY KEY, enabled INTEGER NOT NULL CHECK(enabled IN (0,1)))';
export async function campaignEnabled(db, slug) {
  if (!db) return true;
  try {
    if(slug==='manadaone'){
      const row=await db.prepare('SELECT enabled FROM manadaone_settings WHERE id=1').first();
      return row?!!row.enabled:true;
    }
    const row = await db.prepare('SELECT enabled FROM campaign_settings WHERE slug = ?').bind(slug).first();
    return row ? !!row.enabled : true;
  } catch (error) {
    if (/no such table: (?:campaign_settings|manadaone_settings)/.test(String(error.message))) return true;
    throw error;
  }
}
