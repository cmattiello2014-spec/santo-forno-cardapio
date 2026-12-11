-- One-time compatibility for the existing Santo Forno production orders table.
-- Existing waiter_accounts, waiter_sessions and store_control tables are retained.
ALTER TABLE orders ADD COLUMN waiter_name TEXT NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN customer_phone TEXT NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN tracking_token_hash TEXT NOT NULL DEFAULT '';
