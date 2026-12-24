CREATE TABLE IF NOT EXISTS cooler_waitlist (
  id TEXT PRIMARY KEY,
  model TEXT NOT NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  created_at TEXT NOT NULL,
  consent INTEGER NOT NULL CHECK(consent=1),
  attendance_result TEXT NOT NULL DEFAULT '',
  responded_at TEXT,
  staff_name TEXT
);
CREATE INDEX IF NOT EXISTS cooler_waitlist_model_date ON cooler_waitlist(model,created_at);
