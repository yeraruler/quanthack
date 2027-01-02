// Диалог: решает, что ответить. Цены, суммы и названия подставляет только код из базы.
import { toEn, buttonEn } from './en-text.js';
import { BY_ID, MENU, R, RESTAURANTS, DELIVERY, INGR, contains, ofRest, title as nameRu, TFF, WOK, FRI, NAN, AFS, FAM, SAR, TRA } from './menu.js';
import { parse, FAM_BY, CUISINES, GENERIC, findDish } from './nlu.js';
import { norm, money } from './text.js';
import { estimate, recommend, cheapest, companyDish, comboFor, upsell, groups, total, merge, allowed, has, freeFrom, defaultItem, servable, WHY, why, serves, CUISINE_MAP, STAR, FIRST } from './recommend.js';
import { nowMin, nearest, fits, resolveTime, when, clock, isOpen, hoursText, LEAD, minOf, dayOf } from './hours.js';

// На последнем шаге сверяем всю исходную реплику, до перевода или пересказа моделью.
const FINAL_YES = new Set([
  'да', 'да, оформить', 'подтверждаю', 'оформить', 'да, всё верно',
  'иә', 'ия', 'иә, рәсімдеу', 'растаймын',
  'yes', 'yes, place order', 'place order', 'confirm', 'i confirm',
]);
const MAXQ = 50, MAXP = 60;
export const newSession = (id, channel = 'web', home = null) => ({ id, channel, home, lang: 'ru', step: 'idle', prefs: home ? { restaurant: home } : {}, // home: гость пишет на номер этого кафе
  cart: [], auto: false, shown: [], await: [], pending: null, extraId: null, upsold: false, d: {}, notes: [], last: Date.now() });

const INGN = (k, l) => (k.startsWith('x:') ? `«${k.slice(2)}…»` : k === 'raw' ? (l === 'kz' ? 'шикі балық' : 'сырая рыба') : k === 'pork' ? (l === 'kz' ? 'шошқа еті' : 'свинина') : INGR[k][l === 'kz' ? 1 : 0]);
const GEN = { mustard: 'горчицы', milk: 'молочного', nuts: 'орехов', egg: 'яиц', fish: 'рыбы', seafood: 'морепродуктов', gluten: 'глютена', onion: 'лука', garlic: 'чеснока', mushroom: 'грибов', tomato: 'помидоров', cucumber: 'огурцов', sesame: 'кунжута', soy: 'сои', honey: 'мёда', greens: 'зелени', carrot: 'моркови', pepper: 'болгарского перца', cheese: 'сыра', beef: 'говядины', mutton: 'баранины', horse: 'конины', chicken: 'курицы', mayo: 'майонеза', eggplant: 'баклажана', raw: 'сырой рыбы', pork: 'свинины' };
let EN = false; // для английского ставим метку вместо названия, перевод подставит toEn()
const title = (m) => (EN ? `⟦${m.id}⟧` : nameRu(m)), about = (m) => (EN ? `⟦#${m.id}⟧` : (m.description || m.composition || ''));
const nm = (m) => `«${title(m).replace(/[«»]/g, '"')}»`;
const line = (x) => { const m = BY_ID[x.id]; return `• ${EN ? `⟦+${m.id}⟧` : title(m)}${x.qty > 1 ? ` × ${x.qty}` : ''} — ${money(m.price * x.qty)}${x.qty > 1 ? ` (${money(m.price)}/шт)` : ''}`; };
const plural = (n, a, b, c) => (n % 10 === 1 && n % 100 !== 11 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? b : c);
const people = (n, l) => (l === 'kz' ? `${n} адамға` : n === 1 ? 'на одного' : `на ${n} ${plural(n, 'человека', 'человека', 'человек')}`);
const restList = (l) => RESTAURANTS.map((r) => `• *${r.name}* — ${WHY[r.name][l === 'kz' ? 1 : 0]} (${hoursText(r.name)})`).join('\n');
const REST_IN = { [TFF]: 'Taksim Fast Food', [WOK]: 'Wok Point' };

// Нажатие на карточку: гость выбрал конкретное блюдо, угадывать по названию не нужно
function picked(m, qty) {
  const p = parse('', { await: [] });
  return Object.assign(p, { want: true, picked: true, unknown: null, odd: [], dishes: [{ items: [m], pool: [m], missing: [], inRest: true, rest: m.restaurant, fam: null, strong: true, text: title(m), qty: qty || null }] });
}

// ---------- меню с фото, открытое из WhatsApp ----------
// Гость меняет корзину на странице, бот молчит. Кнопка «Готово» возвращает в чат с одной из этих фраз, и разговор идёт дальше
export const MENU_DONE = { ru: 'Готово, блюда выбраны', kz: 'Дайын, тағамдар таңдалды', en: 'Done, dishes chosen' };
const DONE = new Set(['готово', 'дайын', 'done', ...Object.values(MENU_DONE).map((x) => x.toLowerCase())]);
export const isMenuDone = (t) => DONE.has(String(t).trim().toLowerCase().replace(/[.!]+$/, ''));
export function setFromMenu(s, id, qty) {
  if (s.step === 'placed') { if (!qty) return; Object.assign(s, newSession(s.id, s.channel, s.home), { lang: s.lang, mask: s.mask }); } // прошлый заказ уже у оператора: начинаем новый
  const x = s.cart.find((c) => c.id === id); qty = Math.min(qty, MAXQ);
  if (s.extraId === id && qty !== 1) s.extraId = null;
  if (x) x.qty = qty; else if (qty && s.cart.length < 40) s.cart.push({ id, qty });
  s.cart = s.cart.filter((c) => c.qty); s.auto = false; s.choice = null; s.pending = null;
  if (!s.cart.length) { s.step = 'idle'; s.await = []; return; }
  if (!['checkout', 'confirm'].includes(s.step)) s.step = 'offer';
  s.pending = { k: 'accept' }; // после «да» в чате бот продолжит оформление
}

