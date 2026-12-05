// Menyu rasmlarini avtomatik kichraytirish (thumbnail) infratuzilmasi.
// Sinxron faqat rasm manzilini xesh kalit bilan ro'yxatga oladi (tez, yuklab
// olmasdan). Rasmni yuklab olish va 640px webp qilib kichraytirish birinchi
// ko'rishda /api/img tomonidan bajariladi va bazada keshlanadi. iiko rasmni
// yangilasa yangi URL keladi -> yangi xesh -> eski kesh o'zi chetlab o'tiladi.
import crypto from 'crypto';

let ensured;
async function ensureSchema(pool) {
  if (!ensured) {
    ensured = pool.query(`CREATE TABLE IF NOT EXISTS menu_img_src (
      id text PRIMARY KEY, url text NOT NULL, created_at timestamptz DEFAULT now())`)
      .then(() => true).catch(() => false);
  }
  return ensured;
}

// URL barqaror qisqa kalit: manzil o'zgarmasa kalit ham o'zgarmaydi.
export function thumbIdFor(url) {
  return 't_' + crypto.createHash('sha1').update(url).digest('hex').slice(0, 20);
}

// syncMenu oxirida chaqiriladi. Idempotent: ayni URL uchun bir marta yozadi.
export async function registerThumbs(pool) {
  try {
    if (!(await ensureSchema(pool))) return 0;
    const { rows } = await pool.query(`SELECT id, img FROM menu_items WHERE img LIKE 'http%'`);
    for (const row of rows) {
      const tid = thumbIdFor(row.img);
      await pool.query(`INSERT INTO menu_img_src (id, url) VALUES ($1, $2) ON CONFLICT (id) DO NOTHING`, [tid, row.img]);
      await pool.query(`UPDATE menu_items SET img = $2 WHERE id = $1 AND img = $3`, [row.id, `/api/img?id=${tid}`, row.img]);
    }
    return rows.length;
  } catch (e) {
    console.error('registerThumbs error', e && e.message);
    return 0;
  }
}
