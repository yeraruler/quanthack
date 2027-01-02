import test from 'node:test';
import assert from 'node:assert/strict';
import { handle } from '../src/dialog.js';
import { mergeParsed, parse } from '../src/nlu.js';
import { at, talk, english } from './helpers.js';
import { BY_ID } from '../src/menu.js';
import { setNow } from '../src/hours.js';

const plov = qty => ({ id: 'MK302', qty });
const lagman = qty => ({ id: 'MK310', qty });
const start = '3 плова';
const details = 'да, доставка по городу, ул. Тестовая 5, к 19:00, картой';

for (const [lang, first, swap, operator, cancel, yes] of [
  ['ru', start, 'замени один плов на лагман', 'позвать оператора', 'отмени заказ', 'да'],
  ['kz', '3 палау', 'бір палау орнына лағман', 'Операторды шақыру', 'Бас тарту', 'иә'],
  ['en', '3 plov', 'replace one plov with lagman', 'Call the operator', 'cancel order', 'yes'],
]) {
  test(lang + ' — меняется только одна порция, цены из меню', () => {
    const r = talk('14:00', first, swap);
    assert.equal(r.s.lang, lang);
    if (lang === 'en') english(r.all);
    assert.deepEqual(r.s.cart, [plov(2), lagman(1)]);
    assert.equal(r.total, 2 * BY_ID.MK302.price + BY_ID.MK310.price);
  });
  test(lang + ' — оператор, отмена и два согласия не создают заказ', () => {
    const r = talk('14:00', first, operator, cancel, yes, yes);
    assert.equal(r.store.data.requests.length, 1);
    assert.equal(r.store.data.requests[0].type, 'оператор');
    assert.deepEqual(r.s.cart, []);
    assert.equal(r.store.data.orders.length, 0);
  });
}

for (const edit of [
  'замени плов на арбузоид', 'замени бургер на лагман',
  'замени плов на пиццу с ананасами', 'замени плов на лагман из Sarqyt',
  'убери плов праздничный', 'замени плов праздничный на лагман',
  'убери 0 плова', 'замени 4 плова на лагман', 'замени плов на 0 лагман',
]) test('корзина сохраняется — ' + edit, () => {
  const r = talk('14:00', start, edit);
  assert.deepEqual(r.s.cart, [plov(3)]);
  assert.doesNotMatch(r.text, /Заменил|Убрал/);
});

test('количество замены не меняет число гостей, одинаковые позиции объединяются', () => {
  const r = talk('14:00', start, 'замени 2 плова на 1 лагман');
  assert.deepEqual(r.s.cart, [plov(1), lagman(1)]);
  assert.equal(r.s.prefs.people, undefined);
  assert.deepEqual(talk('14:00', start, 'замени один плов на лагман', 'замени плов на лагман').s.cart, [lagman(3)]);
});

test('ограничение по молоку сохраняется при замене', () => {
  const r = talk('14:00', 'аллергия на молоко, хочу плов', 'замени плов на капучино');
  assert.deepEqual(r.s.cart, [plov(1)]);
  assert.match(r.text, /Гарантировать безопасность не могу/);
});

for (const [query, warning] of [
  ['аллергия на яйца и молоко, хочу десерт', /Гарантировать безопасность не могу/],
  ['сүтке аллергиям бар, десерт керек', /кепілдік бере алмаймын/],
  ['I am allergic to milk and eggs, suggest a dessert', /cannot guarantee|can't guarantee/i],
]) test('оговорка о неполном составе — ' + query, () => {
  const r = talk('14:00', query);
  assert.ok(r.s.prefs.allergens.includes('milk'));
  assert.match(r.text, warning);
  assert.equal(r.order, undefined);
});

test('веб-чат — неверный ввод, количество, повторное подтверждение', async t => {
  process.env.NODE_ENV = 'test';
  process.env.DATA_FILE = 'off';
  setNow(Date.UTC(2027, 0, 6, 9));
  const { server } = await import('../src/server.js');
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => { server.close(); setNow(null); });
  const base = 'http://127.0.0.1:' + server.address().port;
  const id = 'edge-synthetic';
  const send = data => fetch(base + '/api/chat', { method: 'POST', body: JSON.stringify({ id, text: 'плов', ...data }) });
  for (const data of [{ text: '  ' }, { text: null }, { act: { id: 'MK302', qty: 0.5 } },
    { act: { id: 'MK302', qty: 51 } }, { act: { id: ['MK302'] } }, { id: [id] }]) {
    assert.equal((await send(data)).status, 400, JSON.stringify(data));
  }
  const first = await (await send({})).json();
  assert.equal(first.cart.food, BY_ID.MK302.price);
  const changed = await (await send({ act: plov(3) })).json();
  assert.equal(changed.cart.food, 3 * BY_ID.MK302.price);
  const next = await (await send({ text: 'замени один плов на лагман' })).json();
  assert.equal(next.cart.food, 2 * BY_ID.MK302.price + BY_ID.MK310.price);
  await send({ text: details });
  const review = await (await send({ text: 'нет' })).json();
  assert.equal(review.cart.step, 'confirm');
  const answers = await Promise.all([1, 2].map(async () => (await send({ text: 'да' })).json()));
  assert.equal(answers.filter(r => r.order).length, 1);
  assert.equal(answers[0].cart.no, answers[1].cart.no);
});

