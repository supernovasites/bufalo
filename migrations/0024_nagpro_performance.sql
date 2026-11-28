CREATE TABLE IF NOT EXISTS nagpro_daily_visitors (
  day TEXT NOT NULL,
  visitor TEXT NOT NULL,
  store_clicks INTEGER NOT NULL DEFAULT 0,
  contact_clicks INTEGER NOT NULL DEFAULT 0,
  faq_opens INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, visitor)
) WITHOUT ROWID;