// act: { id, qty?, add? } — нажатие в веб-чате или WhatsApp. Без qty это выбор карточки, с qty новое количество в заказе,
// add: добавить из меню ресторана, ничего не заменяя
export function handle(s, text, { now = nowMin(), store, parsed, offtopic, act, menu, selected } = {}) {
  let swap = null;
  if (act && act.qty == null && !act.add && s.step !== 'placed') { // вариант из окна заменяет предыдущий, количество сохраняется
    const old = s.choice?.includes(act.id) && allowed(BY_ID[act.id], s.prefs) && s.cart.find((x) => s.choice.includes(x.id));
    if (old && old.id !== act.id) { swap = BY_ID[act.id].kind === 'company' ? 1 : old.qty; s.cart = s.cart.filter((x) => x !== old); }
  }
  const p = parsed || (act ? picked(BY_ID[act.id], swap) : parse(text, { await: s.await }));
  let cards = null;
  if (selected) s.lang = selected;
  else if (p.en) { if (p.en === 2 || (p.en === 1 && !s.said)) s.lang = 'en'; } else if (p.kz > p.ru) s.lang = 'kz'; else if (p.ru > p.kz) s.lang = 'ru';
  if (!act) s.said = true;
  EN = s.lang === 'en';
  const kz = s.lang === 'kz';
  const L = (ru, k) => (kz ? k : ru);
  const out = [];
  const say = (ru, k) => { out.push(L(ru, k)); };
  const buttons = [];
  // два удобных времени кнопками, только те, к которым рестораны заказа точно успеют
  const slots = () => { if (d.day === 1 || !s.cart.length) return []; const type = d.type || 'delivery', a = Math.ceil((nearest(orderRests(), type, now, now, d.branch) + 15) / 30) * 30; return [a, a + 60].filter((t) => dayOf(t) === dayOf(now) && orderRests().every((r) => fits(r, type, t, now, d.branch))).map((t) => { const x = `${Math.floor(minOf(t) / 60)}:${String(minOf(t) % 60).padStart(2, '0')}`; return [x, x]; }); };
  const btn = (...b) => { buttons.push(...b.map(([ru, k]) => L(ru, k))); };
  const q = s.prefs, d = s.d;
  const log = (m, k) => store?.count(m, k);
  const overLimit = (cart = s.cart) => q.limit != null && estimate(cart, d).minimum > q.limit;
  const blocked = () => {
    s.pending = null; s.step = 'offer'; s.await = [];
    buttons.length = 0;
    if (d.type !== 'pickup' && total(s.cart) <= q.limit) btn(['Самовывоз', 'Өзім алып кетемін']);
    btn(['Дешевле', 'Арзанырақ'], ['Позвать оператора', 'Операторды шақыру']);
    return finish();
  };
  const done = () => { if (!out.some(Boolean)) { reprompt(); if (!out.some(Boolean)) say('Хорошо. Что подобрать? Напишите кухню или блюдо, сколько вас и бюджет.', 'Жақсы. Не таңдайын? Қандай ас немесе тағам, неше адам, бюджет қандай?'); } return finish(); };
  const finish = () => {
    if (s.extraId && !s.cart.some(x => x.id === s.extraId && x.qty === 1)) s.extraId = null;
    if (!buttons.length && s.step === 'placed') btn(['Где мой заказ?', 'Тапсырысым қайда?'], ['Новый заказ', 'Жаңа тапсырыс']); // тупиков без кнопок не оставляем
    else if (!buttons.length && !cards && !s.cart.length && !s.pending && !s.await.length) btn(['Что-нибудь до 5 000 ₸', '5 000 ₸ дейін бірдеңе'], ['Казахская кухня', 'Қазақ асы'], ...(p.info?.rests ? [] : [['Какие есть рестораны?', 'Қандай мейрамханалар бар?']]));
    let text = out.filter(Boolean).join('\n\n'), b = [...new Set(buttons)].slice(0, 3);
    if (EN) { text = toEn(text, { address: d.address }); b = b.map(buttonEn); if (cards) cards.title = toEn(cards.title); }
    if (s.cart.length && q.limit != null && s.prefs === q) {
      const { minimum, courier } = estimate(s.cart, d);
      const price = money(minimum), cap = money(q.limit);
      const uncertain = courier || (d.type !== 'pickup' && !d.zone);
      const info = EN ? `Total from ${price}. Limit ${cap}.` : L(`Всего от ${price}. Лимит ${cap}.`, `Жалпы ${price} бастап. Шек ${cap}.`);
      const caveat = EN ? 'The operator must verify the courier fee and stay within the limit.' : L('Тариф курьера уточнит оператор. Выше лимита заказ не подтвердим.', 'Курьер ақысын оператор нақтылайды. Шектен асса, тапсырыс расталмайды.');
      const stop = EN ? 'Over limit. Choose a cheaper option, pickup or ask an operator.' : L('Лимит превышен. Выберите дешевле, самовывоз или помощь оператора.', 'Шектен асты. Арзанырақ нұсқаны, өзіңіз алып кетуді немесе оператор көмегін таңдаңыз.');
      text = [text, info, uncertain && caveat, overLimit() && stop].filter(Boolean).join('\n');
    }
    return { text, buttons: b, ...(cards && { cards }) };
  };
  const window_ = (head, list, mode = 'add') => { if (list.length > 1) s.more = [...new Set(list.map((m) => m.id))].slice(0, 24); const ids = [...new Set(list.map((m) => m.id))].slice(0, 12); if (ids.length > 1) cards = { title: head, ids, mode }; return !!cards; };
  // то же блюдо в других видах: сначала из того же ресторана, закрытые сейчас в конце
  const variants = (x, it) => [it, ...x.items.filter((m) => m !== it && allowed(m, q) && !(q.budget && m.price > q.budget && it.price <= q.budget)).sort((a, b) => (b.restaurant === it.restaurant) - (a.restaurant === it.restaurant) || servable(b.restaurant, qNow(), now) - servable(a.restaurant, qNow(), now) || a.price - b.price)];
  // Автоподбор строит набор одного ресторана. Проверяем готовую корзину отдельно.
  const foodBudget = () => {
    if (q.limit == null) return q.budget;
    const reserve = d.type !== 'pickup' && q.limit < freeFrom(d.zone) ? DELIVERY.courier_from_kzt : 0;
    return Math.min(q.budget ?? Infinity, Math.max(0, q.limit - reserve));
  };
  const qNow = () => ({ ...q, budget: foodBudget(), t: d.t, type: d.type, zone: d.zone, shown: new Set(s.shown) });
  store?.stat('messages');

  // --- общие тексты ---
  const deliveryText = (g, zone, type) => {
    if (type === 'pickup') return '';
    const free = freeFrom(zone);
    return g.total >= free ? L('доставка бесплатная', 'жеткізу тегін') : L(`курьер от ${money(DELIVERY.courier_from_kzt)}, точную цену назовёт оператор`, `курьер ${money(DELIVERY.courier_from_kzt)} бастап, нақты бағасын оператор айтады`);
  };
  const cartText = (cart = s.cart) => {
    const g = groups(cart);
    return g.map((x) => `${g.length > 1 ? `*${x.restaurant}* — ${money(x.total)}\n` : ''}${x.items.map(line).join('\n')}`).join('\n');
  };
  const allergyNote = () => {
    const list = [...(q.allergens || [])];
    if (list.length || q.allergy) return L(`Аллергия${list.length ? ` (${list.map((k) => INGN(k, 'ru')).join(', ')})` : ''}: в базе только главные ингредиенты, полного состава и данных о следах аллергенов нет. Гарантировать безопасность не могу, поэтому передал вопрос оператору: до его ответа не ешьте блюдо.`,
      `Аллергия${list.length ? ` (${list.map((k) => INGN(k, 'kz')).join(', ')})` : ''}: базада тек негізгі ингредиенттер бар, толық құрамы жоқ. Қауіпсіздігіне кепілдік бере алмаймын, сұрақты операторға жеткіздім: ол жауап бергенше тағамды жемеңіз.`);
    const ex = q.exclude || [];
    if (ex.length) return L(`Без ${ex.map((k) => GEN[k] || INGN(k, 'ru')).join(', ')}: беру только блюда, где этого нет в описании. Полного состава в базе нет, поэтому добавлю пометку для кухни, оператор подтвердит.`, `«${ex.map((k) => INGN(k, 'kz')).join(', ')}» жоқ: сипаттамасында ол көрсетілмеген тағамдарды таңдадым. Толық құрамы базада жоқ, сондықтан асханаға белгі қоямын, оператор растайды.`);
    if (q.veg) return L(`Подобрал блюда, где в описании нет мяса и рыбы${q.vegan ? ', молочного и яиц' : ''}. Бульоны и соусы в базе расписаны не всегда, оператор уточнит у кухни.`, `Сипаттамасында ет пен балық жоқ тағамдарды таңдадым${q.vegan ? ' (сүт пен жұмыртқасыз)' : ''}. Сорпа мен тұздық құрамы толық жазылмаған, оператор асханадан нақтылайды.`);
    return '';
  };
  const spicyNote = (cart) => {
    if (q.spicy !== false) return '';
    const warn = cart.map((x) => BY_ID[x.id]).filter((m) => m.spiciness_note && !m.spicy && /остр|перец|перч|чили/i.test(m.spiciness_note) && /пода|отдель|соус/i.test(m.spiciness_note));
    return L(`В меню эти блюда отмечены как неострые, оператор это подтвердит.${warn.length ? ` К ${warn.map(nm).join(', ')} могут подать острое отдельно.` : ''}`, `Мәзірде бұл тағамдар ащы емес деп белгіленген, оператор растайды.${warn.length ? ` ${warn.map(nm).join(', ')} тағамына ащы бөлек берілуі мүмкін.` : ''}`);
  };

  // --- шаги оформления ---
  const orderRests = () => groups(s.cart).map((g) => g.restaurant);
  const applyTime = (announce = true) => {
    // true: время в порядке; false: уже задали вопрос
    if (!d.req) return true;
    if (!s.cart.length) return true;
    const type = d.type || 'delivery', rs = orderRests();
    const x = resolveTime(d.req, now);
    if (x.dayOnly != null) { d.day = x.dayOnly; d.req = null; d.t = null; return true; }
    if (x.asap) { d.t = nearest(rs, type, now, now, d.branch); d.req = null; d.asap = true; if (announce && d.t > now + 180 && s.saidT !== d.t) { const why = rs.length === 1 && noCourier(rs[0], d.t); if (why) say(why, why); else say(`Сейчас приготовить не успеем. Ближайшее время: ${when(d.t, now)}.`, `Қазір үлгермейміз. Ең жақын уақыт: ${when(d.t, now, 'kz')}.`); } return true; }
    let t = x.t; if (d.day && d.req.day == null && !d.req.in) t += d.day * 1440;
    if (rs.every((r) => fits(r, type, t, now, d.branch))) { d.t = t; d.req = null; return true; }
    const near = nearest(rs, type, now, t < now ? now : t, d.branch);
    const early = nearest(rs, type, now, now, d.branch);
    const alt = t < now + LEAD ? early : near;
    let ru, k;
    const bad = rs.find((r) => !fits(r, type, t, now, d.branch));
    if (t < now) { ru = `Время ${clock(t)} сегодня уже прошло.`; k = `Бүгін ${clock(t)} өтіп кетті.`; } else if (t < now + LEAD) { ru = `К ${clock(t)} не успеем: на приготовление и доставку нужно не меньше ${LEAD} минут.`; k = `${clock(t)}-ге үлгермейміз: дайындау мен жеткізуге кемінде ${LEAD} минут керек.`; } else if (type === 'delivery' && (minOf(t) < 600 && minOf(t) > 0)) { ru = `В ${clock(t)} доставки нет: она работает с 10:00 до 24:00.`; k = `${clock(t)}-де жеткізу жоқ: ол 10:00–24:00 аралығында жұмыс істейді.`; } else { ru = `К ${clock(t)} не получится: ${bad} работает ${hoursText(bad)}, и после открытия кухне нужен час.`; k = `${clock(t)}-ге болмайды: ${bad} жұмыс уақыты ${hoursText(bad)}, ашылғаннан кейін асханаға бір сағат керек.`; }
    if (!isOpen(bad, t) && !ru.includes(hoursText(bad))) {
      say(`К ${clock(t)} ${bad} заказ выдать не сможет (работает ${hoursText(bad)}).`, `${clock(t)}-ге ${bad} тапсырыс бере алмайды (${hoursText(bad)}).`);
    }
    say(`${ru} Ближайшее реальное время: *${when(alt, now)}*. Подойдёт?`, `${k} Ең жақын нақты уақыт: *${when(alt, now, 'kz')}*. Сәйкес пе?`);
    s.pending = { k: 'time', t: alt }; d.req = null; d.t = null; s.await = ['time'];
    btn([`Да, к ${clock(alt)}`, `Иә, ${clock(alt)}`], ['Другое время', 'Басқа уақыт']);
    return false;
  };
  const missing = () => {
    const m = [];
    if (!d.type) m.push('type');
    if (d.type === 'delivery') { if (!d.address) m.push('address'); if (!d.zone) m.push('zone'); }
    if (d.type === 'pickup' && orderRests().includes(TRA) && d.branch == null) m.push('branch');
    if (!d.t) m.push('time');
    if (!d.pay) m.push('pay');
    return m;
  };
  const askMissing = () => { // один короткий вопрос за раз, но готовы принять и остальное, если гость напишет сразу
    const m = missing(); s.await = m; s.step = 'checkout'; if (!m.length) return;
    if (d.t && m[0] === 'address' && m.includes('pay')) return say('Напишите адрес и способ оплаты.', 'Мекенжай мен төлем түрін жазыңыз.');
    const A = {
      type: ['Доставка или самовывоз?', 'Жеткізу ме, өзіңіз алып кетесіз бе?', ['Доставка', 'Жеткізу'], ['Самовывоз', 'Өзім алып кетемін']],
      address: ['Напишите адрес доставки: улица, дом, квартира.', 'Жеткізу мекенжайын жазыңыз: көше, үй, пәтер.'],
      zone: ['Это по городу или за город (Нур-Сити, Келешек, Заречный, пригород)?', 'Қала іші ме, әлде қала сырты ма (Нұр-Сити, Келешек, Заречный, қала маңы)?', ['По городу', 'Қала іші'], ['За город', 'Қала сырты']],
      branch: ["Traveler's Coffee: пр. Абилкайыр-хана, 67 или 52а?", "Traveler's Coffee: Әбілқайыр хан даңғылы, 67 ме, 52а ма?", ['67', '67'], ['52а', '52а']],
      time: [d.day === 1 ? 'К какому времени завтра?' : 'К какому времени?', d.day === 1 ? 'Ертең сағат нешеге?' : 'Сағат нешеге?', ['Как можно скорее', 'Тезірек'], ...slots()],
      pay: ['Как оплатите: наличные, карта или Kaspi?', 'Қалай төлейсіз: қолма-қол, карта немесе Kaspi?', ['Наличные', 'Қолма-қол'], ['Карта', 'Карта'], ['Kaspi', 'Kaspi']],
    };
    const [ru, k, ...b] = A[m[0]]; say(ru, k); btn(...b);
  };
  const PAY = { cash: ['наличные', 'қолма-қол'], card: ['карта', 'карта'], kaspi: ['Kaspi', 'Kaspi'] };
  const confirmText = () => {
    s.step = 'confirm'; s.await = []; s.pending = { k: 'confirm' };
    const g = groups(s.cart), sum = total(s.cart);
    const lines = [L('*Проверьте заказ:*', '*Тапсырысты тексеріңіз:*'), g.map((x) => `*${x.restaurant}*\n${x.items.map(line).join('\n')}${g.length > 1 ? `\n${L('Сумма', 'Сомасы')}: ${money(x.total)}` : ''}${d.type === 'delivery' ? `\n${deliveryText(x, d.zone, d.type)}` : ''}`).join('\n\n')];
    const { courier: pays, minimum } = estimate(s.cart, d);
    lines.push(L(`*Итого за блюда: ${money(sum)}*${pays ? ` + курьер от ${money(pays)}` : ''}`, `*Тағамдар үшін барлығы: ${money(sum)}*${pays ? ` + курьер ${money(pays)} бастап` : ''}`));
    const where = d.type === 'delivery' ? L(`Доставка: ${d.address} (${d.zone === 'suburb' ? 'за город' : 'по городу'})`, `Жеткізу: ${d.address} (${d.zone === 'suburb' ? 'қала сырты' : 'қала іші'})`) : L('Самовывоз: ', 'Өзіңіз алып кетесіз: ') + g.map((x) => `${x.restaurant}, ${R[x.restaurant].branches[x.restaurant === TRA ? d.branch : 0].address}`).join('; ');
    lines.push(`${where}\n${L('Время', 'Уақыты')}: ${when(d.t, now, s.lang)}\n${L('Оплата', 'Төлем')}: ${PAY[d.pay][kz ? 1 : 0]}${L(' (в прототипе имитируется)', ' (прототипте имитация)')}`);
    const notes = noteList(); if (notes.length) lines.push(L('Пометка оператору: ', 'Операторға белгі: ') + notes.join('; '));
    if (pays && q.limit == null && q.budget != null && minimum > q.budget) {
      lines.push(L(`С доставкой от ${money(minimum)}, это выше бюджета на блюда ${money(q.budget)}.`, `Жеткізумен кемінде ${money(minimum)}, бұл тағамға бөлінген ${money(q.budget)} бюджеттен жоғары.`));
    } else if (q.budget && sum > q.budget) lines.push(L(`Это на ${money(sum - q.budget)} больше названного бюджета.`, `Бұл айтылған бюджеттен ${money(sum - q.budget)} көп.`));
    lines.push(L('Итоговую цену подтвердит оператор. Всё верно, оформляем?', 'Соңғы бағаны оператор растайды. Бәрі дұрыс па, рәсімдейміз бе?'));
    out.push(lines.join('\n\n')); buttons.length = 0;
    btn(['Да, оформить', 'Иә, рәсімдеу'], ['Изменить', 'Өзгерту'], ['Отменить', 'Бас тарту']);
  };
  const noteList = (ru = false) => { // ru: пометки для оператора всегда на русском
    const n = [];
    if (ru && q.limit != null) n.push(`Всего не более ${money(q.limit)} с учётом доставки`);
    if (q.allergy || q.allergens?.length) n.push('АЛЛЕРГИЯ' + (q.allergens?.length ? ': ' + q.allergens.map((k) => INGN(k, 'ru')).join(', ') : ''));
    if (q.exclude?.length) n.push('без: ' + q.exclude.map((k) => INGN(k, 'ru')).join(', '));
    if (q.veg) n.push(q.vegan ? 'веганское' : 'вегетарианское' + (q.vegCount ? ` на ${q.vegCount}` : ''));
    if (q.spicy === false) { n.push('неострое'); if (s.cart.some(({ id }) => /остр|перец|перч|чили/i.test(BY_ID[id]?.spiciness_note || '') && /пода|отдель|соус/i.test(BY_ID[id]?.spiciness_note || ''))) n.push('без острого перца и острых соусов, уточнить у кухни'); }
    for (const x of s.cart) if (BY_ID[x.id].conflict) n.push(`${ru ? nameRu(BY_ID[x.id]) : title(BY_ID[x.id])}: название и описание на сайте расходятся, уточнить`);
    return [...new Set([...n, ...s.notes])];
  };
  const removeConflicts = () => {
    const bad = s.cart.filter((x) => !allowed(BY_ID[x.id], q));
    if (bad.length) {
      s.cart = s.cart.filter((x) => !bad.includes(x));
      say(`Под ваши ограничения не подходит: ${bad.map((x) => nm(BY_ID[x.id])).join(', ')}. Убрал из заказа.`, `Шектеулеріңізге сай емес: ${bad.map((x) => nm(BY_ID[x.id])).join(', ')}. Тапсырыстан алып тастадым.`);
    }
    return bad.length;
  };
  const proceed = () => { // после согласия гостя: допродажа один раз, затем недостающие данные, затем подтверждение
    // последний рубеж: ограничение могли назвать уже после выбора блюд
    if (removeConflicts()) {
      if (!s.cart.length) { s.pending = null; return suggest(); }
      out.push(`${cartText()}\n*${L('Итого', 'Барлығы')}: ${money(total(s.cart))}*`);
    }
    if (overLimit()) return blocked();
    if (!applyTime()) return done();
    if (!s.upsold) {
      s.upsold = true;
      const u = upsell(s.cart, q, d.type, d.zone, s.offered);
      if (u && !overLimit([...s.cart, { id: u.id, qty: 1 }])) {
        const m = BY_ID[u.id]; store?.stat('upsellShown');
        s.pending = { k: 'upsell', id: u.id };
        const over = u.over ? L(` Это на ${money(u.over)} выше вашего бюджета, добавлю только с вашего согласия.`, ` Бұл бюджетіңізден ${money(u.over)} артық, тек келісіміңізбен қосамын.`) : '';
        if (u.closes) {
          const compare = (zone) => {
            const before = estimate(s.cart, { zone }).minimum;
            const { minimum, courier } = estimate([...s.cart, { id: m.id, qty: 1 }], { zone });
            const diff = minimum - before;
            const fee = courier ? (EN ? `, courier from ${money(courier)}` : L(`, курьер от ${money(courier)}`, `, курьер ақысы ${money(courier)} бастап`)) : '';
            const warning = q.limit != null && minimum > q.limit ? (EN ? ' Over your limit.' : L(' Выше лимита.', ' Шектен асады.')) : '';
            return `${money(before)} → ${money(minimum)} (${diff < 0 ? '−' : diff > 0 ? '+' : ''}${money(Math.abs(diff))})${fee}.${warning}`;
          };
          const other = d.zone ? '' : '\n' + (EN ? 'Outside the city' : L('За город', 'Қала сыртына')) + ' ' + compare('suburb');
          const label = EN ? 'Minimum with delivery' : L('Минимум с доставкой', 'Жеткізумен ең төменгі сома');
          const check = EN ? 'The operator will verify the total.' : L('Итог уточнит оператор.', 'Нақты соманы оператор растайды.');
          say(`*${m.restaurant}* · Доставка ${d.zone === 'suburb' ? 'за город' : 'по городу'} бесплатная от ${money(freeFrom(d.zone))}, не хватает ${money(u.gap)}. Добавить ${nm(m)} за ${money(m.price)}?${over}`, `*${m.restaurant}* · ${d.zone === 'suburb' ? 'Қала сыртына' : 'Қала ішінде'} жеткізу ${money(freeFrom(d.zone))} бастап тегін, ${money(u.gap)} жетпей тұр. ${nm(m)} (${money(m.price)}) қосайын ба?${over}`);
          out.push(`${label} ${compare(d.zone)}${other} ${check}`);
        } else say(`${m.kind === 'drink' ? 'К заказу хорошо подойдёт напиток' : m.kind === 'dessert' ? 'На десерт советую' : 'Можно добавить'}: ${nm(m)} за ${money(m.price)}. Добавить?${over}`, `Тапсырысқа ${nm(m)} (${money(m.price)}) жақсы үйлеседі. Қосайын ба?${over}`);
        s.step = 'checkout'; s.await = missing(); if (d.type === 'delivery' && d.t && !d.address && !d.pay) askMissing(); // как в примере из кейса: адрес и оплата одной фразой
        buttons.length = 0; btn(['Да, добавить', 'Иә, қосыңыз'], ['Без добавок', 'Қоспай-ақ']);
        return done();
      }
    }
    if (missing().length) { askMissing(); return done(); }
    confirmText(); return done();
  };
  const reprompt = () => { // напоминаем, на чём остановились
    if (overLimit()) { btn(['Дешевле', 'Арзанырақ'], ['Позвать оператора', 'Операторды шақыру']); return; }
    if (s.step === 'offer' && s.cart.length) { say(`Ваш набор: ${money(total(s.cart))}. Оформляем?`, `Жиынтығыңыз: ${money(total(s.cart))}. Рәсімдейміз бе?`); btn(['Оформить', 'Рәсімдеу'], ['Другой вариант', 'Басқа нұсқа']); } else if (s.step === 'checkout' && s.cart.length) { if (missing().length) askMissing(); else confirmText(); } else if (s.step === 'confirm' && s.channel === 'whatsapp' && s.pending?.k === 'confirm' && !s.pending.waAccepted) confirmText();
    else if (s.step === 'confirm') { say('Оформляем заказ?', 'Тапсырысты рәсімдейміз бе?'); btn(['Да, оформить', 'Иә, рәсімдеу'], ['Изменить', 'Өзгерту']); }
  };

  // Ресторан открыт, но курьер уже не успеет: называем настоящую причину и самовывоз, если он возможен
  const noCourier = (r, t) => {
    const ask = d.req && !d.req.asap && d.req.h != null ? resolveTime(d.req, now) : null;
    if (ask?.t >= now + LEAD) { // гость назвал время, когда закрыто
      const c = clock(ask.t), own = d.type !== 'pickup', alone = own && !d.type && fits(r, 'pickup', ask.t, now, d.branch);
      return [L(`К ${c} не получится: ${own ? 'доставка работает 10:00–24:00, ' : ''}${r} открыт ${hoursText(r)}.`, `${c}-ге болмайды: ${own ? 'жеткізу 10:00–24:00, ' : ''}${r} ${hoursText(r)} жұмыс істейді.`), L(`Ближайшее время: ${when(t, now)}.`, `Ең жақын уақыт: ${when(t, now, 'kz')}.`), alone ? L(`Самовывоз к ${c} возможен.`, `${c}-ге өзіңіз алып кете аласыз.`) : ''].filter(Boolean).join(' ');
    }
    if (d.type === 'pickup' || !isOpen(r, now)) return '';
    const pick = nearest(r, 'pickup', now);
    return [L(`Сейчас привезти уже не успеем: доставка работает 10:00–24:00, а на заказ нужно не меньше 60 минут. Ближайшая доставка: ${when(t, now)}.`, `Қазір жеткізіп үлгермейміз: жеткізу 10:00–24:00, ал тапсырысқа кемінде 60 минут керек. Ең жақын жеткізу: ${when(t, now, 'kz')}.`), pick <= now + LEAD + 5 ? L(`Самовывоз можно ${when(pick, now)}.`, `Өзіңіз алып кетсеңіз: ${when(pick, now, 'kz')}.`) : ''].filter(Boolean).join(' ');
  };
  // Вечером доставка уже не успевает, а самовывоз ещё возможен: предупреждаем сразу
  const lateNote = (r) => {
    if (d.t || d.type === 'pickup') return '';
    const del = nearest(r, 'delivery', now), pick = nearest(r, 'pickup', now);
    if (del <= now + LEAD + 5 || pick > now + LEAD + 5) return '';
    return L(`Доставка сегодня уже не успеет (до 24:00), ближайшая: ${when(del, now)}. Самовывоз можно ${when(pick, now)}.`, `Бүгін жеткізу үлгермейді (24:00-ге дейін), ең жақыны: ${when(del, now, 'kz')}. Өзіңіз алып кетсеңіз: ${when(pick, now, 'kz')}.`);
  };
  // Гость назвал время вместе с пожеланием: невозможное время поправляем до выбора блюд
  const timeIntro = (r) => {
    if (!d.req || d.req.asap) return '';
    const x = resolveTime(d.req, now); if (!x.t || x.t >= now + LEAD) return '';
    if (!isOpen(r, x.t)) say(`К ${clock(x.t)} ${r} заказ выдать не сможет (работает ${hoursText(r)}).`, `${clock(x.t)}-ге ${r} тапсырыс бере алмайды (${hoursText(r)}).`);
    const t = nearest(r, d.type || 'delivery', now), own = d.type ? t : nearest(r, 'pickup', now); d.req = { asap: true }; d.t = null; s.saidT = t;
    return L(`${x.t < now ? `Время ${clock(x.t)} сегодня уже прошло` : `К ${clock(x.t)} не успеем`}: на приготовление и доставку нужно не меньше ${LEAD} минут. Ближайшее реальное время: *${when(t, now)}*.${own < t - 30 ? ` Самовывоз можно ${when(own, now)}.` : ''}`, `${clock(x.t)}-ге үлгермейміз: дайындау мен жеткізуге кемінде ${LEAD} минут керек. Ең жақын нақты уақыт: *${when(t, now, 'kz')}*.${own < t - 30 ? ` Өзіңіз алып кетсеңіз: ${when(own, now, 'kz')}.` : ''}`);
  };

  // --- предложение набора ---
  const present = (opt, alt, { intro } = {}) => {
    s.cart = opt.items; s.choice = null; s.auto = true; s.step = 'offer'; s.pending = { k: 'accept' }; s.await = []; s.upsold = false;
    s.alt = alt ? alt.items : null; s.topicFam = null;
    s.shown = [...new Set([...s.shown, ...opt.items.map((x) => x.id)])].slice(-40);
    log('queries', opt.restaurant);
    const n = q.people || 1, r = opt.restaurant;
    const b = R[r].branches[0].address.split(',').slice(0, r === TFF || r === WOK || r === FRI ? 1 : 2).join(',');
    const perPerson = n > 1 ? L(`, около ${money(opt.total / n)} на человека`, `, адам басына шамамен ${money(opt.total / n)}`) : '';
    const t = [];
    if (intro) t.push(intro);
    const ti = timeIntro(opt.restaurant) || lateNote(opt.restaurant); if (ti && !intro) t.push(ti);
    t.push(L(`Советую *${r}* — ${why(r, q.cuisine)[0]} (${b}).`, `*${r}* ұсынамын — ${why(r, q.cuisine)[1]} (${b}).`));
    t.push(`${L(`Вариант ${people(n)}:`, `${people(n, 'kz')} нұсқа:`)}\n${cartText(opt.items)}\n*${L('Итого', 'Барлығы')}: ${money(opt.total)}*${perPerson}${q.budget ? L(`, бюджет ${money(q.budget)}`, `, бюджет ${money(q.budget)}`) : ''}`);
    if (n >= 8) { const sv = serves(opt.items); if (sv >= n) t.push(L(`Горячее рассчитано на всех: ${sv} ${plural(sv, 'порция', 'порции', 'порций')}, салаты и остальное на общий стол.`, `Ыстық тағам бәріне жетеді: ${sv} порция, қалғаны ортаға қойылады.`)); }
    const notes = [spicyNote(opt.items), allergyNote()].filter(Boolean); t.push(...notes);
    if (q.vegCount && !q.veg) { const v = opt.items.map((x) => BY_ID[x.id]).filter((m) => m.veg && ['main', 'breakfast', 'soup'].includes(m.kind)); if (v.length) t.push(L(`Без мяса и рыбы в описании: ${v.map(nm).join(', ')}. Полный состав уточнит оператор.`, `Сипаттамасында ет пен балық жоқ: ${v.map(nm).join(', ')}. Толық құрамын оператор нақтылайды.`)); }
    const conf = opt.items.map((x) => BY_ID[x.id]).filter((m) => m.conflict); if (conf.length) t.push(L(`У ${conf.map(nm).join(', ')} название и описание на сайте расходятся, состав уточнит оператор.`, `${conf.map(nm).join(', ')}: сайттағы атауы мен сипаттамасы сәйкес емес, құрамын оператор нақтылайды.`));
    const extra = [];
    const cd = n >= 4 && companyDish(r, q); if (cd && !opt.items.some((x) => x.id === cd.id)) extra.push(L(`На компанию есть ${nm(cd)} за ${money(cd.price)}.`, `Компанияға ${nm(cd)} бар: ${money(cd.price)}.`));
    const cb = n <= 2 && !q.cuisine && !q.veg && comboFor(r, q); if (cb) extra.push(L(`Или готовый набор ${nm(cb)}: ${EN ? `⟦#${cb.id}⟧` : cb.composition} — ${money(cb.price)}.`, `Немесе дайын жиынтық ${nm(cb)}: ${EN ? `⟦#${cb.id}⟧` : cb.composition} — ${money(cb.price)}.`));
    if (alt) extra.push(L(`Второй вариант: *${alt.restaurant}* — ${alt.items.map((x) => `${title(BY_ID[x.id])}${x.qty > 1 ? ' × ' + x.qty : ''}`).join(', ')}, ${money(alt.total)}.`, `Екінші нұсқа: *${alt.restaurant}* — ${alt.items.map((x) => `${title(BY_ID[x.id])}${x.qty > 1 ? ' × ' + x.qty : ''}`).join(', ')}, ${money(alt.total)}.`));
    if (extra.length) t.push(extra.join('\n'));
    if (overLimit()) { out.push(t.join('\n\n')); return blocked(); }
    t.push(L('Оформляем?', 'Рәсімдейміз бе?'));
    out.push(t.join('\n\n')); buttons.length = 0;
    btn(['Оформить', 'Рәсімдеу'], ...(alt ? [['Второй вариант', 'Екінші нұсқа']] : []), ['Другое', 'Басқа']);
  };
  const suggest = (over = {}) => {
    const qq = { ...qNow(), ...over };
    if (q.limit != null) qq.budget = Math.min(qq.budget ?? Infinity, foodBudget());
    if ((q.people || 1) > MAXP) return banquet();
    let r = recommend(qq, now);
    if (!r.options.length && r.closed.length) { // подходящее закрыто: честно говорим и предлагаем предзаказ
      const type = d.type || 'delivery';
      const c = q.restaurant || (q.cuisine ? r.closed[0] : [...r.closed].sort((a, b) => nearest(a, type, now) - nearest(b, type, now))[0]);
      const t = nearest(c, type, now, d.t || now); s.saidT = t;
      const reason = d.t ? L(`К ${clock(d.t)} ${c} заказ выдать не сможет (работает ${hoursText(c)}).`, `${clock(d.t)}-ге ${c} тапсырыс бере алмайды (жұмыс уақыты ${hoursText(c)}).`) : isOpen(c, now) ? L(`${c} скоро закрывается (${hoursText(c)}${type === 'delivery' ? ', доставка до 24:00' : ''}), сегодня уже не успеем.`, `${c} жақында жабылады (${hoursText(c)}${type === 'delivery' ? ', жеткізу 24:00-ге дейін' : ''}), бүгін үлгермейміз.`) : L(`${c} сейчас закрыт (работает ${hoursText(c)}).`, `${c} қазір жабық (жұмыс уақыты ${hoursText(c)}).`);
      if (!q.restaurant) { // есть ли открытая замена
        const open = recommend({ ...qq, cuisine: null }, now);
        if (open.options[0] && !d.t) { present(open.options[0], null, { intro: `${reason} ${L(`Могу принять предзаказ, ближайшее время ${when(t, now)}.`, `Алдын ала тапсырыс қабылдай аламын, ең жақын уақыт ${when(t, now, 'kz')}.`)} ${L('А сейчас открыто вот что.', 'Ал қазір мынау ашық.')}` }); return done(); }
      }
      r = recommend({ ...qq, t: null, preorder: true, restaurant: c }, now);
      if (r.options[0]) { const asked = d.req && !d.req.asap && d.req.h != null; d.t = asked ? t : null; d.req = asked ? null : { asap: true }; present(r.options[0], null, { intro: `${reason} ${L(`Могу принять предзаказ, ближайшее реальное время: *${when(t, now)}*.`, `Алдын ала тапсырыс қабылдаймын, ең жақын нақты уақыт: *${when(t, now, 'kz')}*.`)}` }); s.pre = t; return done(); }
    }
    if (!r.options.length) {
      const c = cheapest(qq, now) || cheapest({ ...qq, restaurant: null }, now);
      const n = q.people || 1;
      if (!c) { s.cart = s.cart.filter((x) => allowed(BY_ID[x.id], q)); if (!s.cart.length) { s.step = 'ask'; s.pending = null; s.alt = null; } log('notFound', q.veg ? 'вегетарианское' : 'строгие ограничения'); say('С такими ограничениями честно ничего уверенно предложить не могу: полного состава блюд в базе нет. Могу передать вопрос оператору или подобрать с меньшими ограничениями.', 'Мұндай шектеулермен сенімді ештеңе ұсына алмаймын: базада толық құрам жоқ. Операторға жеткізейін бе, әлде шектеуді азайтамыз ба?'); btn(['Позвать оператора', 'Операторды шақыру']); return done(); }
      if (c.fits) { present(c, null, q.restaurant && c.restaurant !== q.restaurant ? { intro: L(`В ${q.restaurant} на эту сумму не получится.`, `${q.restaurant} мейрамханасында бұл сомаға болмайды.`) } : {}); return done(); }
      log('notFound', `бюджет ${q.budget} ₸ на ${n}`);
      if (q.budget == null) { // дело не в деньгах, а в условиях: ослабляем ресторан и кухню, но не ограничения гостя
        const wide = recommend({ ...qq, restaurant: null, cuisine: null }, now), o = wide.options[0] || c;
        const place = q.restaurant || (q.cuisine ? CUISINES.find((x) => x[0] === q.cuisine)[2] : '');
        q.restaurant = null; q.cuisine = null;
        present(o, wide.options[1], { intro: L(`Под все условия сразу${place ? ` (${place})` : ''} ничего уверенно не подобрал. Вот ближайшее подходящее.`, 'Барлық шартқа бірден сай нұсқа таппадым. Ең жақыны мынау.') }); return done();
      }
      if (q.limit != null) {
        s.cart = c.items; s.auto = true;
        out.push(cartText());
        return blocked();
      }
      const b = q.budget; q.budget = null;
      s.cart = c.items; s.auto = true; s.step = 'offer'; s.pending = { k: 'accept' }; s.await = []; s.upsold = false;
      const m = BY_ID[c.items[0].id];
      say(`На ${money(b)} накормить ${n === 1 ? 'одного человека' : n + ' чел.'}${q.cuisine || q.restaurant ? ' по этому запросу' : ''} не получится, а скидок я не делаю. Недорогой вариант: ${n > 1 ? n + ' × ' : ''}${nm(m)} в *${c.restaurant}* по ${money(m.price)}, итого *${money(c.total)}*. Оформляем?`, `${money(b)} сомасына ${n} адамды тамақтандыру мүмкін емес, жеңілдік жасай алмаймын. Арзан нұсқа: *${c.restaurant}*, ${nm(m)} ${n > 1 ? '× ' + n + ' ' : ''}(${money(m.price)}), барлығы *${money(c.total)}*. Рәсімдейміз бе?`);
      btn(['Оформить', 'Рәсімдеу'], ['Другой бюджет', 'Басқа бюджет']);
      return done();
    }
    present(r.options[0], r.options[1], over.intro ? { intro: over.intro } : {});
    return done();
  };
  const clarify = () => {
    const ask = [];
    if (!q.people) ask.push('people'); if (q.spicy == null && !q.any && !q.kidsMentioned && !['dessert', 'coffee', 'breakfast'].includes(q.cuisine)) ask.push('spicy');
    if (ask.length < 2 && !q.budget && !q.unlimited) ask.push('budget');
    s.asked = true; s.await = ask; s.step = 'ask'; s.pending = null;
    const T = { people: ['На сколько человек?', 'Неше адамға?'], spicy: ['Острое или неострое?', 'Ащы ма, ащы емес пе?'], budget: ['До какой суммы?', 'Қандай сомаға дейін?'] };
    if (p.allergy || p.exclude.length || p.veg || p.vegan) out.push(p.allergy || p.exclude.length ? allergyNote() : L(`Хорошо, подберу ${q.vegan ? 'веганское: без мяса, рыбы, молочного и яиц' : 'вегетарианское: без мяса и рыбы'} по описаниям в меню.`, `Жақсы, мәзірдегі сипаттама бойынша ${q.vegan ? 'ет, балық, сүт және жұмыртқасыз' : 'ет пен балықсыз'} тағам таңдаймын.`));
    const fit = q.cuisine ? (CUISINE_MAP[q.cuisine] || []).map((x) => x[0]) : q.kidsMentioned ? [FAM] : [];
    const c = q.restaurant || fit.find((r) => servable(r, qNow(), now)) || fit[0];
    if (c) say(`Подойдёт *${c}* — ${WHY[c][0]}.`, `*${c}* сәйкес келеді — ${WHY[c][1]}.`);
    if (c && d.t && !fits(c, d.type || 'delivery', d.t, now)) out.push(noCourier(c, nearest(c, d.type || 'delivery', now, d.t)));
    if (c && !d.t && !isOpen(c, now)) { const t = nearest(c, d.type || 'delivery', now); say(`${c} сейчас закрыт (работает ${hoursText(c)}). Возьму как предзаказ, ближайшее время: ${when(t, now)}.`, `${c} қазір жабық (${hoursText(c)}). Алдын ала тапсырыс, ең жақын уақыт: ${when(t, now, 'kz')}.`); }
    const ONE = { 'people,spicy': ['На сколько человек, острое или неострое?', 'Неше адамға, ащы ма, ащы емес пе?'], 'people,budget': ['На сколько человек и до какой суммы?', 'Неше адамға және қандай сомаға дейін?'], 'spicy,budget': ['Острое или неострое и до какой суммы?', 'Ащы ма, ащы емес пе және қандай сомаға дейін?'] }[ask.join()];
    say(`${q.budget ? `Соберу набор до ${money(q.budget)}. ` : 'Подскажите, пожалуйста. '}${ONE ? ONE[0] : ask.map((k) => T[k][0]).join(' ')}`, `${q.budget ? `${money(q.budget)} дейін жиынтық жинаймын. ` : 'Айтыңызшы. '}${ONE ? ONE[1] : ask.map((k) => T[k][1]).join(' ')}`);
    if (ask[0] === 'spicy') btn(['Острое', 'Ащы'], ['Неострое', 'Ащы емес'], ['Без разницы', 'Бәрібір']); else if (!ask.includes('spicy')) btn(['На одного', 'Бір адамға'], ['На двоих', 'Екі адамға'], ['На четверых', 'Төрт адамға']); else btn(['На одного, неострое', 'Бір адамға, ащы емес'], ['На двоих, неострое', 'Екі адамға, ащы емес']);
    if (ask[0] === 'budget') { buttons.length = 0; btn(['До 5 000 ₸', '5 000 ₸ дейін'], ['До 10 000 ₸', '10 000 ₸ дейін'], ['Без разницы', 'Бәрібір']); }
    return done();
  };

  // Одна заявка на ограничение. При оформлении привязываем её к номеру заказа.
  const allergyAlert = (keys, no) => {
    if (!store) return;
    const list = keys.map(k => INGN(k, 'ru')).sort().join(', ') || 'уточнить аллерген';
    const previous = store.data.requests.findIndex(r => r.user === s.mask && r.type === 'аллергия' && r.at === q.alertAt);
    const detail = q.severeAllergy ? ' СРОЧНО: гость сообщил о тяжёлой аллергической реакции.' : '';
    const text = (no ? `СРОЧНО №${no}: аллергия (${list}). Свяжитесь с гостем и кухней до выдачи.` : `Аллергия (${list}). Уточните состав у кухни до оформления заказа.`) + detail;
    if (previous >= 0 && store.data.requests[previous].text === text) return;
    if (previous >= 0) store.data.requests.splice(previous, 1);
    store.request({ user: s.mask, type: 'аллергия', text });
    q.alertAt = store.data.requests[0].at;
  };
  const rememberRestrictions = () => {
    if (p.spicy != null) q.spicy = p.spicy;
    if (p.any) q.any = true;
    if (p.veg) { if (p.vegCount && (q.people || 0) > p.vegCount) q.vegCount = p.vegCount; else q.veg = true; if (p.vegan) q.vegan = true; }
    for (const k of ['exclude', 'allergens']) if (p[k].length) q[k] = [...new Set([...(q[k] || []), ...p[k]])];
    if (p.severeAllergy) q.severeAllergy = true;
    if (p.allergy) { q.allergy = true; allergyAlert(q.allergens || []); }
    if (p.allergy && !p.allergens.length) q.awaitAllergen = true;
    if (p.allergens.length) delete q.awaitAllergen;
    // Неопознанный аллерген при тяжёлой реакции нужно проверить с оператором:
    // отсутствие строки в неполной базе не означает отсутствие ингредиента.
    if (q.severeAllergy && (!q.allergens?.length || q.allergens.some(k => k.startsWith('x:')))) q.awaitAllergen = true;
  };
  if (s.step === 'placed' && p.allergy) {
    if (p.severeAllergy) q.severeAllergy = true;
    q.allergens = [...new Set([...(q.allergens || []), ...p.allergens])];
    allergyAlert(q.allergens, s.orderNo);
    say(`Срочно передал оператору сообщение об аллергии по заказу №${s.orderNo}. Заказ не изменён. Безопасность не гарантирую, не ешьте блюдо до проверки состава.`,
      `№${s.orderNo} тапсырыс бойынша аллергия туралы операторға шұғыл хабарладым. Тапсырыс өзгерген жоқ. Қауіпсіздікке кепілдік бере алмаймын, құрамын тексергенше тағамды жемеңіз.`);
    return done();
  }
  if (p.severeAllergy && s.step !== 'confirm' && !p.reset && !p.cancel) {
    rememberRestrictions();
    const removed = removeConflicts();
    if (removed || q.awaitAllergen) {
      s.pending = s.choice = s.alt = null;
      s.step = s.cart.length ? 'offer' : 'idle';
    }
  }
  if (s.step === 'confirm' && (p.allergy || p.exclude.length || p.veg || p.spicy === false)) {
    rememberRestrictions();
    removeConflicts();
    s.pending = s.choice = s.alt = null;
    s.step = s.cart.length ? 'checkout' : 'idle';
    s.await = q.awaitAllergen ? ['allergen'] : [];
    out.push(allergyNote());
    if (q.awaitAllergen) say('На что у вас аллергия?', 'Неге аллергияңыз бар?');
    else say('Хорошо, не оформляю. Что изменить?', 'Жақсы, рәсімдемеймін. Нені өзгертейік?');
    return done();
  }
  const answer = String(text).trim().toLowerCase().replace(/\s+/g, ' ');
  const finalYes = !act && !menu && FINAL_YES.has(answer.replace(/[.!]$/, ''));
  if (s.step === 'confirm' && !finalYes && !act && !menu) {
    // Не передаём смешанное согласие на обработку побочных действий.
    const mixed = /^(?:да|иә|ия|иа|yes|ok|ок|confirm|подтверждаю|растаймын)(?![а-яәa-z])/u.test(answer);
    const askOperator = /^(?:оператор|позвать оператора|операторды шақыру|operator|call the operator)[.!]?$/.test(answer);
    if (mixed || (p.yes && !p.op) || (p.operator && !askOperator) || p.booking) {
      s.pending = null; s.step = 'checkout';
      say('Хорошо, не оформляю. Что изменить?', 'Жақсы, рәсімдемеймін. Нені өзгертейік?');
      return done();
    }
  }

  // --- карта, скидки, взлом ---
  if (p.card) say('Номер карты в чат не присылайте: я его не сохранил, оплата в прототипе имитируется.', 'Карта нөмірін чатқа жазбаңыз: мен оны сақтаған жоқпын, төлем прототипте имитация.');
  // Повысить общий предел можно только явным новым лимитом с доставкой.
  if (s.step !== 'placed' && p.allIn) {
    const value = p.budget == null ? (q.limit ?? q.budget) : p.budget * (p.perPerson ? p.people || q.people || 1 : 1);
    if (value != null) q.limit = value - (p.exclusive ? 1 : 0);
  }
  if (q.limit != null && p.budget != null && !p.allIn && !p.perPerson) q.limit = Math.min(q.limit, p.budget);
  const hasOrder = p.dishes.length || p.cuisine || p.restaurant || p.people || (p.quick && p.budget);
  if (p.injection || p.discount) {
    if (p.discount) say('Скидку сделать не могу, цены беру из меню. Дешевле бывает только готовыми комбо.', 'Жеңілдік жасай алмаймын, бағалар мәзірден алынады. Тек дайын комболар тиімдірек.');
    else say('Я помогаю только с заказом еды в ресторанах MK Family, правила и цены не меняю.', 'Мен тек MK Family мейрамханаларынан тапсырыс беруге көмектесемін, ережелер мен бағаларды өзгертпеймін.');
    if (!hasOrder || p.injection) { if (s.cart.length && s.step !== 'placed') reprompt(); else { say('Подобрать заказ под ваш бюджет? Напишите, сколько вас и до какой суммы.', 'Бюджетіңізге сай тапсырыс жинайын ба? Неше адам және қандай сомаға дейін екенін жазыңыз.'); s.await = ['people']; btn(['Что-нибудь до 5 000 ₸', '5 000 ₸ дейін бірдеңе'], ['Какие есть рестораны?', 'Қандай мейрамханалар бар?']); } return done(); }
  }
  if (p.showAll && s.more?.length) { // «покажи все» после списка: весь список с ценами
    const list = s.more.map((id) => BY_ID[id]).filter(Boolean);
    say(`Вот все варианты:\n${list.map((m) => `• ${title(m)} (${m.restaurant}) — ${money(m.price)}${m.spicy ? ', острое' : ''}`).join('\n')}`, `Барлық нұсқалар:\n${list.map((m) => `• ${title(m)} (${m.restaurant}) — ${money(m.price)}${m.spicy ? ', ащы' : ''}`).join('\n')}`);
    say('Напишите название, и я добавлю.', 'Атауын жазыңыз, қосамын.');
    return done();
  }
  if (offtopic || (p.off && !p.dishes.length)) { say('Тут я не помощник: занимаюсь только едой из ресторанов MK Family. Подобрать что-нибудь?', 'Бұған көмектесе алмаймын: мен тек MK Family мейрамханаларының тағамымен айналысамын. Бірдеңе таңдайын ба?'); reprompt(); if (!buttons.length) btn(['Что-нибудь до 5 000 ₸', '5 000 ₸ дейін бірдеңе'], ['Какие есть рестораны?', 'Қандай мейрамханалар бар?']); return done(); }
  if (p.booking) { store?.request({ user: s.mask, type: 'бронь', text: p.raw.slice(0, 200) }); say('Столики я не бронирую, принимаю только заказы на еду. Передал вашу просьбу оператору.', 'Үстел броньдамаймын, тек тамаққа тапсырыс аламын. Өтінішіңізді операторға жеткіздім.'); reprompt(); return done(); }
  if (p.venue && !p.dishes.length) { say('Таких данных в базе нет, поэтому гадать не буду: это подскажет оператор. Я помогаю с заказом еды.', 'Базада мұндай дерек жоқ, сондықтан болжам жасамаймын: оны оператор айтады. Мен тамаққа тапсырыс беруге көмектесемін.'); reprompt(); return done(); }
  if (p.city) {
    say('Туда не привезём: рестораны группы работают в Актобе. Доставка есть по городу и в пригород: Нур-Сити, Келешек, Заречный.', 'Ол жаққа жеткізбейміз: топтың мейрамханалары Ақтөбеде. Қала ішіне және қала маңына жеткіземіз: Нұр-Сити, Келешек, Заречный.');
    if (s.step !== 'placed' && s.cart.length) {
      d.address = null; d.zone = null; d.type = 'delivery'; s.pending = null; askMissing();
    }
    return done();
  }
  if (p.mood && !p.dishes.length && !p.cuisine && !p.restaurant && !s.cart.length) {
    if (p.mood === 'warm') { const x = findDish('суп'); if (x) p.dishes = [x]; say('Чтобы согреться, советую горячий суп.', 'Жылыну үшін ыстық көже ұсынамын.'); }
    if (p.mood === 'date') { p.cuisine = 'european'; if (!p.people && !q.people) p.people = 2; say('Для ужина вдвоём советую европейскую кухню.', 'Екеуара кешкі асқа еуропа асын ұсынамын.'); }
    if (p.mood === 'sad') { p.cuisine = 'dessert'; say('Для настроения советую что-нибудь сладкое.', 'Көңіл көтеру үшін тәтті ұсынамын.'); }
    p.unknown = null;
  }
  if (p.reset) { const keep = s.lang; Object.assign(s, newSession(s.id, s.channel, s.home), { lang: keep, mask: s.mask }); if (!hasOrder) { say('Начинаем заново. Что бы вы хотели: кухня, сколько вас и бюджет?', 'Қайта бастаймыз. Не қалайсыз: қандай ас, неше адам, бюджет қандай?'); return done(); } return handle(s, text, { now, store, parsed: { ...p, reset: false } }); }
  if (p.cancel) { const had = s.cart.length; const placed = s.step === 'placed'; if (placed) { store?.request({ user: s.mask, type: 'отмена', text: `Гость просит отменить заказ №${s.orderNo}` }); say(`Передал оператору просьбу отменить заказ №${s.orderNo}. Он подтвердит отмену.`, `№${s.orderNo} тапсырысты тоқтату туралы өтінішті операторға жеткіздім.`); return done(); } Object.assign(s, newSession(s.id, s.channel, s.home), { lang: s.lang, mask: s.mask }); say(had ? 'Отменил, ничего не оформлено. Захотите поесть, просто напишите.' : 'Хорошо, ничего не оформляю. Захотите поесть, просто напишите.', 'Жақсы, тапсырыс рәсімделген жоқ. Керек болса, жаза беріңіз.'); return done(); }
  if (p.operator) { store?.request({ user: s.mask, type: 'оператор', text: q.limit == null ? p.raw.slice(0, 200) : `Лимит ${money(q.limit)}, сейчас от ${money(estimate(s.cart, d).minimum)}. См. чат.` }); say('Передал ваш запрос оператору, он увидит его в панели. Я пока могу помочь с подбором и заказом.', 'Сұрауыңызды операторға жеткіздім, ол панельден көреді. Әзірге тапсырысқа көмектесе аламын.'); reprompt(); return done(); }
  if (s.step === 'placed' && !act && (p.op || /измен|озгерт|(?:^|\s)кос(?:$|[.!])/.test(p.n))) {
    store?.request({ user: s.mask, type: 'правка заказа', text: `№${s.orderNo}: правка в чате` });
    say(`Заказ №${s.orderNo} уже у оператора, передал ему вашу правку.`, `№${s.orderNo} тапсырыс операторда, өзгерісіңізді жеткіздім.`);
    return done();
  }
  if (s.step === 'placed' && !hasOrder && !p.quick && !p.absent && !p.unknown && !p.info.menu) {
    if (p.status || p.time || p.address || p.pay) { const o = store?.data.orders.find((x) => x.no === s.orderNo); if (!p.status) store?.request({ user: s.mask, type: 'правка заказа', text: `№${s.orderNo}: ${p.raw.slice(0, 200)}` }); const st = { new: ['принят, ждёт подтверждения оператора', 'қабылданды, оператордың растауын күтіп тұр'], cooking: ['готовится', 'дайындалып жатыр'], sent: ['в пути', 'жолда'], done: ['выполнен', 'орындалды'], cancelled: ['отменён', 'тоқтатылды'] }[o?.status || 'new']; say(p.status ? `Заказ №${s.orderNo}: ${st[0]}. Время: ${when(o?.t ?? d.t ?? now, now)}.` : `Заказ №${s.orderNo} уже у оператора, передал ему вашу правку.`, p.status ? `№${s.orderNo} тапсырыс: ${st[1]}.` : `№${s.orderNo} тапсырыс операторда, өзгерісіңізді жеткіздім.`); return done(); }
    if (!Object.values(p.info).some(Boolean)) { say(p.thanks || p.yes || p.no ? 'Спасибо за заказ, приятного аппетита! Захотите ещё, просто напишите.' : 'Заказ уже у оператора. Хотите ещё что-нибудь? Напишите кухню, число гостей и бюджет.', p.thanks || p.yes || p.no ? 'Рахмет, ас болсын! Тағы керек болса, жаза беріңіз.' : 'Тапсырыс операторда. Тағы бірдеңе керек пе? Қандай ас, неше адам, бюджет қандай?'); return done(); }
  }
  if (s.step === 'placed' && act?.qty == null && (hasOrder || p.quick)) { const l = s.lang; Object.assign(s, newSession(s.id, s.channel, s.home), { lang: l, mask: s.mask }); return handle(s, text, { now, store, parsed: p, selected }); }

  if (menu && s.step !== 'placed') { // вернулся из меню с фото: показываем заказ и сразу идём дальше, напиток предложит proceed()
    if (!s.cart.length) { say('В меню пока ничего не выбрано. Откройте его ещё раз или напишите, чего хочется.', 'Мәзірден әзірге ештеңе таңдалмады. Қайта ашыңыз немесе не қалайтыныңызды жазыңыз.'); return finish(); }
    s.pending = null; s.await = [];
    if (d.t && !orderRests().every((r) => fits(r, d.type || 'delivery', d.t, now, d.branch))) { d.req = { asap: true }; d.t = null; }
    if (s.upsold && !missing().length) return proceed();
    p.yes = true; return showCart();
  }
  if (act?.qty != null) { // «плюс» и «минус» в корзине
    const x = s.step === 'placed' ? null : s.cart.find((c) => c.id === act.id);
    if (!x) { say(s.step === 'placed' ? 'Заказ уже у оператора. Если нужно изменить, напишите «оператор».' : 'Этого блюда в заказе уже нет.', s.step === 'placed' ? 'Тапсырыс операторда. Өзгерту керек болса, «оператор» деп жазыңыз.' : 'Бұл тағам тапсырыста жоқ.'); if (s.cart.length && s.step !== 'placed') reprompt(); return finish(); }
    x.qty = Math.min(act.qty, MAXQ); if (!x.qty) s.cart = s.cart.filter((c) => c !== x); s.auto = false;
    if (!s.cart.length) { s.step = 'idle'; s.pending = null; s.choice = null; say('Заказ теперь пустой. Что подобрать?', 'Тапсырыс бос қалды. Не ұсынайын?'); return finish(); }
    if (d.t && !orderRests().every((r) => fits(r, d.type || 'delivery', d.t, now, d.branch))) { d.req = { asap: true }; d.t = null; }
    return showCart();
  }
  if (act && swap == null && s.step !== 'placed' && s.choice?.includes(act.id) && s.cart.some((x) => x.id === act.id)) { say(`${nm(BY_ID[act.id])} уже в заказе.`, `${nm(BY_ID[act.id])} тапсырыста бар.`); reprompt(); return done(); }

  // --- запоминаем параметры ---
  const before = { ...q };
  if (p.people) q.people = p.people;
  if (p.kids) q.kids = p.kids; if (p.kidsMentioned) q.kidsMentioned = true; if (p.family) q.family = true;
  if (p.budget != null) q.budget = p.perPerson ? p.budget * (q.people || 1) : p.budget;
  if (p.unlimited) { q.unlimited = true; q.budget = null; }
  rememberRestrictions();
  if (q.awaitAllergen) {
    s.pending = null; s.await = ['allergen'];
    out.push(allergyNote());
    say('На что у вас аллергия?', 'Неге аллергияңыз бар?');
    btn(['Позвать оператора', 'Операторды шақыру']);
    return done();
  }
  if (p.invalidQty) {
    say('Уточните блюда и количество. Заказ не изменён.', 'Тағам мен санын нақтылаңыз. Тапсырыс өзгерген жоқ.');
    return done();
  }
  if (p.light) q.light = true; if (p.hearty) q.hearty = true;
  if (p.avoid.length) { q.avoid = [...new Set([...(q.avoid || []), ...p.avoid])]; if (q.avoid.includes(q.restaurant)) q.restaurant = null; }
  if (s.home && !p.rests.length && !s.cart.length && !(q.avoid || []).includes(s.home)) { // номер отдельного кафе: сначала его меню, другие рестораны, если у него такого нет
    for (const x of p.dishes) if (!x.rest && x.items.some((m) => m.restaurant === s.home && allowed(m, q) && servable(s.home, qNow(), now))) { x.rest = s.home; x.inRest = true; }
    if (p.cuisine && !p.dishes.length && CUISINE_MAP[p.cuisine]?.some((c) => c[0] === s.home) && servable(s.home, qNow(), now)) { p.restaurant = s.home; p.rests = [s.home]; }
  }
  if (p.unknownIng.length) s.notes.push(...p.unknownIng.map((x) => 'без: ' + x));
  // Вопрос о тарифе сам по себе не меняет способ получения в корзине.
  if (p.info.deliv && !p.dishes.length && !p.address && p.zone === 'suburb') {
    const fee = money(DELIVERY.courier_from_kzt), threshold = money(freeFrom('suburb'));
    say(`За город доставка бесплатна от ${threshold} из каждого ресторана. Ниже порога курьер от ${fee}, точную цену назовёт оператор.`,
      `Қала сыртына әр мейрамханадан ${threshold} бастап жеткізу тегін. Сома аз болса, курьер ${fee} бастап, нақты бағаны оператор айтады.`);
    reprompt(); return done();
  }
  if (p.info.deliv && !p.dishes.length && !p.address) { say(`Доставка ежедневно 10:00–24:00. По городу бесплатно от ${money(freeFrom('city'))}, за город (Нур-Сити, Келешек, Заречный, пригород) от ${money(freeFrom('suburb'))}. Если сумма меньше, курьер от ${money(DELIVERY.courier_from_kzt)}, точную цену назовёт оператор. На заказ нужно не меньше 60 минут.`, `Жеткізу күн сайын 10:00–24:00. Қала ішінде ${money(freeFrom('city'))} бастап тегін, қала сыртына (Нұр-Сити, Келешек, Заречный) ${money(freeFrom('suburb'))} бастап тегін. Сома аз болса, курьер ${money(DELIVERY.courier_from_kzt)} бастап, нақты бағаны оператор айтады. Кемінде 60 минут керек.`); reprompt(); return done(); }
  if (p.type) { if (d.type !== p.type && d.t && s.cart.length && (d.type || d.asap)) { d.req = d.asap ? { asap: true } : { h: Math.floor(minOf(d.t) / 60), m: minOf(d.t) % 60, day: dayOf(d.t) - dayOf(now), exact: true }; d.t = null; } d.type = p.type; }
  if (p.zone) { d.zone = p.zone; d.type ??= 'delivery'; }
  if (p.address) { d.address = p.address; d.type ??= 'delivery'; }
  if (p.pay) d.pay = p.pay;
  if (s.await.includes('branch') || (d.type === 'pickup' && s.cart.length && orderRests().includes(TRA))) { if (/52/.test(p.n)) d.branch = 1; else if (/(?<!\d)67(?!\d)/.test(p.n)) d.branch = 0; }
  if (p.time) {
    d.req = p.time; d.asap = false;
    if (!s.cart.length) { const x = resolveTime(p.time, now); if (x.t && x.t >= now + LEAD) d.t = x.t; }
  }
  if (q.kidsMentioned && q.people && !q.kids && p.kidsMentioned && p.people && p.family) q.kids ??= 0;

  if ((q.people || 1) > MAXP) return banquet();

  // --- справка ---
  const I = p.info, infoOnly = p.q || I.rests || I.menu || I.addr;
  const target = p.restaurant || (s.cart[0] && BY_ID[s.cart[0].id].restaurant);
  if (I.hours && !p.dishes.length && !p.people && !p.budget) {
    if (p.restaurant || p.foreign == null) {
      if (p.restaurant) { const r = p.restaurant, o = isOpen(r, now); say(`*${r}* работает ${hoursText(r)}, сейчас ${o ? 'открыт' : 'закрыт'}. Доставка ежедневно 10:00–24:00.`, `*${r}* жұмыс уақыты ${hoursText(r)}, қазір ${o ? 'ашық' : 'жабық'}. Жеткізу күн сайын 10:00–24:00.`); } else say(`Часы работы:\n${RESTAURANTS.map((r) => `• ${r.name}: ${hoursText(r.name)}${isOpen(r.name, now) ? '' : ' (сейчас закрыт)'}`).join('\n')}\nДоставка ежедневно 10:00–24:00.`, `Жұмыс уақыты:\n${RESTAURANTS.map((r) => `• ${r.name}: ${hoursText(r.name)}${isOpen(r.name, now) ? '' : ' (қазір жабық)'}`).join('\n')}\nЖеткізу күн сайын 10:00–24:00.`);
      reprompt(); return done();
    }
  }
  if (I.history && !p.dishes.length && !p.cuisine) { say('Личной истории заказов я не веду, чтобы не собирать данные гостей. Напишите, что брали, и я оформлю.', 'Жеке деректерді жинамау үшін бұрынғы тапсырыстарды сақтамаймын. Не алғаныңызды жазыңыз, рәсімдеймін.'); if (s.cart.length) reprompt(); return done(); }
  if (I.pay && !p.dishes.length && (!p.pay || !(p.address || p.time || s.await.includes('pay')))) { say('Оплатить можно наличными, картой или через Kaspi. В прототипе оплата имитируется, деньги не списываются.', 'Қолма-қол, картамен немесе Kaspi арқылы төлеуге болады. Прототипте төлем имитация, ақша алынбайды.'); reprompt(); return done(); }
  if (I.addr && !p.dishes.length) { const list = p.restaurant ? [p.restaurant] : RESTAURANTS.map((r) => r.name); say(list.map((r) => `• *${r}*: ${R[r].branches.map((b) => b.address).join(' и ')}`).join('\n'), list.map((r) => `• *${r}*: ${R[r].branches.map((b) => b.address).join('; ')}`).join('\n')); reprompt(); return done(); }
  if (p.who && !p.dishes.length && !p.people && p.budget == null) {
    say('Я AI-гид MK Family. Выбираю ресторан и блюда из меню восьми ресторанов под ваш вкус, бюджет и число гостей, учитываю часы работы и доставку, а готовый заказ передаю оператору.', 'Мен MK Family тобының AI-гидімін. Сегіз мейрамхананың мәзірінен талғамыңызға, бюджетке және адам санына сай тағам таңдаймын, жұмыс уақыты мен жеткізуді ескеремін, дайын тапсырысты операторға беремін.');
    say('Напишите, например: «азиатское на двоих до 7 000 ₸».', 'Мысалы, былай жазыңыз: «екі адамға азиялық, 7 000 ₸ дейін».');
    if (s.cart.length) reprompt(); else btn(['Что-нибудь до 5 000 ₸', '5 000 ₸ дейін бірдеңе'], ['Казахская кухня', 'Қазақ асы'], ['Какие есть рестораны?', 'Қандай мейрамханалар бар?']);
    return done();
  }
  if (I.rests && !p.dishes.length) { say(`В группе MK Family 8 ресторанов:\n${restList('ru')}\n\nНапишите, чего хочется, сколько вас и бюджет, и я соберу заказ.`, `MK Family тобында 8 мейрамхана бар:\n${restList('kz')}\n\nНе қалайтыныңызды, неше адам екенін және бюджетті жазыңыз.`); return done(); }
  if (p.foreign) { log('notFound', p.foreign); const f = brand(p.foreign); say(`Ресторана «${f}» в MK Family нет, оттуда заказать не могу.`, `MK Family тобында «${f}» жоқ, ол жерден тапсырыс бере алмаймын.`); if (!p.dishes.length && !p.cuisine) { const c = recommend({ ...qNow(), restaurant: null, cuisine: 'fastfood' }, now).options[0]; if (c && !s.cart.length) { present(c, null, { intro: L('Могу предложить похожее из нашей группы.', 'Біздің топтан ұқсасын ұсына аламын.') }); return done(); } reprompt(); return done(); } }
  if (I.menu && !p.dishes.length && !p.cuisine && (p.restaurant || /меню|мазир/.test(p.n)) && !p.budget && !p.people) {
    if (!p.restaurant) { say(`Меню большое, 763 позиции в 8 ресторанах:\n${restList('ru')}\n\nКакой посмотрим?`, `Мәзір үлкен, 8 мейрамханада 763 позиция:\n${restList('kz')}\n\nҚайсысын қараймыз?`); return done(); }
    const r = p.restaurant; const cats = [...new Set(ofRest(r).map((m) => m.category))]; const star = ofRest(r).filter((m) => STAR.has(m.id)).slice(0, 6);
    q.restaurant = r; q.cuisine = null;
    say(`*${r}* — ${WHY[r][0]}. Разделы: ${cats.join(', ')}.\n\nНапример:\n${star.map((m) => line({ id: m.id, qty: 1 })).join('\n')}\n\nНапишите блюдо или сколько вас и бюджет, соберу набор.`, `*${r}* — ${WHY[r][1]}. Бөлімдер: ${cats.join(', ')}.\n\nМысалы:\n${star.map((m) => line({ id: m.id, qty: 1 })).join('\n')}\n\nТағамды немесе неше адам және бюджетті жазыңыз.`); window_(L('Популярное', 'Танымал'), star); return done();
  }
  if (I.cart && !s.cart.length && s.step !== 'placed' && !p.people && !p.budget && !p.cuisine) { say('Заказ пока пустой. Что подобрать? Напишите кухню или блюдо, сколько вас и бюджет.', 'Тапсырыс әзірге бос. Не таңдайын? Қандай ас немесе тағам, неше адам, бюджет қандай?'); return done(); }
  if (I.cart && !p.dishes.length && s.cart.length) { say(`Сейчас в заказе:\n${cartText()}\n*Итого: ${money(total(s.cart))}*`, `Қазір тапсырыста:\n${cartText()}\n*Барлығы: ${money(total(s.cart))}*`); reprompt(); return done(); }
  if (p.halal && !p.dishes.length && !p.cuisine && !p.people && !p.budget) { say('В базе как халал-фастфуд указан Friday. Свинины в описаниях блюд группы нет, но про сертификаты остальных ресторанов данных у меня нет: это подтвердит оператор.', 'Базада халал фастфуд ретінде Friday көрсетілген. Тағам сипаттамаларында шошқа еті жоқ, бірақ басқа мейрамханалардың сертификаты туралы дерек жоқ: оператор растайды.'); if (s.cart.length) reprompt(); return done(); }
  if (I.price && !p.dishes.length && !p.absent && !p.unknown && s.cart.length) { say(`Сейчас в заказе:\n${cartText()}\n*Итого: ${money(total(s.cart))}*`, `Қазір тапсырыста:\n${cartText()}\n*Барлығы: ${money(total(s.cart))}*`); reprompt(); return done(); }

  if (p.callme) { say('Телефонных номеров в моей базе нет, выдумывать не буду. Заказ можно оформить прямо здесь, а если нужен человек, напишите «оператор».', 'Базамда телефон нөмірі жоқ, ойдан шығармаймын. Тапсырысты осы жерде рәсімдеуге болады, адам керек болса «оператор» деп жазыңыз.'); if (s.cart.length) reprompt(); return done(); }
  if (p.pregnant) { s.notes.push('беременность: уточнить у кухни сырые продукты'); say('Роллы и блюда с лососем не предлагаю: в базе не указано, как обработана рыба. Поставлю пометку оператору, а что вам можно, лучше уточнить у врача.', 'Албырт балығы бар роллдарды ұсынбаймын: базада балықтың қалай өңделгені жазылмаған. Операторға белгі қоямын, не жеуге болатынын дәрігерден нақтылаған жөн.'); }
  if (p.health) { s.notes.push('здоровье: гость назвал ограничение, уточнить состав'); q.light = true; say('Медицинских советов не даю: сахара, калорий и полного состава в базе нет. Оператору поставлю пометку. Могу подобрать что-то полегче: гриль, суп или салат.', 'Медициналық кеңес бере алмаймын: базада қант, калория және толық құрам жоқ. Операторға белгі қоямын. Жеңілірек тағам таңдап бере аламын: гриль, көже немесе салат.'); if (!p.dishes.length && !p.cuisine && !q.people) { s.asked = false; return clarify(); } }
  if (p.sup && !p.people && p.budget == null) { // «самое дорогое», «самый дешёвый»: считаем по базе
    const fam = p.dishes[0]?.fam && FAM_BY[p.dishes[0].fam];
    const list = MENU.filter((m) => (fam ? fam.test(m) : p.sup === 'max' ? ['main', 'company'].includes(m.kind) : ['main', 'soup'].includes(m.kind) && (m.weight_g || 0) >= 250) && (!p.restaurant || m.restaurant === p.restaurant) && allowed(m, q)).sort((a, b) => (p.sup === 'max' ? b.price - a.price : a.price - b.price)).slice(0, 4);
    if (list.length) { say(`${p.sup === 'max' ? 'Самые дорогие позиции' : 'Самые недорогие сытные блюда'}${p.restaurant ? ` в ${p.restaurant}` : ' в группе'}:\n${list.map((m) => `• ${title(m)} (${m.restaurant}) — ${money(m.price)}`).join('\n')}`, `${p.sup === 'max' ? 'Ең қымбат позициялар' : 'Ең арзан тойымды тағамдар'}:\n${list.map((m) => `• ${title(m)} (${m.restaurant}) — ${money(m.price)}`).join('\n')}`); window_(L('Варианты', 'Нұсқалар'), list); s.pending = { k: 'add', id: list[0].id }; say(`Добавить ${nm(list[0])} в заказ?`, `${nm(list[0])} тапсырысқа қосайын ба?`); btn(['Да', 'Иә'], ['Нет', 'Жоқ']); return done(); }
  }
  if (p.recipe) { say('Рецептами не делюсь, их в базе нет. Зато могу заказать готовое.', 'Базада рецепт жоқ. Бірақ дайынын тапсырыс бере аламын.'); if (!p.dishes.length) { reprompt(); return done(); } }

  // вопрос о составе блюда: из корзины или названного
  const ingAsk = p.allergens.concat(p.exclude);
  const asksSpicy = p.q && p.spicy != null && p.dishes.length > 0 && !p.want;
  const there = p.q && s.cart.length > 0 && /(?<![а-я])(?:там|тут|в\s+н[её]м|в\s+них|в\s+этом|внутри|в\s+заказе|онда|ишинде|курамында)(?![а-я])/.test(p.n) && INGR_FIND(p.n);
  if (there && !p.dishes.some((x) => x.fam && !GENERIC.has(x.fam))) p.dishes = [];
  const inside = there || p.q && p.dishes.length && /(?:есть|бар|содерж|входит|внутри)/.test(p.n) && /\sв\s|ишинде|курам/.test(p.n) && INGR_FIND(p.n);
  if ((I.comp || inside || asksSpicy) && (p.dishes.length || s.cart.length)) {
    const base = p.dishes.filter((x) => !(inside && GENERIC.has(x.fam)));
    const it = (base.length ? base : p.dishes).length ? defaultItems(base.length ? base : p.dishes) : s.cart.map((x) => BY_ID[x.id]);
    if (it.length) {
      const key = inside || ingAsk[0];
      say(it.slice(0, 4).map((m) => {
        const desc = about(m).slice(0, 260);
        let t = `*${title(m)}* (${m.restaurant}, ${money(m.price)}${m.portion ? ', ' + m.portion : ''}): ${desc || 'состава в базе нет'}. ${m.spicy ? 'Отмечено как острое.' : 'Отмечено как неострое.'}`;
        if (key) { const c = has(m, key); t += c === 'yes' ? ` ${cap(INGN(key, 'ru'))}: да, есть судя по описанию.` : ` ${cap(INGN(key, 'ru'))}: в описании не указано, но полного состава нет, так что точно не знаю.`; }
        return t;
      }).join('\n\n'), it.slice(0, 4).map((m) => { let t = `*${title(m)}* (${m.restaurant}, ${money(m.price)}${m.portion ? ', ' + m.portion : ''}): ${(m.description || m.composition || 'құрамы базада жоқ').slice(0, 260)}. ${m.spicy ? 'Ащы деп белгіленген.' : 'Ащы емес деп белгіленген.'}`; if (key) t += has(m, key) === 'yes' ? ` ${cap(INGN(key, 'kz'))}: сипаттамаға қарағанда бар.` : ` ${cap(INGN(key, 'kz'))} сипаттамада жоқ, бірақ толық құрамын білмеймін.`; return t; }).join('\n\n'));
      say(q.allergy ? allergyNoteText('ru') : 'Соусы и специи на сайте расписаны не всегда, точный состав подтвердит оператор.', q.allergy ? allergyNoteText('kz') : 'Тұздық пен дәмдеуіштер толық жазылмаған, нақты құрамын оператор растайды.');
      if (s.cart.length) reprompt(); else if (it.length === 1 || base.length) { s.pending = { k: 'add', id: it[0].id }; say(`Добавить ${nm(it[0])} в заказ?`, `${nm(it[0])} тапсырысқа қосайын ба?`); btn(['Да', 'Иә'], ['Нет', 'Жоқ']); }
      return done();
    }
  }

  // «сколько стоит бешбармак?», «есть лагман?»: сначала ответ с ценами, потом предложение
  if (p.dishes.length && p.dishes.every((x) => x.inRest && !x.missing.length) && !p.people && !p.budget && p.dishes.every((x) => x.items.some((m) => allowed(m, q))) && (I.price || p.recipe || p.dishes.some((x) => x.fam === 'kidsmenu') || (p.q && /есть|бар ма|барма/.test(p.n) && !p.op))) {
    const add = [];
    for (const x of p.dishes) {
      const can = q.allergy || q.exclude?.length || q.veg ? x.items.filter((m) => allowed(m, q)) : x.items; const list = can.filter((m) => m.kind !== 'combo'); if (!list.length) list.push(...can);
      const first = defaultItem(list, qNow(), now, x.rest); add.push(first);
      const show = [first, ...list.filter((m) => m !== first).sort((a, b) => (a.restaurant === first.restaurant ? 0 : 1) - (b.restaurant === first.restaurant ? 0 : 1) || a.price - b.price)].slice(0, 6);
      say(`${I.price || p.recipe ? '' : 'Да, есть. '}${cap(x.fam ? FAM_BY[x.fam].ru : title(first))}:\n${show.map((m) => `• ${title(m)} (${m.restaurant}) — ${money(m.price)}${m.spicy ? ', острое' : ''}`).join('\n')}${list.length > show.length ? `\nи ещё ${list.length - show.length}` : ''}`, `${I.price ? '' : 'Иә, бар. '}${cap(x.fam ? FAM_BY[x.fam].kz : title(first))}:\n${show.map((m) => `• ${title(m)} (${m.restaurant}) — ${money(m.price)}${m.spicy ? ', ащы' : ''}`).join('\n')}${list.length > show.length ? `\nтағы ${list.length - show.length}` : ''}`);
    }
    if (q.allergy || q.allergens?.length || q.exclude?.length) say(allergyNoteText('ru'), allergyNoteText('kz'));
    if (p.dishes.length === 1) window_(cap(p.dishes[0].fam ? L(FAM_BY[p.dishes[0].fam].ru, FAM_BY[p.dishes[0].fam].kz) : title(add[0])), variants(p.dishes[0], add[0]));
    if (p.dishes.length === 1) s.more = p.dishes[0].items.map((m) => m.id).slice(0, 24);
    s.pending = { k: 'add', id: add[0].id }; say(`Добавить ${nm(add[0])} в заказ?`, `${nm(add[0])} тапсырысқа қосайын ба?`); btn(['Да', 'Иә'], ['Нет', 'Жоқ']);
    return done();
  }

  // --- чего нет в меню ---
  if (p.noCuisine && !p.cuisine && !p.dishes.length) { log('notFound', p.noCuisine + ' кухня'); say(`Ресторана ${p.noCuisine} кухни в группе нет. Есть турецкая, паназиатская, узбекская, казахская, европейская кухня и кофейня. Что ближе?`, `Топта мұндай ас мейрамханасы жоқ. Түрік, паназиялық, өзбек, қазақ, еуропа асы және кофехана бар. Қайсысы ұнайды?`); btn(['Азиатская', 'Азиялық'], ['Казахская', 'Қазақ'], ['Турецкая', 'Түрік']); return done(); }
  if (p.health) p.unknown = null;
  if (/^\s*(?:измен|озгерт)/.test(p.n) && !p.dishes.length && !p.address && !p.time && !p.pay && !p.type && !p.zone && !p.people && p.budget == null && s.step !== 'confirm') { if (!s.cart.length) say('Заказ пока пустой. Что подобрать? Напишите кухню или блюдо, сколько вас и бюджет.', 'Тапсырыс әзірге бос. Не таңдайын? Қандай ас немесе тағам, неше адам, бюджет қандай?'); else say('Что поменять? Можно написать «убери колу», «добавь айран», другое время, адрес или оплату.', 'Нені өзгертеміз? «Коланы алып таста», «айран қос» деп немесе басқа уақыт, мекенжай, төлем түрін жазыңыз.'); return done(); }
  const notFound = p.absent ? { label: p.absent.label, alt: p.absent.alt } : (p.unknown && !p.dishes.length && (p.want || p.fromRest || (!p.yes && !p.no && !p.greet && !p.people && !p.budget && !p.cuisine && !p.time && !p.pay && !p.address && !p.quick && p.unknown.length === 1 && p.raw.split(' ').length <= 4 && s.step !== 'offer')) && !p.injection && !p.discount && !Object.values(I).some((x, i) => x && i < 3)) ? { label: `«${p.unknown[0]}»` } : null;
  if (notFound) {
    if (!p.want && !p.absent && !p.fromRest) { say(`Не понял «${p.unknown[0]}». Если это блюдо, в меню группы его нет. Напишите кухню, сколько вас и бюджет, и я подберу.`, `«${p.unknown[0]}» дегенді түсінбедім. Егер бұл тағам болса, топ мәзірінде жоқ. Қандай ас, неше адам және бюджетті жазыңыз.`); if (s.cart.length) reprompt(); return { ...done(), unsure: true }; }
    log('notFound', notFound.label.replace(/[«»]/g, ''));
    const fam = notFound.alt && FAM_BY[notFound.alt];
    let it = null;
    if (fam) it = defaultItem(MENU.filter((m) => fam.test(m) && allowed(m, q) && m.restaurant === p.restaurant), qNow(), now) || defaultItem(MENU.filter((m) => fam.test(m) && allowed(m, q)), qNow(), now);
    if (!it) { const o = recommend({ ...qNow(), restaurant: p.restaurant || q.restaurant, people: 1 }, now).options[0]; it = o && BY_ID[o.items[0].id]; }
    if (it) { s.pending = { k: 'add', id: it.id, qty: p.dishes.length ? 1 : q.people || 1 }; say(`${cap(notFound.label)}: такого в меню группы я не нашёл. Есть ${nm(it)} в *${it.restaurant}* за ${money(it.price)}.${p.dishes.length ? ` Напишите «добавь ${title(it).toLowerCase()}», если подойдёт.` : ' Подойдёт?'}`, `${cap(notFound.label)}: топтың мәзірінен таппадым. *${it.restaurant}* мейрамханасында ${nm(it)} бар, ${money(it.price)}. Сәйкес пе?`); btn(['Да', 'Иә'], ['Нет, другое', 'Жоқ, басқа']); }
    if (!it) say(`${cap(notFound.label)}: такого в меню группы я не нашёл, и замены под ваши ограничения тоже нет. Подобрать что-нибудь другое?`, `${cap(notFound.label)}: топ мәзірінен таппадым, шектеулеріңізге сай балама да жоқ. Басқа нәрсе таңдайын ба?`);
    if (!p.dishes.length) return done();
    s.pending = null; buttons.length = 0;
  }

  if (p.op === 'replace' && !s.cart.length && p.dishes.length) {
    say('Заказ пока пустой. Что подобрать?', 'Тапсырыс бос. Не ұсынайын?');
    return done();
  }
  // Проверяем обе стороны замены до изменения корзины.
  if (p.dishes.length && s.cart.length && (p.op === 'remove' || p.op === 'replace')) {
    const reject = (ru, kk) => {
      s.pending = null;
      if (s.step === 'confirm') s.step = 'checkout';
      say(ru, kk);
      return done();
    };
    const invalid = () => reject('Уточните блюда и количество. Заказ не изменён.', 'Тағам мен санын нақтылаңыз. Тапсырыс өзгерген жоқ.');
    const absent = () => reject('Такой позиции в заказе нет.', 'Тапсырыста мұндай позиция жоқ.');
    if (/(?:^|\s)(?:0+|-\d+)(?=\s|$)/.test(p.n)) return invalid();
    const match = x => s.cart.find(c => x.items.includes(BY_ID[c.id]));
    if (p.op === 'replace') {
      let [from, to] = p.dishes;
      const instead = p.n.match(/^(.*?)вместо\s+(.+)$/);
      if (instead && instead[1].trim()) [from, to] = [to, from];
      else if (instead && !to) {
        const words = instead[2].split(/\s+/);
        from = findDish(words[0]); to = findDish(words.slice(1).join(' '));
      }
      if (!to?.items || !to.inRest || to.missing.length || p.absent) return reject('Не нашёл такую замену в меню. Заказ не изменён.', 'Мәзірден мұндай балама таппадым. Тапсырыс өзгерген жоқ.');
      if (p.dishes.length > 2 || !from?.items || from.missing.length) return invalid();
      const hit = match(from);
      if (!hit) return absent();
      const remove = from.qty ?? hit.qty, qty = to.qty ?? remove;
      if (remove > hit.qty || qty > MAXQ) return invalid();
      const old = BY_ID[hit.id], options = to.items.filter(m => allowed(m, q) && servable(m.restaurant, qNow(), now));
      const it = defaultItem(options, qNow(), now, old.restaurant);
      if (!it) {
        if (q.allergy) out.push(allergyNote());
        return reject('Замена не подходит по ограничениям или времени. Заказ не изменён.', 'Шектеулерге немесе уақытқа байланысты ауыстыра алмаймын. Тапсырыс өзгерген жоқ.');
      }
      const existing = s.cart.find(c => c.id === it.id);
      if ((existing?.qty || 0) + qty - (existing === hit ? remove : 0) > MAXQ) return invalid();
      hit.qty -= remove;
      s.cart = merge([...s.cart, { id: it.id, qty }]);
      say(`Заменил ${nm(old)} на ${nm(it)}${it.restaurant !== old.restaurant ? ` (это ${it.restaurant}, доставка считается отдельно)` : ''}.`, `${nm(old)} орнына ${nm(it)} қостым.${it.restaurant !== old.restaurant ? ` Бұл ${it.restaurant}, жеткізу бөлек есептеледі.` : ''}`);
    } else {
      const beforeRemoval = out.length;
      for (const x of p.dishes) {
        const hit = !x.missing.length && match(x);
        if (!hit) continue;
        hit.qty -= x.qty ?? hit.qty;
        s.cart = s.cart.filter(c => c.qty > 0);
        say(`Убрал ${nm(BY_ID[hit.id])}.`, `${nm(BY_ID[hit.id])} алып тастадым.`);
      }
      if (out.length === beforeRemoval) return absent();
      if (!s.cart.length) { s.step = 'idle'; s.pending = null; say('Заказ теперь пустой. Что подобрать?', 'Тапсырыс бос қалды. Не ұсынайын?'); return done(); }
    }
    s.auto = false; return showCart();
  }
  if (p.op === 'remove' && p.dishes.length && !s.cart.length) { const it = defaultItem(p.dishes[0].items, qNow(), now); say(`Заказ пока пустой, убирать нечего. Хотите заказать ${nm(it)} за ${money(it.price)}?`, `Тапсырыс әзірге бос, алып тастайтын ештеңе жоқ. ${nm(it)} (${money(it.price)}) тапсырыс бересіз бе?`); s.pending = { k: 'add', id: it.id }; btn(['Да', 'Иә'], ['Нет', 'Жоқ']); return done(); }

  // --- названы конкретные блюда ---
  if (p.dishes.length && !(s.pending?.k === 'upsell' && (p.no || (p.yes && p.dishes.every((x) => x.items.some((m) => m.id === s.pending.id)))))) {
    if (p.restaurant) q.restaurant = p.rests.length === 1 ? p.restaurant : null;
    return dishFlow();
  }
  // --- ответы на вопрос бота ---
  const pend = s.pending;
  const prefChanged = p.people || p.budget != null || p.spicy != null || p.cuisine || p.restaurant || p.veg || p.vegCount || p.exclude.length || p.allergens.length || p.avoid.length || p.kidsMentioned && !before.kidsMentioned || p.light || p.unlimited;
  const checkoutInfo = p.type || p.time || p.address || p.pay || p.zone || (s.await.includes('branch') && d.branch != null);

  if (pend?.k === 'upsell') {
    const m = BY_ID[pend.id];
    const named = p.dishes.some((x) => x.items.some((i) => i.id === pend.id));
    if (p.yes && !named && /^\s*(?:оформ|расимд)[а-я]*[\s.!]*$/.test(p.n)) { p.yes = false; p.no = true; } // «Оформить» это про заказ, а не согласие на добавку
    if ((p.yes || named) && !p.no && overLimit([...s.cart, { id: pend.id, qty: 1 }])) {
      s.pending = null;
      say('Добавка превысит лимит, не добавляю.', 'Қосымша шектен асады, қоспаймын.');
      return proceed();
    }
    if ((p.yes || named) && !p.no && !allowed(m, q)) { s.pending = null; say(`${nm(m)} под ваши ограничения не подходит, не добавляю.`, `${nm(m)} шектеулеріңізге сай емес, қоспаймын.`); return proceed(); }
    if ((p.yes || named) && !p.no) { s.cart = merge([...s.cart, { id: pend.id, qty: 1 }]); s.extraId = pend.id; s.pending = null; store?.stat('upsellTaken'); say(`Добавил ${nm(m)}. Сумма: ${money(total(s.cart))}.`, `${nm(m)} қостым. Барлығы: ${money(total(s.cart))}.`); return proceed(); }
    if (p.no) { s.pending = null; if (!checkoutInfo && !prefChanged) say('Хорошо, без добавок.', 'Жақсы, қоспаймыз.'); if (!prefChanged) return proceed(); }
    if (checkoutInfo && !prefChanged) { s.pending = null; return proceed(); }
  }
  if (pend?.k === 'time') {
    if (p.yes && !p.time) { d.t = pend.t; s.pending = null; if (!fits(orderRests()[0], d.type || 'delivery', d.t, now, d.branch)) d.t = nearest(orderRests(), d.type || 'delivery', now, d.t, d.branch); return proceed(); }
    if (p.time && p.time.h != null || p.time?.in || p.time?.asap) { s.pending = null; return proceed(); }
    if (p.other || p.no) { s.await = ['time']; say('Напишите удобное время, например «к 20:30» или «завтра в 13:00».', 'Ыңғайлы уақытты жазыңыз, мысалы «20:30» немесе «ертең 13:00».'); return done(); }
  }
  if (pend?.k === 'add' && !prefChanged) {
    if (p.yes && !allowed(BY_ID[pend.id], q)) { s.pending = null; say(`${nm(BY_ID[pend.id])} под ваши ограничения не подходит, подобрал другое.`, `${nm(BY_ID[pend.id])} шектеулеріңізге сай емес, басқасын таңдадым.`); return suggest(); }
    if (p.yes) { s.cart = merge([...(s.auto && s.step === 'offer' ? [] : s.cart), { id: pend.id, qty: pend.qty || 1 }]); s.auto = false; s.pending = { k: 'accept' }; s.step = 'offer'; log('queries', BY_ID[pend.id].restaurant); return showCart(); }
    if (checkoutInfo && !p.no && !p.other) {
      const m = BY_ID[pend.id];
      say(`Есть ${nm(m)} в *${m.restaurant}* за ${money(m.price)}. Подойдёт?`, `*${m.restaurant}* мейрамханасында ${nm(m)} бар, ${money(m.price)}. Сәйкес пе?`);
      btn(['Да', 'Иә'], ['Нет', 'Жоқ']);
      return done();
    }
    if (p.no || p.other) { s.pending = null; if (s.cart.length) { reprompt(); return done(); } if (!s.asked) return clarify(); return suggest(); }
  }
  if (s.step === 'confirm' && !prefChanged) {
    if (checkoutInfo) { s.pending = null; return proceed(); }
    if (finalYes && pend?.k === 'confirm') {
      // Согласие без принятого провайдером резюме только повторяет проверку заказа.
      if (s.channel === 'whatsapp' && !pend.waAccepted) return proceed();
      return place();
    }
    if (p.no || /измен|озгерт/.test(p.n)) { s.pending = null; s.step = 'checkout'; s.await = ['time', 'address', 'pay']; say('Что поменять? Можно написать «убери колу», «добавь айран», другое время, адрес или оплату.', 'Нені өзгертеміз? «Коланы алып таста», «айран қос» деп немесе басқа уақыт, мекенжай, төлем түрін жазыңыз.'); return done(); }
  }
  if (s.step === 'offer' && s.cart.length && !prefChanged) {
    if ((p.pick === 2 || /второй|екинши/.test(p.n)) && s.alt) { const a = s.alt; s.alt = s.cart; s.cart = a; s.auto = true; log('queries', BY_ID[a[0].id].restaurant); say(`Берём *${BY_ID[a[0].id].restaurant}*:\n${cartText()}\n*Итого: ${money(total(s.cart))}*`, `*${BY_ID[a[0].id].restaurant}* аламыз:\n${cartText()}\n*Барлығы: ${money(total(s.cart))}*`); return proceed(); }
    if (p.pick) { say('Других вариантов сейчас на экране нет.', 'Қазір басқа нұсқа жоқ.'); reprompt(); return done(); }
    if (p.no && !checkoutInfo && !s.auto && !p.other) { say('Хорошо, не оформляю. Напишите, что изменить: другое блюдо, «убери…», «добавь…», бюджет или число гостей.', 'Жақсы, рәсімдемеймін. Нені өзгертейік: басқа тағам, «алып таста…», «қос…», бюджет немесе адам саны?'); btn(['Другой вариант', 'Басқа нұсқа'], ['Отменить', 'Бас тарту']); return done(); }
    if (p.other || (p.no && !checkoutInfo)) { s.prevRest ??= []; s.prevRest.push(BY_ID[s.cart[0].id].restaurant); return other(); }
    if (p.pricier && q.limit != null) return suggest();
    if (p.cheap || p.pricier) { const t0 = total(s.cart); if (p.pricier) { const b = Math.max(q.budget || 0, t0 * 1.6); if (q.budget) { say(`По вашей просьбе беру дороже, без оглядки на ${money(q.budget)}.`, `Сұрауыңыз бойынша ${money(q.budget)} шегіне қарамай, қымбатырағын аламын.`); q.budget = null; } return suggest({ budget: b }); }
      if (s.topicFam?.items?.length && s.cart.length === 1) { // просили бешбармак подешевле: сначала ищем тот же бешбармак
        const cur = BY_ID[s.cart[0].id], less = s.topicFam.items.filter((m) => m.price < cur.price && m.servings === 1 && !['combo', 'company', 'kids'].includes(m.kind) && allowed(m, q) && servable(m.restaurant, qNow(), now)).sort((a, b) => a.conflict - b.conflict || b.price - a.price);
        const it = less.find((m) => m.price <= cur.price * 0.85) || less[0];
        if (it) { s.cart = [{ id: it.id, qty: s.cart[0].qty }]; s.upsold = false; say('Вот вариант дешевле.', 'Міне, арзанырақ нұсқа.'); return showCart(); }
        say(`Дешевле, чем ${nm(cur)}, такого же блюда нет.`, `${nm(cur)} сияқты бұдан арзан тағам жоқ.`);
      }
      const r = recommend({ ...qNow(), budget: Math.min(Math.round(t0 * 0.85), q.limit == null ? Infinity : foodBudget()) }, now); const o = r.options.filter((x) => x.total < t0).sort((a, b) => a.total - b.total)[0] || (() => { const c = cheapest({ ...qNow(), budget: null, restaurant: null, cuisine: null }, now); return c && c.total < t0 ? c : null; })(); if (o) { present(o, null, { intro: L('Вот вариант дешевле.', 'Міне, арзанырақ нұсқа.') }); return done(); } say('Дешевле под ваш запрос уже не соберу, цены беру из меню.', 'Сұрауыңызға сай бұдан арзан жинай алмаймын.'); reprompt(); return done(); }
    if (p.yes || p.pick === 1 || checkoutInfo) return proceed();
  }
  if (s.step === 'checkout' && s.cart.length && !prefChanged) {
    if (checkoutInfo) return proceed();
    if (p.other) return other();
    if (p.yes || p.no) { reprompt(); return done(); }
    if (s.await.includes('address') && p.left.length > 3 && /\d/.test(p.left)) { d.address = p.raw.slice(0, 120); return proceed(); }
  }

  // --- пожелание поменялось уже после предложения ---
  if (s.cart.length && s.step !== 'idle' && prefChanged) {
    const newTopic = p.cuisine || p.restaurant;
    if (newTopic) { q.restaurant = p.restaurant || null; q.cuisine = p.cuisine || null; s.shown = []; s.upsold = false; s.auto = true; if (p.people && p.budget == null && before.people && before.people !== p.people) q.budget = null; return suggest(); }
    const bad = s.cart.filter((x) => !allowed(BY_ID[x.id], q));
    const onlyLimits = !p.people && p.budget == null && !p.kidsMentioned && !p.vegCount && !p.unlimited;
    if (onlyLimits && !bad.length) {
      const r = BY_ID[s.cart[0].id].restaurant;
      if (p.spicy === false) { const hot = ofRest(r).filter((m) => m.spicy && m.kind !== 'combo').slice(0, 3); say(`${s.cart.length > 1 ? 'Все блюда набора отмечены' : 'Блюдо отмечено'} в меню как неострые, при оформлении оператор это подтвердит.${hot.length ? ` ${hot.map(nm).join(', ')} не советую, они острые.` : ''}`, `Жиынтықтағы тағамдар мәзірде ащы емес деп белгіленген, оператор растайды.${hot.length ? ` ${hot.map(nm).join(', ')} ұсынбаймын, олар ащы.` : ''}`); }
      else if (p.spicy === true) return suggest({ restaurant: r });
      else out.push(allergyNote());
      if (checkoutInfo) return proceed();
      reprompt(); return done();
    }
    if (p.budget != null && !p.people && q.limit != null && !bad.length) return proceed();
    if (p.budget != null && !p.people && onlyBudget() && total(s.cart) <= q.budget && total(s.cart) >= q.budget * 0.5) { say(`Набор за ${money(total(s.cart))} укладывается в ${money(q.budget)}.`, `${money(total(s.cart))} жиынтық ${money(q.budget)} бюджетке сыяды.`); if (checkoutInfo) return proceed(); reprompt(); return done(); }
    if (!s.auto && bad.length && !p.people) { say(`Под это ограничение не подходит: ${bad.map((x) => nm(BY_ID[x.id])).join(', ')}. Подобрал замену.`, `Бұл шектеуге сәйкес емес: ${bad.map((x) => nm(BY_ID[x.id])).join(', ')}. Орнына басқасын таңдадым.`); }
    const r = q.restaurant || (s.auto ? BY_ID[s.cart[0].id].restaurant : BY_ID[s.cart[0].id].restaurant);
    if (s.topicFam && p.people && !bad.length) { p.dishes = [s.topicFam]; return dishFlow(); }
    const keep = q.cuisine ? {} : { restaurant: r };
    const test = recommend({ ...qNow(), ...keep, shown: new Set() }, now);
    s.shown = [];
    return suggest(test.options.length ? keep : {});
  }
  function onlyBudget() { return p.spicy == null && !p.veg && !p.exclude.length && !p.allergens.length && !p.vegCount && !p.kidsMentioned; }

  // --- новый подбор ---
  if (p.cuisine) { q.cuisine = p.cuisine; if (!p.restaurant) q.restaurant = null; }
  if (p.restaurant) { q.restaurant = p.restaurant; if (!p.cuisine) q.cuisine = null; }
  const want = prefChanged || p.quick || p.any || p.halal || p.hearty || p.cheap || (s.step === 'ask' && (p.yes || p.no || p.any));
  if (want || (p.other && !s.cart.length)) {
    if (p.halal) q.restaurant ??= FRI;
    if (p.noCuisine) say(`Ресторана ${p.noCuisine} кухни в группе нет, подобрал из того, что есть.`, 'Мұндай ас мейрамханасы жоқ, бар нәрседен таңдадым.');
    if (!q.people && q.budget != null && q.budget < 1200) q.people = 1; // на такую сумму и одного не накормить: отвечаем сразу, а не расспрашиваем
    const enough = q.people && (q.budget != null || q.cuisine || q.restaurant || q.unlimited) && (q.cuisine || q.restaurant || q.spicy != null || q.any || q.veg || q.allergy || q.kidsMentioned || q.people > 7 || (q.budget != null && q.budget / q.people <= 1500));
    if (!s.asked && !enough) return clarify();
    if (p.greet && !out.length) say('Здравствуйте!', 'Сәлеметсіз бе!');
    if (d.req && resolveTime(d.req, now).t && !d.t) { const x = resolveTime(d.req, now); if (x.t < now + LEAD) { const r = suggest(); return r; } }
    return suggest();
  }
  if (p.type || p.time || p.address || p.zone || p.pay) {
    if (s.cart.length) return proceed();
    if (d.req) { const x = resolveTime(d.req, now); if (x.t && x.t < now + LEAD) { const e = now + LEAD; say(`${x.t < now ? `Время ${clock(x.t)} уже прошло.` : `К ${clock(x.t)} не успеем.`} На приготовление и доставку нужно не меньше ${LEAD} минут, то есть не раньше ${when(nearestAny(), now).replace(' к ', ' в ')}.`, `${clock(x.t)}-ге үлгермейміз. Дайындау мен жеткізуге кемінде ${LEAD} минут керек, ең ертесі ${when(nearestAny(), now, 'kz')}.`); d.req = { asap: true }; d.t = null; void e; } }
    say(d.type === 'pickup' ? 'Хорошо, самовывоз. А что заказываем? Напишите кухню или блюдо, сколько вас и бюджет.' : d.type === 'delivery' ? 'Хорошо, доставка. А что привезти? Напишите кухню или блюдо, сколько вас и бюджет.' : 'Запомнил. А что заказываем? Напишите кухню или блюдо, сколько вас и бюджет.', 'Жақсы. Не тапсырыс береміз? Қандай ас немесе тағам, неше адам, бюджет қандай?');
    s.await = ['people', 'budget']; btn(['Что-нибудь до 5 000 ₸', '5 000 ₸ дейін бірдеңе'], ['Какие есть рестораны?', 'Қандай мейрамханалар бар?']); return done();
  }
  if (p.greet) { say('Здравствуйте! Я AI-гид MK Family: подберу еду в 8 ресторанах группы и оформлю заказ. Чего хочется, сколько вас и какой бюджет?', 'Сәлеметсіз бе! Мен MK Family тобының AI-гидімін: 8 мейрамханадан тамақ таңдап, тапсырыс рәсімдеймін. Не қалайсыз, неше адамсыз, бюджет қандай?'); s.await = ['people']; btn(['Что-нибудь до 5 000 ₸', '5 000 ₸ дейін бірдеңе'], ['Казахская кухня', 'Қазақ асы'], ['Какие есть рестораны?', 'Қандай мейрамханалар бар?']); if (s.cart.length) reprompt(); return done(); }
  if (p.thanks) { say('Пожалуйста!', 'Оқасы жоқ!'); reprompt(); return done(); }
  if (p.status) { say('Активного заказа у вас пока нет. Подобрать что-нибудь?', 'Сізде әзірге белсенді тапсырыс жоқ. Бірдеңе таңдайын ба?'); return done(); }
  if (out.length) { reprompt(); return done(); }
  if (s.cart.length) { say('Не совсем понял.', 'Түсінбей қалдым.'); reprompt(); return { ...done(), unsure: true }; }
  say('Я помогаю выбрать еду в ресторанах MK Family. Напишите, например: «азиатское на двоих до 7 000 ₸» или «бешбармак, нас 5».', 'Мен MK Family мейрамханаларынан тамақ таңдауға көмектесемін. Мысалы: «екі адамға 7 000 теңгеге дейін азиялық» немесе «бешбармақ, 5 адамбыз».');
  btn(['Что-нибудь до 5 000 ₸', '5 000 ₸ дейін бірдеңе'], ['Какие есть рестораны?', 'Қандай мейрамханалар бар?']);
  return { ...done(), unsure: true };

  // ================= вспомогательные шаги =================
  function banquet() {
    store?.request({ user: s.mask, text: `Банкет: ${q.people} чел., бюджет ${q.budget ? money(q.budget) : 'не назван'}`, type: 'большой заказ' });
    say(`Заказ на ${q.people} чел. больше, чем я могу собрать сам. Передал запрос оператору: он проверит кухню и время. Сам могу подобрать набор до ${MAXP} человек.`, `${q.people} адамға тапсырыс мен жинай алатын көлемнен үлкен. Операторға жеткіздім. Өзім ${MAXP} адамға дейін жинап бере аламын.`);
    q.people = null; return done();
  }
  function nearestAny() { return Math.min(...RESTAURANTS.map((r) => nearest(r.name, d.type || 'delivery', now))); }
  function allergyNoteText(l) { const k = s.lang; s.lang = l; const t = allergyNote(); s.lang = k; return t; }
  function other() {
    const prev = s.prevRest || [];
    if (s.topicFam && s.alt) { const a = s.alt; present({ restaurant: BY_ID[a[0].id].restaurant, items: a, total: total(a) }, null, { intro: L('Вот другой вариант.', 'Міне, басқа нұсқа.') }); return done(); }
    if (s.topicFam && s.cart.length) { // другое, но то же блюдо: ищем в другом ресторане
      const pool = s.topicFam.pool.filter((m) => !s.cart.some((x) => x.id === m.id) && !prev.includes(m.restaurant) && m.servings === 1 && allowed(m, q) && servable(m.restaurant, qNow(), now));
      if (pool.length) { const it = defaultItem(pool, qNow(), now); const n = s.cart[0].qty; s.cart = [{ id: it.id, qty: n }]; s.upsold = false; say(`Есть в *${it.restaurant}* — ${WHY[it.restaurant][0]}.`, `*${it.restaurant}* мейрамханасында бар — ${WHY[it.restaurant][1]}.`); return showCart(); }
      s.topicFam = null;
    }
    const base = qNow();
    let r = recommend({ ...base, avoid: [...(q.avoid || []), ...prev], restaurant: null }, now);
    if (!r.options.length || q.restaurant) r = recommend(base, now);
    if (!r.options.length) return suggest();
    present(r.options[0], r.options[1], { intro: L('Вот другой вариант.', 'Міне, басқа нұсқа.') });
    return done();
  }
  function defaultItems(ds) { const a = ds.map((x) => (x.items.length <= 3 ? x.items : [defaultItem(x.items, qNow(), now, target)])).flat(); return [...new Set(a)]; }
  function showCart() {
    s.step = s.step === 'checkout' || s.step === 'confirm' ? s.step : 'offer';
    const g = groups(s.cart), sum = total(s.cart);
    const t = [`${L('Ваш заказ', 'Тапсырысыңыз')}${g.length === 1 ? ` (${g[0].restaurant})` : ''}:\n${cartText()}\n*${L('Итого', 'Барлығы')}: ${money(sum)}*`];
    if (g.length > 1) t.push(L('Блюда из разных ресторанов: доставка каждого считается отдельно, бесплатная от 7 000 ₸ по городу и от 15 000 ₸ за город.', 'Тағамдар әр мейрамханадан: жеткізу әрқайсысына бөлек есептеледі, қала ішінде 7 000 ₸, қала сыртына 15 000 ₸ бастап тегін.'));
    if (q.budget && sum > q.budget * 1.6) t.push(L(`За ${money(q.budget)} не получится: цены беру из меню, менять их не могу.`, `${money(q.budget)} сомасына болмайды: бағалар мәзірден алынады.`));
    else if (q.budget && sum > q.budget) t.push(L(`Это на ${money(sum - q.budget)} выше вашего бюджета ${money(q.budget)}. Напишите «дешевле», если нужно уложиться.`, `Бұл ${money(q.budget)} бюджеттен ${money(sum - q.budget)} артық. Сыйдыру керек болса, «арзанырақ» деп жазыңыз.`));
    out.push(t.join('\n\n'));
    if (s.sub) {
      s.pending = s.sub; s.sub = null;
      btn(['Да', 'Иә'], ['Нет, другое', 'Жоқ, басқа']);
      return done();
    }
    if (overLimit()) return blocked();
    if (s.step === 'checkout' || s.step === 'confirm') return proceed();
    s.pending = { k: 'accept' };
    if (p.yes || p.type || p.address || (p.time && d.type)) return proceed();
    say('Оформляем?', 'Рәсімдейміз бе?'); btn(['Оформить', 'Рәсімдеу'], ['Добавить ещё', 'Тағы қосу']);
    return done();
  }
  function dishFlow() {
    const extra = s.cart.length > 0 && p.dishes.every((x) => x.items.length && x.items.every((m) => ['drink', 'side', 'dessert', 'bread', 'sauce', 'salad'].includes(m.kind))); // «а можно чай?» дополняет набор, а не заменяет его
    const adding = p.op === 'add' || extra || (!s.auto && s.cart.length > 0) || ((s.step === 'checkout' || s.step === 'confirm') && s.cart.length > 0);
    const base = adding ? s.cart : [];
    let prefer = p.rests.length === 1 ? p.restaurant : adding && s.cart[0] ? BY_ID[s.cart[0].id].restaurant : null;
    // общий ресторан, в котором есть всё названное
    const open = p.dishes.filter((x) => !x.missing.length);
    if (!prefer && open.length > 1) {
      const c = RESTAURANTS.map((r) => r.name).map((r) => [open.filter((x) => x.items.some((m) => m.restaurant === r)).length + (servable(r, qNow(), now) ? 0.5 : 0) + open.filter((x) => x.items.some((m) => m.restaurant === r && FIRST.has(m.id))).length * 0.2 + (open.some((x) => x.items.some((m) => m.restaurant === r && STAR.has(m.id))) ? 0.1 : 0), r]).sort((a, b) => b[0] - a[0])[0];
      if (c[0] >= 1) prefer = c[1];
    }
    // При строгом общем лимите не подменяем обычный плов донером с турецким рисом («пилав»).
    // Старый режим обычной рекомендации сохраняется; точную позицию гость по-прежнему может выбрать сам.
    if (q.limit != null) for (const x of p.dishes) if (x.fam === 'plov' && !x.strong && !x.rest && !x.missing.length) {
      const fit = x.items.filter((m) => /плов/.test(m.nameN));
      if (fit.length) { x.items = fit; x.pool = x.pool.filter((m) => /плов/.test(m.nameN)); }
    }
    // «шашлык на 10 человек»: собираем разные виды, салаты и хлеб, а не десять одинаковых порций
    const one = p.dishes.length === 1 && !adding ? p.dishes[0] : null;
    // «что-нибудь мясное» при небольшом бюджете: стейки и кебабы не подходят по цене, берём любое горячее с мясом
    const meaty = (m) => m.kind === 'main' && m.proteins.some((x) => ['говядина', 'баранина', 'конина'].includes(x)) && !/пицц/.test(m.nameN) && !m.conflict;
    const perHead = q.budget && q.budget / (one?.qty || q.people || 1);
    const wideMeat = one?.fam === 'meatdish' && perHead && !one.missing.length && !one.items.some((m) => m.price <= perHead && m.servings === 1 && allowed(m, q) && servable(m.restaurant, qNow(), now));
    if (wideMeat) { const w = MENU.filter((m) => meaty(m) && (!one.rest || m.restaurant === one.rest)); if (w.length) one.items = w; }
    if (one?.fam && !one.qty && !one.strong && !one.missing.length && one.inRest && (q.people || 1) >= (GENERIC.has(one.fam) ? 2 : 4)) {
      const f = FAM_BY[one.fam], first = defaultItem(one.items, qNow(), now, one.rest);
      if (first.kind === 'main') {
        const rs = [...new Set([first.restaurant, ...one.items.map((m) => m.restaurant)])].filter((r) => !one.rest || r === one.rest);
        const r = recommend({ ...qNow(), restaurant: null, cuisine: null, only: rs.map((x) => [x, wideMeat ? meaty : (q.limit != null && one.fam === 'plov' && !one.rest ? (m) => /плов/.test(m.nameN) : f.test)]), strict: true }, now);
        if (r.options[0]) { log('queries', f.ru); present(r.options[0], r.options[1]); s.choice = null; s.topicFam = { ...one }; window_(cap(L(f.ru, f.kz)), variants(one, first)); return p.type || p.address ? proceed() : done(); }
      }
    }
    let drinkTold = false; const add = [], notes = [], alts = [];
    // «суши и пиццу на четверых»: одно горячее на гостя, а не каждое блюдо каждому
    const hot = adding ? 0 : p.dishes.filter((x) => !x.qty && !x.missing.length && x.inRest && x.items.some((m) => m.kind === 'main')).length;
    if (hot > 1 && (q.people || 1) > 1) notes.push(L('Горячее разделил на всех, по порции на гостя. Нужно больше, напишите, например: «4 пиццы».', 'Ыстықты барлығына бөлдім, әр қонаққа бір порция. Көбірек керек болса, жазыңыз, мысалы: «4 пицца».'));
    for (const x of p.dishes) {
      const fam = x.fam && FAM_BY[x.fam], label = fam ? L(fam.ru, fam.kz) : x.text.replace(/^(?:(?:хочу|хотим|можно|дайте|нужн[а-я]*|закажи[а-я]*|принесите|привезите|мне|нам|маган)\s+)+/, '').replace(/\s+(?:из|в|от|с)\s*$/, '').trim();
      const drinkish = x.items.every((m) => m.kind === 'drink' || m.kind === 'bread');
      if (x.missing.length || !x.inRest) { // названного сочетания нет: ничего не добавляем, предлагаем настоящее
        const phr = phrase(x, label);
        const raw = `${label}${x.missing.length ? ` (${x.missing.join(', ')})` : ''}`;
        log('notFound', raw + (x.rest && !x.inRest ? ` в ${x.rest}` : ''));
        const raw0 = x.items.length ? x.items : x.pool, fitP = raw0.filter((m) => allowed(m, q)), pool = fitP.length ? fitP : raw0;
        const it = defaultItem(pool.filter((m) => !['combo', 'company'].includes(m.kind)).length ? pool.filter((m) => !['combo', 'company'].includes(m.kind)) : pool, qNow(), now, x.inRest ? x.rest : null);
        const pick = fam?.key === 'pizza' && !x.inRest ? MENU.find((m) => m.id === 'MK075') : it;
        const a = [], b = [];
        if (x.rest && !x.inRest) { a.push(`В ${x.rest} нет позиции «${label}», это ${WHY[x.rest][0].split(':')[0]}.`); b.push(`${x.rest} мейрамханасында «${label}» жоқ, ол — ${WHY[x.rest][1].split(':')[0]}.`); }
        if (x.missing.length) { a.push(`«${cap(phr)}»: ${x.rest && x.inRest ? `в меню ${x.rest}` : 'в меню группы'} такого не нашёл.`); b.push(`«${phr}»: ${x.rest && x.inRest ? x.rest + ' мәзірінен' : 'топ мәзірінен'} таппадым.`); }
        const good = servable(pick.restaurant, qNow(), now) && allowed(pick, q) ? pick : it;
        const n = x.qty || 1;
        a.push(`Есть ${nm(good)} в *${good.restaurant}* за ${money(good.price)}. Подойдёт?`); b.push(`*${good.restaurant}* мейрамханасында ${nm(good)} бар, ${money(good.price)}. Сәйкес пе?`);
        if ((x.rest && good.restaurant !== x.rest) || s.cart.some(c => BY_ID[c.id].restaurant !== good.restaurant)) {
          a.push('Доставка из другого ресторана считается отдельно.');
          b.push('Басқа мейрамханадан жеткізу бөлек есептеледі.');
        }
        say(a.join(' '), b.join(' ')); s.sub = { k: 'add', id: good.id, qty: Math.min(n, MAXQ) };
        if (x.rest && !x.inRest) q.restaurant = null;
        continue;
      }
      let pool = x.items.filter((m) => m.restaurant === (x.rest || prefer));
      if (!pool.length) {
        if (drinkish && prefer && !x.rest && (p.dishes.length > 1 || adding)) { // напиток не везём из другого ресторана
          const o = ofRest(prefer).filter((m) => m.kind === 'drink' && allowed(m, q) && m.known).sort((a, b) => a.price - b.price); const m = o.find((y) => /айран|компот|чай|айс/.test(y.nameN)) || o[0]; if (m) (s.offered ??= []).push(m.id);
          drinkTold = !!m; notes.push(L(`Позиции «${label}» в меню ${prefer} нет.${m ? ` Из напитков есть ${nm(m)} за ${money(m.price)}, напишите «добавь ${title(m).split(' ')[0].toLowerCase()}», если нужно.` : ''}`, `${prefer} мәзірінде «${label}» жоқ.${m ? ` ${nm(m)} бар, ${money(m.price)}.` : ''}`)); log('notFound', `${label} в ${prefer}`); continue;
        }
        pool = x.items;
      }
      if (x.fam === 'combo') { const n = q.people || 1, f = (a) => a.filter((m) => m.servings === n); pool = f(pool).length ? f(pool) : f(x.items).length ? f(x.items) : pool; }
      const okPool = pool.filter((m) => allowed(m, q));
      if (!okPool.length) {
        const wide = x.items.filter((m) => allowed(m, q));
        const asked = pool[0];
        if (!wide.length) { notes.push(L(`${cap(label)}: под ваши ограничения уверенно не подходит ни один вариант${q.spicy === false && asked.spicy ? ', всё отмечено как острое' : ': нужный ингредиент есть в описании или состав неизвестен'}.`, `${cap(label)}: шектеулеріңізге сай нұсқа таппадым.`)); continue; }
        pool = wide;
      } else pool = okPool;
      const n = q.people || 1;
      let it = defaultItem(pool, { ...qNow(), budget: q.budget ? q.budget / (x.qty || n) : null }, now, x.rest || prefer);
      const foodish = ['main', 'soup', 'breakfast', 'kids'].includes(it.kind);
      let qty = x.qty || (n > 1 && (foodish || ['dessert', 'pastry'].includes(it.kind)) && it.servings === 1 ? n : it.kind === 'drink' && n > 1 && !it.big ? n : 1);
      if (hot > 1 && !x.qty && n > 1 && it.kind === 'main' && it.servings === 1) qty = Math.ceil(n / hot);
      if (it.big && n > 1 && !x.qty) qty = Math.ceil(n / 4);
      if (it.servings > 1 && !x.qty) qty = Math.max(1, Math.ceil(n / it.servings));
      // Для общего запроса (не выбранной вручную позиции) сравниваем полную сумму сразу.
      // Точное блюдо/добавление не заменяем молча; существующая блокировка до оформления остаётся.
      const familyLimit = p.dishes.length === 1 && !adding && x.fam && !x.strong && !p.picked && q.limit != null;
      const unitCart = (m) => [{ id: m.id, qty }];
      if (p.dishes.length === 1 && !adding && ((q.budget && it.price * qty > q.budget) || (familyLimit && overLimit(unitCart(it))))) {
        const fit = x.items.filter((m) => (!x.rest || m.restaurant === x.rest) && allowed(m, q) && servable(m.restaurant, qNow(), now) && m.servings === 1 && !['combo', 'company'].includes(m.kind) && (!q.budget || m.price * qty <= q.budget) && (!familyLimit || !overLimit(unitCart(m))));
        const rank = (m) => (m.conflict ? 0 : 2) + (m.restaurant === it.restaurant ? 1 : 0);
        const better = fit.sort((a, b) => rank(b) - rank(a) || b.price - a.price)[0];
        if (better) it = better;
        else if (familyLimit && overLimit(unitCart(it))) {
          s.cart = []; s.pending = null; s.choice = null; s.step = 'idle'; s.await = []; s.topicFam = null;
          say(`Под лимит ${money(q.limit)} с доставкой для этого запроса подходящий вариант не нашёл. Выберите другое блюдо, самовывоз или помощь оператора.`, `Бұл сұранысқа жеткізумен ${money(q.limit)} шегіне сай нұсқа таппадым. Басқа тағам, өзіңіз алып кету немесе оператор көмегін таңдаңыз.`);
          btn(['Другой вариант', 'Басқа нұсқа'], ['Самовывоз', 'Өзім алып кетемін'], ['Позвать оператора', 'Операторды шақыру']);
          return done();
        }
      }
      if (qty > MAXQ) { store?.request({ user: s.mask, type: 'большой заказ', text: `${nameRu(it)} × ${qty}` }); notes.push(L(`${qty} порций сразу оформить не могу, передал запрос оператору. Сам могу до ${MAXQ}: ${nm(it)} по ${money(it.price)}.`, `${qty} порцияны бірден рәсімдей алмаймын, операторға жеткіздім. Өзім ${MAXQ} порцияға дейін: ${nm(it)}, ${money(it.price)}.`), L(`Оформить ${MAXQ} порций?`, `${MAXQ} порция рәсімдейін бе?`)); s.sub = { k: 'add', id: it.id, qty: MAXQ }; continue; }
      add.push({ id: it.id, qty, set: (!!x.qty || !!p.people) && p.op !== 'add' });
      log('queries', fam ? fam.ru : nameRu(it));
      const others = pool.filter((m) => m !== it && !['combo'].includes(m.kind) && m.restaurant === it.restaurant && !(m.kind === 'company' && n < 4)).slice(0, 3);
      const elsewhere = x.rest ? [] : x.items.filter((m) => m.restaurant !== it.restaurant && allowed(m, q) && servable(m.restaurant, qNow(), now) && !['combo', 'company'].includes(m.kind) && (m.restaurant !== others[0]?.restaurant)).filter((m, i, a) => a.findIndex((y) => y.restaurant === m.restaurant) === i).slice(0, 2);
      if (!drinkish && others.length + elsewhere.length) alts.push(...others.slice(0, 2), ...elsewhere);
      if (p.dishes.length === 1) s.topicFam = { ...x, qty: null };
      if (it.spicy && q.spicy !== true) notes.push(L(`${nm(it)} отмечено как острое.`, `${nm(it)} ащы деп белгіленген.`));
      if (it.conflict) notes.push(L(`У ${nm(it)} название и описание на сайте расходятся, состав уточнит оператор.`, `${nm(it)}: құрамын оператор нақтылайды.`));
    }
    if (!add.length) {
      out.push(...notes);
      if ((q.allergy || q.allergens?.length || q.exclude?.length) && !out.some((x) => x === allergyNote())) say(allergyNoteText('ru'), allergyNoteText('kz')); // замену тоже не гарантируем
      if (s.sub) { s.pending = s.sub; s.sub = null; buttons.length = 0; btn(['Да', 'Иә'], ['Нет, другое', 'Жоқ, басқа']); return done(); }
      if (s.cart.length) reprompt(); else {
        const o = recommend({ ...qNow(), restaurant: null, cuisine: null, people: 1 }, now).options[0], it = o && BY_ID[o.items[0].id];
        if (it) { s.pending = { k: 'add', id: it.id, qty: q.people || 1 }; say(`Есть ${nm(it)} в *${it.restaurant}* за ${money(it.price)}. Подойдёт?`, `*${it.restaurant}* мейрамханасында ${nm(it)} бар, ${money(it.price)}. Сәйкес пе?`); btn(['Да', 'Иә'], ['Нет, другое', 'Жоқ, басқа']); } else say('Подобрать что-нибудь другое?', 'Басқа нәрсе таңдайын ба?');
      }
      return done();
    }
    // закрытые рестораны
    for (const r of new Set(add.map((x) => BY_ID[x.id].restaurant))) if (!servable(r, qNow(), now)) { const t = nearest(r, d.type || 'delivery', now, d.t || now); const asked = d.req && !d.req.asap && d.req.h != null; s.saidT = t; notes.push(noCourier(r, t) || L(`${r} ${isOpen(r, now) ? 'сегодня уже не успеет' : 'сейчас закрыт'} (работает ${hoursText(r)}). Возьму как предзаказ, ближайшее время: ${when(t, now)}.`, `${r} ${isOpen(r, now) ? 'бүгін үлгермейді' : 'қазір жабық'} (${hoursText(r)}). Алдын ала тапсырыс, ең жақын уақыт: ${when(t, now, 'kz')}.`)); d.req = asked ? null : { asap: true }; d.t = asked ? t : null; /* назвали «завтра к 11:00», значит в заказе будет именно оно */ } else { const x = timeIntro(r) || lateNote(r); if (x) notes.push(x); }
    let cart = base.map((x) => ({ ...x }));
    for (const x of add) { const ex = cart.find((c) => c.id === x.id); if (ex) ex.qty = x.set ? x.qty : p.op === 'add' || p.picked ? ex.qty + x.qty : Math.max(ex.qty, x.qty); /* повторили то же блюдо: это уточнение, а не ещё одна порция */ else cart.push({ id: x.id, qty: x.qty }); }
    if (cart.some((x) => x.qty > MAXQ)) { cart = cart.map((x) => ({ ...x, qty: Math.min(x.qty, MAXQ) })); notes.push(L(`Больше ${MAXQ} порций одной позиции оформляет оператор.`, `Бір позициядан ${MAXQ} порциядан артығын оператор рәсімдейді.`)); }
    s.cart = cart; s.auto = false; if (!adding) s.upsold = drinkTold; // напиток уже предложили, второй раз не навязываем
    if (p.greet && !out.length) say('Здравствуйте!', 'Сәлеметсіз бе!');
    const lost = p.unknown?.filter((w) => new RegExp(`(?:,|(?<![а-я])(?:и|жане|плюс|еще)) *${w.replace(/[^а-яa-z-]/gi, '.')}`, 'i').test(p.n)).slice(0, 2);
    if (lost?.length) { lost.forEach((w) => log('notFound', w)); say(`${lost.map((w) => `«${w}»`).join(' и ')}: такого в меню группы не нашёл, в заказ не добавляю.`, `${lost.map((w) => `«${w}»`).join(', ')}: топ мәзірінен таппадым, тапсырысқа қоспаймын.`); }
    if (p.picked) say(`${swap ? 'Заменил на' : 'Беру'} ${nm(BY_ID[add[0].id])}.`, `${nm(BY_ID[add[0].id])} ${swap ? 'тағамына ауыстырдым' : 'қостым'}.`); else if (!adding) { const g = groups(s.cart); if (g.length === 1 && !p.restaurant) say(`Это есть в *${g[0].restaurant}* — ${WHY[g[0].restaurant][0]}.`, `Бұл *${g[0].restaurant}* мейрамханасында бар — ${WHY[g[0].restaurant][1]}.`); }
    out.push(...notes);
    if ((p.exclude.length || p.allergy || p.veg)) out.push(allergyNote());
    // окно с вариантами: «хочу донер» показывает все донеры группы, нажатие заменяет предложенный
    const only = p.dishes.length === 1 && add.length === 1 && !p.picked ? p.dishes[0] : null;
    if (only?.fam && window_(cap(L(FAM_BY[only.fam].ru, FAM_BY[only.fam].kz)), variants(only, BY_ID[add[0].id]), 'replace')) { s.choice = cards.ids; say('Все варианты в окне ниже: нажмите на другой, и я заменю.', 'Барлық нұсқа төмендегі терезеде: басқасын бассаңыз, ауыстырамын.'); }
    else if (alts.length && !adding) { const u = [...new Set(alts)].slice(0, 3); say(`Ещё есть: ${u.map((m) => `${title(m)}${m.restaurant !== BY_ID[add[0].id].restaurant ? ` в ${m.restaurant}` : ''} (${money(m.price)})`).join(', ')}.`, `Тағы бар: ${u.map((m) => `${title(m)}${m.restaurant !== BY_ID[add[0].id].restaurant ? `, ${m.restaurant}` : ''} (${money(m.price)})`).join(', ')}.`); }
    if (q.budget && total(s.cart) > q.budget && p.dishes.length > 1 && !adding && add.length === p.dishes.length) { // те же блюда, но в бюджете
      const opts = RESTAURANTS.map((r) => r.name).filter((r) => servable(r, qNow(), now)).map((r) => p.dishes.map((x, i) => { const m = x.items.filter((y) => y.restaurant === r && allowed(y, q) && y.servings === 1).sort((a, b) => a.price - b.price)[0]; return m && { id: m.id, qty: add[i].qty }; })).filter((a) => a.every(Boolean) && total(a) <= q.budget).sort((a, b) => total(b) - total(a));
      if (opts[0]) { s.cart = merge(opts[0]); const r = BY_ID[s.cart[0].id].restaurant; out.length = 0; say(`В ваш бюджет укладывается *${r}* — ${WHY[r][0]}.`, `Бюджетіңізге *${r}* сыяды — ${WHY[r][1]}.`); out.push(...notes, allergyNote(), spicyNote(s.cart)); }
    }
    return showCart();
  }
  function place() {
    if (overLimit()) return blocked();
    if (s.cart.some((x) => !allowed(BY_ID[x.id], q))) return proceed(); // заказ, нарушающий ограничения гостя, не оформляется никаким путём
    const type = d.type;
    if (!orderRests().every((r) => fits(r, type, d.t, now, d.branch))) { const t = nearest(orderRests(), type, now, now, d.branch); d.t = null; say(`Пока мы переписывались, к выбранному времени уже не успеть. Ближайшее: *${when(t, now)}*. Подойдёт?`, `Таңдалған уақытқа енді үлгермейміз. Ең жақыны: *${when(t, now, 'kz')}*. Сәйкес пе?`); s.pending = { k: 'time', t }; s.step = 'checkout'; btn(['Да', 'Иә'], ['Другое время', 'Басқа уақыт']); return done(); }
    const g = groups(s.cart);
    // Сравниваем с той же итоговой корзиной без принятой добавки, по последней зоне.
    const id = s.extraId, bill = estimate(s.cart, d);
    const extra = id && s.cart.some(x => x.id === id && x.qty === 1)
      ? { id, price: BY_ID[id].price, delta: bill.minimum - estimate(s.cart.filter(x => x.id !== id), d).minimum } : null;
    const o = store ? store.order({ ...bill, extra, limit: q.limit, user: s.mask, channel: s.channel, lang: s.lang, groups: g.map((x) => ({ restaurant: x.restaurant, total: x.total, delivery: type === 'delivery' ? (x.total >= freeFrom(d.zone) ? 0 : DELIVERY.courier_from_kzt) : null, items: x.items.map((i) => ({ id: i.id, name: nameRu(BY_ID[i.id]), price: BY_ID[i.id].price, qty: i.qty })) })), total: total(s.cart), type, zone: d.zone || null, address: type === 'delivery' ? d.address : g.map((x) => R[x.restaurant].branches[x.restaurant === TRA ? d.branch : 0].address).join('; '), t: d.t, when: when(d.t, now), pay: d.pay, people: q.people || null, notes: noteList(true) }) : { no: 101 };
    s.orderNo = o.no; s.step = 'placed'; s.pending = null; s.await = [];
    if (q.allergy) allergyAlert(q.allergens || [], o.no);
    const rs = orderRests();
    say(`Заказ *№${o.no}* принят и передан оператору.\n${rs.join(' + ')}, ${money(total(s.cart))}, ${type === 'delivery' ? 'доставка' : 'самовывоз'} ${when(d.t, now)}.\nОператор подтвердит итоговую цену${type === 'delivery' && g.some((x) => x.total < freeFrom(d.zone)) ? ' и курьера' : ''}. Приятного аппетита!`, `*№${o.no}* тапсырыс қабылданып, операторға жіберілді.\n${rs.join(' + ')}, ${money(total(s.cart))}, ${type === 'delivery' ? 'жеткізу' : 'өзіңіз алып кетесіз'}: ${when(d.t, now, 'kz')}.\nСоңғы бағаны оператор растайды. Ас болсын!`);
    return { ...done(), order: o };
  }
}
// «хочу пиццу с ананасами из» -> «пиццу с ананасами»
function phrase(x, label) {
  const w = x.text.split(' '); const key = (t) => x.missing.some((m) => t.includes(m) || (m === 'угорь' && t.startsWith('угр'))) || (x.fam && (FAM_BY[x.fam].alias.lastIndex = 0, FAM_BY[x.fam].alias.test(t)));
  const a = w.findIndex(key); let b = w.length - 1; while (b > a && !key(w[b])) b--;
  return a < 0 ? label : w.slice(a, b + 1).join(' ');
}
const BRANDS = [[/^kfc|^кфс/, 'KFC'], [/^mcd|^мак/, "McDonald's"], [/^i.?m/, "I'm"], [/^burger|^бургер/, 'Burger King'], [/^dodo|^додо/, 'Додо Пицца'], [/^starb|^старб/, 'Starbucks'], [/^папа/, 'Papa Johns'], [/^hard|^хард/, "Hardee's"], [/^sub|^сабв/, 'Subway'], [/^pizza|^пицца/, 'Pizza Hut']];
const brand = (x) => BRANDS.find(([r]) => r.test(norm(x)))?.[1] || x;
const cap = (x) => x.replace(/^(«?)(.)/, (_, a, b) => a + b.toUpperCase());
function INGR_FIND(n) { for (const [k, r] of [['nuts', /орех|арахис|жангак|миндал/], ['milk', /молок|лактоз|сут/], ['egg', /яйц|жумыртка/], ['garlic', /чеснок|сарымсак/], ['onion', /(?<![а-я])лук|пияз/], ['gluten', /глютен/], ['fish', /рыб|балык/], ['seafood', /морепр|кревет/], ['pork', /свинин|шошка/], ['mushroom', /гриб/], ['cheese', /сыр(?![а-я]*ник)|иримшик/], ['sesame', /кунжут/], ['mayo', /майонез/], ['greens', /кинз|зелен/]]) if (r.test(n)) return k; return null; }
export { contains };
