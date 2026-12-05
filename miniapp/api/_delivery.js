import crypto from 'crypto';
import { getPool } from './_db.js';
import { safeEqual } from './_verify.js';

// Yetkazib berish adapter qatlami: DELIVERY_PROVIDER = own | millennium | noor
//
// Millennium (Taxi-Master, TM API) shartnomasi (2026-12-05):
//   MILLENNIUM_API_URL       — TMServer manzili, masalan https://host:port/TM
//   MILLENNIUM_TOKEN         — TM "Открытое API (CommonAPI)" maxfiy kaliti (api_key)
//   DELIVERY_WEBHOOK_SECRET  — Millennium status webhookining Authorization qiymati
//
// Shartnomadagi oqim:
//   1) hisob-kitob: TM API "Расчет суммы заказа 2"          -> quoteDelivery
//   2) buyurtma yaratish: TM API "Создание нового заказа 2" -> createDelivery
//   3) Millennium holatni /api/webhook/delivery ga yuboradi: kuryer qabul qildi,
//      manzilda, mashinada (yetkazilmoqda), mijozga topshirildi, bajarildi —
//      haydovchi, mashina, kordinatalar va summa bilan.
// So'rov maydonlarining aniq nomlari Millennium namuna so'rovlari kelganda
// shu faylning bitta joyida (tmCall chaqiruvlari) tekshiriladi.

const TM_TIMEOUT = 8000;

// TM CommonAPI protokoli (help.taximaster.ru TM_API):
//   URL: <MILLENNIUM_API_URL>/common_api/1.0/<method>
//   Har bir so'rovda Signature header: MD5(paramlar qatori + maxfiy kalit).
//   Paramlar application/x-www-form-urlencoded (yoki GET uchun URI query).
//   TM har doim HTTP 200 qaytaradi; natija { code, descr, data }.
//   Ixtiyoriy X-User-Id header (CommonAPI foydalanuvchi): MILLENNIUM_USER_ID.
// MILLENNIUM_TOKEN = TM "Открытое API" maxfiy kaliti (Signature uchun),
// api_key maydoni sifatida emas.
async function tmCall(method, params = {}, httpMethod = 'POST') {
  const base = (process.env.MILLENNIUM_API_URL || '').replace(/\/+$/, '');
  const key = process.env.MILLENNIUM_TOKEN || '';
  if (!base || !key) return { ok: false, unconfigured: true };
  const paramString = new URLSearchParams(params).toString();
  const url = httpMethod === 'GET'
    ? `${base}/common_api/1.0/${method}?${paramString}`
    : `${base}/common_api/1.0/${method}`;
  const headers = {
    Signature: crypto.createHash('md5').update(`${paramString}${key}`).digest('hex'),
  };
  const uid = (process.env.MILLENNIUM_USER_ID || '').trim();
  if (uid) headers['X-User-Id'] = uid;
  if (httpMethod !== 'GET') headers['Content-Type'] = 'application/x-www-form-urlencoded';
  try {
    const r = await fetch(url, {
      method: httpMethod,
      headers,
      body: httpMethod === 'GET' ? undefined : paramString,
      signal: AbortSignal.timeout(TM_TIMEOUT),
    });
    const j = await r.json().catch(() => ({}));
    return { ok: r.ok && Number(j.code ?? -1) === 0, body: j };
  } catch (e) {
    console.error('tm api', e?.message);
    return { ok: false, body: {} };
  }
}

// Filial pickup manzillari (koordinata hozircha manzil matni o'rniga;
// egadan ko'cha manzillari tasdiqlangach almashtiriladi)
const BRANCH_PICKUP = {
  sampi: 'Tekit Sushi, Sampi filiali (41.355357, 69.334227)',
  mirobod: "Tekit Sushi, Mirobod filiali — Parkwood (41.28666, 69.27274)",
};

async function orderBranchId(orderId) {
  try {
    const q = await getPool().query('SELECT branch FROM orders WHERE id=$1', [String(orderId)]);
    const bid = String(q.rows[0]?.branch || '').trim().toLowerCase();
    return bid === 'nukus' ? 'mirobod' : bid; // eski buyurtmalar uchun moslash
  } catch { return ''; }
}

// TM javobidan ularning buyurtma ID si
function tmOrderId(j) {
  const d = j?.data || j || {};
  return d.id ?? d.order_id ?? d.orderId ?? null;
}

