// Логика диалога: ошибки, которые мы нашли на живых разговорах и прогонах
import * as H from './helpers.js'; import test from 'node:test'; import assert from 'node:assert/strict';
import { newSession, handle } from '../src/dialog.js'; import { dayOf, nowMin } from '../src/hours.js'; import { Store } from '../src/store.js'; import { BY_ID } from '../src/menu.js';
const now = dayOf(nowMin()) * 1440 + 14 * 60;
const talk = (...m) => { const s = newSession('t'), store = new Store(); let r; for (const x of m) r = handle(s, x, { now, store }); return { s, r, store, t: r.text }; };

test('несколько блюд на компанию: одно горячее на гостя, бюджет цел', () => {
  const { s } = talk('хочу суши и пиццу на четверых до 15000'); assert.deepEqual(s.cart.map((x) => x.qty), [2, 2]); assert.ok(s.cart.reduce((a, x) => a + BY_ID[x.id].price * x.qty, 0) <= 15000);
  assert.deepEqual(talk('4 плова и 4 манты, нас четверо').s.cart.map((x) => x.qty), [4, 4]);
});
test('«Оформить» не считается согласием на допродажу', () => {
  const { s, t } = talk('привезите в Нур-Сити плов на 3', 'оформить'); assert.equal(s.cart.length, 1); assert.match(t, /без добавок/); assert.equal(talk('хочу плов', 'оформить', 'Да, добавить').s.cart.length, 2);
});
test('пригород это зона доставки, другой город честный отказ', () => {
  const a = talk('привезите в Нур-Сити плов на 3'); assert.equal(a.s.d.zone, 'suburb'); assert.doesNotMatch(a.t, /Ресторана/);
  for (const x of ['доставьте в Алматы', 'можно в Астану?', 'deliver to Almaty', 'Алматыға жеткізесіз бе?']) assert.match(talk(x).t, /Актобе|Aktobe|Ақтөбе/, x);
  assert.match(talk('хочу плов', 'оформить', 'доставка', 'ул. Астана 5').s.d.address, /Астана 5/);
});
test('адрес меняется одной фразой без переспроса', () => { const { s, t } = talk('хочу плов', 'оформить', 'доставка', 'ул. Тестовая 1', 'измени адрес на ул. Мира 3'); assert.match(s.d.address, /Мира 3/); assert.doesNotMatch(t, /Что поменять/); });
test('«подешевле» сначала ищет то же блюдо', () => {
  const { s } = talk('Хочу бешбармак'); assert.equal(BY_ID[s.cart[0].id].restaurant, 'Sarqyt'); const b = talk('Хочу бешбармак', 'а подешевле?').s; assert.match(BY_ID[b.cart[0].id].name, /бешбармак/i); assert.ok(BY_ID[b.cart[0].id].price < BY_ID[s.cart[0].id].price);
});
test('бронь, такси и Wi-Fi не превращаются в еду', () => {
  const b = talk('забронируй стол на 6'); assert.match(b.t, /не бронирую/); assert.equal(b.store.data.requests.length, 1);
  assert.match(talk('есть wifi и парковка?').t, /в базе нет/); for (const x of ['закажи мне такси', 'какая погода?']) assert.match(talk(x).t, /не помощник/, x);
  for (const x of ['что ты умеешь?', 'сен не істей аласың?', 'what can you do?']) { const { r } = talk(x); assert.match(r.text, /MK Family/); assert.equal(r.buttons.length, 3, x); }
});
test('английский ответ без русских вкраплений, одно слово тоже английский', () => {
  const { english } = H; for (const x of ['burger', 'coffee', 'kazakh food for 5, 25000', 'something under 5000 for two, not spicy']) { const a = talk(x), b = talk(x, 'something else'), c = talk(x, 'more expensive'); for (const y of [a, b, c]) { assert.equal(y.s.lang, 'en', x); english(y.t); } }
});
test('бесплатная доставка: про цену курьера не говорим', () => { const f = (q) => talk(q, 'оформить', 'без добавок', 'доставка', 'ул. Тестовая 1', 'по городу', 'к 18:00', 'карта', 'да').t; assert.doesNotMatch(f('3 плова'), /курьера/); assert.match(f('1 плов'), /курьера/); });
test('блюда нет, но назван настоящий ресторан: честно говорим и предлагаем замену', () => {
  for (const x of ['хочу фуа-гра из Friday', 'фуа-гра из Friday', 'foie gras from Friday', 'капибара в Sarqyt']) { const { r } = talk(x); assert.match(r.text, /не нашёл|did not find/, x); assert.match(r.text, /₸/, x); }
  const { t } = talk('хочу равиоли из Wok Point'); assert.match(t, /«равиоли»/); for (const x of ['что вкусного в Friday', 'что посоветуете из Sarqyt', 'заказ из Friday', 'хочу поесть в Friday']) assert.doesNotMatch(talk(x).t, /не нашёл|Не понял/, x);
});
test('настроение понимаем как пожелание', () => {
  assert.match(talk('хочу что-нибудь согревающее').t, /суп/); assert.match(talk('романтический ужин до 20000').t, /ужина вдвоём[\s\S]*2 человека/); assert.match(talk('грустно, хочу порадовать себя').t, /сладкое/); assert.match(talk('подари мне плов').t, /Скидку сделать не могу/);
});
test('время, когда закрыто: называем часы и сохраняем обещанное время', () => {
  const a = talk('донер в 3 часа ночи'); assert.match(a.t, /К 03:00 не получится.*завтра к 11:00/s); const b = talk('донер в 3 часа ночи', 'оформить', 'без добавок', 'доставка', 'ул. Тестовая 1, по городу', 'карта'); assert.match(b.t, /Время: завтра к 11:00/);
  const c = talk('азиатское на двоих к 3 часам ночи, до 8000', 'оформить', 'без добавок', 'доставка', 'ул. Тестовая 1, по городу', 'карта'); assert.match(c.t, /Время: завтра к 11:00/);
});
test('кофе и десерт: ни одно пожелание не теряется', () => {
  assert.match(talk('хочу кофе и десерт').t, /Капучино[\s\S]*(?:Торт|Чизкейк|рулет)[\s\S]*Итого/); assert.match(talk('плов и что-нибудь сладкое').t, /Плов чайханский[\s\S]*Медовик/);
});
test('суммы словами на русском и казахском', () => {
  assert.match(talk('бес жүз теңгеге үш адамға тамақ').t, /500 ₸ сомасына 3 адамды/); assert.match(talk('екі адамға он бес мың теңгеге қазақша').t, /бюджет 15 000 ₸/); assert.match(talk('нас трое, двадцать пять тысяч, узбекская кухня').t, /бюджет 25 000 ₸/); assert.match(talk('жүз теңгеге тамақ бер').t, /100 ₸ сомасына/);
  assert.match(talk('10 мин ишинде акелиңіз плов').t, /үлгермейміз[\s\S]*Плов чайханский/); assert.match(talk('отыз минутта жеткизиниз донер').t, /үлгермейміз/);
});
test('аллергия: предупреждаем каждый раз и отвечаем про сам заказ', () => {
  assert.match(talk('у меня аллергия на глютен, хочу лагман').t, /Гарантировать безопасность не могу/); assert.match(talk('аллергия на орехи, есть чизкейк?').t, /Гарантировать безопасность не могу/);
  const { t } = talk('аллергия на арахис, хочу рамен', 'есть там арахис?'); assert.match(t, /рамен[\s\S]*в описании не указано/i); assert.doesNotMatch(t, /курица с арахисом/);
});
test('дети, закрытый ресторан и один вопрос вместо двух', () => {
  assert.match(talk('детское меню для двоих детей').t, /Afsona Family/); assert.match(talk('ребёнку 5 лет, до 3000').t, /Afsona Family[\s\S]*Вариант на одного/); assert.match(talk('еттен баска не бар').t, /ет пен балықсыз/);
  assert.equal((talk('хочу что-нибудь азиатское').t.match(/\?/g) || []).length, 1); assert.doesNotMatch(talk('нас 5 человек, хотим бешбармак').t, /осетрин/);
});
