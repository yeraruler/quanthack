// Подбор: какой ресторан, какие блюда, сколько порций. Только база и арифметика, без языковой модели.
import { MENU, BY_ID, byN, ofRest, contains, INGR, FOOD, TFF, WOK, FRI, NAN, AFS, FAM, SAR, TRA, RESTAURANTS, DELIVERY } from './menu.js';
import { availableSoon, fits, nearest } from './hours.js';

const cat = (...c) => (m) => c.includes(m.category);
const name = (r) => (m) => r.test(m.nameN);
// кухня -> рестораны по порядку; фильтр нужен, если в меню ресторана несколько кухонь
export const CUISINE_MAP = {
  asian: [[WOK], [FAM, cat('Японская кухня')], [NAN, cat('Азия')]],
  japanese: [[WOK, (m) => m.category === 'Роллы' || /рамен/.test(m.nameN)], [FAM, cat('Японская кухня')], [FRI, cat('Роллы')]],
  kazakh: [[SAR, (m) => m.category !== 'Турецкая кухня'], [AFS, name(/бешбармак|куырдак|кеспе|баурсак|карын/)], [FAM, name(/бешбармак|куырдак|кеспе/)]],
  uzbek: [[AFS, (m) => m.category !== 'Пицца/бургеры'], [FAM, (m) => ['Супы', 'Тесто', 'Мангал'].includes(m.category) || /плов|лагман|нарын|товук|салат/.test(m.nameN)]],
  turkish: [[TFF], [SAR, cat('Турецкая кухня')], [NAN, name(/искандер|кефте|кофте|люля|менемен|турецк|стамбул|дурум|мезе|чечевич/)]],
  georgian: [[FAM, name(/хачапури|оджахури|чуду/)], [AFS, name(/хачапури/)]],
  european: [[NAN], [TRA]],
  italian: [[NAN, cat('Пиццеты', 'Паста и Азия')], [TRA, name(/паста/)]],
  fastfood: [[TFF], [FRI], [WOK, cat('Ролл/Бургер', 'Чикен', 'Пицца')]],
  coffee: [[TRA]],
  dessert: [[NAN], [TRA], [AFS]],
  breakfast: [[TRA], [NAN], [FAM]],
  home: [[FAM], [AFS]],
};
// Почему ресторан другой кухни подходит под запрос: называем сами блюда
export const why = (r, cuisine) => (cuisine === 'kazakh' && r === AFS ? ['здесь тоже готовят бешбармак и куырдак', 'мұнда да бешбармақ пен қуырдақ бар']
  : cuisine === 'kazakh' && r === FAM ? ['семейный ресторан, есть бешбармак и куырдак', 'отбасылық мейрамхана, бешбармақ пен қуырдақ бар'] : WHY[r]);
export const WHY = {
  [TFF]: ['турецкий фастфуд: донеры, дурумы, пиде', 'түрік фастфуды: донер, дурум, пиде'],
  [WOK]: ['паназиатская кухня: вок, рамен, роллы', 'паназиялық ас: вок, рамен, роллдар'],
  [FRI]: ['халал-фастфуд: курица, шницели, роллы', 'халал фастфуд: тауық, шницель, роллдар'],
  [NAN]: ['кафе-пекарня: завтраки, турецкая и европейская кухня', 'кафе-наубайхана: таңғы ас, түрік және еуропа асы'],
  [AFS]: ['узбекская кухня: плов, лагман, манты, мангал', 'өзбек асы: палау, лағман, мәнті, мангал'],
  [FAM]: ['семейный ресторан: восточная и азиатская кухня, есть детское меню', 'отбасылық мейрамхана: шығыс және азия асы, балалар мәзірі бар'],
  [SAR]: ['национальная казахская кухня: бешбармак, куырдак, мангал', 'қазақтың ұлттық асы: бешбармақ, қуырдақ, мангал'],
  [TRA]: ['кофейня: кофе, завтраки, десерты', 'кофехана: кофе, таңғы ас, десерттер'],
};
// Визитные блюда поднимаем выше
const STAR = new Set([9, 13, 12, 18, 17, 26, 33, 68, 63, 64, 70, 58, 59, 69, 90, 105, 107, 104, 112, 222, 197, 193, 230, 171, 195, 231,
  302, 301, 310, 308, 293, 297, 319, 314, 300, 288, 306, 445, 454, 467, 473, 447, 446, 453, 460, 546, 545, 552, 558, 566, 574, 581, 591, 595, 637, 651, 691, 687, 654, 645].map((n) => byN(n).id));
