// Окно выбора, количество в корзине, история чатов
import test from 'node:test';
import assert from 'node:assert/strict';
import { talk, at, audit } from './helpers.js';
import { newSession, handle } from '../src/dialog.js';
import { cardsView } from '../src/cards.js';
import { payloads, incoming } from '../src/whatsapp.js';
import { hide } from '../src/store.js';
import { BY_ID, MENU, contains } from '../src/menu.js';
import { total } from '../src/recommend.js';
const act = (s, a, time = '15:00') => { const r = handle(s, '', { now: at(time), act: a }); audit(r.text); return r; };

test('«хочу донер»: окно вариантов, цены и названия из базы', () => {
  for (const t of ['хочу донер', 'донер керек', 'хочу роллы', 'хочу кофе', 'есть лагман?', 'Меню Sarqyt', 'хочу шашлык, нас 5']) {
    const { last } = talk('15:00', t), v = cardsView(last.cards); assert.ok(v?.items.length > 1, t); assert.equal(new Set(v.items.map((x) => x.id)).size, v.items.length);
    for (const x of v.items) assert.equal(x.price, BY_ID[x.id].price);
  }
});
test('выбор карточки заменяет блюдо и сохраняет количество', () => {
  const a = talk('15:00', 'хочу донер на двоих'), id = a.last.cards.ids[2]; act(a.s, { id });
  assert.deepEqual(a.s.cart, [{ id, qty: 2 }]); act(a.s, { id }); assert.deepEqual(a.s.cart, [{ id, qty: 2 }]);
  act(a.s, { id, qty: 5 }); assert.equal(a.s.cart[0].qty, 5); act(a.s, { id, qty: 0 }); assert.equal(a.s.cart.length, 0);
});
test('карточки не обходят ограничения гостя', () => {
  const a = talk('15:00', 'хочу десерт, аллергия на орехи'); for (const id of a.last.cards?.ids || []) assert.notEqual(contains(BY_ID[id], 'nuts'), 'yes');
  const nut = MENU.find((m) => m.kind === 'dessert' && contains(m, 'nuts') === 'yes'); act(a.s, { id: nut.id }); assert.ok(!a.s.cart.some((x) => x.id === nut.id));
});
test('после оформления кнопки корзины заказ не меняют', () => {
  const a = talk('15:00', 'хочу бешбармак', 'да', 'нет', 'доставка завтра в 15:00, ул. Мира 5, по городу, каспи', 'да'); assert.ok(a.order); const id = a.s.cart[0].id, q = a.s.cart[0].qty;
  assert.match(act(a.s, { id, qty: 9 }).text, /у оператора/); assert.equal(a.s.cart[0].qty, q);
});
test('случайные нажатия: сумма верна, запрещённого в корзине нет', () => {
  let seed = 5; const rnd = (n) => (seed = (seed * 1103515245 + 12345) % 2147483648) % n;
  const say = ['хочу донер', 'хочу роллы, не острое', 'хочу плов на двоих', 'без лука', 'да', 'нет', 'хочу кофе', 'Меню AFSONA', 'другое', 'самовывоз', 'к 19:00', 'картой', 'хочу суп до 5000'];
  for (let k = 0; k < 150; k++) {
    const s = newSession('f' + k); let ids = [];
    for (let i = 0; i < 8; i++) {
      const c = s.cart[0], now = at(['12:00', '15:00', '03:00', '23:30'][k % 4]);
      const r = rnd(3) === 0 && ids.length ? handle(s, '', { now, act: { id: ids[rnd(ids.length)] } }) : rnd(4) === 0 && c ? handle(s, '', { now, act: { id: c.id, qty: rnd(6) } }) : handle(s, say[rnd(say.length)], { now });
      audit(r.text); if (r.cards) ids = r.cards.ids;
      assert.equal(total(s.cart), s.cart.reduce((a, x) => a + BY_ID[x.id].price * x.qty, 0)); assert.ok(s.cart.every((x) => x.qty > 0 && x.qty <= 50));
      if (r.order && s.prefs.spicy === false) assert.ok(s.cart.every((x) => !BY_ID[x.id].spicy)); if (r.order && s.prefs.exclude?.includes('onion')) assert.ok(s.cart.every((x) => contains(BY_ID[x.id], 'onion') !== 'yes'));
    }
  }
});
test('WhatsApp: окно приходит списком в пределах лимитов, выбор читается', () => {
  for (const t of ['хочу донер', 'хочу роллы', 'хочу кофе']) {
    const { last } = talk('15:00', t), l = payloads('1', { ...last, cards: cardsView(last.cards) }).at(-1).interactive;
    assert.equal(l.type, 'list'); assert.ok(l.action.button.length <= 20); const rows = l.action.sections[0].rows; assert.ok(rows.length <= 10 && l.action.sections[0].title.length <= 24);
    for (const x of rows) assert.ok(x.title.length <= 24 && x.description.length <= 72, x.title);
  }
  const [m] = incoming({ messages: [{ id: '1', from: '7', type: 'interactive', interactive: { type: 'list_reply', list_reply: { id: 'dish:MK012', title: 'Донер микс' } } }] }, ['1']); assert.deepEqual([m.pick, m.text], ['MK012', 'Донер микс']);
});
test('история: личные данные скрыты, цены остаются', () => {
  assert.equal(hide('ул. Мира 5, мой номер +7 701 123 45 67', 'ул. Мира 5'), '[адрес скрыт], мой номер [номер скрыт]'); assert.equal(hide('меня зовут Айдар, a@b.kz'), 'меня зовут [имя скрыто], [почта скрыта]');
  assert.equal(hide('до 40 000 ₸, итого 37 050 ₸'), 'до 40 000 ₸, итого 37 050 ₸');
});
