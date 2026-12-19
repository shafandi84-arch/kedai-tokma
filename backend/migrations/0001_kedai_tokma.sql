CREATE TABLE IF NOT EXISTS stock (
 item_id TEXT PRIMARY KEY NOT NULL,
 qty INTEGER NOT NULL CHECK(typeof(qty)='integer' AND qty BETWEEN 0 AND 9999)
);
CREATE TABLE IF NOT EXISTS orders (
 id TEXT PRIMARY KEY NOT NULL,
 date TEXT NOT NULL,
 time TEXT NOT NULL,
 items TEXT NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('confirmed','cancelled')),
 created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS tokma_orders_date_status ON orders(date,status,time);
-- Preserve bookings that already appeared on the public calendar.
INSERT OR IGNORE INTO orders VALUES
('00000000-0000-4000-8000-000000000022','2026-12-22','07:45','[{"id":"bihun","name":"Bihun Goreng Kanak-Kanak","qty":20}]','confirmed','2026-12-19T00:00:00.000Z'),
('00000000-0000-4000-8000-000000000024','2026-12-24','08:00','[{"id":"nasi-lemak","name":"Nasi Lemak","qty":20}]','confirmed','2026-12-19T00:00:00.000Z');
