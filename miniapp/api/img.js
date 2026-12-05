import { getPool } from './_db.js';
import { cors } from './_verify.js';
import sharp from 'sharp';

// Ikkilamchi jadval: menyu rasmlarining original manzillari (t_ kalitlari).
let ensuredSrc;
async function ensureSrcSchema() {
  if (!ensuredSrc) {
    ensuredSrc = getPool().query(`CREATE TABLE IF NOT EXISTS menu_img_src (
      id text PRIMARY KEY, url text NOT NULL, created_at timestamptz DEFAULT now())`)
      .then(() => true).catch(() => false);
  }
  return ensuredSrc;
}

let ensured;
async function ensureSchema() {
  if (!ensured) {
    ensured = getPool().query(`CREATE TABLE IF NOT EXISTS menu_imgs (
      id text PRIMARY KEY, mime text NOT NULL, data bytea NOT NULL, created_at timestamptz DEFAULT now())`)
      .then(() => true).catch(() => false);
  }
  return ensured;
}

function serve(res, row) {
  res.setHeader('Content-Type', row.mime || 'image/jpeg');
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  return res.status(200).send(Buffer.from(row.data));
}

export default async function handler(req, res) {
  cors(res, 'GET, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();
  const id = String(req.query.id || '').slice(0, 60);
  const isUp = /^up_[a-z0-9-]+$/i.test(id);
  const isThumb = /^t_[a-f0-9]{20}$/.test(id);
  if (!isUp && !isThumb) return res.status(400).json({ ok: false });
  try {
    if (isUp) {
      if (!(await ensureSchema())) return res.status(500).json({ ok: false });
      const r = await getPool().query('SELECT mime, data FROM menu_imgs WHERE id=$1', [id]);
      if (!r.rowCount) return res.status(404).json({ ok: false });
      return serve(res, r.rows[0]);
    }
    // t_: menyu sinxronida ro'yxatga olingan iiko rasmi.
    if (!(await ensureSchema()) || !(await ensureSrcSchema())) return res.status(500).json({ ok: false });
    const pool = getPool();
    const s = await pool.query('SELECT url FROM menu_img_src WHERE id=$1', [id]);
    if (!s.rowCount) return res.status(404).json({ ok: false });
    const url = s.rows[0].url;
    const c = await pool.query('SELECT mime, data FROM menu_imgs WHERE id=$1', [id]);
    if (c.rowCount) return serve(res, c.rows[0]);
    // Birinchi ko'rish: originalni bir marta yuklab, 640px webp qilib keshlaymiz.
    try {
      const ac = new AbortController();
      const timer = setTimeout(() => ac.abort(), 12000);
      let up;
      try {
        up = await fetch(url, { signal: ac.signal, headers: { 'User-Agent': 'Mozilla/5.0' } });
      } finally {
        clearTimeout(timer);
      }
      if (!up.ok) throw new Error('upstream ' + up.status);
      const buf = Buffer.from(await up.arrayBuffer());
      const webp = await sharp(buf).rotate()
        .resize({ width: 640, height: 640, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 80 })
        .toBuffer();
      await pool.query(
        `INSERT INTO menu_imgs (id, mime, data) VALUES ($1, $2, $3)
         ON CONFLICT (id) DO UPDATE SET mime = EXCLUDED.mime, data = EXCLUDED.data, created_at = now()`,
        [id, 'image/webp', webp]);
      return serve(res, { mime: 'image/webp', data: webp });
    } catch (e) {
      console.error('thumb gen error', e && e.message);
      // Kichraytirish imkonsiz bo'lsa originalga yo'naltiramiz: rasm baribir ko'rinadi.
      return res.redirect(302, url);
    }
  } catch (e) {
    console.error('img error', e && e.message);
    return res.status(500).json({ ok: false, error: 'Server xatosi' });
  }
}