// Ответы на одно и то же резюме на трёх языках.
for (const [setup, refusals, edits, yes] of [
  [["хочу 2 донера","оформить","без добавок","самовывоз","к 19:00","карта"],["да, не оформляй", "да, но не надо", "да, стоп"],["убери донер","добавь айран к заказу","замени донер на плов"],"да"],
  [["I want two doners","Place order","No extras","Pickup","at 7 pm","Card"],["don't confirm","don't place order","don't place the order","yes, don't place the order", "yes, I do not want to place this order", "yes, no thanks", "yes, not yet"],["remove the doner","add an ayran to my order","replace doner with pilaf"],"yes"],
  [["донер керек","рәсімдеу","қоспай-ақ","өзім алып кетемін","кешкі 7","карта"],["иә, бірақ рәсімдеме"],["донерді алып таста","айранды қос","алып таста донер"],"иә"],
]) {
  for (const text of refusals) test('отрицание на подтверждении — ' + text, () => {
    const r = talk('14:00', ...setup, text, yes);
    assert.match(r.r[setup.length - 1].text, /Проверьте заказ|check your order|Тапсырысты тексеріңіз/i);
    assert.equal(r.store.data.orders.length, 0);
  });
  test(yes + ' — только чистое согласие или кнопка подтверждения', () => {
    const review = () => talk('14:00', ...setup);
    const button = review().last.buttons[0];
    assert.ok(talk('14:00', ...setup, button).order);
    for (const extra of ['?', ', ...', ' — 123', ', но не отправляйте заказ оператору', ", please don't actually place the order", ", I won't place the order", ', бірақ тапсырыс бермеймін', ', әзірге тапсырыс қажет емес', ', тапсырыс жібермеңіз']) {
      const { s, store } = review();
      const text = yes + extra;
      handle(s, text, { now: at('14:00'), store });
      assert.equal(store.data.orders.length + store.data.requests.length, 0, text);
    }
    const { s, store } = review();
    handle(s, 'может быть', { now: at('14:00'), store, parsed: mergeParsed(parse('может быть'), parse('да')) });
    assert.equal(store.data.orders.length, 0);
  });
  for (const text of edits) test('правка у оператора — ' + text, () => {
    const r = talk('14:00', ...setup, yes, text);
    assert.equal(r.s.step, 'placed');
    assert.equal(r.store.data.orders.length, 1);
    assert.equal(r.store.data.requests[0]?.type, 'правка заказа');
    assert.ok(r.store.data.requests[0].text.includes(String(r.order.no)));
  });
}

test('замена в пустой корзине не добавляет оба блюда', () => {
  assert.deepEqual(talk('14:00', 'замени плов на лагман').s.cart, []);
});

test('новый заказ после подтверждения начинается отдельно', () => {
  const r = talk('14:00', 'плов', details, 'нет', 'да', 'новый заказ, хочу лагман');
  assert.equal(r.store.data.orders.length, 1);
  assert.equal(r.store.data.requests.length, 0);
  assert.deepEqual(r.s.cart, [lagman(1)]);
});

for (const text of ['самовывоз к 19:00 картой', 'Pickup at 7 pm by card']) test('оплата после времени — ' + text, () => {
  const r = talk('14:00', 'плов', text);
  assert.equal(r.s.d.pay, 'card');
  assert.equal(r.s.d.type, 'pickup');
  assert.doesNotMatch(r.text, /ртой/);
});