const COMPANY = { [SAR]: [572], [AFS]: [325, 327, 328, 326, 330], [FAM]: [517] };

export function has(item, key) {
  if (key.startsWith('x:')) return item.full.includes(key.slice(2)) ? 'yes' : item.known ? 'not_listed' : 'unknown';
  if (key === 'raw') { // роллы и поке с лососем, слабосолёная рыба: про обработку в базе ничего нет, поэтому не предлагаем
    const fish = /лосос|семг|тунец|угорь|слабосол|масаго|икр/.test(item.full);
    return (fish && (['Роллы', 'Японская кухня'].includes(item.category) || /поке|слабосол|сэндвич|круассан|блины|салат|завтрак|драник|онигири|омлет/.test(item.nameN + ' ' + item.full))) ? 'yes' : item.known || ['drink', 'dessert', 'bread'].includes(item.kind) ? 'not_listed' : 'unknown';
  }
  if (key === 'pork') return /свин|бекон/.test(item.full) ? 'yes' : item.known ? 'not_listed' : 'unknown';
  return contains(item, key);
}
// Проходит ли позиция ограничения гостя. Неизвестный состав в подбор не берём.
export function allowed(m, q) {
  // При тяжёлой реакции не предлагаем даже явно описанное блюдо, пока
  // аллерген не назван либо не распознан: нужна проверка оператором.
  if (q.severeAllergy && (!q.allergens?.length || q.allergens.some(k => k.startsWith('x:')))) return false;
  if (q.spicy === false && m.spicy) return false;
  if (q.kidsMode && m.spicy) return false;
  const simple = m.kind === 'drink' && /кола|cola|фанта|спрайт|вода|бонаква|боржоми|сок /.test(m.nameN);
  for (const k of [...(q.exclude || []), ...(q.allergens || [])]) if (!(simple && !q.severeAllergy && INGR[k]) && has(m, k) !== 'not_listed') return false;
  if (q.veg) {
    if (FOOD.has(m.kind) || ['side', 'combo', 'company'].includes(m.kind)) { if (!m.veg) return false; }
    if (q.vegan && !simple) for (const k of ['milk', 'egg', 'honey', 'cheese']) if (contains(m, k) !== 'not_listed') return false;
  }
  return true;
}
export const total = (items) => items.reduce((a, x) => a + BY_ID[x.id].price * x.qty, 0);
export const merge = (items) => { const o = new Map(); for (const x of items) if (x.qty > 0) o.set(x.id, (o.get(x.id) || 0) + x.qty); return [...o].map(([id, qty]) => ({ id, qty: Math.min(qty, 50) })); };
export const serves = (items) => items.reduce((a, x) => { const m = BY_ID[x.id]; return a + (['main', 'combo', 'company', 'breakfast', 'kids', 'soup'].includes(m.kind) ? m.servings * x.qty : 0); }, 0);

const LIGHT = /салат|боул|суп|рыб|семг|гриль|фит|греческ|овощ/;
function scoreMain(m, q, target) {
  let s = STAR.has(m.id) ? 1.2 : 0;
  s -= Math.abs(m.price - target) / target * 1.6;
  if (m.price > target * 1.15) s -= 0.4;
  if (m.conflict) s -= 3;
  if (!m.known) s -= 1.5;
  if (q.spicy === true) s += m.spicy ? 2 : 0; else if (m.spicy) s -= 0.8; // острое без спроса не навязываем
  if (q.light) s += LIGHT.test(m.nameN) ? 1.5 : 0;
  if (q.hearty) s += (m.weight_g || 300) / 500;
  if (q.shown?.has(m.id)) s -= 2.5;
  if (m.weight_g && m.weight_g < 200) s -= 1;
  return s;
}
// «Щи куырдак» и «Нан салма с куырдак» это одно и то же блюдо: в наборе хотим разные
const dish = (m) => m.nameN.match(/бешбармак|куырдак|плов|лагман|манты|шашлык|люля|рамен|жарен+ый рис|пицц|пиде|дурум|донер|бургер|удон|паста|фетучини|ролл|кофте|кефте|шницел|гювеч|круассан|чизкейк|пахлава|торт|сырник|омлет/)?.[0] || m.nameN.split(' ')[0];
const split = (n, k) => Array.from({ length: k }, (_, i) => Math.floor(n / k) + (i < n % k ? 1 : 0));

