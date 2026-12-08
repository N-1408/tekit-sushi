-- 006: taksi navbati. Millennium kuryeri to'lovdan
-- MILLENNIUM_DISPATCH_DELAY_MINUTES (default 7) daqiqa keyin chaqiriladi,
-- oshxona buyurtmani tayyorlayotganida kuryer yetib keladi.
-- Navbat bazada saqlanadi: server/index.js har 30 soniyada tekshiradi.
ALTER TABLE orders ADD COLUMN IF NOT EXISTS dispatch_at timestamptz;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS taxi_attempts int NOT NULL DEFAULT 0;
