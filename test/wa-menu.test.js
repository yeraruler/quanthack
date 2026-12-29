// Меню с фото из WhatsApp: ссылка в чате, общая корзина, возврат в чат и напиток только с согласия
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
Object.assign(process.env, { NODE_ENV: 'test', DATA_FILE: 'off', ADMIN_KEY: 'k'.repeat(12), WA_TOKEN: '', WA_PHONE_ID: '', LLM_API_KEY: '', GEMINI_API_KEY: '', D360_API_KEY: 'sandboxkey_123456', D360_WEBHOOK_KEY: 'h'.repeat(36) });
const { server } = await import('../src/server.js'), { BY_ID } = await import('../src/menu.js'), { isMenuDone, MENU_DONE } = await import('../src/dialog.js');
const real = globalThis.fetch, sent = []; globalThis.fetch = async (u, o) => { if (!String(u).startsWith('https://waba-sandbox')) return real(u, o); sent.push(JSON.parse(o.body)); return new Response('{}'); };
await new Promise((r) => server.listen(0, r)); const base = `http://localhost:${server.address().port}`; test.after(() => server.close());
let n = 0; const say = async (body, from = '77000000000') => { const a = sent.length; assert.equal((await real(`${base}/webhook?key=${'h'.repeat(36)}`, { method: 'POST', body: JSON.stringify({ entry: [{ changes: [{ field: 'messages', value: { messages: [{ id: 'q' + n++, from, type: 'text', text: { body } }] } }] }] }) })).status, 200); assert.equal(sent.length - a, 1); const m = sent.at(-1); return m.text?.body || m.interactive.body.text; };
const tokenOf = (t) => t.match(/\/m\/([\w-]{22})$/)?.[1], post = (b, h = {}) => real(base + '/api/wa-menu', { method: 'POST', headers: { 'content-type': 'application/json', ...h }, body: JSON.stringify(b) }), get = async (t) => real(base + '/api/wa-menu?t=' + t);
const plov = Object.values(BY_ID).find((m) => m.restaurant === 'AFSONA' && /плов/i.test(m.name)), fries = Object.values(BY_ID).find((m) => /картофель фри/i.test(m.name) && m.restaurant === 'Wok Point');

test('ссылка открывает меню, выбор попадает в тот же заказ, напиток только с согласия', async () => {
  const hi = await say('Хочу плов, нас двое'), t = tokenOf(hi); assert.ok(t, hi); assert.doesNotMatch(hi, /m\/.*7700/);
  assert.equal((await real(`${base}/m/${t}`)).status, 200); let c = await (await get(t)).json(); assert.equal(c.groups[0].restaurant, 'AFSONA'); const before = c.groups[0].total, quiet = sent.length;
  c = await (await post({ t, id: fries.id, qty: 1 })).json(); assert.equal(c.groups.length, 2); assert.equal(c.groups.reduce((a, g) => a + g.total, 0), before + fries.price); assert.equal(sent.length, quiet); // меню не тратит сообщения
  const back = await say(MENU_DONE.ru); assert.match(back, /Картофель фри/i); assert.match(back, /Добавить/); assert.ok(sent.at(-1).interactive.action.buttons.some((b) => b.reply.title === 'Без добавок'));
  const no = await say('Без добавок'); assert.match(no, /Доставка или самовывоз/); assert.equal(tokenOf(no), undefined);
  c = await (await get(t)).json(); assert.equal(c.groups.reduce((a, g) => a + g.total, 0), before + fries.price);
  const check = await say('доставка завтра к 19:00, ул. Тестовая 5, по городу, картой'); assert.match(check, /Проверьте заказ/); assert.doesNotMatch(check, /\/m\//); assert.match(await say('да'), /принят и передан оператору/);
  c = await (await get(t)).json(); assert.deepEqual([c.placed, c.groups], [true, []]);
  c = await (await post({ t, id: plov.id, qty: 2 })).json(); assert.equal(c.groups[0].total, plov.price * 2); // новый заказ после оформленного
});
test('согласился на напиток: он в заказе; убрал всё в меню: заказ пуст', async () => {
  const w = '77000000002', t = tokenOf(await say('Здравствуйте', w)); assert.ok(t); assert.match(await say('Готово', w), /ничего не выбрано/);
  await post({ t, id: plov.id, qty: 1 }); assert.match(await say(MENU_DONE.ru, w), /Добавить/); await say('Да, добавить', w); let c = await (await get(t)).json(); assert.equal(c.groups[0].items.length, 2);
  for (const x of c.groups[0].items) c = await (await post({ t, id: x.id, qty: 0 })).json(); assert.deepEqual(c.groups, []);
});
test('казахский и английский', async () => {
  const kz = await say('Сәлем! Маған палау керек', '77000000003'); assert.match(kz, /Фото мәзір: /); const c = await (await get(tokenOf(kz))).json(); assert.equal(c.lang, 'kz'); assert.equal(c.done, MENU_DONE.kz); assert.match(await say(c.done, '77000000003'), /Тапсырыс/);
  const en = await say('Hello! I want plov for two', '77000000004'); assert.match(en, /Menu with photos: /); const e = await say(MENU_DONE.en, '77000000004'); assert.doesNotMatch(e.replace(/https?:\S+/g, '').replace(/\([^)]*\)/g, ''), /[а-я]{4}/i);
});
test('чужая корзина и выдуманные блюда недоступны', async () => {
  const t = tokenOf(await say('Привет', '77000000005'));
  assert.equal((await get('A'.repeat(22))).status, 404); assert.equal((await get('77000000005')).status, 400); assert.equal((await post({ t, id: 'MK9999', qty: 1 })).status, 400); assert.equal((await post({ t, id: '__proto__', qty: 1 })).status, 400);
  for (const qty of [-1, 51, 1.5, '2', null]) assert.equal((await post({ t, id: plov.id, qty })).status, 400);
  assert.equal((await post({ t, id: plov.id, qty: 1 }, { origin: 'https://evil.example' })).status, 403); assert.equal((await real(base + '/m/short')).status, 404);
  assert.doesNotMatch(JSON.stringify(await (await get(t)).json()), /77000000005/);
});
test('фраза «готово» и страница', () => { for (const x of ['Готово!', 'дайын', ...Object.values(MENU_DONE)]) assert.ok(isMenuDone(x)); assert.ok(!isMenuDone('Хочу готовое'));
  const js = readFileSync(new URL('../public/assets/menu.js', import.meta.url), 'utf8'), icons = readFileSync(new URL('../public/assets/icons.svg', import.meta.url), 'utf8'); for (const [, i] of js.matchAll(/icon\('([a-z-]+)'/g)) assert.ok(icons.includes(`id="${i}"`), i); });
test('в вариантах нет блюд дороже бюджета, блюдо на компанию берём одно', async () => {
  const { newSession, handle } = await import('../src/dialog.js'), khan = Object.values(BY_ID).find((m) => m.name === 'Хан-плов');
  const a = newSession('b1'), x = handle(a, 'Хочу плов, нас двое, до 12 000 ₸', { now: 1100 }); assert.ok(x.cards.ids.length > 1); assert.ok(x.cards.ids.every((id) => BY_ID[id].price <= 12000));
  const b = newSession('b2'), y = handle(b, 'Хочу плов, нас двое', { now: 1100 }); assert.ok(y.cards.ids.includes(khan.id)); handle(b, khan.name, { now: 1100, act: { id: khan.id } }); assert.deepEqual(b.cart, [{ id: khan.id, qty: 1 }]);
});