function pickMains(pool, n, cap, q, target) {
  // cap: сколько можно потратить на основные блюда
  const list = pool.map((m) => [scoreMain(m, q, target), m]).sort((a, b) => b[0] - a[0] || a[1].n - b[1].n).map((x) => x[1]);
  if (!list.length) return null;
  const kinds = n <= 1 ? 1 : n <= 3 ? 2 : n <= 7 ? 3 : 4;
  for (let k = Math.min(kinds, list.length, n); k >= 1; k--) {
    const qty = split(n, k), chosen = [];
    let left = cap;
    for (let i = 0; i < k; i++) {
      const rest = qty.slice(i + 1).reduce((a, b) => a + b, 0);
      const minP = Math.min(...list.filter((m) => !chosen.includes(m)).map((m) => m.price));
      const ok = list.filter((m) => !chosen.includes(m) && m.price * qty[i] + minP * rest <= left && !(cap === Infinity && chosen.length && m.price > chosen[0].price * 1.4)); // без бюджета не подсовываем самое дорогое
      if (!ok.length) break;
      const fresh = ok.slice(0, 8).find((m) => !chosen.some((c) => c.proteins[0] === m.proteins[0] || dish(c) === dish(m))) || ok.slice(0, 12).find((m) => !chosen.some((c) => dish(c) === dish(m)));
      const m = fresh || ok[0];
      chosen.push(m); left -= m.price * qty[i];
    }
    if (chosen.length === k) return chosen.map((m, i) => ({ id: m.id, qty: qty[i] }));
  }
  return null;
}

// Набор из одного ресторана на n человек в пределах бюджета
export function buildSet(rest, q, filter, kinds = ['main']) {
  const n = q.people || 1, B = q.budget ?? Infinity;
  const all = ofRest(rest).filter((m) => allowed(m, q));
  const inKind = (m) => kinds.includes(m.kind) && (m.servings === 1);
  let pool = all.filter((m) => inKind(m) && (!filter || filter(m)));
  if (!pool.length && filter && !q.strict) pool = all.filter(inKind);
  if (!pool.length && kinds[0] === 'main') pool = all.filter((m) => ['breakfast', 'soup'].includes(m.kind));
  if (!pool.length) return null;
  const sorted = pool.map((m) => m.price).sort((a, b) => a - b);
  const typical = sorted[Math.floor(sorted.length * 0.4)];
  const pp = B === Infinity ? typical : Math.min((B * (n >= 4 ? 0.7 : 0.8)) / n, typical * 1.7);
  let items = [], need = n, cap = B;
  const kidsN = Math.min(q.kids || (q.kidsMentioned && n > 1 ? 1 : 0), n);
  if (kidsN && kinds[0] === 'main') {
    const kid = all.filter((m) => m.kind === 'kids' && !m.spicy && m.price <= B / n).sort((a, b) => a.price - b.price);
    if (kid.length) {
      const two = kidsN > 1 && kid[1] ? 2 : 1;
      split(kidsN, two).forEach((k, i) => items.push({ id: kid[i].id, qty: k }));
      need -= kidsN; cap -= total(items);
    }
  }
  if (q.vegCount && !q.veg && need > 0) {
    const v = all.filter((m) => m.veg && ['main', 'breakfast', 'soup'].includes(m.kind) && m.price <= B / n).sort((a, b) => (a.kind === 'main' ? 0 : 1) - (b.kind === 'main' ? 0 : 1) || b.price - a.price)[0];
    if (!v) return null;
    const k = Math.min(q.vegCount, need); items.push({ id: v.id, qty: k }); need -= k; cap -= v.price * k;
  }
  if (need > 0) {
    let mains = pickMains(pool, need, cap * (n >= 6 && B !== Infinity ? 0.82 : 1), q, pp) || pickMains(pool, need, cap, q, pp);
    if (!mains && kinds[0] === 'main') { // бюджет маленький: сытные супы, завтраки, закуски
      const soft = all.filter((m) => ['main', 'soup', 'breakfast', 'snack', 'kids'].includes(m.kind) && (m.weight_g || 250) >= 200 && m.servings === 1);
      const own = filter ? soft.filter(filter) : soft; // сначала блюда нужной кухни
      mains = own.length ? pickMains(own, need, cap, q, pp) : null;
      if (!mains && !q.strict && soft.length) mains = pickMains(soft, need, cap, q, pp);
    }
    if (!mains) return null;
    items.push(...mains);
  }
  const main = kinds[0] === 'main';
  const limit = B === Infinity ? Infinity : B * 0.93;
  const add = (kind, count, test = () => true, cheap = true) => {
    const c = all.filter((m) => m.kind === kind && test(m) && !q.shown?.has(m.id) && !m.conflict && m.known && !(m.spicy && q.spicy !== true)).sort((a, b) => (cheap ? a.price - b.price : b.price - a.price));
    for (let k = count; k >= 1; k--) {
      const m = c[Math.min(1, c.length - 1)] || null;
      for (const x of [m, c[0]]) if (x && total(items) + x.price * k <= limit) { items.push({ id: x.id, qty: k }); return true; }
    }
    return false;
  };
  if (main && n >= 4) {
    add('salad', Math.ceil(n / 4));
    if (rest !== WOK && rest !== TRA) add('bread', Math.ceil(n / 5));
    if (n >= 8) { add('drink', Math.ceil(n / 5), (m) => m.big); if (total(items) < limit * 0.8) add('salad', Math.ceil(n / 5), (m) => !items.some((x) => x.id === m.id)); if (total(items) < limit * 0.8) add('snack', Math.ceil(n / 5)); if (total(items) < limit * 0.85) add('side', Math.ceil(n / 4)); }
  } else if (main && B !== Infinity && total(items) < B * 0.6) {
    if (!q.light) add('side', n) || add('soup', n); 
    if (total(items) < B * 0.55) add('salad', 1);
  }
  items = merge(items);
  // off: горячее нужной кухни в бюджет не влезло, набор собран из супов или другого раздела
  const off = main && !items.some((x) => { const m = BY_ID[x.id]; return m.kind === 'main' && (!filter || filter(m)); });
  return { restaurant: rest, items, total: total(items), off };
}

