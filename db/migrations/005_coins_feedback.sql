-- 005: coinlar tizimi va fikr-mulohaza (otziv).
-- Ega qarori (2026-12-08):
--  * Coin = buyurtma summasining 1,5% (1 coin = 1 so'm), faqat 'done' bo'lgan
--    buyurtmaga beriladi. Balans 20 000 dan oshsa buyurtmada ishlatiladi,
--    bekor qilinganda ishlatilgan coinlar qaytariladi.
--  * Har bajarilgan buyurtmada bot mijozdan 1-5 yulduzcha + izoh so'raydi
--    (har buyurtmaga bir marta). Admin panelda Fikrlar va Coinlar bo'limi.
-- Kod ham birinchi ishlatilishda shu o'zgarishlarni o'zi qo'llaydi
-- (api/_coins.js → ensureCoinsSchema), shuning uchun bu faylni qo'lda
-- ishga tushirish shart emas — lekin istasangiz:
--   psql "$DATABASE_URL" -f db/migrations/005_coins_feedback.sql

ALTER TABLE bot_users ADD COLUMN IF NOT EXISTS coins_balance int NOT NULL DEFAULT 0;
ALTER TABLE orders  ADD COLUMN IF NOT EXISTS coins_used int NOT NULL DEFAULT 0;
ALTER TABLE orders  ADD COLUMN IF NOT EXISTS coins_earned int NOT NULL DEFAULT 0;
ALTER TABLE orders  ADD COLUMN IF NOT EXISTS coins_earned_at timestamptz;

-- Coin harakatlari (hisob-kitob tarixi): earn/spend/refund/admin
CREATE TABLE IF NOT EXISTS coin_txs (
  id            BIGSERIAL PRIMARY KEY,
  tg_user_id    BIGINT NOT NULL,
  order_id      BIGINT,
  amount        int NOT NULL,          -- >0 yig'ilish, <0 yechish
  kind          text NOT NULL,         -- earn | spend | refund | admin
  balance_after int NOT NULL,
  note          text,
  created_at    timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS coin_txs_user_idx  ON coin_txs (tg_user_id, id DESC);
CREATE INDEX IF NOT EXISTS coin_txs_order_idx ON coin_txs (order_id);

-- Fikr-mulohaza: har buyurtmaga bir marta (order_id UNIQUE)
CREATE TABLE IF NOT EXISTS feedback (
  id         BIGSERIAL PRIMARY KEY,
  order_id   BIGINT UNIQUE NOT NULL,
  tg_user_id BIGINT NOT NULL,
  rating     int NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment    text,
  created_at timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS feedback_tg_idx ON feedback (tg_user_id);

-- Bot suhbat holati (izoh kutilmoqda va h.k.)
CREATE TABLE IF NOT EXISTS bot_states (
  tg_id      BIGINT PRIMARY KEY,
  state      text NOT NULL,
  data       jsonb,
  updated_at timestamptz DEFAULT now()
);
