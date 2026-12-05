-- 002: Millennium (Taxi-Master) yetkazib berish integratsiyasi
-- Holat webhookidan keladigan haydovchi, mashina, kordinata va summa
-- ma'lumotlari shu JSONB ustunda saqlanadi.
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_data JSONB;
