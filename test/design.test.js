// Оформление: фото привязаны к настоящим блюдам, все файлы страниц на месте
import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, readFileSync } from 'node:fs';
import { BY_ID } from '../src/menu.js'; import { cardsView } from '../src/cards.js';
const has = (p) => existsSync(new URL('../public' + p, import.meta.url)), read = (p) => readFileSync(new URL('../public/' + p, import.meta.url), 'utf8');
const photos = JSON.parse(readFileSync(new URL('../data/photos.json', import.meta.url), 'utf8'));

test('фото есть только у позиций базы, блюдо без фото честно остаётся без него', () => {
  const ids = Object.keys(photos); assert.ok(ids.length > 700); for (const id of ids) { assert.ok(BY_ID[id], id); assert.match(photos[id], /^til[a-z0-9-]+\/[^?#]+\.(?:jpe?g|png|webp)$/i); }
  const none = Object.keys(BY_ID).find((id) => !photos[id]); assert.equal(cardsView({ ids: [none] }, 'ru').items[0].photo, '');
});
test('фото в интерфейсе взяты из той же таблицы, файлы страниц существуют', () => {
  const js = read('assets/chat.js'), known = new Set(Object.values(photos)), used = [...js.matchAll(/"(til[a-z0-9-]+\/[^"]+)"/g)].map((m) => m[1]); assert.ok(used.length >= 20); for (const u of used) assert.ok(known.has(u), u);
  for (const p of ['index.html', 'admin.html']) for (const [, u] of read(p).matchAll(/(?:href|src)="(\/assets\/[^"#]+)/g)) assert.ok(has(u), u);
  for (const i of JSON.parse(read('assets/app.webmanifest')).icons) assert.ok(has(i.src), i.src);
  const icons = read('assets/icons.svg'); for (const f of ['chat.js', 'admin.js']) for (const [, n] of read('assets/' + f).matchAll(/icon\('([a-z0-9-]+)'/g)) assert.ok(icons.includes(`id="${n}"`), n);
});
test('скрипты страниц без синтаксических ошибок', async () => { const { Script } = await import('node:vm'); for (const f of ['chat', 'admin', 'theme', 'vendor']) assert.doesNotThrow(() => new Script(read(`assets/${f}.js`)), f); });
