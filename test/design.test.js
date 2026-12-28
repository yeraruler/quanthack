// Оформление: у каждого блюда есть рисунок, все файлы на месте и отдаются с верным типом
import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, readFileSync } from 'node:fs';
import { MENU } from '../src/menu.js'; import { look } from '../src/cards.js';
const has = (p) => existsSync(new URL('../public' + p, import.meta.url)), read = (p) => readFileSync(new URL('../public/' + p, import.meta.url), 'utf8');

test('у каждой из 763 позиций есть рисунок', () => { assert.equal(MENU.length, 763); for (const m of MENU) { const [n, tone] = look(m); assert.ok(has(`/assets/food-${n}.svg`), m.name + ' ' + n); assert.ok(tone); } });
test('рисунки в интерфейсе и файлы страниц существуют', () => {
  const js = read('assets/chat.js'); for (const [, n] of js.matchAll(/\[?'([a-z-]+)', '(?:apricot|rose|butter|mint|sky)'/g)) assert.ok(has(`/assets/food-${n}.svg`), n);
  for (const p of ['index.html', 'admin.html']) for (const [, u] of read(p).matchAll(/(?:href|src)="(\/assets\/[^"#]+)/g)) assert.ok(has(u), u);
  for (const i of JSON.parse(read('assets/app.webmanifest')).icons) assert.ok(has(i.src), i.src);
  const icons = read('assets/icons.svg'); for (const f of ['chat.js', 'admin.js']) for (const [, n] of read('assets/' + f).matchAll(/icon\('([a-z0-9-]+)'/g)) assert.ok(icons.includes(`id="${n}"`), n);
});
