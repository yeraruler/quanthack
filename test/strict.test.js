import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { at, talk, english } from './helpers.js';
import { handle, setFromMenu } from '../src/dialog.js';
import { mergeParsed, parse } from '../src/nlu.js';
import { setNow } from '../src/hours.js';
import { signin } from './signin.js';

const ru = 'азиатское на двоих, строго до 6000 тенге включая доставку';
const city = 'да, доставка по городу, ул. Тестовая 5, к 19:00, картой';
const multi = 'плов из Afsona и торт из NAN, строго до 6500 тенге включая доставку';
for (const [lang, first, details, yes, limit] of [
  ['ru', ru, city, 'да', 6000],
  ['kz', 'екі адамға азиялық, жеткізуді қоса 6000 теңгеден аспасын', 'Иә, қала іші, Тест көшесі 5, 19:00, карта', 'иә', 6000],
  ['en', 'something Asian for two, strictly under 6000 tenge including delivery', 'yes, city delivery, 5 Test Street, at 19:00, by card', 'yes', 5999],
]) test(lang + ' — общий предел сохраняется до оператора', () => {
  const { order, all, r } = talk('14:00', first, details, yes);
  assert.equal(order.lang, lang);
  assert.equal(order.limit, limit);
  assert.equal(order.minimum, order.total + 600);
  assert.ok(order.minimum <= limit);
  assert.doesNotMatch(all, /Кос табак/);
  assert.match(r[1].text, /Тариф|Курьер|courier/);
  if (lang === 'en') english(all);
  assert.equal(mergeParsed(parse(first), parse('плов до 50000')).budget, 6000);
});

test('явное включение курьера в предел и отсутствие ложного адреса или блюда', () => {
  for (const phrase of [
    'азиатское на двоих не дороже 6000 тенге вместе с доставкой',
    'азиатское на двоих не дороже 6000 тенге вместе с курьером',
    'азиатское на двоих, максимум 6000 тенге, включая курьера',
    'Asian for two, max 6000 tenge including courier',
    'maximum 6000 tenge with the delivery fee',
    'жеткізу ақысымен бірге 6000 теңгеден аспасын',
    'азиатское на двоих, максимум 6000 тенге, доставка входит в бюджет',
    'Asian for two, no more than 6000 tenge including shipping',
  ]) {
    const p = parse(phrase);
    assert.equal(p.budget, 6000, phrase);
    assert.ok(!p.address && !p.dishes.length, phrase);
    assert.equal(talk('14:00', phrase).s.prefs.limit, 6000, phrase);
    const first = p.people ? phrase : (p.en ? 'Asian for two, ' : 'екі адамға азиялық, ') + phrase;
    const { order } = talk('14:00', first, city, 'да');
    assert.equal(order.limit, 6000);
    assert.ok(order.total + 600 <= order.limit);
  }
});

test('обычный выбор доставки, сохранение предела и границы 0/1', () => {
  const details = 'да, с доставкой по городу, ул. Тестовая 5, к 19:00, картой';
  assert.equal(talk('14:00', 'азиатское на двоих до 6000 тенге', details).s.prefs.limit, undefined);
  assert.equal(talk('14:00', ru, 'самовывоз', details, 'за город').s.prefs.limit, 6000);
  for (const value of [0, 1]) {
    const r = talk('14:00', ru.replace('6000', value), city, 'да', 'да');
    assert.equal(r.s.prefs.limit, value);
    assert.equal(r.store.data.orders.length, 0);
  }
});

test('обычный бюджет на еду — предупреждение о курьере до согласия', () => {
  const args = ['азиатское на двоих до 6000 тенге', 'да, с доставкой по городу, ул. Тестовая 5, к 19:00, картой', 'нет'];
  const a = talk('14:00', ...args);
  assert.equal(a.order, undefined);
  assert.match(a.text, /С доставкой от 6 180 ₸, это выше бюджета на блюда 6 000 ₸/);
  assert.equal(talk('14:00', ...args, 'да').order.minimum, 6180);
});

test('два тарифа, помощь оператора, самовывоз и возврат к доставке', () => {
  const a = talk('14:00', multi, city, 'нет', 'да', 'позвать оператора');
  assert.match(a.all, /6 880/);
  assert.equal(a.store.data.orders.length, 0);
  assert.match(a.store.data.requests[0].text, /6 500.*6 880/);
  const changed = [multi, city, 'строго до 7000 тенге включая доставку'];
  assert.equal(talk('14:00', ...changed).order, undefined);
  const agreed = talk('14:00', ...changed, 'да').order;
  assert.equal(agreed.minimum, 6880);
  assert.equal(agreed.limit, 7000);
  const pickup = [multi, 'самовывоз, к 19:00, картой', 'нет'];
  const b = talk('14:00', ...pickup, 'да');
  assert.equal(b.order.minimum, 5680);
  assert.equal(b.order.courier, 0);
  assert.equal(talk('14:00', ...pickup, city, 'да').order, undefined);
});

