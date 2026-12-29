// Подключение номеров из панели: проверка ключей, свой номер у кафе, чужой подписью сообщение не подделать
import { signin } from './signin.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
Object.assign(process.env, { NODE_ENV: 'test', DATA_FILE: 'off', ADMIN_KEY: 'k'.repeat(12), WA_TOKEN: '', WA_PHONE_ID: '', WA_APP_SECRET: '', WA_VERIFY_TOKEN: '', LLM_API_KEY: '', GEMINI_API_KEY: '', D360_API_KEY: '' });
const { server } = await import('../src/server.js');
const { newSession, handle } = await import('../src/dialog.js'); const { at } = await import('./helpers.js');
const real = globalThis.fetch, sent = [], A = 'a'.repeat(32), B = 'b'.repeat(32), TA = 'tokenA'.repeat(5), TB = 'tokenB'.repeat(5), SECRET = { [TA]: A, [TB]: B };
const fail = (code) => new Response(JSON.stringify({ error: { code, message: 'x' } }), { status: 400 });
let sendFail = 0;
globalThis.fetch = async (u, o) => { // Meta: сверяет токен и подпись токена, как настоящий Graph API
  u = new URL(u); if (u.host !== 'graph.facebook.com') return real(u, o);
  const token = o.headers.authorization.slice(7), id = u.pathname.split('/')[2];
  if (!SECRET[token]) return fail(190);
  if (u.pathname.endsWith('/messages')) { if (sendFail) return fail(sendFail); sent.push({ id, token, ...JSON.parse(o.body) }); return new Response('{}'); }
  const proof = u.searchParams.get('appsecret_proof'); if (proof && proof !== createHmac('sha256', SECRET[token]).update(token).digest('hex')) return fail(100);
  return new Response(JSON.stringify({ id, display_phone_number: '+1 555 000 ' + id.slice(-4), verified_name: 'Test' }));
};
await new Promise((r) => server.listen(0, r)); const base = `http://localhost:${server.address().port}`, h = await signin(base);
test.after(() => server.close());
const post = (p, b, head = h) => real(base + p, { method: 'POST', headers: head, body: JSON.stringify(b) }), data = async () => (await real(base + '/api/admin/data', { headers: h })).json();
const hook = (secret, number, from, text, id = Math.random()) => { const raw = JSON.stringify({ entry: [{ changes: [{ value: { metadata: { phone_number_id: number }, messages: [{ id: 'm' + id, from, type: 'text', text: { body: text } }] } }] }] }); return real(base + '/webhook', { method: 'POST', body: raw, headers: { 'x-hub-signature-256': 'sha256=' + createHmac('sha256', secret).update(raw).digest('hex') } }); };
const wait = () => new Promise((r) => setTimeout(r, 200));
const N1 = '100000000001', N2 = '100000000002';

test('ключи проверяются до сохранения, ошибка понятная', async () => {
  const bad = async (b) => { const r = await post('/api/admin/whatsapp', b); assert.equal(r.status, 400); return (await r.json()).error; };
  assert.equal((await post('/api/admin/whatsapp', {}, {})).status, 401);
  assert.match(await bad({ phoneId: '+7 701', token: TA, secret: A }), /Phone number ID/); assert.match(await bad({ phoneId: N1, token: 'x'.repeat(30), secret: A }), /Токен неверный/);
  assert.match(await bad({ phoneId: N1, token: TA, secret: B }), /App secret не подходит/); assert.match(await bad({ phoneId: N1, token: TA, secret: A, cafe: 'Nobu' }), /ресторана нет/);
  assert.equal((await data()).wa.numbers.length, 0);
});
test('два номера: общий и отдельный у кафе', async () => {
  assert.equal((await post('/api/admin/whatsapp', { phoneId: N1, token: TA, secret: A })).status, 200); assert.equal((await post('/api/admin/whatsapp', { phoneId: N2, token: TB, secret: B, cafe: 'Sarqyt' })).status, 200);
  const d = await data(); assert.deepEqual(d.wa.numbers.map((n) => n.cafe), [null, 'Sarqyt']); assert.doesNotMatch(JSON.stringify(d), new RegExp([TA, TB, A, B].join('|')));
  assert.equal(await (await real(`${base}/webhook?hub.mode=subscribe&hub.verify_token=${d.wa.verify}&hub.challenge=7`)).text(), '7');
  assert.equal((await hook(A, N1, '70000000001', 'хочу донер')).status, 200); assert.equal((await hook(B, N2, '70000000001', 'что-нибудь на двоих, неострое, до 20000')).status, 200); await wait();
  assert.deepEqual([...new Set(sent.map((x) => x.id + x.token))], [N1 + TA, N2 + TB]); assert.match(JSON.stringify(sent.filter((x) => x.id === N2)), /Советую \*Sarqyt/);
  const c = (await data()).chats; assert.equal(c.length, 2); assert.ok(c.some((x) => x.cafe === 'Sarqyt' && x.channel === 'whatsapp')); assert.ok(c.some((x) => !x.cafe && x.rests.includes('Taksim Fast Food'))); assert.doesNotMatch(JSON.stringify(c), /70000000001/);
});
test('номер кафе: сначала его меню, чего нет, ищем в группе', () => {
  const first = (home, text) => handle(newSession('t', 'whatsapp', home), text, { now: at('14:00') }).text;
  assert.match(first('Sarqyt', 'нас 6, хотим бешбармак'), /\*Sarqyt\*/); assert.match(first('Afsona Family', 'хочу плов'), /Ваш заказ \(Afsona Family\)/); assert.match(first("Traveler's Coffee", 'хочу завтрак на двоих до 10000, неострое'), /Traveler's Coffee/);
  assert.match(first('Sarqyt', 'хочу донер'), /Taksim Fast Food/); assert.match(first('Sarqyt', 'плов из AFSONA'), /Ваш заказ \(AFSONA\)/); assert.match(first('Sarqyt', 'что-нибудь азиатское, нас двое, до 7000'), /Советую \*Wok Point/);
});
test('подписью одного номера нельзя писать от имени другого', async () => { const n = sent.length; assert.equal((await hook(A, N2, '70000000002', 'хочу донер')).status, 200); assert.equal((await hook('c'.repeat(32), N1, '70000000002', 'хочу донер')).status, 401); await wait(); assert.equal(sent.length, n); });
test('оператор отвечает с номера кафе, ошибка отправки видна', async () => {
  const c = (await data()).chats.find((x) => x.cafe === 'Sarqyt'); assert.equal((await post('/api/admin/message', { chat: c.id, text: 'Здравствуйте' })).status, 200); assert.equal(sent.at(-1).id, N2);
  sendFail = 131030; assert.equal((await post('/api/admin/message', { chat: c.id, text: 'x' })).status, 502); sendFail = 0; assert.match((await data()).wa.numbers[1].error, /список получателей/);
});
test('отключение', async () => { assert.equal((await post('/api/admin/whatsapp/remove', { id: N1 })).status, 200); assert.equal((await data()).wa.numbers.length, 1); assert.equal((await hook(A, N1, '70000000001', 'x')).status, 401); });
