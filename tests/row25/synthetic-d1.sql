-- Synthetic local D1 fixture for candidates/stats-inactive tests. Test-only. No real data.
-- The live worker creates stats_daily, stat_rl and sessions lazily. items, deploy_gen and sessions are created here so the admin routes work locally.
-- Columns were inferred from the worker's queries; they are enough for these tests, not a copy of the production schema.
CREATE TABLE IF NOT EXISTS items (id TEXT PRIMARY KEY, type TEXT, title TEXT, status TEXT, rev INTEGER DEFAULT 1, updated_at TEXT, created_at TEXT, publish_at TEXT, publish_tz TEXT, payload TEXT);
CREATE TABLE IF NOT EXISTS sessions (sid TEXT PRIMARY KEY, sub TEXT NOT NULL, exp INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS deploy_gen (id INTEGER PRIMARY KEY CHECK(id=1), v INTEGER NOT NULL);
INSERT OR IGNORE INTO deploy_gen (id, v) VALUES (1, 1);
INSERT OR REPLACE INTO items (id,type,title,status,payload,created_at,updated_at) VALUES
 ('zz-pub','lesson','ZZ synthetic published','published','{}','2026-01-01','2026-01-01'),
 ('zz-draft','lesson','ZZ synthetic draft','draft','{}','2026-01-01','2026-01-01'),
 ('zz-quiz','quiz','q','published','{}','2026-01-01','2026-01-01'),
 ('zz-les','lesson','l','published','{}','2026-01-01','2026-01-01'),
 ('zz-vid','video','v','published','{}','2026-01-01','2026-01-01'),
 ('zz-chal','challenge','c','published','{}','2026-01-01','2026-01-01'),
 ('zz-bk1','book','b','published','{}','2026-01-01','2026-01-01'),
 ('zz-bk2','book','b','published','{}','2026-01-01','2026-01-01');
CREATE TABLE IF NOT EXISTS audit (id INTEGER PRIMARY KEY AUTOINCREMENT, item_id TEXT, action TEXT, actor TEXT, at TEXT);