test('явный другой город и местная зона одновременно', () => {
  const r = talk('14:00', 'хочу плов, доставка в Алматы, по городу, ул Тестовая 5, к 19:00, картой', 'нет', 'да');
  assert.equal(r.order, undefined);
  assert.match(r.r[0].text, /Актобе/);
  const a = talk('14:00', 'плов', details, 'нет', 'доставка в Алматы', 'да');
  assert.equal(a.order, undefined);
});

test('недоступная вариация и противопоказанная замена не попадают в корзину', () => {
  const r = talk('14:00', 'хочу 2 донера', 'замени донер на пиццу с ананасами');
  assert.match(r.text, /не наш|нет в меню/i);
  assert.deepEqual(r.s.cart, talk('14:00', 'хочу 2 донера').s.cart);
  const b = talk('14:00', 'хочу плов, без орехов', 'замени плов на пахлаву');
  assert.deepEqual(b.s.cart, [plov(1)]);
  assert.match(b.text, /ограничен/);
});

for (const [text, expected] of [
  ['I am allergic to mustard, want chicken', ['mustard']],
  ['маған қышаға аллергия бар, тауық етін қалаймын', ['mustard']],
  ['I am allergic to shellfish and want noodles', ['seafood']],
  ['аллергия на горчицу и орехи', ['mustard', 'nuts']],
  ['орехи и кунжут нельзя', ['nuts', 'sesame']],
  ['без молочных продуктов и яиц', ['milk', 'egg']],
]) test('ограничения отдельно от блюда — ' + text, () => {
  const r = talk('14:00', text);
  const q = r.s.prefs;
  assert.deepEqual([...(q.allergens || []), ...(q.exclude || [])].sort(), expected.sort());
  if (q.allergy) assert.match(r.text, /не могу|алмаймын|cannot guarantee|can't guarantee/i);
  if (q.allergy && r.s.lang === 'en') english(r.text);
});

test('неизвестный ингредиент внутри списка сохраняется и не становится блюдом', () => {
  for (const list of ['мёд, клубнику и орехи', 'клубнику, мёд и орехи', 'орехи, мёд и клубнику']) {
    const text = 'аллергия на ' + list + ', хочу десерт';
    const r = talk('14:00', text);
    assert.deepEqual(r.s.prefs.allergens.slice().sort(), ['honey', 'nuts', 'x:клубник']);
    assert.ok(r.items.every(m => !m.full.includes('клубник')));
    assert.match(r.text, /Гарантировать безопасность не могу/);
  }
});

test('смешанные ограничения без потери неизвестного ингредиента или следующего блюда', () => {
  const ru = talk('14:00', 'без мёда, клубники и орехов, хочу десерт');
  assert.deepEqual(ru.s.prefs.exclude.slice().sort(), ['honey', 'nuts', 'x:клубник']);
  const kz = talk('14:00', 'маған сүт пен банан және жұмыртқа болмайды, тауық етін беріңіз');
  assert.deepEqual(kz.s.prefs.exclude.slice().sort(), ['egg', 'milk', 'x:банан']);
  const cuisine = talk('14:00', 'no onions please, uzbek food for 2');
  assert.deepEqual(cuisine.s.prefs.exclude, ['onion']);
  assert.equal(cuisine.s.prefs.cuisine, 'uzbek');
  const food = talk('14:00', 'аллергия на орехи, плов');
  assert.deepEqual(food.s.prefs.allergens, ['nuts']);
  assert.deepEqual(food.s.cart, [plov(1)]);
});

for (const join of ['пен', 'мен', 'бен']) test('казахский список с союзом ' + join, () => {
  const r = talk('14:00', 'маған сүт ' + join + ' жұмыртқа болмайды, тауық етін беріңіз');
  assert.deepEqual(r.s.prefs.exclude.slice().sort(), ['egg', 'milk']);
});

test('неназванный аллерген требует уточнения', () => {
  const r = talk('14:00', 'I have a severe allergy, what is safe?');
  assert.match(r.text, /what are you allergic to|which allergen/i);
  assert.match(r.text, /cannot guarantee|can't guarantee/i);
  assert.equal(r.total, 0);
  const next = talk('14:00', 'I have a severe allergy, what is safe?', 'nuts');
  assert.deepEqual(next.s.prefs.allergens, ['nuts']);
  assert.equal(next.s.prefs.awaitAllergen, undefined);
});
