// Собирает docs/MK_Family_AI_guide.pdf, 10 слайдов. Ссылки: DEMO_URL=... REPO_URL=... node scripts/pdf.mjs
import { readFileSync, writeFileSync, rmSync } from 'node:fs'; import { execFileSync } from 'node:child_process'; import { resolve } from 'node:path'; import { pathToFileURL } from 'node:url';
const chrome = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const links = [['Живое демо', process.env.DEMO_URL], ['Репозиторий', process.env.REPO_URL]].filter((x) => x[1]).map(([n, u]) => `${n}: <a href="${u}">${u}</a>`).join('<br>');
const tmp = resolve('docs/.build.html'); writeFileSync(tmp, readFileSync('docs/solution.html', 'utf8').replace('<!--LINKS-->', links ? `<p>${links}</p>` : ''));
execFileSync(chrome, ['--headless=new', '--no-pdf-header-footer', `--print-to-pdf=${resolve('docs/MK_Family_AI_guide.pdf')}`, pathToFileURL(tmp).href], { stdio: 'ignore' }); rmSync(tmp); console.log('готово');
