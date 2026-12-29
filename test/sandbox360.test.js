// Песочница 360dialog: один ключ, автоматический webhook, экономия 25 сообщений
import { signin } from './signin.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { request } from 'node:http';
Object.assign(process.env, { NODE_ENV: 'test', DATA_FILE: 'off', ADMIN_KEY: 'k'.repeat(12), WA_TOKEN: '', WA_PHONE_ID: '', LLM_API_KEY: '', GEMINI_API_KEY: '', D360_API_KEY: '' });
const { server } = await import('../src/server.js'); const real = globalThis.fetch, sent = [], KEY = 'sandboxkey_123456'; let hook = '', noButtons = false, code = 200;
globalThis.fetch = async (u, o) => {
  if (!String(u).startsWith('https://waba-sandbox.360dialog.io/v1/')) return real(u, o);
  if (o.headers['D360-API-KEY'] !== KEY) return new Response('{}', { status: 401 }); const b = JSON.parse(o.body);
  if (String(u).endsWith('/configs/webhook')) { hook = b.url; return new Response(o.body); }
  sent.push(b); return new Response('{}', { status: code !== 200 ? code : noButtons && b.type !== 'text' ? 400 : 200 });
};
await new Promise((r) => server.listen(0, r)); const port = server.address().port, base = `http://localhost:${port}`, h = await signin(base); test.after(() => server.close());
const connect = (token, host) => new Promise((ok) => { const q = request({ port, path: '/api/admin/whatsapp', method: 'POST', headers: { ...h, host } }, async (r) => { let t = ''; for await (const c of r) t += c; ok({ code: r.statusCode, ...JSON.parse(t) }); }); q.end(JSON.stringify({ kind: 'd360', token })); });
let n = 0; const say = async (msg) => (await real(base + new URL(hook).pathname + new URL(hook).search, { method: 'POST', body: JSON.stringify({ entry: [{ changes: [{ field: 'messages', value: { messages: [{ id: 'w' + n++, ...msg }] } }] }] }) })).status;
const text = (body, who = { from: '77000000000' }) => ({ ...who, type: 'text', text: { body } }), num = async () => (await (await real(base + '/api/admin/data', { headers: h })).json()).wa.numbers[0];
test('подключение: неверный ключ и localhost отклоняются, webhook прописывается сам', async () => {
  assert.match((await connect('wrongkey_123456', 'demo.app')).error, /Ключ не подошёл/); assert.match((await connect(KEY, 'localhost:3000')).error, /https/);
  assert.equal((await connect(KEY, 'demo.app')).code, 200); assert.match(hook, /^https:\/\/demo\.app\/webhook\?key=[a-f0-9]{36}$/); assert.doesNotMatch(JSON.stringify(await num()), new RegExp(KEY + '|' + hook.split('=')[1]));
  assert.equal((await real(base + '/webhook?key=x', { method: 'POST', body: '{}' })).status, 401);
});
test('один ответ, одно сообщение: кнопки и блюда в общем списке', async () => {
  assert.equal(await say(text('Хочу плов')), 200); assert.equal(sent.length, 1); const i = sent[0].interactive; assert.equal(i.type, 'list'); assert.match(i.body.text, /Итого/);
  const rows = i.action.sections.flatMap((s) => s.rows); assert.ok(rows.length <= 10); assert.equal(rows[0].title, 'Оформить'); assert.ok(rows.every((r) => r.title.length <= 24));
  await say({ from: '77000000000', type: 'interactive', interactive: { type: 'list_reply', list_reply: { id: 'b0', title: 'Оформить' } } }); assert.equal(sent.length, 2); assert.equal((await num()).sent, 2);
});
test('весь заказ из сценария видео укладывается в лимит', async () => {
  const from = { from: '77000000001' }, a = sent.length; for (const t of ['Сәлем! Хочу что-нибудь азиатское, нас двое, до 7 000 ₸', 'А без острого?', 'Ок, доставка завтра к 19:00', 'да', 'ул. Тестовая 5, по городу, картой', 'да']) await say(text(t, from));
  assert.equal(sent.length - a, 6); assert.match(JSON.stringify(sent.at(-1)), /принят и передан оператору/);
});
test('гость без номера телефона и песочница без кнопок', async () => {
  await say(text('Хочу донер', { from_user_id: 'KZ.123abc' })); assert.equal(sent.at(-1).recipient, 'KZ.123abc'); assert.equal(sent.at(-1).to, undefined);
  noButtons = true; let a = sent.length; await say(text('Хочу бургер')); assert.equal(sent.length - a, 2); assert.match(sent.at(-1).text.body, /\[ /); a = sent.length; await say(text('Хочу манты')); assert.equal(sent.length - a, 1);
});
test('голосовое в песочнице не тратит лимит, причина видна в панели', async () => { const a = sent.length, b = (await num()).sent; await say({ from: '77000000000', type: 'audio', audio: { id: 'media1' } }); assert.equal(sent.length, a); assert.equal((await num()).sent, b); assert.match((await num()).error, /не отдаёт аудиофайлы/); });
test('лимит исчерпан: панель объясняет, бот не долбит повторно', async () => { code = 429; const a = sent.length; await say(text('Хочу суп')); assert.equal(sent.length - a, 1); assert.match((await num()).error, /25 сообщений/); });
