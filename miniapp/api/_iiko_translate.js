// Menyu matnlarini tillar bo'yicha tarjima qilish.
//
// iiko'dan keladigan nom va tavsiflar faqat ruscha. Bu fayl sinxronizatsiya
// oxirida ishlaydi va tarjimani ikki yo'l bilan to'ldiradi:
//  1) NAME_MAP — hozirgi menyu uchun qo'lda tayyorlangan tarjimalar (nom bo'yicha).
//     Faqat tarjimalanmagan (t_uz hali ruscha) qatorga qo'llanadi, bir marta.
//  2) DESC_MAP — tavsiflar uchun qo'lda tayyorlangan tarjimalar.
//    Admin paneldagi "Tarjima" tugmasi ham shu xaritani qo'llaydi.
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
  'Сет Лосось': ['Set Losos', 'Salmon set small'],
  'Сет Межик': ['Set Meksika', 'Mexico set'],
  'Сет Микс': ['Set Miks', 'Mix set'],
  'Сет Нори': ['Set Nori', 'Nori set'],
  'Сет Премиум Кит': ['Set Premium Kit', 'Premium hit set'],
  'Сет Салмон': ['Set Salmon', 'Salmon set XL'],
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


// Tavsiflar bo'yicha tarjimalar: [o'zbekcha, inglizcha] (kalitlar `norm` bilan tozalanadi)
const DESC_MAP = {
  "Ролл с тунцом, творожным сыром и свежим огурцом — нежный и сбалансированный вкус с лёгкой текстурой и мягкой сливочной ноткой (8 шт.)": ["Tunets, qaymoqli pishloq va yangi bodringli roll — yumshoq va muvozanatli ta'm, yengil kremli nota bilan (8 dona)", "Roll with tuna, cream cheese and fresh cucumber — delicate, balanced flavour with a light creamy note (8 pcs)"],
  "Лёгкие маки с нежным авокадо — мягкий вкус и простое сочетание риса и нори (8 шт.)": ["Yumshoq avokadoli yengil maki — sodda va mayin ta'm, guruch va nori uyg'unligi (8 dona)", "Light maki with tender avocado — mild flavour, a simple pairing of rice and nori (8 pcs)"],
  "Ролл с тунцом, творожным сыром и свежим огурцом, покрытый кунжутом — сбалансированный вкус (8 шт.)": ["Tunets, qaymoqli pishloq va yangi bodringli roll, kunjut bilan — muvozanatli ta'm (8 dona)", "Roll with tuna, cream cheese and fresh cucumber, coated in sesame — balanced flavour (8 pcs)"],
  "Запечённые гунканы с спайси тунцом, запечённые под нежной сырный яки соус — лёгкий, мягкий вкус с насыщенной текстурой": ["Spayssi tunetsli pishirilgan gunkanlar — yumshoq pishloq yaki sousi ostida pishirilgan, to'yingan teksturali yengil ta'm", "Baked gunkans with spicy tuna under a delicate cheese yaki sauce — light, mellow flavour with a rich texture"],
  "Классические маки с тунцом — лёгкий и чистый вкус рыбы в сочетании с рисом и нори (8 шт.)": ["Klassik tunetsli maki — guruch va nori bilan birlashgan yengil, toza baliq ta'mi (8 dona)", "Classic tuna maki — light, clean fish flavour with rice and nori (8 pcs)"],
  "Запечённый ролл с жареным лососем, творожным сыром и огурцом, запечённый под сочной шапкой с икрой масаго, соусом терияки и кунжутом (8 шт.)": ["Qovurilgan losos, qaymoqli pishloq va bodringli pishirilgan roll — masago ikra, teriyaki sousi va kunjutli shirali qoplama ostida (8 dona)", "Baked roll with fried salmon, cream cheese and cucumber under a juicy topping of masago roe, teriyaki sauce and sesame (8 pcs)"],
  "Хрустящий ролл с сочной курицей, творожным сыром и свежим огурцом в золотистой темпуре (8 шт.)": ["Shirali tovuq, qaymoqli pishloq va yangi bodringli qarsildoq roll, oltin rang tempurada (8 dona)", "Crispy roll with juicy chicken, cream cheese and fresh cucumber in golden tempura (8 pcs)"],
  "Запечённый ролл с сочной курицей, творожным сыром и огурцом, запечённый под острой спайси-шапкой с соусом терияки — сытный, насыщенный вкус с лёгкой остротой (8 шт.)": ["Shirali tovuq, qaymoqli pishloq va bodringli pishirilgan roll — teriyaki sousi bilan achchiq spayssi qoplama ostida, yengil o'tkirlik bilan to'yimli ta'm (8 dona)", "Baked roll with juicy chicken, cream cheese and cucumber under a spicy topping with teriyaki sauce — hearty, rich flavour with a mild kick (8 pcs)"],
  "Запечённые гунканы с сочной курицей, запечённые под нежной сырный яки соус — сытный и мягкий вкус с лёгкой запечённой ноткой": ["Shirali tovuqli pishirilgan gunkanlar — yumshoq pishloq yaki sousi ostida, yengil pishirilgan nota bilan to'yimli va mayin ta'm", "Baked gunkans with juicy chicken under a delicate cheese yaki sauce — hearty, mellow flavour with a light baked note"],
  "Классические суши с тунцом — лёгкий и чистый вкус рыбы в сочетании с рисом.": ["Klassik tunetsli suşi — guruch bilan uyg'unlashgan yengil, toza baliq ta'mi.", "Classic tuna sushi — light, clean fish flavour paired with rice."],
  "Классические гунканы с икрой масаго — нежный рис, хрустящая нори и яркий морской вкус.": ["Klassik masago ikrali gunkanlar — mayin guruch, qarsildoq nori va yorqin dengiz ta'mi.", "Classic gunkans with masago roe — tender rice, crisp nori and a bright taste of the sea."],
  "Хрустящий ролл с нежным тунцом, творожным сыром, авокадо и икрой в золотистой темпуре — яркий и насыщенный вкус (8 шт.)": ["Mayin tunets, qaymoqli pishloq, avokado va ikrali qarsildoq roll, oltin rang tempurada — yorqin va to'yingan ta'm (8 dona)", "Crispy roll with tender tuna, cream cheese, avocado and roe in golden tempura — bright, rich flavour (8 pcs)"],
  "Хрустящий ролл с нежным лососем, творожным сыром, авокадо и свежим огурцом в золотистой темпуре — насыщенный и мягкий вкус (8 шт.)": ["Mayin losos, qaymoqli pishloq, avokado va yangi bodringli qarsildoq roll, oltin rang tempurada — to'yingan va mayin ta'm (8 dona)", "Crispy roll with tender salmon, cream cheese, avocado and fresh cucumber in golden tempura — rich, mellow flavour (8 pcs)"],
  "Хрустящая Филадельфия с нежным лососем, творожным сыром и свежим огурцом в золотистой темпуре — насыщенный и премиальный вкус (8 шт.)": ["Mayin losos, qaymoqli pishloq va yangi bodringli qarsildoq Filadelfiya, oltin rang tempurada — boy va nafis ta'm (8 dona)", "Crispy Philadelphia with tender salmon, cream cheese and fresh cucumber in golden tempura — rich, premium flavour (8 pcs)"],
  "Ролл с опалённым лососем, творожным сыром и свежим огурцом, дополненный соусом терияки (8 шт.)": ["Alangada losos, qaymoqli pishloq va yangi bodringli roll, teriyaki sousi bilan (8 dona)", "Roll with seared salmon, cream cheese and fresh cucumber, finished with teriyaki sauce (8 pcs)"],
  "Запечённый ролл с тунцом, творожным сыром и свежим огурцом, запечённый под нежной шапкой с соусом терияки и кунжутом — насыщенный и мягкий вкус (8 шт.)": ["Tunets, qaymoqli pishloq va yangi bodringli pishirilgan roll — teriyaki sousi va kunjutli yumshoq qoplama ostida, to'yingan va mayin ta'm (8 dona)", "Baked roll with tuna, cream cheese and fresh cucumber under a delicate teriyaki and sesame topping — rich, mellow flavour (8 pcs)"],
  "Запечённый ролл с жареным лососем, творожным сыром и огурцом, запечённый под острой спайси-шапкой с икрой масаго, соусом терияки и кунжутом — насыщенный, яркий вкус с выраженной сливочностью и пикантной остротой (8 шт.)": ["Qovurilgan losos, qaymoqli pishloq va bodringli pishirilgan roll — masago ikra, teriyaki sousi va kunjutli o'tkir spayssi qoplama ostida, kuchli kremli va pikant o'tkir ta'm (8 dona)", "Baked roll with fried salmon, cream cheese and cucumber under a spicy topping of masago roe, teriyaki sauce and sesame — rich, bright flavour with creamy depth and a spicy kick (8 pcs)"],
  "Запечённый ролл с сочной курицей, творожным сыром и огурцом, запечённый под нежной шапкой с соусом терияки и кунжутом — сытный и насыщенный вкус (8 шт.)": ["Shirali tovuq, qaymoqli pishloq va bodringli pishirilgan roll — teriyaki sousi va kunjutli yumshoq qoplama ostida, to'yimli va to'yingan ta'm (8 dona)", "Baked roll with juicy chicken, cream cheese and cucumber under a delicate teriyaki and sesame topping — hearty, rich flavour (8 pcs)"],
  "Гунканы с тунцом и пикантным спайси-соусом — лёгкий вкус рыбы с насыщенной остротой и сливочной текстурой.": ["Tunets va achchiq spayssi sousli gunkanlar — yengil baliq ta'mi, kuchli o'tkirlik va kremli tekstura bilan.", "Gunkans with tuna and zesty spicy sauce — light fish flavour with bold heat and a creamy texture."],
  "Гунканы с нежным лососем и пикантным спайси-соусом — мягкий вкус с лёгкой остротой и сливочной текстурой.": ["Mayin losos va achchiq spayssi sousli gunkanlar — yengil o'tkirlik va kremli teksturali mayin ta'm.", "Gunkans with tender salmon and zesty spicy sauce — mellow flavour with mild heat and a creamy texture."],
  "Суши с опалённым лососем, дополненные соусом терияки и морской солью.": ["Alangada lososli suşi — teriyaki sousi va dengiz tuzi bilan.", "Seared salmon sushi finished with teriyaki sauce and sea salt."],
  "Запечённые гунканы с нежным лососем, запечённые под сочной сырный яки соус — мягкий и насыщенный вкус с лёгкой запечённой ноткой": ["Mayin lososli pishirilgan gunkanlar — shirali pishloq yaki sousi ostida, yengil pishirilgan nota bilan mayin va to'yingan ta'm", "Baked gunkans with tender salmon under a juicy cheese yaki sauce — mellow, rich flavour with a light baked note"],
  "Запечённые гунканы с тунцом, запечённые под нежной сырный яки соус — лёгкий, мягкий вкус с насыщенной текстурой": ["Tunetsli pishirilgan gunkanlar — yumshoq pishloq yaki sousi ostida, to'yingan teksturali yengil va mayin ta'm", "Baked gunkans with tuna under a delicate cheese yaki sauce — light, mellow flavour with a rich texture"],
  "Ролл с лосося и творожного сыра — максимально нежный, насыщенный вкус с текстурой (8 шт.)": ["Losos va qaymoqli pishloqli roll — maksimal mayin va to'yingan ta'm (8 dona)", "Roll with salmon and cream cheese — maximally tender, rich flavour (8 pcs)"],
  "Запечённый ролл с тунцом, творожным сыром и огурцом, запечённый под острой спайси-шапкой с соусом терияки — насыщенный вкус с пикантной остротой и лёгкой сладость (8 шт.)": ["Tunets, qaymoqli pishloq va bodringli pishirilgan roll — teriyaki sousi bilan o'tkir spayssi qoplama ostida, pikant o'tkirlik va yengil shirinlik bilan to'yingan ta'm (8 dona)", "Baked roll with tuna, cream cheese and cucumber under a spicy topping with teriyaki sauce — rich flavour with a zesty kick and light sweetness (8 pcs)"],
  "Запечённый ролл с сочной курицей, творожным сыром и огурцом, запечённый под острой спайси-шапкой с икрой масаго, соусом терияки и кунжутом — насыщенный, сытный вкус с пикантной остротой (8 шт.)": ["Shirali tovuq, qaymoqli pishloq va bodringli pishirilgan roll — masago ikra, teriyaki sousi va kunjutli o'tkir spayssi qoplama ostida, pikant o'tkirlik bilan to'yingan, to'yimli ta'm (8 dona)", "Baked roll with juicy chicken, cream cheese and cucumber under a spicy topping of masago roe, teriyaki sauce and sesame — rich, hearty flavour with a zesty kick (8 pcs)"],
  "Ролл с лососем, творожным сыром, авокадо и огурцом, покрытый икрой масаго (8 шт.)": ["Losos, qaymoqli pishloq, avokado va bodringli roll, masago ikra bilan qoplangan (8 dona)", "Roll with salmon, cream cheese, avocado and cucumber, coated in masago roe (8 pcs)"],
  "Хрустящий ролл с нежным лососем, твожным сыром, авокадо и икрой в золотистой темпуре — насыщенный вкус с ярким акцентом (8 шт.)": ["Mayin losos, qaymoqli pishloq, avokado va ikrali qarsildoq roll, oltin rang tempurada — yorqin akssentli to'yingan ta'm (8 dona)", "Crispy roll with tender salmon, cream cheese, avocado and roe in golden tempura — rich flavour with a bright accent (8 pcs)"],
  "Ролл с нежным лососем, творожным сыром и авокадо - мягкий, насыщенный вкус (8 шт.)": ["Mayin losos, qaymoqli pishloq va avokadoli roll — mayin va to'yingan ta'm (8 dona)", "Roll with tender salmon, cream cheese and avocado — mellow, rich flavour (8 pcs)"],
  "Запечённые гунканы с жареным лососем, запечённые под нежной сырный яки соус — насыщенный, сочный вкус с лёгкой поджаренной ноткой": ["Qovurilgan lososli pishirilgan gunkanlar — yumshoq pishloq yaki sousi ostida, yengil qovurilgan nota bilan to'yingan va shirali ta'm", "Baked gunkans with fried salmon under a delicate cheese yaki sauce — rich, juicy flavour with a light toasted note"],
  "Ролл с тунцом, творожным сыром, авокадо и огурцом, покрытый икрой масаго и спайси соусом (8 шт.)": ["Tunets, qaymoqli pishloq, avokado va bodringli roll, masago ikra va spayssi sousi bilan (8 dona)", "Roll with tuna, cream cheese, avocado and cucumber, coated in masago roe and spicy sauce (8 pcs)"],
  "Ролл с курицей, творожным сыром и свежим огурцом, покрытый икрой масаго (8 шт.)": ["Tovuq, qaymoqli pishloq va yangi bodringli roll, masago ikra bilan qoplangan (8 dona)", "Roll with chicken, cream cheese and fresh cucumber, coated in masago roe (8 pcs)"],
  "Классические гунканы с тунцом — лёгкий и чистый вкус рыбы в сочетании с рисом и хрустящей нори": ["Klassik tunetsli gunkanlar — guruch va qarsildoq nori bilan uyg'unlashgan yengil, toza baliq ta'mi", "Classic tuna gunkans — light, clean fish flavour with rice and crisp nori"],
  "Классические маки с нежным лососем — мягкий и насыщенный вкус рыбы в сочетании с рисом и нори (8 шт.)": ["Mayin lososli klassik maki — guruch va nori bilan uyg'unlashgan mayin va to'yingan baliq ta'mi (8 dona)", "Classic maki with tender salmon — mellow, rich fish flavour with rice and nori (8 pcs)"],
  "Ролл с лососем, творожным сыром и авокадо, дополненный нежной шапкой, японским майонезом и апельсиновым соусом (8 шт.)": ["Losos, qaymoqli pishloq va avokadoli roll — yumshoq qoplama, yapon mayonezi va apelsin sousi bilan (8 dona)", "Roll with salmon, cream cheese and avocado, finished with a delicate topping, Japanese mayo and orange sauce (8 pcs)"],
  "Премиальный ролл с двойным лососем, творожным сыром и авокадо — максимально насыщенный, нежный вкус с кремовой текстурой и ярким рыбным акцентом (8 шт.)": ["Ikkilangan losos, qaymoqli pishloq va avokadoli premium roll — kremli tekstura va yorqin baliq akssenti bilan maksimal to'yingan, mayin ta'm (8 dona)", "Premium roll with double salmon, cream cheese and avocado — maximally rich, tender flavour with a creamy texture and a bright fish accent (8 pcs)"],
  "Ролл с лососем, творожным сыром, авокадо и огурцом, покрытый икрой масаго и спайси соусом (8 шт.)": ["Losos, qaymoqli pishloq, avokado va bodringli roll, masago ikra va spayssi sousi bilan qoplangan (8 dona)", "Roll with salmon, cream cheese, avocado and cucumber, coated in masago roe and spicy sauce (8 pcs)"],
  "Ролл с жареным лососем, творожным сыром и свежим огурцом, покрытый кунжутом — мягкий, насыщенный вкус (8 шт.)": ["Qovurilgan losos, qaymoqli pishloq va yangi bodringli roll, kunjut bilan — mayin va to'yingan ta'm (8 dona)", "Roll with fried salmon, cream cheese and fresh cucumber, coated in sesame — mellow, rich flavour (8 pcs)"],
  "Ролл с тунцом и лососем, творожным сыром и свежим огурцом — сбалансированный вкус с сочетанием нежности и лёгкой свежести (8 шт.)": ["Tunets va losos, qaymoqli pishloq va yangi bodringli roll — mayin va yengil, muvozanatli ta'm (8 dona)", "Roll with tuna and salmon, cream cheese and fresh cucumber — tender and light, balanced flavour (8 pcs)"],
  "Классический ролл с нежным лососем, творожным сыром и свежим огурцом (8 шт.)": ["Mayin losos, qaymoqli pishloq va yangi bodringli klassik roll (8 dona)", "Classic roll with tender salmon, cream cheese and fresh cucumber (8 pcs)"],
  "Запечённый ролл с нежным лососем, творожным сыром и огурцом, запечённый под острой спайси-шапкой с соусом терияки — насыщенный, мягкий вкус с пикантной остротой (8 шт.)": ["Mayin losos, qaymoqli pishloq va bodringli pishirilgan roll — teriyaki sousi bilan o'tkir spayssi qoplama ostida, pikant o'tkirlik bilan to'yingan, mayin ta'm (8 dona)", "Baked roll with tender salmon, cream cheese and cucumber under a spicy topping with teriyaki sauce — rich, mellow flavour with a zesty kick (8 pcs)"],
  "Запечённый ролл с сочной курицей, творожным сыром и огурцом, покрытый чёрным кунжутом и запечённый под нежной шапкой с соусом терияки.": ["Shirali tovuq, qaymoqli pishloq va bodringli pishirilgan roll — qora kunjut bilan qoplangan, teriyaki sousli yumshoq qoplama ostida pishirilgan.", "Baked roll with juicy chicken, cream cheese and cucumber, coated in black sesame and baked under a delicate teriyaki topping."],
  "Ролл с нежным лососем, творожным сыром и авокадо — мягкий, насыщенный вкус с кремовой текстурой (8 шт.)": ["Mayin losos, qaymoqli pishloq va avokadoli roll — kremli teksturali mayin va to'yingan ta'm (8 dona)", "Roll with tender salmon, cream cheese and avocado — mellow, rich flavour with a creamy texture (8 pcs)"],
  "Ролл с двойным лососем, творожным сыром и авокадо — насыщенный, нежный вкус с кремовой текстурой и ярким рыбным акцентом (8 шт.)": ["Ikkilangan losos, qaymoqli pishloq va avokadoli roll — kremli tekstura va yorqin baliq akssenti bilan to'yingan, mayin ta'm (8 dona)", "Roll with double salmon, cream cheese and avocado — rich, tender flavour with a creamy texture and a bright fish accent (8 pcs)"],
  "Ролл с тунцом, творожным сыром, авокадо и огурцом, дополненный апельсиновым желе и соусом терияки — свежий, сочный вкус с лёгкой сладостью и цитрусовой ноткой, сбалансированный пикантностью шичими (8 шт.)": ["Tunets, qaymoqli pishloq, avokado va bodringli roll — apelsin jele va teriyaki sousi bilan, yengil shirinlik va sitrus notasi bilan yangi, shirali ta'm, shichimi pikantligi bilan muvozanatlangan (8 dona)", "Roll with tuna, cream cheese, avocado and cucumber, finished with orange jelly and teriyaki sauce — fresh, juicy flavour with light sweetness and a citrus note, balanced by the zest of shichimi (8 pcs)"],
  "Лёгкие маки со свежим огурцом — хрустящий, освежающий вкус и минималистичное сочетание риса и нори (8 шт.)": ["Yangi bodringli yengil maki — qarsildoq va yangi ta'm, guruch va norining sodda uyg'unligi (8 dona)", "Light maki with fresh cucumber — crisp, refreshing flavour, a minimalist pairing of rice and nori (8 pcs)"],
  "Ролл с тунцом, творожным сыром, авокадо и огурцом, покрытый икрой масаго (8 шт.)": ["Tunets, qaymoqli pishloq, avokado va bodringli roll, masago ikra bilan qoplangan (8 dona)", "Roll with tuna, cream cheese, avocado and cucumber, coated in masago roe (8 pcs)"],
  "Запечённый ролл с нежным лососем, творожным сыром и огурцом, запечённый под сочной шапкой с соусом терияки и кунжутом — мягкий и насыщенный вкус (8 шт.)": ["Mayin losos, qaymoqli pishloq va bodringli pishirilgan roll — teriyaki sousi va kunjutli shirali qoplama ostida, mayin va to'yingan ta'm (8 dona)", "Baked roll with tender salmon, cream cheese and cucumber under a juicy teriyaki and sesame topping — mellow, rich flavour (8 pcs)"],
  "Запечённый ролл с нежным лососем, творожным сыром и огурцом, запечённый под острой спайси-шапкой с икрой масаго, соусом терияки и кунжутом — насыщенный, яркий вкус с пикантной остротой и сливочной текстурой (8 шт.)": ["Mayin losos, qaymoqli pishloq va bodringli pishirilgan roll — masago ikra, teriyaki sousi va kunjutli o'tkir spayssi qoplama ostida, pikant o'tkirlik va kremli teksturali to'yingan, yorqin ta'm (8 dona)", "Baked roll with tender salmon, cream cheese and cucumber under a spicy topping of masago roe, teriyaki sauce and sesame — rich, bright flavour with a zesty kick and creamy texture (8 pcs)"],
  "Запечённый ролл с жареным лососем, творожным сыром и огурцом, запечённый под нежной шапкой с соусом терияки и кунжутом — насыщенный и ароматный вкус (8 шт.)": ["Qovurilgan losos, qaymoqli pishloq va bodringli pishirilgan roll — teriyaki sousi va kunjutli yumshoq qoplama ostida, to'yingan va xushbo'y ta'm (8 dona)", "Baked roll with fried salmon, cream cheese and cucumber under a delicate teriyaki and sesame topping — rich, aromatic flavour (8 pcs)"],
  "Ролл с тартаром лосося, творожным сыром, авокадо и огурцом, дополненный соусом юдзу и терияки — свежий, нежный вкус с цитрусовой кислинкой и лёгкой пикантностью (8 шт.)": ["Losos tartari, qaymoqli pishloq, avokado va bodringli roll — yuzu va teriyaki souslari bilan, sitrus nordonligi va yengil pikantlik bilan yangi, mayin ta'm (8 dona)", "Roll with salmon tartare, cream cheese, avocado and cucumber, finished with yuzu and teriyaki sauce — fresh, tender flavour with a citrus tang and mild zest (8 pcs)"],
  "Запечённый ролл с жареным лососем, творожным сыром и огурцом, запечённый под острой спайси-шапкой с соусом терияки — насыщенный вкус с пикантной остротой (8 шт.)": ["Qovurilgan losos, qaymoqli pishloq va bodringli pishirilgan roll — teriyaki sousi bilan o'tkir spayssi qoplama ostida, pikant o'tkirlik bilan to'yingan ta'm (8 dona)", "Baked roll with fried salmon, cream cheese and cucumber under a spicy topping with teriyaki sauce — rich flavour with a zesty kick (8 pcs)"],
  "Классические суши с нежным лососем — мягкий вкус свежей рыбы в сочетании с рисом.": ["Klassik mayin lososli suşi — guruch bilan uyg'unlashgan yangi baliqning mayin ta'mi.", "Classic sushi with tender salmon — the mellow taste of fresh fish with rice."],
  "Классические гунканы с нежным лососем — мягкий, чистый вкус рыбы в сaочетании с рисом и хрустящей нори": ["Klassik mayin lososli gunkanlar — guruch va qarsildoq nori bilan uyg'unlashgan mayin, toza baliq ta'mi", "Classic gunkans with tender salmon — mellow, clean fish flavour with rice and crisp nori"],
  "Ролл с нежным лососем, творожным сыром и свежим огурцом, покрытый кунжутом — насыщенный и мягкий вкус (8 шт.)": ["Mayin losos, qaymoqli pishloq va yangi bodringli roll, kunjut bilan — to'yingan va mayin ta'm (8 dona)", "Roll with tender salmon, cream cheese and fresh cucumber, coated in sesame — rich, mellow flavour (8 pcs)"],
  "Ролл с тунцом и творожного сыра — нежный, мягкий вкус с кремовой текстурой и лёгким рыбным акцентом (8 шт.)": ["Tunets va qaymoqli pishloqli roll — kremli tekstura va yengil baliq akssenti bilan mayin ta'm (8 dona)", "Roll with tuna and cream cheese — tender, mellow flavour with a creamy texture and a light fish accent (8 pcs)"],
  "Ролл с опалённым лососем, творожным сыром и свежим огурцом, дополненный шичими и панко (8 шт.)": ["Alangada losos, qaymoqli pishloq va yangi bodringli roll, shichimi va panko bilan (8 dona)", "Roll with seared salmon, cream cheese and fresh cucumber, finished with shichimi and panko (8 pcs)"],
  "Запечённый ролл с тунцом, творожным сыром и огурцом, запечённый под сочной шапкой с икрой масаго, соусом терияки и кунжутом (8 шт.)": ["Tunets, qaymoqli pishloq va bodringli pishirilgan roll — masago ikra, teriyaki sousi va kunjutli shirali qoplama ostida (8 dona)", "Baked roll with tuna, cream cheese and cucumber under a juicy topping of masago roe, teriyaki sauce and sesame (8 pcs)"],
  "Ролл с опалённым лососем, творожным сыром и свежим огурцом, авокадо дополненный соусом терияки и морким солем (8 шт.)": ["Alangada losos, qaymoqli pishloq va yangi bodring, avokadoli roll — teriyaki sousi va dengiz tuzi bilan (8 dona)", "Roll with seared salmon, cream cheese, fresh cucumber and avocado, finished with teriyaki sauce and sea salt (8 pcs)"],
  "Запечённый ролл с нежным лососем, творожным сыром и огурцом, запечённый под сочной шапкой с икрой масаго, соусом терияки и кунжутом (8 шт.)": ["Mayin losos, qaymoqli pishloq va bodringli pishirilgan roll — masago ikra, teriyaki sousi va kunjutli shirali qoplama ostida (8 dona)", "Baked roll with tender salmon, cream cheese and cucumber under a juicy topping of masago roe, teriyaki sauce and sesame (8 pcs)"],
  "Запечённый ролл с тунцом, творожным сыром и огурцом, запечённый под острой спайси-шапкой с икрой масаго, соусом терияки и кунжутом — насыщенный, яркий вкус с пикантной остротой (8 шт.)": ["Tunets, qaymoqli pishloq va bodringli pishirilgan roll — masago ikra, teriyaki sousi va kunjutli o'tkir spayssi qoplama ostida, pikant o'tkirlik bilan to'yingan, yorqin ta'm (8 dona)", "Baked roll with tuna, cream cheese and cucumber under a spicy topping of masago roe, teriyaki sauce and sesame — rich, bright flavour with a zesty kick (8 pcs)"],
  "Запечённый ролл с сочной курицей, творожным сыром и огурцом, запечённый под нежной шапкой с икрой масаго, соусом терияки и кунжутом (8 шт.)": ["Shirali tovuq, qaymoqli pishloq va bodringli pishirilgan roll — masago ikra, teriyaki sousi va kunjutli yumshoq qoplama ostida (8 dona)", "Baked roll with juicy chicken, cream cheese and cucumber under a delicate topping of masago roe, teriyaki sauce and sesame (8 pcs)"],
  "Фила Лайт 8 шт., Калифорния Лосось 8 шт., Мини Огурец 8 шт.": ["Fila layt 8 dona, Kaliforniya losos 8 dona, Mini bodring 8 dona", "Philly light 8 pcs, California salmon 8 pcs, Mini cucumber 8 pcs"],
  "Мини Огурец (8 шт.), Опалённая Филадельфия (8 шт.), Опалённый Суши Лосось (4 шт.), Чикен Темпура (8 шт.)": ["Mini bodring 8 dona, Alangada Filadelfiya 8 dona, Alangada suşi losos 4 dona, Chiken tempura 8 dona", "Mini cucumber 8 pcs, Seared Philadelphia 8 pcs, Seared salmon sushi 4 pcs, Chicken tempura 8 pcs"],
  "Калифорния Тунец (8 шт.), Манго-Туна (8 шт.), Туна Делюкс (8 шт.), Сливочный туна (8 шт.), Темпура Тунец с Масаго (8 шт.), Спайси Тунец (8 шт.)": ["Kaliforniya tunets 8 dona, Mango-tunets 8 dona, Tuna delyuks 8 dona, Kremli tuna 8 dona, Tempura tunets (masago) 8 dona, Spayssi tunets 8 dona", "California tuna 8 pcs, Mango tuna 8 pcs, Tuna deluxe 8 pcs, Creamy tuna 8 pcs, Tempura tuna with masago 8 pcs, Spicy tuna 8 pcs"],
  "Калифорния Куриная 8 шт., Калифорния Тунец 8 шт., Чикен Темпура 8 шт., Запечённый Чикен с Масаго 8 шт., Спайси Тунец 8 шт., Спайси Гриль Лосось 8 шт., Мини Огурец 8 шт., Мини Лосось 8 шт.": ["Kaliforniya tovuqli 8 dona, Kaliforniya tunets 8 dona, Chiken tempura 8 dona, Pishirilgan chiken (masago) 8 dona, Spayssi tunets 8 dona, Spayssi gril losos 8 dona, Mini bodring 8 dona, Mini losos 8 dona", "California chicken 8 pcs, California tuna 8 pcs, Chicken tempura 8 pcs, Baked chicken with masago 8 pcs, Spicy tuna 8 pcs, Spicy grilled salmon 8 pcs, Mini cucumber 8 pcs, Mini salmon 8 pcs"],
  "Мини Лосось (8 шт.), Суши Тунец (4 шт.), Темпура Лосось с Масаго (8 шт.), Манго-Туна (8 шт.)": ["Mini losos 8 dona, Suşi tunets 4 dona, Tempura losos (masago) 8 dona, Mango-tunets 8 dona", "Mini salmon 8 pcs, Tuna sushi 4 pcs, Tempura salmon with masago 8 pcs, Mango tuna 8 pcs"],
  "Киото 8 шт., Париж 8 шт., Манго-Туна 8 шт., Салмон Хит 8 шт., Токио 8 шт., Велвет 8 шт., Нью-Йорк 8 шт., Мини Лосось 8 шт., Темпура Филадельфия 8 шт.": ["Kioto 8 dona, Parij 8 dona, Mango-tunets 8 dona, Salmon xit 8 dona, Tokio 8 dona, Velvet 8 dona, Nyu-York 8 dona, Mini losos 8 dona, Tempura Filadelfiya 8 dona", "Kyoto 8 pcs, Paris 8 pcs, Mango tuna 8 pcs, Salmon hit 8 pcs, Tokyo 8 pcs, Velvet 8 pcs, New York 8 pcs, Mini salmon 8 pcs, Tempura Philadelphia 8 pcs"],
  "Суши Лосось 2 шт., Суши Тунец 2 шт., Опалённый Суши Лосось 2 шт.": ["Suşi losos 2 dona, Suşi tunets 2 dona, Alangada suşi losos 2 dona", "Salmon sushi 2 pcs, Tuna sushi 2 pcs, Seared salmon sushi 2 pcs"],
  "Париж 8 шт., Калифорния Тунец 8 шт., Дабл Салмон 8 шт., Мини Авокадо 8 шт.": ["Parij 8 dona, Kaliforniya tunets 8 dona, Dabl salmon 8 dona, Mini avokado 8 dona", "Paris 8 pcs, California tuna 8 pcs, Double salmon 8 pcs, Mini avocado 8 pcs"],
  "Филадельфия 8 шт., Фила Лайт 8 шт., Калифорния Тунец 8 шт., Лосось Гриль 8 шт., Запечённый Гриль Лосось с Масаго 8 шт., Чикен Темпура 8 шт., Запечённый Чикен 8 шт., Темпура Тунец с Масаго 8 шт., Спайси Лосось 8 шт., Мини Огурец 8 шт.,": ["Filadelfiya 8 dona, Fila layt 8 dona, Kaliforniya tunets 8 dona, Losos gril 8 dona, Pishirilgan gril losos (masago) 8 dona, Chiken tempura 8 dona, Pishirilgan chiken 8 dona, Tempura tunets (masago) 8 dona, Spayssi losos 8 dona, Mini bodring 8 dona", "Philadelphia 8 pcs, Philly light 8 pcs, California tuna 8 pcs, Grilled salmon 8 pcs, Baked grilled salmon with masago 8 pcs, Chicken tempura 8 pcs, Baked chicken 8 pcs, Tempura tuna with masago 8 pcs, Spicy salmon 8 pcs, Mini cucumber 8 pcs"],
  "Филадельфия 8 шт., Дабл Салмон 8 шт., Салмон Делюкс 8 шт., Запечённый Лосось Гриль 8 шт., Темпура Лосось с Масаго 8 шт., Мини Лосось 8 шт., Мини Огурец 8 шт.": ["Filadelfiya 8 dona, Dabl salmon 8 dona, Salmon delyuks 8 dona, Pishirilgan gril losos 8 dona, Tempura losos (masago) 8 dona, Mini losos 8 dona, Mini bodring 8 dona", "Philadelphia 8 pcs, Double salmon 8 pcs, Salmon deluxe 8 pcs, Baked grilled salmon 8 pcs, Tempura salmon with masago 8 pcs, Mini salmon 8 pcs, Mini cucumber 8 pcs"],
  "Темпура Лосось (8 шт.), Темпура Лосось с Масаго (8 шт.), Темпура Тунец с Масаго (8 шт.), Темпура Филадельфия (8 шт.), Чикен Темпура (8 шт.)": ["Tempura losos 8 dona, Tempura losos (masago) 8 dona, Tempura tunets (masago) 8 dona, Tempura Filadelfiya 8 dona, Chiken tempura 8 dona", "Tempura salmon 8 pcs, Tempura salmon with masago 8 pcs, Tempura tuna with masago 8 pcs, Tempura Philadelphia 8 pcs, Chicken tempura 8 pcs"],
  "Запечённый Чикен (8 шт.), Темпура Чикен (8 шт.), Суши Лосось (4 шт.), Калифорния Дабл Тунец (8 шт.), Мини Лосось (8 шт.),": ["Pishirilgan chiken 8 dona, Chiken tempura 8 dona, Suşi losos 4 dona, Kaliforniya dabl tunets 8 dona, Mini losos 8 dona", "Baked chicken 8 pcs, Chicken tempura 8 pcs, Salmon sushi 4 pcs, California double tuna 8 pcs, Mini salmon 8 pcs"],
  "Калифорния Лосось 8 шт., Филадельфия с Тунцом 8 шт., Лосось Гриль 8 шт., Мини Авокадо 8 шт.": ["Kaliforniya losos 8 dona, Filadelfiya (tunets) 8 dona, Losos gril 8 dona, Mini avokado 8 dona", "California salmon 8 pcs, Philadelphia with tuna 8 pcs, Grilled salmon 8 pcs, Mini avocado 8 pcs"],
  "Киото 8 шт., Париж 8 шт., Манго-Туна 8 шт., Велвет 8 шт., Салмон Хит 8 шт., Мини Лосось 8 шт.": ["Kioto 8 dona, Parij 8 dona, Mango-tunets 8 dona, Velvet 8 dona, Salmon xit 8 dona, Mini losos 8 dona", "Kyoto 8 pcs, Paris 8 pcs, Mango tuna 8 pcs, Velvet 8 pcs, Salmon hit 8 pcs, Mini salmon 8 pcs"],
  "Лосось Гриль (8 шт.), Киото (8 шт.), Салмон Хит (8 шт.), Мини Огурец (8 шт).": ["Losos gril 8 dona, Kioto 8 dona, Salmon xit 8 dona, Mini bodring 8 dona", "Grilled salmon 8 pcs, Kyoto 8 pcs, Salmon hit 8 pcs, Mini cucumber 8 pcs"],
  "Запечённый Лосось 8 шт., Запечённый Тунец с Масаго 8 шт., Чикен Темпура 8 шт., Темпура Тунец с Масаго 8 шт., Спайси Гриль Лосось 8 шт., Мини Огурец 8 шт., Мини Авокадо 8 шт.": ["Pishirilgan losos 8 dona, Pishirilgan tunets (masago) 8 dona, Chiken tempura 8 dona, Tempura tunets (masago) 8 dona, Spayssi gril losos 8 dona, Mini bodring 8 dona, Mini avokado 8 dona", "Baked salmon 8 pcs, Baked tuna with masago 8 pcs, Chicken tempura 8 pcs, Tempura tuna with masago 8 pcs, Spicy grilled salmon 8 pcs, Mini cucumber 8 pcs, Mini avocado 8 pcs"],
  "Спайси Тунец (8 шт.), Спайси Лосось (8 шт.), Спайси Чикен с Масаго (8 шт.), Спайси Гриль Лосось с Масаго (8 шт.)": ["Spayssi tunets 8 dona, Spayssi losos 8 dona, Spayssi chiken (masago) 8 dona, Spayssi gril losos (masago) 8 dona", "Spicy tuna 8 pcs, Spicy salmon 8 pcs, Spicy chicken with masago 8 pcs, Spicy grilled salmon with masago 8 pcs"],
  "Калифорния Куриная 8 шт., Чикен Темпура 8 шт., Спайси Тунец 8 шт., Спайси Чикен 8 шт.": ["Kaliforniya tovuqli 8 dona, Chiken tempura 8 dona, Spayssi tunets 8 dona, Spayssi chiken 8 dona", "California chicken 8 pcs, Chicken tempura 8 pcs, Spicy tuna 8 pcs, Spicy chicken 8 pcs"],
  "Фила Лайт (8 шт.), Мини Лосось (8 шт.), Суши Лосось (4 шт.)": ["Fila layt 8 dona, Mini losos 8 dona, Suşi losos 4 dona", "Philly light 8 pcs, Mini salmon 8 pcs, Salmon sushi 4 pcs"],
  "Калифорния Дабл Тунец (8 шт.), Калифорния Тунец (8 шт.), Манго-Туна (8 шт.), Мини Тунец (8 шт.), Сливочный Туна (8 шт.), Филадельфия с Тунцом (8 шт.), Туна Делюкс (8 шт.), Темпура Тунец с Масаго (8 шт.), Спайси Тунец (8 шт.), Запечённый Тунец (8 шт.), Суши Тунец (4 шт.)": ["Kaliforniya dabl tunets 8 dona, Kaliforniya tunets 8 dona, Mango-tunets 8 dona, Mini tunets 8 dona, Kremli tuna 8 dona, Filadelfiya (tunets) 8 dona, Tuna delyuks 8 dona, Tempura tunets (masago) 8 dona, Spayssi tunets 8 dona, Pishirilgan tunets 8 dona, Suşi tunets 4 dona", "California double tuna 8 pcs, California tuna 8 pcs, Mango tuna 8 pcs, Mini tuna 8 pcs, Creamy tuna 8 pcs, Philadelphia with tuna 8 pcs, Tuna deluxe 8 pcs, Tempura tuna with masago 8 pcs, Spicy tuna 8 pcs, Baked tuna 8 pcs, Tuna sushi 4 pcs"],
  "Калифорния Куриный (8 шт.), Мини Лосось (8 шт.), Киото (8 шт.), Опалённый Суши Лосось (4 шт.)": ["Kaliforniya tovuqli 8 dona, Mini losos 8 dona, Kioto 8 dona, Alangada suşi losos 4 dona", "California chicken 8 pcs, Mini salmon 8 pcs, Kyoto 8 pcs, Seared salmon sushi 4 pcs"],
  "Запечённые Гунканы с Жареным Лососем (2 шт.), Запечённые Гунканы с Курицей (2 шт.), Запечённые Гунканы с Тунцом (2 шт.), Запечённый Гунканы с Лососем (2 шт.), Запечённые Гунканы с Спайси Тунцом (2 шт.)": ["Pishirilgan gunkan (qovurilgan losos) 2 dona, Pishirilgan gunkan (tovuq) 2 dona, Pishirilgan gunkan (tunets) 2 dona, Pishirilgan gunkan (losos) 2 dona, Pishirilgan gunkan (spayssi tunets) 2 dona", "Baked gunkan with grilled salmon 2 pcs, Baked gunkan with chicken 2 pcs, Baked gunkan with tuna 2 pcs, Baked gunkan with salmon 2 pcs, Baked gunkan with spicy tuna 2 pcs"],
  "Чикен Темпура 8 шт., Темпура Тунец с Масаго 8 шт., Запечённый Гриль Лосось 8 шт., Мини Огурец 8 шт.": ["Chiken tempura 8 dona, Tempura tunets (masago) 8 dona, Pishirilgan gril losos 8 dona, Mini bodring 8 dona", "Chicken tempura 8 pcs, Tempura tuna with masago 8 pcs, Baked grilled salmon 8 pcs, Mini cucumber 8 pcs"],
  "Мини Огурец (8 шт.), Суши Тунец (4 шт.), Калифорния Куриный (8 шт.), Спайси Тунец (8 шт.)": ["Mini bodring 8 dona, Suşi tunets 4 dona, Kaliforniya tovuqli 8 dona, Spayssi tunets 8 dona", "Mini cucumber 8 pcs, Tuna sushi 4 pcs, California chicken 8 pcs, Spicy tuna 8 pcs"],
  "Фила Макс 8 шт., Сливочный Фила 8 шт., Токио 8 шт., Опалённая Филадельфия 8 шт., Манго-Туна 8 шт., Запечённый Лосось с Масаго 8 шт., Спайси Тунец с Масаго 8 шт., Темпура Тунец с Масаго 8 шт., Нью-Йорк 8 шт., Опалённый Суши Лосось 6 шт.": ["Fila maks 8 dona, Kremli Fila 8 dona, Tokio 8 dona, Alangada Filadelfiya 8 dona, Mango-tunets 8 dona, Pishirilgan losos (masago) 8 dona, Spayssi tunets (masago) 8 dona, Tempura tunets (masago) 8 dona, Nyu-York 8 dona, Alangada suşi losos 6 dona", "Philly max 8 pcs, Creamy Philly 8 pcs, Tokyo 8 pcs, Seared Philadelphia 8 pcs, Mango tuna 8 pcs, Baked salmon with masago 8 pcs, Spicy tuna with masago 8 pcs, Tempura tuna with masago 8 pcs, New York 8 pcs, Seared salmon sushi 6 pcs"],
  "Калифорния Куриная 8 шт., Калифорния Лосось 8 шт., Чикен Темпура 8 шт., Темпура Лосось 8 шт., Запечённый Чикен 8 шт., Запечённый Тунец 8 шт., Спайси Тунец 8 шт., Велвет 8 шт., Мини Огурец 8 шт., Мини Лосось 8 шт.": ["Kaliforniya tovuqli 8 dona, Kaliforniya losos 8 dona, Chiken tempura 8 dona, Tempura losos 8 dona, Pishirilgan chiken 8 dona, Pishirilgan tunets 8 dona, Spayssi tunets 8 dona, Velvet 8 dona, Mini bodring 8 dona, Mini losos 8 dona", "California chicken 8 pcs, California salmon 8 pcs, Chicken tempura 8 pcs, Tempura salmon 8 pcs, Baked chicken 8 pcs, Baked tuna 8 pcs, Spicy tuna 8 pcs, Velvet 8 pcs, Mini cucumber 8 pcs, Mini salmon 8 pcs"],
  "Фила Лайт (8 шт.), Калифорния Дабл Лосось (8 шт.), Суши Лосось (4 шт.), Мини Огурец (8 шт.)": ["Fila layt 8 dona, Kaliforniya dabl salmon 8 dona, Suşi losos 4 dona, Mini bodring 8 dona", "Philly light 8 pcs, California double salmon 8 pcs, Salmon sushi 4 pcs, Mini cucumber 8 pcs"],
  "Запечённый Чикен 8 шт., Темпура Лосось 8 шт., Спайси Тунец 8 шт.": ["Pishirilgan chiken 8 dona, Tempura losos 8 dona, Spayssi tunets 8 dona", "Baked chicken 8 pcs, Tempura salmon 8 pcs, Spicy tuna 8 pcs"],
  "Темпура Филадельфия 8 шт., Темпура Лосось с Масаго 8 шт., Чикен Темпура 8 шт., Запечённый Лосось 8 шт., Запечённый Тунец с Масаго 8 шт., Запечённый Чикен с Масаго 8 шт., Салмон Делюкс 8 шт., Спайси Чикен 8 шт., Мини Огурец 8 шт., Мини Лосось 8 шт.": ["Tempura Filadelfiya 8 dona, Tempura losos (masago) 8 dona, Chiken tempura 8 dona, Pishirilgan losos 8 dona, Pishirilgan tunets (masago) 8 dona, Pishirilgan chiken (masago) 8 dona, Salmon delyuks 8 dona, Spayssi chiken 8 dona, Mini bodring 8 dona, Mini losos 8 dona", "Tempura Philadelphia 8 pcs, Tempura salmon with masago 8 pcs, Chicken tempura 8 pcs, Baked salmon 8 pcs, Baked tuna with masago 8 pcs, Baked chicken with masago 8 pcs, Salmon deluxe 8 pcs, Spicy chicken 8 pcs, Mini cucumber 8 pcs, Mini salmon 8 pcs"],
  "Опалённая Филадельфия 8 шт., Манго-Туна 8 шт., Запечённый Тунец 8 шт., Велвет 8 шт., Мини Лосось 8 шт.": ["Alangada Filadelfiya 8 dona, Mango-tunets 8 dona, Pishirilgan tunets 8 dona, Velvet 8 dona, Mini losos 8 dona", "Seared Philadelphia 8 pcs, Mango tuna 8 pcs, Baked tuna 8 pcs, Velvet 8 pcs, Mini salmon 8 pcs"],
  "Филадельфия 8 шт., Салмон Хит 8 шт., Запечённый Тунец с Масаго 8 шт.": ["Filadelfiya 8 dona, Salmon xit 8 dona, Pishirilgan tunets (masago) 8 dona", "Philadelphia 8 pcs, Salmon hit 8 pcs, Baked tuna with masago 8 pcs"],
  "Филадельфия 8 шт., Калифорния Тунец 8 шт., Темпура Лосось 8 шт., Запечённый Чикен 8 шт., Нью-Йорк 8 шт., Мини Огурец 8 шт.": ["Filadelfiya 8 dona, Kaliforniya tunets 8 dona, Tempura losos 8 dona, Pishirilgan chiken 8 dona, Nyu-York 8 dona, Mini bodring 8 dona", "Philadelphia 8 pcs, California tuna 8 pcs, Tempura salmon 8 pcs, Baked chicken 8 pcs, New York 8 pcs, Mini cucumber 8 pcs"],
  "Запечённый Лосось с Масаго (8 шт.), Запечённый Тунец с Масаго (8 шт.), Запечённый Чикен (8 шт.), Запечённый Гриль Лосось (8 шт.)": ["Pishirilgan losos (masago) 8 dona, Pishirilgan tunets (masago) 8 dona, Pishirilgan chiken 8 dona, Pishirilgan gril losos 8 dona", "Baked salmon with masago 8 pcs, Baked tuna with masago 8 pcs, Baked chicken 8 pcs, Baked grilled salmon 8 pcs"],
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
    // 1b) Avvalgi xaritadan qolgan umumiy inglizcha nomni to'g'rilash:
    // "Сет Салмон" (1.7 kg) va "Сет Лосось" (500 g) ikkalasi ham 'Salmon set' edi.
    // Faqat hali admin o'z tarjimasini yozmagan qatorlarga tegadi.
    const RENAMES = [
      { ru: 'Сет Салмон', from: 'Salmon set', to: 'Salmon set XL' },
      { ru: 'Сет Лосось', from: 'Salmon set', to: 'Salmon set small' },
    ];
    for (const r of RENAMES) {
      await pool.query(
        'UPDATE menu_items SET t_en = $2 WHERE t_ru = $1 AND t_en = $3 AND name_en IS NULL',
        [r.ru, r.to, r.from]
      );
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
    // 3) Tavsiflar: DESC_MAP bo'yicha, d_uz/d_en hali ruschaga teng bo'lgan qatorlar.
    const drows = (await pool.query(
      `SELECT id, d_ru FROM menu_items
       WHERE d_ru IS NOT NULL AND length(trim(d_ru)) > 0
         AND (d_uz IS NULL OR d_uz = d_ru OR d_en IS NULL OR d_en = d_ru)`
    )).rows;
    let descs = 0;
    for (const r of drows) {
      const m = DESC_MAP[norm(r.d_ru)];
      if (!m) continue;
      await pool.query(
        `UPDATE menu_items SET
           d_uz = CASE WHEN d_uz IS NULL OR d_uz = d_ru THEN $1 ELSE d_uz END,
           d_en = CASE WHEN d_en IS NULL OR d_en = d_ru THEN $2 ELSE d_en END
         WHERE id = $3`,
        [m[0], m[1], r.id]
      );
      descs++;
    }
    return { names: applied, descs };
  } catch (e) {
    console.error('menu translations', e && e.message);
    return null;
  }
}
