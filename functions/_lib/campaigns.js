export const campaigns = [
  {slug:'cirio',name:'Círio',path:'/campanhas/cirio/'},
  {slug:'acaibowl',name:'Reserva Açaí Bowl',path:'/reserva/acaibowl/'},
  {slug:'boasfestas26',name:'Boas Festas 26',path:'/campanhas/boasfestas26/'},
  {slug:'black26',name:'Black26',path:'/campanhas/black26/'},
  {slug:'manadaone',name:'Manada One',path:'/manadaone/'},
  {"slug":"chopeira","name":"Chopeira","path":"/produtos/chopeira/"},
  {"slug":"cooler","name":"Cooler NagPRO","path":"/produtos/cooler/","aliases":["/cooler","/nagpro","/produtos/nagpro"]},
  {"slug":"copos","name":"Copos","path":"/produtos/copos/"},
  {"slug":"garrafas","name":"Garrafas","path":"/produtos/garrafas/"},
  {"slug":"mundocarabinho","name":"Mundo Carabinho","path":"/produtos/mundocarabinho/","aliases":["/mundocarabinho"]},
  {"slug":"ontap","name":"On Tap","path":"/chegou/ontap/"},
  {"slug":"colecoes26","name":"Coleções 26","path":"/campanhas/boasfestas26/colecoes26/"},
  {"slug":"duonatal","name":"Duo Natal","path":"/campanhas/boasfestas26/duonatal/","aliases":["/chamadas/boasfestas26/duonatal"]},
  {"slug":"tulipaconfraria26","name":"Tulipa Confraria 26","path":"/campanhas/boasfestas26/tulipaconfraria26/"}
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

// Match registered landing pages and their aliases, including child pages.
export function campaignsForPath(pathname){
 const path=pathname.replace(/\/$/,'');
 if(/\.[a-z0-9]+$/i.test(path)&&! /\.html$/i.test(path))return [];
 return campaigns.filter(c=>c.slug!=='manadaone'&&[c.path,...(c.aliases||[]),...(c.slug==='black26'||c.slug==='boasfestas26'?['/'+c.slug,'/campanhas/'+c.slug+'.html']:[])].some(prefix=>{
 const base=prefix.replace(/\/$/,'');return path===base||path.startsWith(base+'/')||path===base+'.html';
 }));
}
