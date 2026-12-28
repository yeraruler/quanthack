// Карточки блюд для окна выбора: в веб-чате это плитки, в WhatsApp список. Данные только из базы.
import { BY_ID, title } from './menu.js';
import { nameEn, aboutEn } from './en.js';

const ICONS = [
  ['pizza', /пицц|пиде|лахмаджун/, 'rose'], ['hamburger', /бургер/, 'apricot'], ['sandwich', /донер|дурум|сэндвич|сендвич|шаурм|тост|хот.?дог/, 'apricot'],
  ['cake-slice', /торт|чизкейк|медовик|наполеон|тирамису|десерт|пахлав|пирожн/, 'rose'], ['croissant', /круассан|булоч|слойк|эклер/, 'butter'],
  ['fish', /ролл|суши|филадельф|калифорн|лосос|семг|рыб|судак|сазан|кревет|темпур/, 'sky'], ['salad', /салат|цезарь|боул/, 'mint'],
  ['soup', /суп|рамен|лагман|борщ|шурпа|сорпа|кеспе|том ям|солянк|вок|лапша|удон/, 'butter'], ['drumstick', /кури|цыпл|крыл|наггетс|стрипс|чикен/, 'apricot'],
  ['beef', /шашлык|кебаб|стейк|мяс|говя|баран|ягн|куырдак|бешбармак|люля|манты|казы/, 'rose'],
];
const KINDS = { drink: ['cup-soda', 'sky'], dessert: ['cake-slice', 'rose'], pastry: ['croissant', 'butter'], salad: ['salad', 'mint'], soup: ['soup', 'butter'], breakfast: ['egg-fried', 'butter'], bread: ['wheat', 'butter'], kids: ['baby', 'mint'], combo: ['package', 'apricot'], company: ['users', 'mint'] };
function look(m) {
  const hot = m.kind === 'drink' && /коф|латте|капуч|раф|эспрес|американо|флэт|чай|какао/.test(m.nameN);
  if (hot) return ['coffee', 'butter'];
  if (/ролл|суши/i.test(m.category)) return ['fish', 'sky'];
  if (KINDS[m.kind]) return KINDS[m.kind];
  const i = ICONS.find(([, r]) => r.test(m.nameN)); return i ? [i[0], i[2]] : ['utensils', 'mint'];
}
const portionEn = (t) => t.replace(/гр/g, 'g').replace(/мл/g, 'ml').replace(/литр/g, 'l').replace(/маленькая/g, 'small').replace(/большая/g, 'large').replace(/коробка/g, 'box').replace(/шт/g, 'pcs');
const cut = (t, n) => (t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t);

export function cardsView(cards, lang) {
  const en = lang === 'en';
  if (!cards?.ids?.length) return undefined;
  return { lang, title: cards.title, mode: cards.mode, items: cards.ids.map((id) => {
    const m = BY_ID[id], [icon, tone] = look(m);
    return { id, name: en ? nameEn(m) : title(m), orig: en && nameEn(m).toLowerCase() !== title(m).toLowerCase() ? title(m) : '', restaurant: m.restaurant, price: m.price, portion: en ? portionEn(m.portion || '') : m.portion || '', about: m.conflict ? (en ? 'The operator will check the ingredients' : 'Состав уточнит оператор') : cut((en ? aboutEn(m) : m.composition || m.description || '').replace(/\s+/g, ' ').trim(), 110), spicy: m.spicy, icon, tone };
  }) };
}