const DEFAULTS = (q) => {
  const pp = q.budget ? q.budget / (q.people || 1) : 3500;
  if (q.veg) return [[NAN], [TRA], [FAM], [AFS]];
  if (q.light) return [[TRA], [NAN]];
  if (q.kidsMentioned || q.family) return [[FAM], [NAN], [AFS]];
  if (pp < 2600) return [[TFF], [WOK], [AFS], [TRA]];
  if ((q.people || 1) >= 8) return [[AFS], [WOK], [TFF], [FAM]];
  if (pp >= 9000) return [[SAR], [AFS], [NAN]];
  if (pp >= 5000) return [[AFS], [NAN], [WOK], [FAM]];
  return [[TFF], [WOK], [AFS], [FRI], [FAM], [NAN]];
};
export function servable(rest, q, now) {
  if (q.t) return fits(rest, q.type || 'pickup', q.t, now) || (!q.type && fits(rest, 'delivery', q.t, now));
  return availableSoon(rest, q.type, now);
}
const kindsFor = (c) => (c === 'dessert' ? ['dessert'] : c === 'coffee' ? ['drink'] : c === 'breakfast' ? ['breakfast'] : ['main']);

// 1–2 варианта. closed: рестораны, которые подошли бы, но сейчас закрыты
export function recommend(q, now) {
  let list = q.restaurant ? [[q.restaurant, q.cuisine && CUISINE_MAP[q.cuisine]?.find((x) => x[0] === q.restaurant)?.[1]]] : q.cuisine ? CUISINE_MAP[q.cuisine] : DEFAULTS(q);
  if (q.only) list = q.only;
  list = list.filter(([r]) => !q.avoid?.includes(r));
  const kinds = q.kinds || kindsFor(q.cuisine);
  const closed = [], out = [];
  for (const [r, f] of list) {
    const flt = q.cuisine === 'coffee' ? (m) => /латте|капучино|американо|раф/.test(m.nameN) && !m.spicy : f;
    const open = servable(r, q, now);
    if (!open) { closed.push(r); if (!q.preorder) continue; }
    const set = buildSet(r, q, flt, kinds);
    if (set) out.push(set);
    if (out.filter((x) => !x.off).length === 2) break;
  }
  if (q.cuisine && !q.restaurant) out.sort((a, b) => (a.off ? 1 : 0) - (b.off ? 1 : 0));
  return { options: out.slice(0, 2), closed };
}

