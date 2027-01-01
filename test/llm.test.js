// Настоящий Gemini здесь не вызывается: вместо него локальная имитация с заданными ответами
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
const seen = []; let answer = () => [200, { kind: 'order', text: '' }];
const stub = createServer((q, r) => { let b = ''; q.on('data', (c) => (b += c)); q.on('end', () => { const j = JSON.parse(b); seen.push(j); const [code, o, hang] = answer(j); if (hang) return; r.statusCode = code; r.end(code === 200 ? JSON.stringify({ choices: [{ message: { content: typeof o === 'string' ? o : JSON.stringify(o) } }] }) : '{}'); }); });
await new Promise((r) => stub.listen(0, r));
Object.assign(process.env, { NODE_ENV: 'test', DATA_FILE: 'off', LLM_API_KEY: '', GEMINI_API_KEY: 'test-key', LLM_MODEL: 'gemini-main', LLM_FALLBACK_MODEL: 'gemini-spare', LLM_HEDGE_MS: '1200', LLM_LIMIT_MS: '4000', LLM_BASE_URL: `http://localhost:${stub.address().port}` });
const { reply } = await import('../src/server.js');
const { audit } = await import('./helpers.js');
const { setNow } = await import('../src/hours.js');
// Проверяем ответ запасной модели при открытом Sarqyt, независимо от времени запуска.
setNow(Date.UTC(2027, 0, 6, 9)); // 14:00 в Актобе
test.after(() => { setNow(null); stub.close(); stub.closeAllConnections(); });
let n = 0; const ask = async (t) => { seen.length = 0; const r = await reply(`web:llm${n++}`, 'web', t); audit(r.text); return r; };
test('понятную фразу модель не трогает', async () => { await ask('азиатское на двоих до 7000'); assert.equal(seen.length, 0); });
test('непонятную фразу модель переводит в простую', async () => { answer = () => [200, { kind: 'order', text: 'узбекская кухня, нас 3, неострое' }]; const r = await ask('трём джигитам бы чегось ташкентскенького мяконького'); assert.equal(seen.length, 1); assert.equal(seen[0].reasoning_effort, 'minimal'); assert.match(r.text, /AFSONA/); });
test('выдуманные моделью цена и число не проходят', async () => { answer = () => [200, { kind: 'order', text: 'плов за 100 ₸' }]; const r = await ask('бырбыр фырфыр'); assert.doesNotMatch(r.text, /100 ₸/); assert.equal(r.cart.groups.length, 0); });
test('аллергия гостя не теряется, даже если модель её пропустила', async () => { answer = () => [200, { kind: 'order', text: 'десерт, нас 2' }]; const r = await ask('аллергия на орехи, чегось сладюсенького парочке'); assert.match(r.text, /Гарантировать безопасность не могу/); });
test('основная модель зависла: отвечает запасная, без ответа обеих работают правила', async () => {
  answer = (j) => (j.model === 'gemini-main' ? [200, '', true] : [200, { kind: 'order', text: 'казахская кухня' }]); const a = await ask('чегось аульного апашкиного'); assert.deepEqual(seen.map((x) => x.model), ['gemini-main', 'gemini-spare']); assert.match(a.text, /Sarqyt/);
  answer = () => [200, '', true]; const t0 = Date.now(); assert.ok((await ask('чегось фыртырного')).text); assert.ok(Date.now() - t0 < 7000); assert.equal(seen.length, 3);
});
test('сбой основной модели: запасная, затем правила', async () => {
  answer = (j) => (j.model === 'gemini-main' ? [404] : [200, { kind: 'order', text: 'казахская кухня' }]); const a = await ask('чегось степного кочевничьего'); assert.deepEqual(seen.map((x) => x.model), ['gemini-main', 'gemini-spare']); assert.match(a.text, /Sarqyt/);
  answer = () => [200, 'не json']; assert.ok((await ask('чегось фырфырного')).text);
  answer = () => [429]; assert.ok((await ask('чегось бырбырного')).text); await ask('чегось тыртырного'); assert.equal(seen.length, 0, 'после лимита делаем паузу');
});
test('телефон и карта наружу не уходят', async () => { answer = () => [200, { kind: 'order', text: '' }]; await ask('чегось фырфыр 8 701 123 45 67'); assert.doesNotMatch(JSON.stringify(seen), /701 123/); });
test('живые запросы гостей: приветствие с ошибкой, «покажи все», кухня, которой нет', async () => {
  answer = () => [200, { kind: 'offtopic', text: '' }];
  const hi = await ask('Саламатсыз ба'); assert.equal(seen.length, 0); assert.match(hi.text, /MK Family/); assert.doesNotMatch(hi.text, /не помощник|көмектесе алмаймын/);
  const id = 'web:showall'; await reply(id, 'web', 'какие есть суши'); seen.length = 0;
  const all = await reply(id, 'web', 'Покажи все'); assert.equal(seen.length, 0); assert.ok(audit(all.text) >= 15); assert.match(all.text, /Канада/);
  assert.match((await ask('Хочу швейцарскую кухню')).text, /швейцарской кухни в группе нет/);
  assert.match((await ask('Швейцарская кухнядан бірдеңе бар ма?')).text, /мұндай ас мейрамханасы жоқ/);
  assert.match((await ask('I want Swiss food')).text, /Swiss restaurant is not/);
  assert.match((await ask('ташкентскую кухню на двоих, неострое, до 9000')).text, /AFSONA|Afsona Family/);
});
