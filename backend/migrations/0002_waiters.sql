ALTER TABLE orders ADD COLUMN waiter_name TEXT NOT NULL DEFAULT '';
CREATE TABLE IF NOT EXISTS waiters (id TEXT PRIMARY KEY, name TEXT NOT NULL, normalized_name TEXT NOT NULL UNIQUE, pin_salt TEXT NOT NULL, pin_hash TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS waiter_sessions (token_hash TEXT PRIMARY KEY, waiter_id TEXT NOT NULL REFERENCES waiters(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS waiter_sessions_expiry ON waiter_sessions(expires_at);
