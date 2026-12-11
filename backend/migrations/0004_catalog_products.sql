CREATE TABLE IF NOT EXISTS catalog_products (
  id TEXT PRIMARY KEY,
  product_json TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0, 1)),
  custom INTEGER NOT NULL DEFAULT 0 CHECK(custom IN (0, 1)),
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS catalog_products_active ON catalog_products(active, custom);
