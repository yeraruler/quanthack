// Две парные симуляции. Считаем суммы независимо от расчёта диалога.
import assert from 'node:assert/strict';
import { newSession, handle } from '../src/dialog.js';
import { BY_ID } from '../src/menu.js';
import { Store } from '../src/store.js';
import { at } from '../test/helpers.js';

const wishes = ['что-нибудь азиатское', 'казахскую кухню', 'узбекскую кухню', 'турецкий фастфуд', 'бургеры', 'завтрак', 'роллы', 'плов', 'что-нибудь мясное', 'пасту'];
const now = at('14:00');
const food = cart => cart.reduce((sum, i) => sum + BY_ID[i.id].price * i.qty, 0);
for (const consent of [false, true]) {
  const r = { consent, attempts: 0, offered: 0, accepted: 0, declined: 0, within: 0, over: 0,
    alternative: 0, clarification: 0, handoff: 0, foodOnly: 0, minTotal: 0, extraFood: 0 };
  for (const wish of wishes) for (const people of [1, 2, 3, 4, 6]) for (const per of [3000, 4000, 6000]) {
    const limit = people * per, s = newSession('synthetic'), store = new Store();
    const send = text => handle(s, text, { now, store });
    r.attempts++;
    send(`Хочу ${wish}, нас ${people}, строго до ${limit} ₸ включая доставку, не острое`);
    assert.equal(s.prefs.limit, limit, wish);
    const before = food(s.cart);
    send('доставка по городу, ул. Тестовая 5, к 19:00, картой');
    if (s.pending?.k === 'upsell') {
      r.offered++;
      send(consent ? 'да, добавить' : 'нет');
      if (consent) r.accepted += store.data.stats.upsellTaken;
      else { r.declined++; assert.equal(food(s.cart), before); }
    }
    if (s.pending?.k === 'confirm') send('да, оформить');
    const [o] = store.data.orders;
    if (!o) {
      if (s.step === 'offer') r.alternative++; else r.clarification++;
      send('позвать оператора');
      if (store.data.requests.some(x => x.type === 'оператор')) r.handoff++;
      continue;
    }
    assert.equal(o.type, 'delivery');
    assert.equal(o.zone, 'city');
    assert.equal(o.limit, limit);
    const amounts = o.groups.map(g => food(g.items));
    const sum = amounts.reduce((a, b) => a + b, 0);
    const min = sum + amounts.filter(n => n < 7000).length * 600;
    assert.equal(o.minimum, min);
    assert.equal(o.total, sum);
    if (min > limit) r.over++; else r.within++;
    r.foodOnly += sum; r.minTotal += min;
    if (store.data.stats.upsellTaken) r.extraFood += sum - before;
  }
  console.log(r);
  assert.equal(r.over, 0);
  assert.ok(r.within > 0);
  assert.equal(r.within + r.alternative + r.clarification, r.attempts);
}
