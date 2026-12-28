import assert from 'node:assert/strict';
import { newSession, handle } from '../src/dialog.js';
import { Store } from '../src/store.js';
import { MENU, BY_ID, title, RESTAURANTS } from '../src/menu.js';
import { dayOf, nowMin } from '../src/hours.js';
import { total } from '../src/recommend.js';
import { nameEn } from '../src/en.js';

export const at = (hhmm, day = 0) => { const [h, m] = hhmm.split(':').map(Number); return (dayOf(nowMin()) + day) * 1440 + h * 60 + m; };
const PRICES = new Map();
for (const m of MENU) for (const name of [title(m), nameEn(m)]) { const k = name.replace(/[«»"]/g, '').toLowerCase(); if (!PRICES.has(k)) PRICES.set(k, new Set()); PRICES.get(k).add(m.price); }
const n = (s) => Number(s.replace(/\s/g, ''));
// Каждая пара «название — цена» в ответе бота должна существовать в базе
export function audit(text) {
  assert.ok(text && text.trim(), 'пустой ответ');
  assert.doesNotMatch(text, /undefined|NaN|\[object|null|Infinity/);
  let checked = 0;
  const check = (name, price) => { const s = PRICES.get(name.replace(/[«»"]/g, '').trim().toLowerCase()); assert.ok(s, `нет в базе: ${name}`); assert.ok(s.has(price), `цена ${price} не та: ${name}`); checked++; };
  for (let l of text.split('\n')) {
    l = l.replace(/^(• [^а-яё]+?) \([^()]*[а-яё][^()]*\)(?= × | — )/i, '$1'); // «• Beef durum (Дурум из говядины) — …»
    for (const x of l.matchAll(/“([^”]+)”(?: at \*[^*]+\*)? for ([\d ]+) ₸/g)) check(x[1], n(x[2]));
    let m = l.match(/^• (.+?)(?: × (\d+))? — ([\d ]+) ₸(?: \(([\d ]+) ₸(?:\/шт| each)\))?/);
    if (m && !RESTAURANTS.some((r) => m[1].includes(r.name) && !PRICES.has(m[1].replace(/[«»"]/g, '').toLowerCase()) && !/\(/.test(m[1]))) { const q = Number(m[2] || 1); const p = m[4] ? n(m[4]) : n(m[3]); assert.equal(p * q, n(m[3])); check(m[1].replace(new RegExp(` \\((?:${RESTAURANTS.map((r) => r.name.replace(/[.*+?^${}()|[\]\\&]/g, '\\$&')).join('|')})\\)$`), ''), p); }
    for (const x of l.matchAll(/«([^»]+)»(?: в \*[^*]+\*)?(?: есть)? (?:за|по) ([\d ]+) ₸/g)) check(x[1], n(x[2]));
    if (/^(Ещё есть|Тағы бар): /.test(l)) for (const x of l.replace(/^[^:]+: /, '').matchAll(/(.+?) \(([\d ]+) ₸\)(?:, |\.$)/g)) { const nm = x[1].replace(new RegExp(`(?: в|,) (?:${RESTAURANTS.map((r) => r.name.replace(/[.*+?^${}()|[\]\\&]/g, '\\$&')).join('|')})$`), ''); check(nm, n(x[2])); }
  }
  return checked;
}
export function talk(time, ...msgs) {
  const now = typeof time === 'number' ? time : at(time), store = new Store(), s = newSession('test');
  s.mask = 'гость-test'; const r = [];
  for (const t of msgs) { const x = handle(s, t, { now, store }); audit(x.text); r.push(x); }
  return { s, r, store, last: r[r.length - 1], text: r[r.length - 1].text, all: r.map((x) => x.text).join('\n---\n'), order: r.findLast((x) => x.order)?.order, total: total(s.cart), items: s.cart.map((x) => ({ ...BY_ID[x.id], qty: x.qty })) };
}
// В английском ответе русскими остаются только оригинальные названия блюд в скобках
export function english(text) { const t = text.replace(/ \([^()\n]*[а-яё][^()\n]*\)/gi, ''); assert.doesNotMatch(t, /[а-яёәғқңөұүі]/i, 'русский текст в английском ответе: ' + t); }
