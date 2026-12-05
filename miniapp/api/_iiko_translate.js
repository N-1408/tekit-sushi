// Menyu matnlarini tillar bo'yicha tarjima qilish.
//
// iiko'dan keladigan nom va tavsiflar faqat ruscha. Bu fayl sinxronizatsiya
// oxirida ishlaydi va tarjimani ikki yo'l bilan to'ldiradi:
//  1) NAME_MAP — hozirgi menyu uchun qo'lda tayyorlangan tarjimalar (nom bo'yicha).
//     Faqat tarjimalanmagan (t_uz hali ruscha) qatorga qo'llanadi, bir marta.
//  2) AI_GATEWAY_API_KEY muhit o'zgaruvchisi berilgan bo'lsa, xaritada yo'q
//    yoki yangi qo'shilgan mahsulotlar avtomatik tarjima qilinadi (har sinxda
//    20 tagacha, shuning uchun bir necha sinxronizatsiyada to'liq to'ladi).
// Xatolar sinxronizatsiyani hech qachon buzmaydi.
import { getPool } from './_db.js';

const norm = (s) => String(s || '').trim().replace(/\s+/g, ' ');

// Nomi bo'yicha tarjimalar: [o'zbekcha, inglizcha]
const NAME_MAP = {
  'Васаби': ['Vasabi', 'Wasabi'],
  'Имбирь белый': ['Oq zanjabil', 'White ginger'],
  'Имбирь розовый': ['Pushti zanjabil', 'Pink ginger'],
  'Соевый Соус': ['Soya sousi', 'Soy sauce'],
  'Спайси Соус': ['Spayssi sousi', 'Spicy sauce'],
  'Гунканы Спайси с Лососем': ['Gunkan spayssi (losos)', 'Spicy gunkan with salmon'],
  'Гунканы Спайси с Тунцом': ['Gunkan spayssi (tunets)', 'Spicy gunkan with tuna'],
  'Гунканы с Икрой Масаго': ['Gunkan (masago ikra)', 'Gunkan with masago roe'],
  'Гунканы с Лососем': ['Gunkan (losos)', 'Gunkan with salmon'],
  'Гунканы с Тунцом': ['Gunkan (tunets)', 'Gunkan with tuna'],
  'Запечённые Гунканы с Жареным Лососем': ['Pishirilgan gunkan (qovurilgan losos)', 'Baked gunkan with grilled salmon'],
  'Запечённые Гунканы с Курицей': ['Pishirilgan gunkan (tovuq)', 'Baked gunkan with chicken'],
  'Запечённые Гунканы с Спайси Тунцом': ['Pishirilgan gunkan (spayssi tunets)', 'Baked gunkan with spicy tuna'],
  'Запечённые Гунканы с Тунцом': ['Pishirilgan gunkan (tunets)', 'Baked gunkan with tuna'],
  'Запечённый Гунканы с Лососем': ['Pishirilgan gunkan (losos)', 'Baked gunkan with salmon'],
  'Опалённый Суши Лосось': ['Alangada suşi losos', 'Seared salmon sushi'],
  'Суши Лосось': ['Suşi losos', 'Salmon sushi'],
  'Суши Тунец': ['Suşi tunets', 'Tuna sushi'],
  'Запеченный Гриль Лосось': ['Pishirilgan gril losos', 'Baked grilled salmon'],
  'Запеченный Гриль Лосось с Масаго': ['Pishirilgan gril losos (masago)', 'Baked grilled salmon with masago'],
  'Запеченный Куриный Люкс': ['Pishirilgan tovuqli lyuks', 'Baked chicken deluxe'],
  'Запеченный Лосось': ['Pishirilgan losos', 'Baked salmon'],
  'Запеченный Лосось с Масаго': ['Pishirilgan losos (masago)', 'Baked salmon with masago'],
  'Запеченный Тунец': ['Pishirilgan tunets', 'Baked tuna'],
  'Запеченный Тунец с Масаго': ['Pishirilgan tunets (masago)', 'Baked tuna with masago'],
  'Запеченный Чикен': ['Pishirilgan chiken', 'Baked chicken'],
  'Запеченный Чикен с Масаго': ['Pishirilgan chiken (masago)', 'Baked chicken with masago'],
  'Киото': ['Kioto', 'Kyoto'],
  'Опалённая Филадельфия': ['Alangada Filadelfiya', 'Seared Philadelphia'],
  'Париж': ['Parij', 'Paris'],
  'Спайси Гриль Лосось': ['Spayssi gril losos', 'Spicy grilled salmon'],
  'Спайси Гриль Лосось с Масаго': ['Spayssi gril losos (masago)', 'Spicy grilled salmon with masago'],
  'Спайси Лосось': ['Spayssi losos', 'Spicy salmon'],
  'Спайси Лосось с Масаго': ['Spayssi losos (masago)', 'Spicy salmon with masago'],
  'Спайси Тунец': ['Spayssi tunets', 'Spicy tuna'],
  'Спайси Тунец с Масаго': ['Spayssi tunets (masago)', 'Spicy tuna with masago'],
  'Спайси Чикен': ['Spayssi chiken', 'Spicy chicken'],
  'Спайси Чикен с Масаго': ['Spayssi chiken (masago)', 'Spicy chicken with masago'],
  'Темпура Лосось': ['Tempura losos', 'Tempura salmon'],
  'Темпура Лосось с Масаго': ['Tempura losos (masago)', 'Tempura salmon with masago'],
  'Темпура Тунец с Масаго': ['Tempura tunets (masago)', 'Tempura tuna with masago'],
  'Темпура Филадельфия': ['Tempura Filadelfiya', 'Tempura Philadelphia'],
  'Чикен Темпура': ['Chiken tempura', 'Chicken tempura'],
  'Bonaqua Вода 500 мл': ['Bonaqua suv 500 ml', 'Bonaqua still water 500 ml'],
  'Bonaqua Газ 500 мл': ['Bonaqua gazli suv 500 ml', 'Bonaqua sparkling water 500 ml'],
  'Coca-Cola 500 мл': ['Coca-Cola 500 ml', 'Coca-Cola 500 ml'],
  'Fanta апельсин 500 мл': ['Fanta apelsin 500 ml', 'Fanta orange 500 ml'],
  'FuseTea манго-ромашка 500 мл': ['FuseTea mango-romashka 500 ml', 'FuseTea mango-chamomile 500 ml'],
  'Lipton лимон 500 мл': ['Lipton limon 500 ml', 'Lipton lemon 500 ml'],
  'Lipton малина 500 мл': ['Lipton malina 500 ml', 'Lipton raspberry 500 ml'],
  'Pepsi 500 мл': ['Pepsi 500 ml', 'Pepsi 500 ml'],
  'Велвет': ['Velvet', 'Velvet'],
  'Дабл Салмон': ['Dabl salmon', 'Double salmon'],
  'Калифорния Дабл Лосось': ['Kaliforniya dabl salmon', 'California double salmon'],
  'Калифорния Дабл Тунец': ['Kaliforniya dabl tunets', 'California double tuna'],
  'Калифорния Куриный': ['Kaliforniya tovuqli', 'California chicken'],
  'Калифорния Лосось': ['Kaliforniya losos', 'California salmon'],
  'Калифорния Тунец': ['Kaliforniya tunets', 'California tuna'],
  'Лосось Гриль': ['Losos gril', 'Grilled salmon'],
  'Манго-Туна': ['Mango-tunets', 'Mango tuna'],
  'Мини Авокадо': ['Mini avokado', 'Mini avocado'],
  'Мини Лосось': ['Mini losos', 'Mini salmon'],
  'Мини Огурец': ['Mini bodring', 'Mini cucumber'],
  'Мини Тунец': ['Mini tunets', 'Mini tuna'],
  'Нью-Йорк': ['Nyu-York', 'New York'],
  'Салмон Делюкс': ['Salmon delyuks', 'Salmon deluxe'],
  'Салмон Хит': ['Salmon xit', 'Salmon hit'],
  'Сливочный Туна': ['Kremli tuna', 'Creamy tuna'],
  'Сливочный Фила': ['Kremli Fila', 'Creamy Philly'],
  'Токио': ['Tokio', 'Tokyo'],
  'Туна Делюкс': ['Tuna delyuks', 'Tuna deluxe'],
  'Фила Лайт': ['Fila layt', 'Philly light'],
  'Фила Макс': ['Fila maks', 'Philly max'],
  'Филадельфия': ['Filadelfiya', 'Philadelphia'],
  'Филадельфия с Тунцом': ['Filadelfiya (tunets)', 'Philadelphia with tuna'],
  'Кит Бокс L': ['Kit Boks L', 'Kit Box L'],
  'Кит Бокс M': ['Kit Boks M', 'Kit Box M'],
  'Кит Бокс S': ['Kit Boks S', 'Kit Box S'],
  'Кит Бокс XL': ['Kit Boks XL', 'Kit Box XL'],
  'Сет V.I.P': ['Set V.I.P', 'V.I.P set'],
  'Сет Бестселлер': ['Set Bestseller', 'Bestseller set'],
  'Сет Биг Хит': ['Set Big Xit', 'Big hit set'],
  'Сет Выгодный': ['Set Qulay', 'Value set'],
  'Сет Гункан Микс': ['Set Gunkan miks', 'Gunkan mix set'],
  'Сет Дуо Кит': ['Set Duo Kit', 'Duo hit set'],
  'Сет Дуо Темпура': ['Set Duo Tempura', 'Duo tempura set'],
  'Сет Запечённые': ['Set Pishirilganlar', 'Baked set'],
  'Сет Запечённые Гунканы': ['Set Pishirilgan gunkanlar', 'Baked gunkan set'],
  'Сет Кайдзен': ['Set Kayzen', 'Kaizen set'],
  'Сет Классик': ['Set Klassik', 'Classic set'],
  'Сет Коллектив': ['Set Kollektiv', 'Collective set'],
  'Сет Космик': ['Set Kosmik', 'Cosmic set'],
  'Сет Лосось': ['Set Losos', 'Salmon set'],
  'Сет Межик': ['Set Meksika', 'Mexico set'],
  'Сет Микс': ['Set Miks', 'Mix set'],
  'Сет Нори': ['Set Nori', 'Nori set'],
  'Сет Премиум Кит': ['Set Premium Kit', 'Premium hit set'],
  'Сет Салмон': ['Set Salmon', 'Salmon set'],
  'Сет Самурай': ['Set Samuray', 'Samurai set'],
  'Сет Соло': ['Set Solo', 'Solo set'],
  'Сет Спайс': ['Set Spays', 'Spice set'],
  'Сет Спайси Запечённые': ['Set Spayssi pishirilganlar', 'Spicy baked set'],
  'Сет Суши Микс': ['Set Suşi miks', 'Sushi mix set'],
  'Сет Текит': ['Set Tekit', 'Tekit set'],
  'Сет Темпура': ['Set Tempura', 'Tempura set'],
  'Сет Туна': ['Set Tuna', 'Tuna set'],
  'Сет Туна Макс': ['Set Tuna maks', 'Tuna max set'],
  'Сет Фьюжн': ['Set Fyujn', 'Fusion set'],
  'Сет Шеф': ['Set Shef', 'Chef set'],
};

