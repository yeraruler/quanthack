// Вход и защита: что видит чужой человек и что происходит при попытке взлома
import test from 'node:test'; import assert from 'node:assert/strict'; import { connect } from 'node:net'; import { readFileSync, readdirSync } from 'node:fs';
Object.assign(process.env, { NODE_ENV: 'test', DATA_FILE: 'off', ADMIN_KEY: 'k'.repeat(12), ADMIN_LOGIN: '', WA_TOKEN: '', WA_PHONE_ID: '', LLM_API_KEY: '', GEMINI_API_KEY: '', D360_API_KEY: '' });
const { server } = await import('../src/server.js'), { signin } = await import('./signin.js');
await new Promise((r) => server.listen(0, r)); const port = server.address().port, base = 'http://localhost:' + port; test.after(() => server.close());
const login = (b, h = {}) => fetch(base + '/api/login', { method: 'POST', headers: h, body: JSON.stringify(b) }), good = { login: 'mkfamily', password: 'k'.repeat(12) };

test('без входа панель и её код не отдаются', async () => {
  const r = await fetch(base + '/panel', { redirect: 'manual' }); assert.equal(r.status, 302); assert.equal(r.headers.get('location'), '/login');
  for (const p of ['/panel/app.js', '/panel/index.html', '/admin', '/assets/admin.js']) assert.equal((await fetch(base + p)).status, 404, p);
  for (const p of ['data', 'chat?id=x']) assert.equal((await fetch(base + '/api/admin/' + p, { headers: { 'x-admin-key': 'k'.repeat(12), cookie: 'sid=' + 'a'.repeat(64) } })).status, 401, p);
});
test('на открытых страницах нет упоминания панели для сотрудников', () => {
  const dir = new URL('../public/', import.meta.url); for (const f of ['login.html', 'index.html', 'assets/login.js', 'assets/chat.js']) assert.doesNotMatch(readFileSync(new URL(f, dir), 'utf8'), /admin|админ|x-admin|оператор(?:ская|а) панель/i, f);
  assert.ok(!readdirSync(new URL('assets', dir)).includes('admin.js'));
});
test('вход: cookie недоступна скриптам, выход её отзывает', async () => {
  const r = await login(good), c = r.headers.get('set-cookie'); assert.equal(r.status, 200); assert.match(c, /HttpOnly; SameSite=Strict; Max-Age=43200/); const h = { cookie: c.split(';')[0] };
  assert.equal((await fetch(base + '/panel', { headers: h })).status, 200); assert.equal((await fetch(base + '/api/admin/data', { headers: h })).status, 200);
  assert.equal((await fetch(base + '/api/logout', { method: 'POST', headers: h })).status, 200); assert.equal((await fetch(base + '/api/admin/data', { headers: h })).status, 401);
});
test('чужой сайт не может действовать от имени вошедшего', async () => {
  const h = await signin(base); for (const x of [{ origin: 'https://evil.example' }, { origin: 'null' }, { 'sec-fetch-site': 'cross-site' }]) { assert.equal((await fetch(base + '/api/admin/status', { method: 'POST', headers: { ...h, ...x }, body: '{}' })).status, 403); assert.equal((await login(good, x)).status, 403); }
  assert.equal((await fetch(base + '/api/admin/status', { method: 'POST', headers: { ...h, origin: base }, body: '{}' })).status, 400);
});
test('подбор пароля останавливается, даже верный пароль потом ждёт', async () => {
  const h = { 'x-forwarded-for': '8.8.8.8' }, a = await Promise.all(Array.from({ length: 20 }, () => login({ login: 'mkfamily', password: 'x' }, h).then((r) => r.status)));
  assert.equal(a.filter((x) => x === 401).length, 5); assert.equal(a.filter((x) => x === 429).length, 15); assert.equal((await login(good, h)).status, 429); assert.equal((await login(good, { 'x-forwarded-for': '7.7.7.7' })).status, 200);
});
test('странные запросы не роняют сервер', async () => {
  for (const b of ['null', '1', '"x"', '[]', '{', '{"id":{},"text":[]}', '{"login":{"a":1},"password":[1]}']) for (const p of ['/api/chat', '/api/login']) { const s = (await fetch(base + p, { method: 'POST', headers: { 'x-forwarded-for': '6.6.6.' + b.length }, body: b })).status; assert.ok(s >= 400 && s < 500, p + b + s); }
  const raw = (t) => new Promise((ok) => { const s = connect(port, 'localhost', () => s.end(t)); let d = ''; s.on('data', (x) => { d += x; }); s.on('close', () => ok(d)); s.on('error', () => ok(d)); });
  assert.match(await raw('GET // HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n'), / 400 /); for (const p of ['/assets/..%2f..%2f.env', '/../.env', '/.env', '/assets/logo/../../../.env']) assert.match(await raw('GET ' + p + ' HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n'), / 404 /, p);
  assert.equal((await fetch(base + '/health')).status, 200);
});
test('защитные заголовки на всех страницах', async () => { for (const p of ['/', '/login', '/api/info']) { const h = (await fetch(base + p)).headers; assert.match(h.get('content-security-policy'), /script-src 'self'.*object-src 'none'.*frame-ancestors 'none'/); assert.equal(h.get('x-frame-options'), 'DENY'); assert.match(h.get('strict-transport-security'), /max-age/); } });
