CREATE TABLE IF NOT EXISTS finance_account (
  id INTEGER PRIMARY KEY CHECK(id=1),
  pin_salt TEXT NOT NULL,
  pin_hash TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS finance_sessions (
  token_hash TEXT PRIMARY KEY,
  admin_token_hash TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS finance_sessions_expiry ON finance_sessions(expires_at);
