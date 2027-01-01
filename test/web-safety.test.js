import { runInNewContext } from 'node:vm';
import { readFileSync } from 'node:fs';
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { setNow } from '../src/hours.js';
import { signin } from './signin.js';

Object.assign(process.env, { NODE_ENV: 'test', DATA_FILE: 'off', ADMIN_KEY: 'k'.repeat(12) });
setNow(Date.UTC(2027, 0, 6, 9));
const { server } = await import('../src/server.js');
let base, auth;
before(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  base = 'http://127.0.0.1:' + server.address().port;
  auth = await signin(base);
});
after(() => server.close());
const post = (path, data, headers) => fetch(base + path, { method: 'POST', headers, body: JSON.stringify(data) });
const chat = async (id, text, extra) => (await post('/api/chat', { id, text, ...extra })).json();
const start = async (id, dish = 'плов', method = 'самовывоз') => {
  await chat(id, 'Хочу ' + dish + ', ' + method + ', к 19:00, картой');
  assert.equal((await chat(id, 'нет')).cart.step, 'confirm');
};

test('повтор да после потери ответа не подтверждает заказ, отдельное да подтверждает один раз', async () => {
  const id = randomUUID(), requestId = randomUUID();
  await chat(id, 'Хочу плов, самовывоз, к 19:00, картой');
  const send = () => chat(id, 'да', { requestId });
  const [a, b] = await Promise.all([send(), send()]);
  assert.equal(a.cart.step, 'confirm');
  assert.deepEqual(a, b);
  const next = { requestId: randomUUID() };
  const final = await chat(id, 'да', next);
  assert.ok(final.order);
  assert.deepEqual(await chat(id, 'да', next), final);
  assert.deepEqual(await send(), a);
  assert.equal((await post('/api/chat', { id, text: 'да', requestId: {} })).status, 400);
});

test('поздняя аллергия исключает пахлаву до оформления', async () => {
  const id = randomUUID();
  await start(id, 'пахлаву');
  const a = await chat(id, 'да, но у меня аллергия на орехи');
  assert.match(a.text, /орех/i);
  assert.equal(a.cart.groups.length, 0);
  for (let i = 0; i < 2; i++) assert.ok(!(await chat(id, 'да')).order);
});

test('после оформления аллергия передаётся оператору один раз, заказ остаётся прежним', async () => {
  const id = randomUUID();
  await start(id, 'пахлаву');
  const { order, cart } = await chat(id, 'да');
  const alert = () => chat(id, 'I am allergic to nuts', { requestId: id, lang: 'en', langExplicit: true });
  const r = await alert();
  assert.match(r.text, /operator/i);
  assert.equal(r.cart.no, order);
  assert.deepEqual(await alert(), r);
  const data = await (await fetch(base + '/api/admin/data', { headers: auth })).json();
  assert.equal(data.requests.filter(x => x.text.includes(String(order)) && /орех/i.test(x.text)).length, 1);
  assert.equal(data.orders.find(x => x.no === order).total, cart.food);
});

test('явный язык нейтральной реплики сохраняет корзину', async () => {
  const id = randomUUID();
  await chat(id, 'хочу плов');
  for (const lang of ['en', 'kz', 'ru']) {
    const r = await chat(id, '19:00', { lang, langExplicit: true });
    assert.equal(r.cart.lang, lang);
    assert.ok(r.cart.groups.length);
  }
});

for (const delivery of [false, true]) test('переходы панели и повторы, доставка ' + delivery, async () => {
  const id = randomUUID();
  await start(id, 'плов', delivery ? 'доставка по городу ул. Тестовая 5' : 'самовывоз');
  const { order: no } = await chat(id, 'да');
  assert.ok(no);
  const status = async status => (await post('/api/admin/status', { no, status }, auth)).status;
  assert.equal(await status('done'), 400);
  const steps = delivery ? ['cooking', 'sent', 'done'] : ['cooking', 'done'];
  for (const step of steps) {
    assert.deepEqual(await Promise.all([status(step), status(step)]), [200, 200]);
    if (step === 'cooking') assert.equal(await status(delivery ? 'done' : 'sent'), 400);
  }
  for (const stale of ['cooking', 'cancelled']) assert.equal(await status(stale), 400);
  assert.equal((await (await fetch(base + '/api/events?id=' + id)).json()).length, steps.length);
});

// Исполняем обработчики клиентского скрипта с заглушкой DOM и реальным HTTP.
test('кнопка повтора после перезагрузки сохраняет requestId, новый ввод получает другой', async () => {
  const source = readFileSync(new URL('../public/assets/chat.js', import.meta.url), 'utf8');
  const calls = [], noop = () => {};
  let saved, click;
  const ui = {
    S: { id: randomUUID(), h: [], lang: 'ru' }, busy: false, crypto, mk: randomUUID,
    save: () => { saved = JSON.stringify(ui.S); },
    document: { querySelectorAll: () => [] }, matchMedia: () => ({ matches: false }),
    thinking: () => ({ remove: noop }), log: { append: noop }, button: (cls, fn) => { click ||= fn; },
    t: k => k, el: noop, sheet: noop, down: noop, leave: noop, cart: noop, labels: noop,
    add: noop, toAnswer: noop, party: noop, mark: noop, hello: noop,
    fetch: async (path, options) => {
      assert.equal(path, '/api/chat');
      const data = await (await fetch(base + path, options)).json();
      calls.push({ body: JSON.parse(options.body), data });
      if (calls.length === 2) throw new Error('ответ потерян');
      return { json: async () => data };
    },
  };
  const part = (from, to) => source.slice(source.indexOf(from), source.indexOf(to, source.indexOf(from)));
  runInNewContext([part('function quick(', '// ---------- заказ'),
    part('async function send(', "$('f').onsubmit"), part('function setLang(', 'function labels(')].join('\n'), ui);
  await ui.send('Хочу плов, самовывоз, к 19:00, картой');
  await ui.send('да');
  ui.S = JSON.parse(saved);
  click = null;
  ui.quick(ui.S.q, ui.S.retry);
  await click();
  assert.deepEqual(calls[2], calls[1]);
  assert.equal(calls[2].data.cart.step, 'confirm');
  await ui.send('да');
  assert.notEqual(calls[3].body.requestId, calls[2].body.requestId);
  assert.ok(calls[3].data.order);
  ui.setLang('en');
  await ui.send('19:00');
  assert.equal(calls[4].body.langExplicit, true);
  assert.equal(calls[4].data.lang, 'en');
});
