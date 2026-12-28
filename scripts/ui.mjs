// Собирает оформление: npm run ui. Готовые файлы лежат в public/assets, поэтому для запуска сборка не нужна.
import { readFileSync, writeFileSync, copyFileSync, readdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
const ICONS = ['users', 'utensils', 'flame', 'check', 'plus', 'minus', 'arrow-up', 'x', 'shopping-bag', 'store', 'clock', 'map-pin', 'wallet', 'bike', 'rotate-ccw', 'messages-square', 'receipt-text', 'chart-column', 'search', 'headset', 'log-out', 'chevron-right', 'arrow-left', 'arrow-right', 'chevron-left', 'trash-2', 'layout-grid', 'send', 'smartphone', 'copy', 'mic', 'sun', 'moon', 'monitor', 'settings-2', 'zoom-in'];
const sym = ICONS.map((n) => { const t = readFileSync(`node_modules/lucide-static/icons/${n}.svg`, 'utf8'); return `<symbol id="${n}" viewBox="0 0 24 24">${t.slice(t.indexOf('>', t.indexOf('<svg')) + 1, t.lastIndexOf('</svg>')).replace(/\s+/g, ' ').trim()}</symbol>`; });
writeFileSync('public/assets/icons.svg', `<svg xmlns="http://www.w3.org/2000/svg">${sym.join('')}</svg>`);
for (const s of ['cyrillic', 'cyrillic-ext', 'latin', 'latin-ext']) copyFileSync(`node_modules/@fontsource-variable/geologica/files/geologica-${s}-wght-normal.woff2`, `public/assets/geologica-${s}.woff2`);
execSync('npx esbuild ui/vendor.js --bundle --minify --format=iife --target=es2022 --outfile=public/assets/vendor.js --log-level=warning', { stdio: 'inherit' });
const lic = (n) => readFileSync(`node_modules/${n}/${readdirSync(`node_modules/${n}`).find((f) => /^licen[cs]e/i.test(f)) || 'package.json'}`, 'utf8').trim();
writeFileSync('public/assets/licenses.txt', `Tailwind CSS\n${lic('tailwindcss')}\n\n---\nLucide\n${lic('lucide-static')}\n\n---\nGeologica\n${lic('@fontsource-variable/geologica')}\n\n---\nMotion\n${lic('motion')}\n\n---\nEmbla Carousel\n${lic('embla-carousel')}\n\n---\nLenis\n${lic('lenis')}\n\n---\nFuse.js\n${lic('fuse.js')}\n\n---\nPhotoSwipe\n${lic('photoswipe')}\n`);
execSync('npx tailwindcss -i ui/app.css -o public/assets/app.css --minify', { stdio: 'inherit' });
