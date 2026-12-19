CREATE TABLE IF NOT EXISTS pending_requests (
 id TEXT PRIMARY KEY NOT NULL,
 date TEXT NOT NULL, time TEXT NOT NULL, items TEXT NOT NULL,
 customer TEXT NOT NULL, created_at TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected'))
);
CREATE INDEX IF NOT EXISTS tokma_pending_status ON pending_requests(status,created_at);
