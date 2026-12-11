CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  request_id TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL,
  day TEXT NOT NULL,
  origin TEXT NOT NULL CHECK(origin IN ('online','local')),
  mode TEXT NOT NULL CHECK(mode IN ('delivery','table','counter','pickup')),
  customer TEXT NOT NULL,
  customer_phone TEXT NOT NULL DEFAULT '',
  waiter_name TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  table_number TEXT NOT NULL DEFAULT '',
  items_json TEXT NOT NULL,
  fee INTEGER NOT NULL DEFAULT 0,
  payment TEXT NOT NULL CHECK(payment IN ('pending','pix','card','cash')),
  notes TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL CHECK(status IN ('new','preparing','delivery','ready','completed','cancelled')),
  paid INTEGER NOT NULL DEFAULT 0,
  unpriced INTEGER NOT NULL DEFAULT 0,
  cancelled_archived INTEGER NOT NULL DEFAULT 0,
  version INTEGER NOT NULL DEFAULT 1,
  tracking_token_hash TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS orders_day_created ON orders(day,created_at DESC);
CREATE TABLE IF NOT EXISTS admin_account (
  id INTEGER PRIMARY KEY CHECK(id=1),
  email TEXT NOT NULL,
  pin_salt TEXT NOT NULL,
  pin_hash TEXT NOT NULL,
  must_change INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS admin_sessions (
  token_hash TEXT PRIMARY KEY,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_expiry ON admin_sessions(expires_at);
CREATE TABLE IF NOT EXISTS rate_limits (
  bucket TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS rate_expiry ON rate_limits(expires_at);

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

CREATE TABLE IF NOT EXISTS waiter_accounts (id TEXT PRIMARY KEY,name TEXT NOT NULL,name_key TEXT NOT NULL UNIQUE,password_salt TEXT NOT NULL,password_hash TEXT NOT NULL,created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS waiter_sessions (token_hash TEXT PRIMARY KEY,waiter_id TEXT NOT NULL REFERENCES waiter_accounts(id) ON DELETE CASCADE,expires_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS waiter_sessions_expiry ON waiter_sessions(expires_at);
CREATE TABLE IF NOT EXISTS store_control(id INTEGER PRIMARY KEY CHECK(id=1),is_open INTEGER NOT NULL,reason TEXT NOT NULL,updated_at TEXT NOT NULL);
