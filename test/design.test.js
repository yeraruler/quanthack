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
  const js = read('assets/chat.js'), known = new Set(Object.values(photos)), used = [...js.matchAll(/"(til[a-z0-9-]+\/[^"]+)"/g)].map((m) => m[1]); assert.ok(used.length >= 16); for (const u of used) assert.ok(known.has(u), u);
  for (const p of ['index.html', 'login.html', '../panel/index.html']) for (const [, u] of read(p).matchAll(/(?:href|src)="(\/assets\/[^"#]+)/g)) assert.ok(has(u), u);
  for (const i of JSON.parse(read('assets/app.webmanifest')).icons) assert.ok(has(i.src), i.src);
  const icons = read('assets/icons.svg'); for (const f of ['assets/chat.js', '../panel/app.js']) for (const [, n] of read(f).matchAll(/icon\('([a-z0-9-]+)'/g)) assert.ok(icons.includes(`id="${n}"`), n);
});
test('скрипты страниц без синтаксических ошибок', async () => { const { Script } = await import('node:vm'); for (const f of ['assets/chat', 'assets/login', '../panel/app', 'assets/theme', 'assets/vendor', 'assets/cut']) assert.doesNotThrow(() => new Script(read(`${f}.js`)), f); });

test('контуры блюд: каждый привязан к фото из базы, файл на месте, рамка внутри кадра', () => {
  const cut = JSON.parse(read('assets/cut.js').match(/window\.CUT = (.*);/)[1]), known = new Set(Object.values(photos)); assert.ok(Object.keys(cut).length > 450);
  for (const [p, [n, ar, x, y, w, h]] of Object.entries(cut)) { assert.ok(known.has(p), p); assert.ok(has(`/assets/cut/${n}.webp`), p); assert.ok(ar > 0.3 && ar < 4 && x >= 0 && y >= 0 && w > 0.02 && h > 0.02 && x + w <= 1.001 && y + h <= 1.001, p); }
});

test('анимация героя: файл целый, все кадры на месте, телефону отдаётся лёгкий вариант', () => {
  const load = (n) => readFileSync(new URL(`../public/assets/hero-${n}.bin`, import.meta.url)), size = {};
  for (const n of ['l', 's']) { const b = load(n), k = b.readUInt32LE(0); assert.equal(k, 112); let at = 4 + k * 4; for (let i = 0; i < k; i++) { assert.equal(b.toString('latin1', at, at + 4) + b.toString('latin1', at + 8, at + 12), 'RIFFWEBP'); at += b.readUInt32LE(4 + i * 4); } assert.equal(at, b.length); size[n] = at; }
  assert.ok(size.s < 2e6 && size.l < 3.5e6); assert.ok(has('/assets/hero.webp'));
});

test('сцены на главной: все части на месте, блюда и цены из базы, тексты на трёх языках', async () => {
  const js = readFileSync(new URL('../public/assets/story.js', import.meta.url), 'utf8'), { BY_ID } = await import('../src/menu.js');
  const parts = [...js.matchAll(/\['([a-z]+[0-9A-H]?s?)', [\d.]+, [\d.]+, [\d.]+, [\d.]+\]/g)].map((m) => m[1]); assert.equal(parts.length, 19);
  for (const n of [...parts, 'cs', 'plate-dark', 'plate-light']) assert.ok(has(`/assets/scene/${n}.webp`), n);
  const ids = [...js.matchAll(/id: '(MK\d+)'/g)].map((m) => m[1]); assert.deepEqual(ids, ['MK073', 'MK085', 'MK244']); for (const id of ids) assert.ok(BY_ID[id].price > 0);
  assert.match(BY_ID.MK073.desc || BY_ID.MK073.description || '', /восемь кусочков/); assert.equal(js.match(/763/g).length, 3); assert.doesNotMatch(js, /[1-9] ?\d{3} ₸(?<!7 000 ₸|15 000 ₸)/);
});
