import {validateSurvey} from './chopeira-survey.js';
export const coolerModels = {
  nagpro4:'NagPRO 4 · 18,9 L',
  nagpro6:'NagPRO 6 · 42 L',
  nagpro8:'Super NagPRO 8 · 71,5 L'
};
export async function ensureCoolerWaitlist(db) {
  await db.prepare(`CREATE TABLE IF NOT EXISTS cooler_waitlist (
    id TEXT PRIMARY KEY, model TEXT NOT NULL, name TEXT NOT NULL, phone TEXT NOT NULL,
    created_at TEXT NOT NULL, consent INTEGER NOT NULL CHECK(consent=1),
    attendance_result TEXT NOT NULL DEFAULT '', responded_at TEXT, staff_name TEXT
  )`).run();
  await db.prepare('CREATE INDEX IF NOT EXISTS cooler_waitlist_model_date ON cooler_waitlist(model,created_at)').run();
}
export function validateCoolerWaitlist(payload) {
  if(!payload || !Object.hasOwn(coolerModels,payload.model))return null;
  const data=validateSurvey({...payload,reasons:['proximo-lote'],other:''});
  return data?{id:data.id,name:data.name,phone:data.phone,model:payload.model}:null;
}
export async function saveCoolerSignup(db,data) {
  await ensureCoolerWaitlist(db);
  await db.prepare('INSERT OR IGNORE INTO cooler_waitlist (id,model,name,phone,created_at,consent) VALUES (?,?,?,?,?,1)')
    .bind(data.id,data.model,data.name,data.phone,new Date().toISOString()).run();
}
export async function coolerContacts(db,offset,status) {
  await ensureCoolerWaitlist(db);
  const counts=await db.prepare('SELECT COUNT(*) AS total,COUNT(CASE WHEN responded_at IS NULL THEN 1 END) AS pending FROM cooler_waitlist').first();
  const where=status==='pending'?' WHERE responded_at IS NULL':status==='responded'?' WHERE responded_at IS NOT NULL':'';
  const total=await db.prepare('SELECT COUNT(*) AS total FROM cooler_waitlist'+where).first();
  const rows=await db.prepare('SELECT * FROM cooler_waitlist'+where+' ORDER BY created_at DESC,id DESC LIMIT ? OFFSET ?').bind(50,offset).all();
  const contacts=(rows.results||[]).map(row=>({...row,product:row.model,product_name:coolerModels[row.model]||row.model,reasons:['proximo-lote'],other:''}));
  return {id:'caixas-termicas',name:'Caixas térmicas',contacts,total:Number(total.total),counts:{total:Number(counts.total),pending:Number(counts.pending)},offset,limit:50};
}
export async function saveCoolerAttendance(db,payload,user) {
  if(!payload||typeof payload.id!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(payload.id)||typeof payload.result!=='string')return {status:400,error:'Atendimento inválido.'};
  const result=payload.result.trim();
  if(!result||result.length>1000||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(result))return {status:400,error:'Escreva o resultado do atendimento (até 1.000 caracteres).'};
  await ensureCoolerWaitlist(db);
  const responded_at=new Date().toISOString(),staff_name=user.name;
  const update=await db.prepare('UPDATE cooler_waitlist SET attendance_result=?,responded_at=?,staff_name=? WHERE id=?').bind(result,responded_at,staff_name,payload.id).run();
  if(!update.meta?.changes)return {status:404,error:'Contato não encontrado.'};
  return {ok:true,attendance_result:result,responded_at,staff_name};
}