// Kategoriyalar (6 ta): ruscha nom bo'yicha.
const CAT_MAP = {
  'Выгодные Сеты': ['Qulay setlar', 'Value sets'],
  'Суши и Гунканы': ['Suşi va gunkanlar', 'Sushi & gunkan'],
  'Роллы': ['Rollar', 'Rolls'],
  'Горячие роллы': ['Issiq rollar', 'Hot rolls'],
  'Соусы': ['Souslar', 'Sauces'],
  'Холодные напитки': ['Sovuq ichimliklar', 'Cold drinks'],
};

async function aiTranslateBatch(batch) {
  const key = (process.env.AI_GATEWAY_API_KEY || '').trim();
  if (!key) return null;
  const model = (process.env.AI_TRANSLATE_MODEL || 'openai/gpt-4o-mini').trim();
  const sys = 'You translate a restaurant menu from Russian into Uzbek (Latin script) and English. '
    + 'Input is JSON: [{"id":"...","name":"...","desc":"..."}] (desc may be ""). '
    + 'Reply ONLY with JSON: {"items":[{"id":"...","uz":{"name":"...","desc":"..."},"en":{"name":"...","desc":"..."}}]}. '
    + 'Keep brand names (Bonaqua, Coca-Cola, Pepsi, Lipton) unchanged. Names: transliterate natural dish names '
    + '(Филадельфия -> Filadelfiya / Philadelphia). Descriptions: natural, appetizing menu wording.';
  const r = await fetch('https://ai-gateway.vercel.app/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: sys },
        { role: 'user', content: JSON.stringify(batch) },
      ],
      max_tokens: 6000,
      temperature: 0,
    }),
    signal: AbortSignal.timeout(25000),
  });
  if (!r.ok) throw new Error(`ai gateway ${r.status}`);
  const j = await r.json();
  let txt = j && j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content || '';
  txt = String(txt).trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  const parsed = JSON.parse(txt);
  const out = {};
  for (const it of (parsed.items || [])) {
    if (!it || !it.id || !it.uz) continue;
    out[it.id] = {
      uzName: it.uz.name || null, uzDesc: it.uz.desc || null,
      enName: (it.en && it.en.name) || null, enDesc: (it.en && it.en.desc) || null,
    };
  }
  return out;
}

