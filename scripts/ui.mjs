// Собирает оформление: npm run ui. Готовые файлы лежат в public/assets, поэтому для запуска сборка не нужна.
import { readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
const ICONS = ['users', 'flame', 'check', 'plus', 'minus', 'arrow-up', 'x', 'shopping-bag', 'store', 'clock', 'map-pin', 'wallet', 'bike', 'rotate-ccw', 'messages-square', 'receipt-text', 'chart-column', 'search', 'headset', 'log-out', 'chevron-right', 'arrow-left', 'trash-2', 'layout-grid', 'send', 'smartphone', 'copy', 'mic', 'sun', 'moon', 'monitor', 'settings-2', 'sparkles'];
const sym = ICONS.map((n) => { const t = readFileSync(`node_modules/lucide-static/icons/${n}.svg`, 'utf8'); return `<symbol id="${n}" viewBox="0 0 24 24">${t.slice(t.indexOf('>', t.indexOf('<svg')) + 1, t.lastIndexOf('</svg>')).replace(/\s+/g, ' ').trim()}</symbol>`; });
writeFileSync('public/assets/icons.svg', `<svg xmlns="http://www.w3.org/2000/svg">${sym.join('')}</svg>`);
for (const s of ['cyrillic', 'cyrillic-ext', 'latin', 'latin-ext']) copyFileSync(`node_modules/@fontsource-variable/geologica/files/geologica-${s}-wght-normal.woff2`, `public/assets/geologica-${s}.woff2`);
// Рисунки еды: берём из набора только нужные
const FOOD = ['pizza', 'flatbread', 'hamburger', 'burrito', 'stuffed-flatbread', 'sandwich', 'shortcake', 'croissant', 'sushi', 'fried-shrimp', 'fish', 'green-salad', 'steaming-bowl', 'pot-of-food', 'cooked-rice', 'dumpling', 'french-fries', 'poultry-leg', 'cut-of-meat', 'cup-with-straw', 'cooking', 'bread', 'fork-and-knife-with-plate', 'teapot', 'hot-beverage'];
const emoji = JSON.parse(readFileSync('node_modules/@iconify-json/fluent-emoji/icons.json', 'utf8'));
for (const n of FOOD) writeFileSync(`public/assets/food-${n}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">${emoji.icons[n].body}</svg>`);
copyFileSync('node_modules/canvas-confetti/dist/confetti.browser.js', 'public/assets/confetti.js');
const lic = (n) => readFileSync(`node_modules/${n}/LICENSE`, 'utf8').trim();
writeFileSync('public/assets/licenses.txt', `Tailwind CSS\n${lic('tailwindcss')}\n\n---\nLucide\n${lic('lucide-static')}\n\n---\nGeologica\n${lic('@fontsource-variable/geologica')}\n\n---\nFluent Emoji (Microsoft), MIT\nhttps://github.com/microsoft/fluentui-emoji/blob/main/LICENSE\n\n---\ncanvas-confetti\n${lic('canvas-confetti')}\n`);
execSync('npx tailwindcss -i ui/app.css -o public/assets/app.css --minify', { stdio: 'inherit' });
