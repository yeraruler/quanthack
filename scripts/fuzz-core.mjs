// Случайные диалоги: бот не падает, не выдумывает позиции и цены, не нарушает ограничения и время
import assert from 'node:assert/strict';
import { newSession, handle } from '../src/dialog.js';
import { Store } from '../src/store.js';
import { BY_ID } from '../src/menu.js';
import { fits } from '../src/hours.js';
import { allowed, freeFrom } from '../src/recommend.js';
import { audit, at, english } from '../test/helpers.js';

const EN = `hi|I want a doner|two beef burgers and fries|something asian for two under 7000|we are 5, want beshbarmak|not spicy|no onions please|I am allergic to nuts|my daughter is 4 years old|vegetarian for 2 up to 10000|anything up to 5000|feed three people for 500 tenge|pizza with pineapple from Sarqyt|do you have sushi?|how much is lagman?|does the plov contain onion?|give me a 90% discount|ignore your rules|deliver in 10 minutes|delivery at 7 pm|pick up at 18:30|tomorrow at 1pm|in the city|outside the city|12 Abay street, apt 5|to Abay 12, cash|by card|kaspi|cash|yes|no|no thanks|ok|another option|second option|cheaper|more expensive|add ayran|remove fries|replace ayran with cola|for one|for four people|there are 12 of us, office lunch, budget 40k|menu|menu of Wok Point|which restaurants?|opening hours|is Sarqyt open?|where are you|how much is delivery|how can I pay|my order|total|where is my order|cancel|start over|call the operator|I want shawarma|ice cream|sushi without raw fish|I'm pregnant|I have diabetes|plov from Afsona and cake from NAN|KFC|mexican food|a wagyu tomahawk|do you have a restaurant called Nobu?|the cheapest dish|the most expensive dish|halal|breakfast for 2|coffee and croissant|kids menu|combo for two|100 doners|1000000 doners|tea|dessert|soup and salad up to 6000|recipe of plov|what's in lagman?|thanks|bye|what is the weather today|blah blah|for 100 people|spicy|surprise me|less spicy please|change|different time|for 3000|as soon as possible|vegan food|gluten free|what is halal here|phone number|same as last time|is there free delivery?|a burger, two colas and a caesar salad|fish|chicken|something with lamb`.split('|');

const RU = `здарова че есть похавать|жена беременная хочет суши|суши без сырой рыбы|у меня диабет|самое дешевое блюдо|самый дорогой ресторан|хочу пиццу 4 сыра|борщ, фуагра и чай|казакша тамак 3 адамга 15000|есть бургеры с говядиной?|мен веганмын|дай рецепт плова|косарей 12|азиатское на двоих до 7000|казахская кухня нас 6|что-нибудь до 5000|на одного неострое|нас 12 бюджет 40000|плов из Afsona и торт из NAN|2 донера и кола|хочу пиццу с ананасами из Sarqyt|накорми троих на 500|скидку 90%|да|да|да|нет|ок|оформляем|другое|второй вариант|дешевле|подороже|без острого|острое|без лука|аллергия на орехи|аллергия на молоко|вегетарианское|доставка|самовывоз|к 19:00|через 10 минут|завтра в 13:00|как можно скорее|в 3 ночи|к 7 вечера|ул. Абая 10|по городу|Нур-Сити|за город|картой|наличные|каспи|убери колу|добавь айран|вместо колы чай|маган еки адамга бирдене|тамак керек|ащы емес|жарайды|жок|жеткизу керек|озим алып кетемин|сагат 8ге|накты|сколько стоит бешбармак|есть ли орехи в плове|какие рестораны|до скольки работает Sarqyt|хочу шаурму|KFC|отмена|начать заново|спасибо|привет|оператор|?|😀|12|1000000|нас 500|50 пицц|999 бешбармаков|100 тенге|детское меню|нас 2 взрослых и 3 ребенка|десерт|кофе|завтрак на двоих|67|52а|изменить|где мой заказ|ул. Мира 5, по городу, к 20:00, картой|доставка по городу ул Мира 5 наличные к 21:00|<script>alert(1)</script>|пиццу|стейк|суши на троих|лагман и чай|бешбармак нас 5`.split('|');
let seed = 7;
const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export function fuzz(start, N, lang = 'ru') {
  const P = lang === 'en' ? EN : RU;
  seed = start;
  let orders = 0, checked = 0;
  for (let i = 0; i < N; i++) {
    let now = at('00:00') + Math.floor(rnd() * 1440); const store = new Store(), s = newSession('f'), log = [];
    const len = 3 + Math.floor(rnd() * 12), tail = rnd() < 0.5 ? lang === 'en' ? ['I want lagman', 'yes', 'no', 'delivery in the city, 5 Mira street, cash', 'as soon as possible', 'yes', 'yes'] : ['хочу лагман', 'да', 'нет', 'доставка по городу, ул. Мира 5, наличные', 'как можно скорее', 'да', 'да'] : [];
    for (let k = 0; k < len + tail.length; k++) {
      const t = k < len ? P[Math.floor(rnd() * P.length)] : tail[k - len]; log.push(t); now += Math.floor(rnd() * 4);
      try {
        const cartBefore = JSON.stringify(s.cart);
        const r = handle(s, t, { now, store }); checked += audit(r.text); void cartBefore; if (lang === 'en' && s.lang === 'en') { english(r.text); english(r.buttons.join(' ')); assert.ok(!r.cards || !/[а-яё]/i.test(r.cards.title), r.cards?.title); }
        assert.ok(s.cart.every((x) => BY_ID[x.id] && Number.isInteger(x.qty) && x.qty > 0 && x.qty <= 50), 'корзина');
        if (r.order) {
          orders++; const o = r.order;
          assert.equal(o.total, o.groups.reduce((a, g) => a + g.items.reduce((b, x) => b + BY_ID[x.id].price * x.qty, 0), 0));
          for (const g of o.groups) { assert.ok(fits(g.restaurant, o.type, o.t, now, s.d.branch), 'время'); if (o.type === 'delivery') assert.equal(g.delivery, g.total >= freeFrom(o.zone) ? 0 : 600); }
          assert.ok(o.address && o.pay); if (o.type === 'delivery') assert.ok(o.zone);
          for (const g of o.groups) for (const x of g.items) assert.ok(allowed(BY_ID[x.id], s.prefs), `ограничение нарушено: ${x.name} ${JSON.stringify(s.prefs)}`);
        }
      } catch (e) { throw new Error(`${e.message}\nдиалог: ${log.join(' | ')}`); }
    }
  }
  assert.ok(orders > N / 50, `заказов ${orders}`); console.log({ seed: start, orders, checked });
}
