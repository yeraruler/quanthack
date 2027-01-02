import test from 'node:test';
import assert from 'node:assert/strict';
import { talk } from './helpers.js';
import { parse, mergeParsed } from '../src/nlu.js';
import { BY_ID, contains } from '../src/menu.js';

const confirmed = ['оформить', 'без добавок', 'самовывоз', 'к 19:00', 'карта', 'Да, оформить'];
const containsNuts = groups => groups.flatMap(g => g.items).some(i => contains(BY_ID[i.id], 'nuts') === 'yes');
const handoff = a => {
  const alerts = a.store.data.requests.filter(x => x.type === 'аллергия');
  assert.equal(alerts.length, 1, a.text);
  assert.match(alerts[0].text, /СРОЧНО.*тяжёлой аллергической реакции/);
  return alerts[0];
};

for (const [text, lang] of [
  ['У меня анафилаксия на орехи, хочу пахлаву', 'ru'],
  ['У меня анафилактический шок от грецких орехов, хочу пахлаву', 'ru'],
  ['Тяжёлая аллергическая реакция на кешью, хочу пахлаву', 'ru'],
  ['Менде жаңғаққа анафилаксия бар, пахлава керек', 'kz'],
  ['Жаңғаққа анафилаксиялық шок болады, пахлава керек', 'kz'],
  ['I have anaphylaxis to nuts, I want baklava', 'en'],
  ['I have an anaphylactic reaction to tree nuts, I want baklava', 'en'],
  ['I have a severe allergic reaction to cashews, I want baklava', 'en'],
]) test(`dangerous allergenic dessert is refused: ${text}`, () => {
  const p = parse(text);
  assert.equal(p.allergy, true);
  assert.equal(p.severeAllergy, true);
  assert.ok(p.allergens.includes('nuts'));
  const a = talk('14:00', text);
  assert.equal(a.s.lang, lang);
  assert.equal(a.total, 0, a.text);
  assert.equal(a.store.data.orders.length, 0);
  handoff(a);
  const b = talk('14:00', text, ...confirmed);
  assert.ok(!b.store.data.orders.some(o => containsNuts(o.groups)), b.all);
});

for (const text of [
  'Анафилаксия, хочу пахлаву',
  'У меня анафилаксия на люпин, хочу пахлаву',
  'Менде анафилаксия бар, пахлава керек',
  'I have anaphylaxis, I want baklava',
  'I have anaphylaxis to lupin, I want baklava',
]) test(`unknown severe allergen requires clarification: ${text}`, () => {
  const a = talk('14:00', text);
  assert.equal(a.s.prefs.severeAllergy, true);
  assert.equal(a.s.prefs.awaitAllergen, true);
  assert.deepEqual(a.s.await, ['allergen']);
  assert.equal(a.total, 0, a.text);
  handoff(a);
  const b = talk('14:00', text, ...confirmed);
  assert.equal(b.total, 0, b.all);
  assert.equal(b.store.data.orders.length, 0, b.all);
});

test('last-minute severe allergy invalidates a cart and earlier confirmation', () => {
  const first = talk('14:00', 'Хочу пахлаву', ...confirmed.slice(0, -1));
  assert.equal(first.s.step, 'confirm', first.all);
  assert.ok(first.items.some(m => contains(m, 'nuts') === 'yes'));
  const a = talk('14:00', 'Хочу пахлаву', ...confirmed.slice(0, -1), 'Да, но у меня анафилаксия на орехи', 'Да, оформить');
  assert.equal(a.store.data.orders.length, 0, a.all);
  assert.ok(!a.items.some(m => contains(m, 'nuts') === 'yes'));
  handoff(a);
});

test('existing completed order gets urgent allergy handoff without silently altering it', () => {
  const a = talk('14:00', 'Хочу пахлаву', ...confirmed, 'У меня анафилаксия на орехи');
  assert.equal(a.store.data.orders.length, 1, a.all);
  assert.ok(containsNuts(a.store.data.orders[0].groups));
  const alert = handoff(a);
  assert.match(alert.text, new RegExp(String(a.store.data.orders[0].no)));
});

test('model rephrasing cannot erase severe restrictions stated by the guest', () => {
  const own = parse('У меня анафилаксия на орехи, хочу пахлаву');
  const merged = mergeParsed(own, parse('Хочу пахлаву'));
  assert.equal(merged.allergy, true);
  assert.equal(merged.severeAllergy, true);
  assert.ok(merged.allergens.includes('nuts'));
});

test('ordinary no-allergy dessert checkout is unchanged', () => {
  const a = talk('14:00', 'Хочу пахлаву', ...confirmed);
  assert.ok(a.order, a.all);
  assert.ok(containsNuts(a.order.groups));
  assert.equal(a.store.data.requests.filter(r => r.type === 'аллергия').length, 0);
});
