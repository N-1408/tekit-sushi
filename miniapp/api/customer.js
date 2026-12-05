// Mijoz autentifikatsiyasi: telefon + Eskiz SMS OTP.
//   GET  /api/customer?type=me          → cookie bo'yicha mijoz
//   POST /api/customer?type=otp-request → kod yuborish {phone}
//   POST /api/customer?type=otp-verify  → kodni tekshirish {phone, code, name?}
//   POST /api/customer?type=logout      → cookie o'chirish
// Telefon bir marta tasdiqlanadi: cookie 180 kun, keyin faqat yangi kod.
// SMS_PROVIDER=mock rejimida kod javobda qaytadi (dev_code) — test uchun.
import { getPool } from './_db.js';
import { cors, rateLimit, failGuard, recordFail, tgUserFrom } from './_verify.js';
import { sendSms } from './_sms.js';
import {
  normPhone, custEnabled, makeCustToken, readCust, custCookieHeader, custClearHeader,
  otpHash, genOtp, ensureCustomerTables,
} from './_customer.js';

const CODE_TTL = 3 * 60;        // kod 3 daqiqa yashaydi
const RESEND_COOLDOWN = 60;     // qayta yuborish oralig'i, sekund
const MAX_VERIFY_ATTEMPTS = 5;  // bitta kodga urinishlar
const OTP_TEXT = (code) => `Tekit Sushi: tasdiqlash kodingiz ${code}. Hech kimga bermang.`;

function ipOf(req) {
  return String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim();
}

export default async (req, res) => {
  cors(res, 'GET, POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();
  const type = String(req.query?.type || 'me');

  if (type === 'me') {
    const c = readCust(req);
    if (!c) return res.status(200).json({ ok: true, customer: null });
    const p = getPool();
    let name = null;
    if (p) {
      try {
        const r = await p.query('SELECT name FROM customers WHERE phone = $1', [c.phone]);
        name = r.rows[0]?.name || null;
        await p.query('UPDATE customers SET last_seen_at = now() WHERE phone = $1', [c.phone]);
      } catch (e) { console.error('cust me', e?.message); }
    }
    return res.status(200).json({ ok: true, customer: { phone: c.phone, name } });
  }

  if (type === 'logout') {
    res.setHeader('Set-Cookie', custClearHeader());
    return res.status(200).json({ ok: true });
  }

  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'method' });
  if (!custEnabled()) return res.status(503).json({ ok: false, error: 'session_secret_missing' });
  const okTables = await ensureCustomerTables();
  if (!okTables) return res.status(503).json({ ok: false, error: 'db_unavailable' });

  const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const phone = normPhone(b.phone);

  if (type === 'otp-request') {
    if (!phone) return res.status(400).json({ ok: false, error: 'bad_phone' });
    // Spimga qarshi: har bir yo'nalish o'z chegarasi bilan
    if (!(await rateLimit(req, `otp-req:${phone}`, 5, 3600e3))) return res.status(429).json({ ok: false, error: 'too_many', retry: 3600 });
    if (!(await rateLimit(req, `otp-req-ip:${ipOf(req)}`, 10, 3600e3))) return res.status(429).json({ ok: false, error: 'too_many', retry: 3600 });
    const p = getPool();
    try {
      const prev = await p.query('SELECT requested_at FROM otp_codes WHERE phone = $1', [phone]);
      const last = prev.rows[0]?.requested_at ? new Date(prev.rows[0].requested_at).getTime() : 0;
      const wait = Math.ceil((last + RESEND_COOLDOWN * 1000 - Date.now()) / 1000);
      if (wait > 0) return res.status(200).json({ ok: true, wait }); // kod allaqachon jo'natilgan
      const code = genOtp();
      const sent = await sendSms(phone, OTP_TEXT(code));
      if (!sent?.sent) return res.status(502).json({ ok: false, error: 'sms_failed', reason: sent?.reason || null });
      await p.query(
        `INSERT INTO otp_codes (phone, code_hash, expires_at, attempts, requested_at)
         VALUES ($1,$2, now() + make_interval(secs => $3), 0, now())
         ON CONFLICT (phone) DO UPDATE SET code_hash = EXCLUDED.code_hash,
           expires_at = EXCLUDED.expires_at, attempts = 0, requested_at = now()`,
        [phone, otpHash(code, phone), CODE_TTL]
      );
      const out = { ok: true, wait: RESEND_COOLDOWN };
      if (String(process.env.SMS_PROVIDER || 'mock').toLowerCase() === 'mock') out.dev_code = code;
      return res.status(200).json(out);
    } catch (e) {
      console.error('otp-request', e?.message);
      return res.status(500).json({ ok: false, error: 'server' });
    }
  }

  if (type === 'otp-verify') {
    if (!phone) return res.status(400).json({ ok: false, error: 'bad_phone' });
    if (await failGuard(req, `otp-fail:${phone}`, 10, 15 * 60e3)) return res.status(429).json({ ok: false, error: 'too_many_fail' });
    const code = String(b.code || '').replace(/\D/g, '');
    if (code.length !== 6) return res.status(400).json({ ok: false, error: 'bad_code' });
    const p = getPool();
    try {
      const r = await p.query('SELECT code_hash, expires_at, attempts FROM otp_codes WHERE phone = $1', [phone]);
      const row = r.rows[0];
      if (!row) return res.status(400).json({ ok: false, error: 'no_code' });
      if (Number(row.attempts) >= MAX_VERIFY_ATTEMPTS) {
        await p.query('DELETE FROM otp_codes WHERE phone = $1', [phone]);
        return res.status(400).json({ ok: false, error: 'no_code' });
      }
      const expired = new Date(row.expires_at).getTime() < Date.now();
      if (!expired && row.code_hash === otpHash(code, phone)) {
        await p.query('DELETE FROM otp_codes WHERE phone = $1', [phone]);
        // Mijozni yaratish/topish; Telegram initData bo'lsa tg_id bog'lanadi
        const u = tgUserFrom(req);
        const name = String(b.name || '').trim().slice(0, 80) || null;
        const up = await p.query(
          `INSERT INTO customers (phone, name, tg_id) VALUES ($1,$2,$3)
           ON CONFLICT (phone) DO UPDATE SET
             name = COALESCE(NULLIF(EXCLUDED.name, ''), customers.name),
             tg_id = COALESCE(EXCLUDED.tg_id, customers.tg_id),
             verified_at = now(), last_seen_at = now()
           RETURNING id, phone, name`,
          [phone, name, u?.id ?? null]
        );
        if (u?.id) {
          await p.query(
            `UPDATE bot_users SET phone = $2, phone_verified_at = now() WHERE tg_id = $1`,
            [u.id, phone]
          ).catch(e => console.error('bot_users phone', e?.message));
        }
        res.setHeader('Set-Cookie', custCookieHeader(makeCustToken(phone)));
        return res.status(200).json({ ok: true, customer: { phone: up.rows[0]?.phone || phone, name: up.rows[0]?.name || name } });
      }
      // xato kod: urinishlar sanaladi
      await p.query('UPDATE otp_codes SET attempts = attempts + 1 WHERE phone = $1', [phone]);
      await recordFail(req, `otp-fail:${phone}`);
      return res.status(400).json({ ok: false, error: expired ? 'expired' : 'wrong_code' });
    } catch (e) {
      console.error('otp-verify', e?.message);
      return res.status(500).json({ ok: false, error: 'server' });
    }
  }

  return res.status(400).json({ ok: false, error: 'type' });
};
