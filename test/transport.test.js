import { signin } from './signin.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
Object.assign(process.env, { NODE_ENV: 'test', DATA_FILE: 'off', ADMIN_KEY: 'k'.repeat(12), WA_TOKEN: 't', WA_PHONE_ID: '1', WA_APP_SECRET: 's', WA_VERIFY_TOKEN: 'v', LLM_API_KEY: '', GEMINI_API_KEY: '', D360_API_KEY: '' });
const { server } = await import('../src/server.js');
const { payloads } = await import('../src/whatsapp.js');
const { accept } = await import('../src/llm.js');
const real = globalThis.fetch; const sent = [];
globalThis.fetch = (u, o) => (String(u).includes('graph.facebook.com') ? (sent.push(JSON.parse(o.body)), Promise.resolve(new Response('{}'))) : real(u, o));
await new Promise((r) => server.listen(0, r)); const base = `http://localhost:${server.address().port}`;
test.after(() => server.close());
const hook = (b, sig) => { const raw = JSON.stringify(b); return real(base + '/webhook', { method: 'POST', body: raw, headers: { 'x-hub-signature-256': sig ?? 'sha256=' + createHmac('sha256', 's').update(raw).digest('hex') } }); };
const msg = (id, text) => ({ entry: [{ changes: [{ value: { messages: [{ id, from: '70000000000', type: 'text', text: { body: text } }] } }] }] });
test('страница ресторана: все 763 позиции с ценами базы, чужого ресторана нет', async () => {
  const { MENU, BY_ID, RESTAURANTS } = await import('../src/menu.js'); let n = 0;
  for (const lang of ['ru', 'kz', 'en']) for (const r of RESTAURANTS) {
    const m = await (await real(`${base}/api/menu?r=${encodeURIComponent(r.name)}&lang=${lang}`)).json(); assert.ok(m.branches[0].address);
    for (const x of m.groups.flatMap((g) => g.items)) { n++; assert.equal(x.price, BY_ID[x.id].price); assert.equal(BY_ID[x.id].restaurant, r.name); }
  }
  assert.equal(n, MENU.length * 3); assert.equal((await real(base + '/api/menu?r=Тамерлан')).status, 404);
});
test('блюда со страницы ресторана добавляются, а не заменяют друг друга', async () => {
  const say = async (b) => (await real(base + '/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: 'wplacetest01', ...b }) })).json();
  const first = await say({ text: 'хочу донер' }), have = first.cart.groups[0].items[0].id, other = first.cards.items.find((x) => x.id !== have);
  const j = await say({ text: 'x', act: { id: other.id, add: true } }); assert.deepEqual(j.cart.groups.flatMap((g) => g.items.map((i) => i.id)).sort(), [have, other.id].sort());
});
test('webhook: проверка токена и подписи', async () => {
  assert.equal(await (await real(base + '/webhook?hub.mode=subscribe&hub.verify_token=v&hub.challenge=42')).text(), '42');
  assert.equal((await real(base + '/webhook?hub.mode=subscribe&hub.verify_token=x&hub.challenge=42')).status, 403);
  assert.equal((await hook(msg('a', 'привет'), 'sha256=00')).status, 401); assert.equal(sent.length, 0);
});
test('webhook: ответ с кнопками, повтор не обрабатываем', async () => {
  await hook(msg('m1', 'азиатское на двоих до 7000, завтра к 15:00')); await hook(msg('m1', 'азиатское на двоих до 7000, завтра к 15:00')); await new Promise((r) => setTimeout(r, 200));
  assert.equal(sent.length, 1); assert.equal(sent[0].type, 'interactive'); assert.match(sent[0].interactive.body.text, /Wok Point/);
});
test('лимиты WhatsApp', () => { for (const p of payloads('1', { text: 'а'.repeat(1500) + '\n\nОформляем?', buttons: ['Да', 'x'.repeat(30)] })) { if (p.interactive) { assert.ok(p.interactive.body.text.length <= 1024); assert.equal(p.interactive.action.buttons.length, 1); } else assert.ok(p.text.body.length <= 4096); } });
test('чат, заказ и панель', async () => {
  const say = async (text) => (await real(base + '/api/chat', { method: 'POST', body: JSON.stringify({ id: 'testtest1', text }) })).json(); let r;
  for (const t of ['хочу бешбармак', 'да', 'нет', 'доставка завтра в 15:00, ул. Мира 5, по городу, каспи', 'да']) r = await say(t);
  assert.ok(r.order, r.text); assert.equal((await real(base + '/api/admin/data')).status, 401);
  const h = await signin(base); const d = await (await real(base + '/api/admin/data', { headers: h })).json(); assert.equal(d.orders[0].no, r.order); assert.doesNotMatch(JSON.stringify(d), /70000000000|testtest1/);
  assert.equal((await real(base + '/api/admin/status', { method: 'POST', headers: h, body: JSON.stringify({ no: r.order, status: 'cooking' }) })).status, 200);
  assert.match((await (await real(base + '/api/events?id=testtest1')).json())[0], /готовится/);
  assert.equal((await real(base + '/api/chat', { method: 'POST', body: '{bad' })).status, 400); assert.equal((await real(base + '/api/chat', { method: 'POST', body: JSON.stringify({ id: 'x', text: 'a' }) })).status, 400);
});
test('модель не может подсунуть числа', () => { assert.ok(accept('нас пятеро, 7 тыщ', 'нас 5, до 7000 ₸')); assert.ok(!accept('хочу плов', 'плов за 100 ₸')); });
test('панель: история чата, ответ оператора, адрес не хранится в переписке', async () => {
  const post = (p, b, h = {}) => real(base + p, { method: 'POST', headers: h, body: JSON.stringify(b) }), h = await signin(base), id = 'historytest1';
  const r = await (await post('/api/chat', { id, text: 'хочу донер' })).json(); assert.ok(r.cards.items.length > 3);
  const p = await (await post('/api/chat', { id, text: 'подмена', act: { id: r.cards.items[1].id } })).json(); assert.equal(p.cart.groups[0].items[0].id, r.cards.items[1].id);
  for (const act of [{ id: 'MK999' }, { id: '__proto__' }, { id: 'MK012', qty: -1 }, { id: 'MK012', qty: 1.5 }]) assert.equal((await post('/api/chat', { id, text: 'x', act })).status, 400);
  await post('/api/chat', { id, text: 'доставка завтра в 15:00, ул. Секретная 77, по городу, картой, тел 87011234567' }); await post('/api/chat', { id, text: 'позови оператора' });
  const d = await (await real(base + '/api/admin/data', { headers: h })).json(), c = d.chats[0]; assert.ok(c.need);
  assert.equal((await real(base + '/api/admin/chat?id=' + encodeURIComponent(c.id))).status, 401);
  const full = await (await real(base + '/api/admin/chat?id=' + encodeURIComponent(c.id), { headers: h })).json(); assert.ok(full.online); assert.ok(full.msgs.some((m) => m.text === r.cards.items[1].name)); assert.doesNotMatch(JSON.stringify(full), /Секретная|87011234567|подмена/);
  assert.equal((await post('/api/admin/message', { chat: c.id, text: 'Здравствуйте' }, h)).status, 200); assert.deepEqual(await (await real(base + '/api/events?id=' + id)).json(), ['Оператор: Здравствуйте']);
  assert.equal((await post('/api/admin/message', { chat: c.id, text: 'x' })).status, 401);
  assert.equal((await real(base + '/assets/chat.js')).status, 200); assert.equal((await real(base + '/assets/../src/server.js')).status, 404);
});
