import test from 'node:test';
import assert from 'node:assert/strict';
import { talk, english } from './helpers.js';
import { handle, newSession, setFromMenu } from '../src/dialog.js';
import { BY_ID } from '../src/menu.js';
import { setNow } from '../src/hours.js';
import { extraSummary } from '../src/store.js';
import { signin } from './signin.js';
import { randomUUID } from 'node:crypto';

const two = '2 плова из AFSONA', multi = two + ' и торт из NAN';
const city = 'да, доставка по городу ул. Тестовая 5 к 19:00 картой';
for (const [lang, start, address] of [
  ['ru', two, city],
  ['kz', 'екі палау керек', 'иә, қала ішіне жеткізу, Тест көшесі 5, кешкі 7, картамен'],
  ['en', 'I want two pilafs', 'yes, city delivery, 5 Test Street at 7 pm by card']
]) test('сравнение до согласия, ' + lang, () => {
  const a = talk('14:00', start, address);
  assert.equal(a.s.lang, lang);
  if (lang === 'en') english(a.text);
  assert.match(a.text, /7 380 ₸ → 7 470 ₸.*\+90 ₸/);
  assert.equal(a.total, 6780);
  assert.equal(a.order, undefined);
});

test('курьер NAN остаётся даже после бесплатной доставки AFSONA', () => {
  const a = talk('14:00', multi, city);
  assert.match(a.text, /AFSONA/);
  assert.match(a.text, /10 270 ₸ → 10 360 ₸.*\+90 ₸/);
  assert.match(a.text, /от 600 ₸/);
  assert.doesNotMatch(a.text, /и доставка бесплатная/);
  const b = talk('14:00', multi, city, 'да', 'да').order;
  assert.equal(b.minimum, 10360);
  assert.deepEqual(b.extra, { id: 'MK380', price: 690, delta: 90 });
});

test('неизвестная зона и отрицательная разница', () => {
  const a = talk('14:00', two, 'оформить');
  assert.match(a.text, /за город.*8 070 ₸/i);
  setNow(Date.UTC(2027, 0, 6, 9));
  const s = newSession('qa');
  setFromMenu(s, 'MK004', 1);
  const r = handle(s, city);
  assert.equal(BY_ID[s.pending.id].price, 590);
  assert.match(r.text, /7 090 ₸ → 7 080 ₸.*−10 ₸/);
});

test('отказ, удаление, ручное добавление и смена зоны или формата', () => {
  const order = (...turns) => talk('14:00', two, city, ...turns, 'да').order;
  assert.equal(order('нет').extra, null);
  assert.equal(order('да', 'убери бонаква').extra, null);
  assert.equal(order('да', 'убери бонаква', 'добавь бонаква').extra, null);
  for (const change of ['за город', 'самовывоз']) assert.equal(order('да', change).extra.delta, 690);
});

test('при лимите 7400 ₸ добавка за 490 ₸ снижает минимум только в городе', () => {
  const start = two + ', строго до 7400 тенге включая доставку';
  const a = talk('14:00', start);
  assert.match(a.text, /7 380 ₸ → 7 270 ₸.*−110 ₸/);
  assert.match(a.text, /за город.*7 870 ₸.*Выше лимита/i);
  const suburb = talk('14:00', start, 'да, за город, ул Тестовая 5 к 19:00 картой');
  assert.equal(suburb.total, 6780);
  assert.match(suburb.text, /не добавляю/);
  assert.ok(!suburb.order);
  assert.equal(talk('14:00', start, 'нет').total, 6780);
  assert.ok(!a.order);
});

test('старые заказы не занижают долю, отрицательная разница учитывается', () => {
  assert.deepEqual(extraSummary([{ status: 'done' }, { status: 'done', extra: { price: 590, delta: -10 } }]),
    { completed: 1, kept: 1, food: 590, delta: -10 });
});

test('HTTP: выполненные заказы, отказ, отмена, повтор и новая заявка', async (t) => {
  Object.assign(process.env, { NODE_ENV: 'test', DATA_FILE: 'off', ADMIN_KEY: 'k'.repeat(12) });
  setNow(Date.UTC(2027, 0, 6, 9));
  const { server } = await import('../src/server.js');
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => { server.close(); setNow(null); });
  const base = 'http://127.0.0.1:' + server.address().port, headers = await signin(base);
  const summary = async () => (await (await fetch(base + '/api/admin/data', { headers })).json()).extraSummary;
  const post = async (path, body) => {
    const r = await fetch(base + path, { headers, method: 'POST', body: JSON.stringify(body) });
    assert.equal(r.status, 200);
    return r.json();
  };
  const done = ['cooking', 'sent', 'done'];
  for (const [start, address, choice, confirm, statuses] of [
    [multi, city, 'да', 'да', done],
    ['екі палау керек', 'иә, қала ішіне жеткізу, Тест көшесі 5, кешкі 7, картамен', 'жоқ', 'иә', done],
    ['I want two pilafs', 'yes, city delivery, 5 Test Street at 7 pm by card', 'yes', 'yes', ['cancelled']],
    [two, city, 'да', 'да', []]
  ]) {
    const id = randomUUID();
    const chat = text => post('/api/chat', { id, text, requestId: randomUUID() });
    await chat(start);
    assert.match((await chat(address)).text, /\+90 ₸/);
    const msg = { id, text: choice, requestId: randomUUID() };
    const review = await post('/api/chat', msg);
    assert.equal(review.cart.step, 'confirm');
    assert.deepEqual(await post('/api/chat', msg), review);
    const { order: no } = await chat(confirm);
    assert.ok(no);
    for (const status of statuses) await post('/api/admin/status', { no, status });
  }
  assert.deepEqual(await summary(), { completed: 2, kept: 1, food: 690, delta: 90 });
});
