const schema = `CREATE TABLE IF NOT EXISTS nagpro_daily_visitors (
  day TEXT NOT NULL,
  visitor TEXT NOT NULL,
  store_clicks INTEGER NOT NULL DEFAULT 0,
  contact_clicks INTEGER NOT NULL DEFAULT 0,
  faq_opens INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, visitor)
) WITHOUT ROWID`;

async function withNagproTable(db, operation) {
  try {
    return await operation();
  } catch (error) {
    const detail = String(error?.cause?.message || error?.message || '');
    if (!/no such table: (?:main\.)?nagpro_daily_visitors\b/i.test(detail)) throw error;
    await db.prepare(schema).run();
    return operation();
  }
}

const columns = {store: 'store_clicks', contact: 'contact_clicks', faq: 'faq_opens'};
const visitorPattern = /^[0-9a-f-]{36}$/;
const dayFormat = new Intl.DateTimeFormat('sv-SE', {timeZone: 'America/Fortaleza'});

export function nagproDay(date = new Date()) {
  return dayFormat.format(date);
}

export async function nagproReport(db, days) {
  const start = nagproDay(new Date(Date.now() - (days - 1) * 86400000));
  const results = await withNagproTable(db, () => db.batch([
    db.prepare(`SELECT COUNT(DISTINCT visitor) AS visitors,
      COALESCE(SUM(store_clicks), 0) AS store, COALESCE(SUM(contact_clicks), 0) AS contact,
      COALESCE(SUM(faq_opens), 0) AS faq
      FROM nagpro_daily_visitors WHERE day >= ?`).bind(start),
    db.prepare(`SELECT day, COUNT(*) AS visitors, SUM(store_clicks) AS store,
      SUM(contact_clicks) AS contact, SUM(faq_opens) AS faq
      FROM nagpro_daily_visitors WHERE day >= ? GROUP BY day ORDER BY day DESC`).bind(start)
  ]));
  return {totals: results[0].results[0], daily: results[1].results};
}

export async function recordNagproEvent(request, db) {
  const headers = {'Cache-Control': 'no-store'};
  const url = new URL(request.url);
  if (request.headers.get('Origin') !== url.origin) return new Response(null, {status: 403, headers});
  if (!db) return new Response(null, {status: 503, headers});
  const event = await request.text();
  if (event !== 'visit' && !Object.hasOwn(columns, event)) return new Response(null, {status: 400, headers});

  const cookie = request.headers.get('Cookie')?.match(/(?:^|;\s*)nagpro_visitor=([^;]+)/)?.[1];
  if (!visitorPattern.test(cookie || '') && event !== 'visit') return new Response(null, {status: 204, headers});
  const visitor = visitorPattern.test(cookie || '') ? cookie : crypto.randomUUID();
  if (visitor !== cookie) {
    const secure = url.protocol === 'https:' ? '; Secure' : '';
    headers['Set-Cookie'] = `nagpro_visitor=${visitor}; Path=/api/nagpro-performance; Max-Age=7776000; HttpOnly; SameSite=Strict${secure}`;
  }

  const [day, column] = [nagproDay(), columns[event]];
  if (column) {
    await withNagproTable(db, () => db.prepare(`INSERT INTO nagpro_daily_visitors (day, visitor, ${column}) VALUES (?, ?, 1)
      ON CONFLICT(day, visitor) DO UPDATE SET ${column} = ${column} + 1`).bind(day, visitor).run());
  } else {
    await withNagproTable(db, () => db.prepare('INSERT OR IGNORE INTO nagpro_daily_visitors (day, visitor) VALUES (?, ?)').bind(day, visitor).run());
  }
  return new Response(null, {status: 204, headers});
}
