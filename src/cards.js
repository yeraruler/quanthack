// Карточки блюд для окна выбора: в веб-чате это карточки с фото, в WhatsApp список. Данные только из базы.
import { readFileSync } from 'node:fs';
import { BY_ID, title } from './menu.js';
import { nameEn, aboutEn } from './en.js';

const PHOTOS = JSON.parse(readFileSync(new URL('../data/photos.json', import.meta.url), 'utf8')); // адреса фото с открытого меню aktobefood.kz
export const hasPhoto = (id) => Boolean(PHOTOS[id]);
const portionEn = (t) => t.replace(/гр/g, 'g').replace(/мл/g, 'ml').replace(/литр/g, 'l').replace(/маленькая/g, 'small').replace(/большая/g, 'large').replace(/коробка/g, 'box').replace(/шт/g, 'pcs');
const cut = (t, n) => (t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t);

export function cardsView(cards, lang) {
  const en = lang === 'en';
  if (!cards?.ids?.length) return undefined;
  return { lang, title: cards.title, mode: cards.mode, items: cards.ids.map((id) => {
    const m = BY_ID[id], full = (en ? aboutEn(m) : m.composition || m.description || '').replace(/\s+/g, ' ').trim();
    return { id, name: en ? nameEn(m) : title(m), orig: en && nameEn(m).toLowerCase() !== title(m).toLowerCase() ? title(m) : '', restaurant: m.restaurant, price: m.price, portion: en ? portionEn(m.portion || '') : m.portion || '', about: m.conflict ? (en ? 'The operator will check the ingredients' : 'Состав уточнит оператор') : cut(full, 600), spicy: m.spicy, photo: PHOTOS[id] || '' };
  }) };
}