export async function createDelivery(order) {
  const provider = (process.env.DELIVERY_PROVIDER || 'own').trim().toLowerCase();
  if (provider === 'own' || !provider) {
    // o'z kuryer: admin panelda status qo'l bilan ko'chadi
    return { provider: 'own', status: 'manual' };
  }
  const APP_ORIGIN = process.env.APP_ORIGIN || '';
  try {
    if (provider === 'millennium') {
      // TM API "Создание нового заказа 2"
      const bid = await orderBranchId(order.id);
      const payload = {
        external_id: String(order.id),                 // holat webhookida shu orqali ham topiladi
        phone: String(order.phone || '').replace(/[^\d+]/g, ''),
        client_name: order.name || '',
        source: BRANCH_PICKUP[bid] || BRANCH_PICKUP.sampi,  // kuryer olib ketadigan joy (restoran)
        dest: order.address || '',                          // mijoz manzili
        comment: [order.note, order.addr_note, order.status_note].filter(Boolean).join('; ').slice(0, 500),
      };
      const r = await tmCall('create_order', payload);
      if (r.unconfigured) return { provider, status: 'unconfigured' };
      if (!r.ok) return { provider, status: 'error', raw: r.body };
      const oid = tmOrderId(r.body);
      return { provider, status: 'dispatched', external_id: oid != null ? String(oid) : null, raw: r.body };
    }
    if (provider === 'noor') {
      if (!process.env.NOOR_API_URL || !process.env.NOOR_TOKEN)
        return { provider, status: 'unconfigured' };
      const payload = {
        external_id: String(order.id),
        address: order.address || '',
        phone: order.phone || '',
        name: order.name || '',
        note: [order.note, order.addr_note].filter(Boolean).join('; ') || '',
        comment: order.status_note || '',
        amount: order.total,
        callback_url: `${APP_ORIGIN}/api/webhook/delivery`,
      };
      const r = await fetch(process.env.NOOR_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.NOOR_TOKEN}` },
        body: JSON.stringify(payload),
      });
      const j = await r.json().catch(() => ({}));
      return { provider, status: r.ok ? 'dispatched' : 'error', external_id: j.id || null, raw: j };
    }
  } catch (e) {
    console.error(`delivery ${provider}`, e?.message);
    return { provider, status: 'error' };
  }
  return { provider: 'own', status: 'manual' };
}

// Mijozga eng yaqin filial (kordinata bo'yicha); kordinata yo'q bo'lsa sampi
function nearestBranchId(lat, lon) {
  const coords = { sampi: [41.355357, 69.334227], mirobod: [41.28666, 69.27274] };
  if (!Number.isFinite(Number(lat)) || !Number.isFinite(Number(lon))) return 'sampi';
  let best = 'sampi', bd = Infinity;
  for (const [id, [la, lo]] of Object.entries(coords)) {
    const d = (la - Number(lat)) ** 2 + (lo - Number(lon)) ** 2;
    if (d < bd) { bd = d; best = id; }
  }
  return best;
}

export function checkDeliveryWebhookSecret(secret) {
  const expected = process.env.DELIVERY_WEBHOOK_SECRET;
  return !!expected && safeEqual(secret, expected);
}

// Yetkazib berish narxi.
// Millennium: TM API "Расчет суммы заказа 2" (manzil + telefon).
// Narx chiqmasa null qaytadi: narx noma'lum (UI "tasdiqlanganda hisoblanadi").
export async function quoteDelivery(payload) {
  const provider = (process.env.DELIVERY_PROVIDER || 'own').trim().toLowerCase();
  if (provider === 'millennium' && process.env.MILLENNIUM_API_URL && process.env.MILLENNIUM_TOKEN) {
    const r = await tmCall('calc_order_cost', {
      source: BRANCH_PICKUP[nearestBranchId(payload.lat, payload.lon)] || BRANCH_PICKUP.sampi,
      dest: payload.address || '',
    });
    if (r.ok) {
      const d = r.body?.data || r.body || {};
      const price = Number(d.price ?? d.sum ?? d.total ?? d.amount ?? d.cost);
      if (price > 0) return { provider, price: Math.round(price), source: 'api' };
    }
    // Narx aniqlanmasa: 15 000 o'yib chiqarmaymiz — null (UI "buyurtma
    // tasdiqlanganda hisoblanadi" deb ko'rsatadi).
    return { provider, price: null, source: 'none' };
  }
  if (provider === 'noor') {
    const url = process.env.NOOR_API_URL;
    if (url) {
      try {
        const r = await fetch(String(url).replace(/\/$/, '') + '/quote', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.NOOR_TOKEN}` },
          body: JSON.stringify(payload),
        });
        if (r.ok) {
          const j = await r.json().catch(() => ({}));
          const price = Number(j.price ?? j.fee ?? j.amount ?? j.cost);
          if (price > 0) return { provider, price, source: 'api' };
        }
      } catch (e) { console.error('delivery quote', e?.message); }
    }
  }
  // Narx manzili yo'q (own kuryer / API javob bermadi): narx noma'lum.
  return { provider, price: null, source: 'none' };
}

// Qamrov tekshiruvi: kordinata bo'yicha shaharni aniqlash (Nominatim).
// Shahar aniqlanmasa null — bu "tashqarida" degan hukm EMAS, UI halol
// 'unknown' holat ko'rsatadi.
export const GEO_HEADERS = {
  'User-Agent': 'TekitSushiMiniApp/1.0 (contact: gigand.group@gmail.com)',
  'Accept-Language': 'uz,ru,en',
};

export const TASHKENT_RE = /^(tosh|tash)kent/i;

export async function cityOf(lat, lon) {
  try {
    const r = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&zoom=14`,
      { headers: GEO_HEADERS, signal: AbortSignal.timeout(6000) },
    );
    if (!r.ok) return null;
    const j = await r.json();
    const a = j?.address || {};
    return a.city || a.town || a.municipality || a.county || a.state || null;
  } catch {
    return null;
  }
}