export async function applyTranslations() {
  try {
    const pool = getPool();
    // 1) Qo'lda yozilgan xarita: t_uz hali ruschaga teng bo'lgan qatorlar.
    const rows = (await pool.query(
      'SELECT id, t_ru, d_ru FROM menu_items WHERE t_uz = t_ru OR t_en = t_ru'
    )).rows;
    let applied = 0;
    for (const r of rows) {
      const m = NAME_MAP[norm(r.t_ru)];
      if (!m) continue;
      await pool.query(
        'UPDATE menu_items SET t_uz = $1, t_en = $2 WHERE id = $3 AND t_uz = t_ru',
        [m[0], m[1], r.id]
      );
      applied++;
    }
    // 2) Kategoriyalar
    const cats = (await pool.query(
      'SELECT slug, title_ru FROM menu_categories WHERE title_uz = title_ru OR title_en = title_ru'
    )).rows;
    for (const c of cats) {
      const m = CAT_MAP[norm(c.title_ru)];
      if (!m) continue;
      await pool.query(
        'UPDATE menu_categories SET title_uz = $1, title_en = $2 WHERE slug = $3 AND title_uz = title_ru',
        [m[0], m[1], c.slug]
      );
    }
    // 3) AI tarjima: xaritada yo'q nomlar + tarjimalanmagan tavsiflar.
    const need = (await pool.query(
      `SELECT id, t_ru, d_ru FROM menu_items
       WHERE (t_uz = t_ru AND NOT t_uz = ANY($1::text[]))
          OR (d_uz = d_ru AND d_ru IS NOT NULL AND length(trim(d_ru)) > 0)
       ORDER BY sort LIMIT 20`,
      [[...Object.keys(NAME_MAP)]]
    )).rows;
    if (need.length) {
      const tr = await aiTranslateBatch(need.map((r) => ({ id: r.id, name: r.t_ru, desc: r.d_ru || '' })));
      if (tr) {
        for (const [id, v] of Object.entries(tr)) {
          await pool.query(
            `UPDATE menu_items SET
               t_uz = COALESCE($1, t_uz), t_en = COALESCE($2, t_en),
               d_uz = COALESCE(NULLIF($3, ''), d_uz),
               d_en = COALESCE(NULLIF($4, ''), d_en)
             WHERE id = $5`,
            [v.uzName, v.enName, v.uzDesc, v.enDesc, id]
          );
        }
      }
    }
    return { names: applied };
  } catch (e) {
    console.error('menu translations', e && e.message);
    return null;
  }
}
