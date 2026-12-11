ALTER TABLE orders ADD COLUMN customer_phone TEXT NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN tracking_token_hash TEXT NOT NULL DEFAULT '';
