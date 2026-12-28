// Каждую кнопку, которую бот показывает, он обязан понять. На трёх языках.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse, KZ_BUTTONS } from '../src/nlu.js';
import { buttonEn } from '../src/en-text.js';
import { newSession, handle } from '../src/dialog.js';
import { Store } from '../src/store.js';
import { at } from './helpers.js';
const src = readFileSync(new URL('../src/dialog.js', import.meta.url), 'utf8');
const pairs = [...src.matchAll(/\['([^']+)', '([^']+)'\](?=[,\]);: ])/g)].map((m) => [m[1], m[2]]).filter(([ru, k]) => ru !== k && (!ru.endsWith('?') || /^(Какие есть|Где мой)/.test(ru)) && ru.length < 25 && /^[А-Я]/.test(ru) && !/[.:]$/.test(ru));
const sense = (x) => { const { raw, n, kz, ru, en, left, ...p } = parse(x, { await: [] }); return JSON.stringify(p); };
test('у каждой казахской кнопки есть пара, смысл совпадает с русской', () => {
  assert.ok(pairs.length > 25, String(pairs.length)); for (const [ru, k] of pairs) { assert.equal(KZ_BUTTONS[k], ru, k); assert.equal(sense(k), sense(ru), k); }
});
test('русские и английские кнопки понятны', () => { for (const [ru] of pairs) for (const x of [ru, buttonEn(ru)]) { const p = parse(x, { await: [] }); assert.ok(!p.odd.length || Object.values(p.info).some(Boolean), x); } });
test('заказ одними кнопками: русский, казахский, английский', () => {
  for (const [first, address, lang] of [['Хочу плов', 'ул. Тестовая 5', 'ru'], ['Маған палау керек', 'Тестовая көшесі 5', 'kz'], ['I want plov', '5 Testovaya street', 'en']]) for (const pick of [0, 1]) for (const time of ['10:30', '14:00', '19:40', '22:30']) {
    const s = newSession('b'), store = new Store(), log = []; let r = handle(s, first, { now: at(time), store }), n = 0;
    while (!r.order && n++ < 12) { const i = /^(?:Да|Иә|Yes|Оформить|Рәсімдеу|Place)/.test(r.buttons[0] || '') && s.step !== 'upsell' ? 0 : Math.min(pick, r.buttons.length - 1); const x = r.buttons[i] || address; log.push(x); r = handle(s, x, { now: at(time), store }); assert.equal(s.lang, lang, log.join(' > ')); assert.doesNotMatch(r.text, /Не совсем понял|Түсінбей қалдым|not quite/, log.join(' > ')); }
    assert.ok(r.order, `${time}: ${log.join(' > ')}\n${r.text}`);
  }
});
test('«дорого» просит дешевле, а не ищет блюдо', () => { for (const x of ['дорого', 'слишком дорого', 'Тым қымбат', 'too expensive', 'that is expensive']) { const p = parse(x, { await: [] }); assert.ok(p.cheap, x); assert.equal(p.dishes.length, 0); } });
