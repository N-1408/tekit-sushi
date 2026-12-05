-- 003: Multicard onlayn to'lov — invoys uuid va to'lov havolasi
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_external_id text;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_url text;
