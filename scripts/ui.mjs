// Собирает оформление: npm run ui. Готовые файлы лежат в public/assets, поэтому для запуска сборка не нужна.
import { readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
const ICONS = ['pizza', 'hamburger', 'sandwich', 'cake-slice', 'croissant', 'fish', 'salad', 'soup', 'drumstick', 'beef', 'cup-soda', 'egg-fried', 'wheat', 'baby', 'package', 'users', 'coffee', 'utensils', 'flame', 'check', 'plus', 'minus', 'arrow-up', 'x', 'shopping-bag', 'store', 'clock', 'map-pin', 'wallet', 'bike', 'rotate-ccw', 'messages-square', 'receipt-text', 'chart-column', 'search', 'headset', 'log-out', 'chevron-right', 'arrow-left', 'trash-2', 'layout-grid', 'send', 'smartphone', 'copy', 'mic'];
const sym = ICONS.map((n) => { const t = readFileSync(`node_modules/lucide-static/icons/${n}.svg`, 'utf8'); return `<symbol id="${n}" viewBox="0 0 24 24">${t.slice(t.indexOf('>', t.indexOf('<svg')) + 1, t.lastIndexOf('</svg>')).replace(/\s+/g, ' ').trim()}</symbol>`; });
writeFileSync('public/assets/icons.svg', `<svg xmlns="http://www.w3.org/2000/svg">${sym.join('')}</svg>`);
for (const s of ['cyrillic', 'cyrillic-ext', 'latin', 'latin-ext']) copyFileSync(`node_modules/@fontsource-variable/onest/files/onest-${s}-wght-normal.woff2`, `public/assets/onest-${s}.woff2`);
const lic = (n) => readFileSync(`node_modules/${n}/LICENSE`, 'utf8').trim();
writeFileSync('public/assets/licenses.txt', `Tailwind CSS\n${lic('tailwindcss')}\n\n---\nLucide\n${lic('lucide-static')}\n\n---\nOnest\n${lic('@fontsource-variable/onest')}\n`);
execSync('npx tailwindcss -i ui/app.css -o public/assets/app.css --minify', { stdio: 'inherit' });