// Самый доступный честный вариант, когда бюджета не хватает
export function cheapest(q, now) {
  const n = q.people || 1;
  let pool = MENU.filter((m) => allowed(m, q) && m.kind === 'main' && m.servings === 1 && (m.weight_g || 0) >= 250 && servable(m.restaurant, q, now) && m.known && !m.conflict && !q.avoid?.includes(m.restaurant));
  if (q.restaurant) { const r = pool.filter((m) => m.restaurant === q.restaurant); if (r.length) pool = r; }
  if (!pool.length) return null;
  // У порога бесплатной доставки более дорогая еда иногда дешевле вместе с курьером.
  const cost = m => estimate([{ id: m.id, qty: n }], q).minimum;
  const byCost = (a, b) => cost(a) - cost(b) || a.price - b.price;
  const m = pool.sort(byCost)[0];
  const B = q.budget ?? 0;
  if (m.price * n <= B) return { restaurant: m.restaurant, items: [{ id: m.id, qty: n }], total: m.price * n, fits: true };
  const soft = MENU.filter((x) => allowed(x, q) && ['soup', 'breakfast', 'main'].includes(x.kind) && x.servings === 1 && (x.weight_g || 0) >= 200 && servable(x.restaurant, q, now) && x.known && !x.conflict && !q.avoid?.includes(x.restaurant) && x.price * n <= B && (!q.restaurant || x.restaurant === q.restaurant)).sort(byCost)[0];
  if (soft) return { restaurant: soft.restaurant, items: [{ id: soft.id, qty: n }], total: soft.price * n, fits: true };
  return { restaurant: m.restaurant, items: [{ id: m.id, qty: n }], total: m.price * n, fits: false };
}

export function companyDish(rest, q) {
  const n = q.people || 1;
  return (COMPANY[rest] || []).map(byN).filter((m) => allowed(m, q) && m.servings >= n * 0.6 && m.servings <= n * 1.7 && m.price <= (q.budget ?? Infinity) && !(m.spicy && q.spicy !== true))
    .sort((a, b) => Math.abs(a.servings - n) - Math.abs(b.servings - n))[0];
}
export function comboFor(rest, q) {
  const n = q.people || 1;
  return ofRest(rest).filter((m) => m.kind === 'combo' && m.servings === n && allowed(m, q) && m.price <= (q.budget ?? Infinity) && !(m.spicy && q.spicy !== true)).sort((a, b) => b.price - a.price)[0];
}

export const groups = (cart) => { const g = new Map(); for (const x of cart) { const r = BY_ID[x.id].restaurant; if (!g.has(r)) g.set(r, []); g.get(r).push(x); } return [...g].map(([restaurant, items]) => ({ restaurant, items, total: total(items) })); };
export const freeFrom = (zone) => (zone === 'suburb' ? DELIVERY.free_from_suburb_kzt : DELIVERY.free_from_city_kzt);

// До уточнения зоны показываем нижнюю границу по городу.
export function estimate(cart, { type, zone }) {
  const food = total(cart);
  const courier = type === 'pickup' ? 0 : groups(cart).filter(g => g.total < freeFrom(zone)).length * DELIVERY.courier_from_kzt;
  return { food, courier, minimum: food + courier };
}