test('слишком мало денег, смена лимита, отказ на подтверждении, добавление', () => {
  const tiny = talk('14:00', ru.replace('6000', '500'), city, 'да', 'да');
  assert.equal(tiny.s.prefs.limit, 500);
  assert.equal(tiny.order, undefined);
  for (const edit of ['строго до 4900 включая доставку', 'нет', 'добавь ещё плов']) {
    const a = talk('14:00', ru, city, edit, 'да');
    assert.equal(a.order, undefined, edit);
    if (edit.startsWith('строго')) assert.equal(a.s.prefs.limit, 4900);
  }
});

test('количество из веб-корзины и WhatsApp, повторная проверка перед записью', () => {
  for (const mode of ['web', 'menu', 'final']) {
    const { s, store } = talk('14:00', ru, city);
    const opts = { now: at('14:00'), store }, id = s.cart[0].id;
    if (mode === 'web') handle(s, '', { ...opts, act: { id, qty: 5 } });
    if (mode === 'menu') { setFromMenu(s, id, 5); handle(s, 'Готово', { ...opts, menu: true }); }
    if (mode === 'final') s.cart[0].qty = 5;
    assert.match(handle(s, 'да', opts).text, /Лимит превышен/);
    assert.equal(store.data.orders.length, 0);
  }
});

test('осознанная добавка и отказ, бюджет только на еду', () => {
  const first = ru.replace('6000', '9000');
  const accepted = talk('14:00', first, city, 'да, добавить', 'да');
  const refused = talk('14:00', first, city, 'нет', 'да');
  assert.ok(accepted.order.total > refused.order.total);
  assert.ok(accepted.order.minimum <= 9000);
  assert.equal(accepted.order.courier, 0);
  const normal = talk('14:00', 'азиатское на двоих до 6000 тенге', city, 'да, добавить', 'да');
  assert.equal(normal.order.limit, undefined);
  assert.ok(normal.order.total > 6000);
});

test('смена зоны и предел без повторного упоминания доставки', () => {
  const first = ru.replace('6000', '9000');
  const suburb = talk('14:00', first, city, 'да, добавить', 'за город', 'да');
  assert.equal(suburb.order.zone, 'suburb');
  assert.equal(suburb.order.courier, 600);
  assert.ok(suburb.order.minimum <= 9000);
  assert.equal(talk('14:00', ru, city, 'строго до 4900', 'да').order, undefined);
  assert.ok(!parse('до 6000 тенге на еду с доставкой').allIn);
});

test('статичное изображение без загрузки кадров при экономии трафика или движения', () => {
  const code = readFileSync(new URL('../public/assets/chat.js', import.meta.url), 'utf8');
  const guide = code.slice(code.indexOf('const guide ='), code.indexOf('function intro()'));
  for (const connection of [null, { saveData: true }, { effectiveType: '2g' }, { effectiveType: '3g' }]) {
    const el = (tag, cls, ...kids) => ({ tag, kids, setAttribute() {} });
    const box = runInNewContext(guide + '\n guide', { el, calm: { matches: !connection }, navigator: { connection } });
    assert.equal(box.kids[0].src, '/assets/hero.webp');
    assert.ok(!box.kids[0].hidden && box.kids[1].hidden);
  }
});

test('локальный сервер и панель не запускают кухню без допустимого тарифа', async t => {
  process.env.ADMIN_KEY = 'k'.repeat(12);
  process.env.DATA_FILE = 'off';
  process.env.NODE_ENV = 'test';
  setNow(Date.UTC(2027, 0, 6, 9));
  const { server } = await import('../src/server.js');
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => { server.close(); setNow(null); });
  const base = 'http://127.0.0.1:' + server.address().port;
  const post = (path, data, headers) => fetch(base + path, { method: 'POST', headers, body: JSON.stringify(data) });
  assert.equal((await (await fetch(base + '/health')).json()).ok, true);
  let r;
  for (const text of [ru, city, 'да']) r = await (await post('/api/chat', { id: 'test-guest', text })).json();
  assert.equal(r.cart.minimum, 5180);
  assert.ok(r.order);
  const h = await signin(base);
  const status = (fee, status = 'cooking') => post('/api/admin/status', { no: r.order, status, fee }, h);
  for (const fee of [undefined, 599, 1421]) assert.equal((await status(fee)).status, 400);
  assert.equal((await status(600, 'sent')).status, 400);
  const replies = await Promise.all([status(1420), status(1421), status(1420)]);
  assert.deepEqual(replies.map(x => x.status), [200, 400, 200]);
  assert.equal((await status(600)).status, 400);
  const events = await (await fetch(base + '/api/events?id=test-guest')).json();
  assert.equal(events.length, 1);
  assert.match(events[0], /6000 ₸/);
  const [order] = (await (await fetch(base + '/api/admin/data', { headers: h })).json()).orders;
  assert.equal(order.confirmedFee + order.total, order.limit);
  assert.equal(order.status, 'cooking');
});
