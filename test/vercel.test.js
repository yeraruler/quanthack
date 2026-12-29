// Как на Vercel: два отдельных сервера и общая база Redis. Каждый запрос гостя попадает на другой сервер.
import { signin } from './signin.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
const kv = new Map(); // маленький Redis с тем же HTTP-интерфейсом, что у Upstash
const run = ([c, k, ...a]) => {
  if (c === 'GET') return kv.get(k) ?? null;
  if (c === 'SET') { if (a.includes('NX') && kv.has(k)) return null; kv.set(k, String(a[0])); return 'OK'; }
  if (c === 'EVAL') { const [, key, me] = a; if (kv.get(key) === me) { kv.delete(key); return 1; } return 0; }
  if (c === 'RPUSH') { kv.set(k, [...(kv.get(k) || []), a[0]]); return 1; } if (c === 'LPOP') { const x = kv.get(k) || null; kv.delete(k); return x; }
  if (c === 'DEL') { kv.delete(k); return 1; } if (c === 'INCR') { const x = Number(kv.get(k) || 0) + 1; kv.set(k, String(x)); return x; }
  if (c === 'EXPIRE') return 1; if (c === 'HSET') { kv.set(k, { ...kv.get(k), [a[0]]: a[1] }); return 1; } if (c === 'HGETALL') return Object.entries(kv.get(k) || {}).flat();
  throw new Error('unknown ' + c);
};
const fake = createServer(async (req, res) => { let b = ''; for await (const x of req) b += x; assert.equal(req.headers.authorization, 'Bearer kvtoken'); res.end(JSON.stringify(JSON.parse(b).map((c) => ({ result: run(c) })))); });
await new Promise((r) => fake.listen(0, r));
const boot = () => new Promise((ok, no) => {
  const p = spawn(process.execPath, ['--input-type=module', '-e', "import h from './api/index.js'; import { createServer } from 'node:http'; const s = createServer(h).listen(0, () => console.log('PORT ' + s.address().port));"], { env: { ...process.env, VERCEL: '1', NODE_ENV: '', ADMIN_KEY: 'k'.repeat(12), GEMINI_API_KEY: '', LLM_API_KEY: '', WA_TOKEN: '', D360_API_KEY: '', WA_VERIFY_TOKEN: '', KV_REST_API_URL: `http://localhost:${fake.address().port}`, KV_REST_API_TOKEN: 'kvtoken' } });
  p.stdout.on('data', (d) => { const m = String(d).match(/PORT (\d+)/); if (m) ok({ p, base: 'http://localhost:' + m[1] }); }); p.stderr.on('data', (d) => console.error(String(d))); p.on('exit', (c) => no(new Error('exit ' + c)));
});
const two = await Promise.all([boot(), boot()]); let n = 0; const next = () => two[n++ % 2].base;
test.after(() => { two.forEach((x) => x.p.kill()); fake.close(); });
const h = await signin(two[0].base), post = async (p, b, head = {}, base = next()) => (await fetch(base + p, { method: 'POST', headers: head, body: JSON.stringify(b) })).json(), get = async (p) => (await fetch(next() + p, { headers: h })).json();
const id = 'verceltest1', say = (text) => post('/api/chat', { id, text });
test('диалог, заказ и панель через два сервера', async () => {
  let r; for (const t of ['хочу бешбармак', 'да', 'нет', 'доставка завтра в 15:00, ул. Секретная 5, по городу, каспи', 'да']) r = await say(t);
  assert.ok(r.order, r.text);
  for (let i = 0; i < 2; i++) { const d = await get('/api/admin/data'); assert.equal(d.orders[0].no, r.order); assert.equal(d.chats[0].count, 10); assert.ok(d.chats[0].preview); }
  await post('/api/admin/status', { no: r.order, status: 'cooking' }, h); assert.match((await get('/api/events?id=' + id))[0], /готовится/); assert.deepEqual(await get('/api/events?id=' + id), []);
  const chat = (await get('/api/admin/data')).chats[0].id; assert.deepEqual(await post('/api/admin/message', { chat, text: 'Здравствуйте' }, h), { ok: true }); assert.deepEqual(await get('/api/events?id=' + id), ['Оператор: Здравствуйте']);
  const full = await get('/api/admin/chat?id=' + encodeURIComponent(chat)); assert.equal(full.msgs.length, 12); assert.doesNotMatch(JSON.stringify(full), /Секретная/);
});
test('заказы двадцати гостей одновременно не теряются', async () => {
  const before = (await get('/api/admin/data')).orders.length;
  const nos = await Promise.all(Array.from({ length: 20 }, async (_, i) => { let r; for (const t of ['хочу плов', 'да', 'нет', 'самовывоз завтра в 15:00, картой', 'да']) r = await post('/api/chat', { id: 'parallel-' + i, text: t }); return r.order; }));
  assert.equal(new Set(nos).size, 20); assert.ok(nos.every(Boolean)); const d = await get('/api/admin/data'); assert.equal(d.orders.length, before + 20); assert.equal(d.stats.dialogs, 21);
});
test('verify token одинаковый на обоих серверах', async () => { const [a, b] = [await get('/api/admin/data'), await get('/api/admin/data')]; assert.equal(a.wa.verify, b.wa.verify); assert.equal(a.wa.temporary, false); });

test('вход общий для всех серверов, лимит попыток тоже', async () => {
  const [a, b] = two.map((x) => x.base), s = await signin(a); assert.match(s.cookie, /^__Host-sid=[a-f0-9]{64}$/);
  assert.equal((await fetch(b + '/panel', { headers: s, redirect: 'manual' })).status, 200);
  const bad = (base) => fetch(base + '/api/login', { method: 'POST', headers: { 'x-forwarded-for': '9.9.9.9' }, body: '{"login":"mkfamily","password":"x"}' }).then((r) => r.status), got = []; for (let i = 0; i < 6; i++) got.push(await bad(i % 2 ? a : b));
  assert.deepEqual(got, [401, 401, 401, 401, 401, 429]);
});