// Одна допродажа: тема зависит от заказа, позиция только из того же ресторана
const THEME = {
  [TFF]: [44, 49, 45, 46], [WOK]: [94, 98, 95, 96], [SAR]: [612, 624, 613, 622, 620], [AFS]: [400, 391, 402, 382, 380], [FAM]: [509, 510, 496, 497], [NAN]: [254, 251, 257], [TRA]: [741, 755, 730],
};
const THEME_BIG = { [AFS]: [391, 392, 402, 401], [FAM]: [509, 508, 510], [SAR]: [612, 624, 619], [NAN]: [254, 257], [TRA]: [759, 755, 739] };
const SWEET = { [AFS]: [351, 337, 352, 360], [NAN]: [243, 244, 238], [TRA]: [707, 711, 705], [SAR]: [604], [FAM]: [], [TFF]: [], [WOK]: [], [FRI]: [] };
const SALAD = { [TFF]: [37, 36, 39], [WOK]: [100, 84], [AFS]: [270, 264], [FAM]: [429, 433], [SAR]: [531, 530], [NAN]: [170], [TRA]: [678, 676], [FRI]: [112, 113] };
export function upsell(cart, q, type, zone, offered = []) {
  const gs = groups(cart).sort((a, b) => b.total - a.total);
  const g = gs[0]; if (!g) return null;
  const r = g.restaurant, n = q.people || 1, sum = total(cart);
  const left = q.budget != null ? q.budget - sum : Infinity;
  const inCart = new Set([...cart.map((x) => x.id), ...offered]); // то, что уже предлагали в этом заказе, не повторяем
  const kinds = new Set(cart.map((x) => BY_ID[x.id].kind));
  const comboDrink = cart.some((x) => /кола|компот|чай|морс|айс ти/.test(BY_ID[x.id].composition.toLowerCase()));
  const ok = (m) => m && !inCart.has(m.id) && allowed(m, q) && !(m.spicy && q.spicy !== true);
  const drinks = (n >= 3 && THEME_BIG[r]) || THEME[r] || [];
  const order = [];
  if (!kinds.has('drink') && !comboDrink) order.push(...drinks, ...(THEME[r] || []));
  if (!kinds.has('dessert')) order.push(...SWEET[r]);
  const sweet = [...kinds].every((k) => ['drink', 'dessert'].includes(k)); // к кофе с круассаном салат не предлагаем
  if (!kinds.has('salad') && !sweet) order.push(...SALAD[r]);
  order.push(...SWEET[r], ...SALAD[r], ...drinks);
  let theme = [...new Set(order)].map(byN).filter(ok);
  if (q.kidsMentioned) theme = theme.filter((m) => !/капучино|кола/.test(m.nameN)).concat(theme.filter((m) => /капучино|кола/.test(m.nameN)));
  if (!theme.length) theme = ofRest(r).filter((m) => ['drink', 'dessert', 'salad'].includes(m.kind) && ok(m) && m.known).sort((a, b) => a.price - b.price);
  if (!theme.length) return null;
  if (type !== 'pickup') {
    const gap = freeFrom(zone) - g.total;
    if (gap > 0 && gap <= Math.max(1500, g.total * 0.35)) {
      const extra = ofRest(r).filter((m) => ['side', 'salad', 'dessert', 'drink', 'bread', 'snack'].includes(m.kind) && m.known && !m.conflict && ok(m) && m.price >= gap && m.price <= gap + 1200);
      const rank = (m) => (theme.includes(m) ? 0 : ['drink', 'side', 'dessert', 'salad', 'snack'].includes(m.kind) ? 0.4 : 0.9) + (m.price - gap) / 1000 + (m.price > left ? 1 : 0);
      extra.sort((a, b) => rank(a) - rank(b));
      if (extra[0]) return { id: extra[0].id, gap, closes: true, over: Math.max(0, extra[0].price - left) };
    }
  }
  const m = theme.find((x) => x.price <= left) || ofRest(r).filter((x) => ['drink', 'dessert', 'salad'].includes(x.kind) && ok(x) && x.price <= left && x.known).sort((a, b) => a.price - b.price)[0] || theme.sort((a, b) => a.price - b.price)[0];
  return { id: m.id, over: Math.max(0, m.price - left) };
}

// Какую позицию взять, если гость назвал блюдо без уточнений
const FIRST = new Set([288, 302, 445, 545, 300, 447, 558, 306, 755, 75, 33, 24, 80, 90, 110, 9, 319, 310, 454, 297, 467, 741, 743, 710, 351, 340, 337, 34, 172, 49, 98, 382, 496, 44, 402, 510, 39, 100, 346, 58, 684, 442, 18, 26, 341, 658, 244, 705, 690, 36, 171, 273, 107].map((n) => byN(n).id));
export function defaultItem(items, q, now, prefer) {
  const s = (m) => (FIRST.has(m.id) ? 2.5 : 0) + (STAR.has(m.id) ? 1 : 0) + (m.restaurant === prefer ? 5 : 0) + (m.restaurant === 'Sarqyt' && m.kind === 'main' && FIRST.has(m.id) ? 1.5 : 0) + (servable(m.restaurant, q, now) ? 4 : 0) + (allowed(m, q) ? 6 : 0) - (m.conflict ? 1 : 0) - (m.spicy && q.spicy !== true ? 1 : 0)
    - (['combo', 'company'].includes(m.kind) ? 3 : 0) - (m.kind === 'kids' ? 2 : 0) + (m.kind === 'kids' && m.restaurant === FAM ? 1.5 : 0) - m.price / 20000 - (q.budget && m.price > q.budget ? 3 : 0);
  return [...items].sort((a, b) => s(b) - s(a) || a.n - b.n)[0];
}
export { nearest, RESTAURANTS, STAR, FIRST };
