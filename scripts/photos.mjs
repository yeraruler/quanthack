// Привязывает фото блюд с открытого меню aktobefood.kz к позициям базы: node scripts/photos.mjs <папка со страницами>
// Сами фото не копируем: в data/photos.json лежат только адреса на сервере сайта. Берём фото, если совпали ресторан, название и цена.
import { readFileSync, writeFileSync } from 'node:fs';
import { RESTAURANTS, MENU } from '../src/menu.js';
const dir = process.argv[2], out = {}, key = (t) => t.replace(/&quot;|&laquo;|&raquo;|[«»"“”]/g, '').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/<[^>]*>/g, ' ').toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-яәғқңөұүһі0-9]+/gi, ' ').trim();
let miss = [];
for (const r of RESTAURANTS) {
  const html = readFileSync(`${dir}/${r.source_url.split('/').pop()}.html`, 'utf8'), shop = [];
  for (const b of html.split(/(?=<div class="[^"]*js-product[ "])/).slice(1)) {
    const name = b.match(/js-product-name[^>]*>([\s\S]*?)<\/div>/)?.[1], price = b.match(/js-product-price[^>]*>([\s\S]*?)</)?.[1], img = b.match(/js-product-img"[^>]*data-original="([^"]+)"/)?.[1] || b.match(/data-original="(https:\/\/static\.tildacdn\.[a-z]+\/[^"]+)"/)?.[1];
    if (name && img) shop.push({ k: key(name), price: Number(String(price).replace(/\D/g, '')), img });
  }
  for (const m of MENU.filter((x) => x.restaurant === r.name)) { const hit = shop.find((s) => s.k === key(m.name) && s.price === m.price); if (hit) out[m.id] = hit.img.replace(/^https:\/\/static\.tildacdn\.[a-z]+\//, ''); else miss.push(`${r.name}: ${m.name} ${m.price} ${shop.filter((s) => s.k === key(m.name)).map((s) => s.price)}`); }
  console.log(r.name, 'на сайте', shop.length, 'в базе', MENU.filter((x) => x.restaurant === r.name).length);
}
writeFileSync('data/photos.json', JSON.stringify(out, null, 1)); console.log('с фото', Object.keys(out).length, 'из', MENU.length, 'разных', new Set(Object.values(out)).size); console.log(miss.slice(0, 40).join('\n'));
const n = {}; for (const u of Object.values(out)) n[u] = (n[u] || 0) + 1; console.log(Object.entries(n).filter((x) => x[1] > 3));
