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

// TM API so'rovi: POST <MILLENNIUM_API_URL>/<path>, JSON tana { api_key, ...maydonlar }.
// Javob hujjat bo'yicha: { code: 0, descr: 'OK', data: {...} }.
async function tmCall(path, payload) {
  const base = (process.env.MILLENNIUM_API_URL || '').replace(/\/+$/, '');
  const key = process.env.MILLENNIUM_TOKEN || '';
  if (!base || !key) return { ok: false, unconfigured: true };
  const url = path ? `${base}/${String(path).replace(/^\/+/, '')}` : base;
  try {
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ api_key: key, ...payload }),
      signal: AbortSignal.timeout(TM_TIMEOUT),
    });
    const j = await r.json().catch(() => ({}));
    return { ok: r.ok && Number(j.code ?? 0) === 0, body: j };
  } catch (e) {
    console.error('tm api', e?.message);
    return { ok: false, body: {} };
  }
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
      const payload = {
        external_id: String(order.id),                 // holat webhookida shu orqali ham topiladi
        phone: String(order.phone || '').replace(/[^\d+]/g, ''),
        client_name: order.name || '',
        source: order.address || '',                   // olib boriladigan manzil
        comment: [order.note, order.status_note].filter(Boolean).join('; ').slice(0, 500),
        callback_url: `${APP_ORIGIN}/api/webhook/delivery`,
      };
      const r = await tmCall('order', payload);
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
        note: order.note || '',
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

export function checkDeliveryWebhookSecret(secret) {
  const expected = process.env.DELIVERY_WEBHOOK_SECRET;
  return !!expected && safeEqual(secret, expected);
}

// Yetkazib berish narxi.
// Millennium: TM API "Расчет суммы заказа 2" (manzil + telefon). Env bo'lmasa
// yoki javobda narx chiqmasa: DELIVERY_FEE (standart 15000).
export async function quoteDelivery(payload) {
  const provider = (process.env.DELIVERY_PROVIDER || 'own').trim().toLowerCase();
  if (provider === 'millennium' && process.env.MILLENNIUM_API_URL && process.env.MILLENNIUM_TOKEN) {
    const r = await tmCall('order_calc', {
      phone: String(payload.phone || '').replace(/[^\d+]/g, ''),
      source: payload.address || '',
    });
    if (r.ok) {
      const d = r.body?.data || r.body || {};
      const price = Number(d.price ?? d.sum ?? d.total ?? d.amount ?? d.cost);
      if (price > 0) return { provider, price: Math.round(price), source: 'api' };
    }
    return { provider, price: Number(process.env.DELIVERY_FEE || 15000), source: 'default' };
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
  return { provider, price: Number(process.env.DELIVERY_FEE || 15000), source: 'default' };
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
