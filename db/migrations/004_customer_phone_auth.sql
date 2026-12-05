-- 004: telefon orqali mijoz autentifikatsiyasi (Eskiz OTP).
-- Mijozlar jadvali: telefon = akkaunt kaliti, bir marta tasdiqlanadi.
CREATE TABLE IF NOT EXISTS customers (
  id           BIGSERIAL PRIMARY KEY,
  phone        TEXT UNIQUE NOT NULL,          -- 998XXXXXXXXX (faqat raqamlar)
  name         TEXT,
  tg_id        BIGINT,                        -- Telegram'dan kirgan bo'lsa bog'lanadi
  verified_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at   TIMESTAMPTZ DEFAULT now(),
  last_seen_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS customers_tg_id_idx ON customers (tg_id);

-- Bir martalik SMS kodlar: faqat hash saqlanadi, kodning o'zi yo'q.
CREATE TABLE IF NOT EXISTS otp_codes (
  phone        TEXT PRIMARY KEY,
  code_hash    TEXT NOT NULL,
  expires_at   TIMESTAMPTZ NOT NULL,
  attempts     INT DEFAULT 0,
  requested_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Buyurtmada mijoz havolasi (veb buyurtmalar uchun ham).
ALTER TABLE orders ADD COLUMN IF NOT EXISTS customer_id BIGINT;

-- Telegram foydalanuvchisi ham bir marta tasdiqlangan telefonni saqlaydi.
ALTER TABLE bot_users ADD COLUMN IF NOT EXISTS phone_verified_at TIMESTAMPTZ;
