// Карточки блюд для окна выбора: в веб-чате это плитки, в WhatsApp список. Данные только из базы.
import { BY_ID, title } from './menu.js';
import { nameEn, aboutEn } from './en.js';

// Рисунок показывает вид блюда, это не фото. Файлы: public/assets/food-*.svg (Fluent Emoji)
const ICONS = [
  ['pizza', /пицц/, 'rose'], ['flatbread', /пиде|лахмаджун/, 'rose'], ['hamburger', /бургер/, 'apricot'], ['burrito', /дурум|шаурм/, 'apricot'], ['stuffed-flatbread', /донер/, 'apricot'], ['sandwich', /сэндвич|сендвич|тост|хот.?дог/, 'apricot'],
  ['shortcake', /торт|чизкейк|медовик|наполеон|тирамису|десерт|пахлав|пирожн/, 'rose'], ['croissant', /круассан|булоч|слойк|эклер/, 'butter'],
  ['sushi', /ролл|суши|филадельф|калифорн/, 'sky'], ['fried-shrimp', /кревет|темпур/, 'sky'], ['fish', /лосос|семг|рыб|судак|сазан/, 'sky'], ['green-salad', /салат|цезарь|боул/, 'mint'],
  ['steaming-bowl', /рамен|лагман|кеспе|вок|лапша|удон/, 'butter'], ['pot-of-food', /суп|борщ|шурпа|сорпа|том ям|солянк/, 'butter'], ['cooked-rice', /плов|рис/, 'butter'], ['dumpling', /манты|пельмен|хинкал|гедза|гёдза|димсам/, 'butter'], ['french-fries', /фри|картоф/, 'butter'],
  ['poultry-leg', /кури|цыпл|крыл|наггетс|стрипс|чикен/, 'apricot'], ['cut-of-meat', /шашлык|кебаб|стейк|мяс|говя|баран|ягн|куырдак|бешбармак|люля|казы/, 'rose'],
];
const KINDS = { drink: ['cup-with-straw', 'sky'], dessert: ['shortcake', 'rose'], pastry: ['croissant', 'butter'], salad: ['green-salad', 'mint'], soup: ['pot-of-food', 'butter'], breakfast: ['cooking', 'butter'], bread: ['bread', 'butter'], kids: ['french-fries', 'mint'], combo: ['fork-and-knife-with-plate', 'apricot'], company: ['fork-and-knife-with-plate', 'mint'] };
export function look(m) {
  if (m.kind === 'drink') return /чай/.test(m.nameN) && !/айс|холодн|\bice\b/.test(m.nameN) ? ['teapot', 'butter'] : /коф|латте|капуч|раф|эспрес|американо|флэт|какао/.test(m.nameN) && !/айс|холодн|\bice\b/.test(m.nameN) ? ['hot-beverage', 'butter'] : KINDS.drink;
  if (/ролл|суши/i.test(m.category)) return ['sushi', 'sky'];
  const i = ICONS.find(([, r]) => r.test(m.nameN)), k = KINDS[m.kind];
  if (k && !(i && ['soup', 'breakfast', 'kids', 'dessert', 'pastry'].includes(m.kind))) return k;
  return i ? [i[0], i[2]] : k || ['fork-and-knife-with-plate', 'mint'];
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
