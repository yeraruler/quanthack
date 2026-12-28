// Замер для раздела «Эффект»: node scripts/effect.mjs
// Проводит типовые запросы от первой фразы до заказа и считает, что получилось.
import { newSession, handle } from '../src/dialog.js';
import { nowMin, dayOf } from '../src/hours.js';
import { Store } from '../src/store.js';
import { BY_ID } from '../src/menu.js';

const now = dayOf(nowMin()) * 1440 + 14 * 60;
const wishes = ['что-нибудь азиатское', 'казахскую кухню', 'узбекскую кухню', 'турецкий фастфуд', 'бургеры', 'завтрак', 'роллы', 'плов', 'что-нибудь мясное', 'пасту'];
const sum = (s) => s.cart.reduce((a, x) => a + BY_ID[x.id].price * x.qty, 0);
const res = { all: 0, offer: 0, within: 0, placed: 0, upsell: 0, crossed: 0, before: 0, after: 0, msgs: 0, ms: 0, calls: 0 };
const fails = [], over = [];

for (const wish of wishes) for (const people of [1, 2, 3, 4, 6]) for (const per of [3000, 4000, 6000]) {
  const budget = people * per, store = new Store(), s = newSession('effect');
  let n = 0;
  const send = (t) => { const a = performance.now(); const r = handle(s, t, { now, store }); res.ms += performance.now() - a; res.calls++; n++; return r; };
  res.all++;
  const first = `Хочу ${wish}, нас ${people}, до ${budget} ₸, не острое`;
  send(first);
  if (!s.cart.length || s.step !== 'offer') { fails.push(`нет набора: ${first}`); continue; }
  const before = sum(s); res.offer++; if (before <= budget) res.within++; else over.push(`${first} -> ${before}`);
  send('да, доставка по городу, ул. Тестовая 5, к 19:00, картой');
  let after = before;
  if (s.pending?.k === 'upsell') {
    res.upsell++; send('да'); after = sum(s);
    if (before < 7000 && after >= 7000) res.crossed++;
    res.before += before; res.after += after;
  }
  send('да');
  if (s.step === 'placed') { res.placed++; res.msgs += n; } else fails.push(`не оформлен (${s.step}): ${first}`);
}
const pct = (a, b) => `${a} из ${b} (${Math.round(100 * a / b)}%)`;
console.log(`Запросов: ${res.all}
Набор предложен: ${pct(res.offer, res.all)}
Набор в бюджете: ${pct(res.within, res.offer)}
Заказ дошёл до оператора: ${pct(res.placed, res.all)}
Сообщений гостя до заказа: ${(res.msgs / res.placed).toFixed(1)}
Допродажа предложена: ${pct(res.upsell, res.offer)}
Средний чек там, где предложена: ${Math.round(res.before / res.upsell)} → ${Math.round(res.after / res.upsell)} ₸ (+${(100 * (res.after / res.before - 1)).toFixed(1)}%), если гость согласился
Допродажа довела до бесплатной доставки: ${res.crossed}
Ответ бота: ${(res.ms / res.calls).toFixed(1)} мс`);
if (over.length) console.log('\nДороже бюджета:\n' + over.join('\n'));
if (fails.length) console.log('\n' + fails.join('\n'));
