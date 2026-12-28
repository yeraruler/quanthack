// Разово переводит меню на английский: node --env-file=.env scripts/translate-en.mjs
// data/names_en.json: названия, data/about_en.json: описания и составы. Цены модель не видит, во время диалога перевод не нужен.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const menu = JSON.parse(readFileSync('data/MK_Family_menu_database.json', 'utf8')).menu;
const NAMES = 'Translate restaurant menu item names from Russian to short natural English menu names. Transliterate national dishes (beshbarmak, plov, lagman, manty, kuyrdak, samsa, pide, durum, doner). Do not add ingredients, sizes or adjectives that are not in the name. Keep numbers. Sentence case.';
const ABOUT = 'Translate restaurant dish descriptions from Russian to plain English. Translate every ingredient, never add, drop or generalise one. Keep numbers, commas and order. Transliterate national dishes (beshbarmak, plov, lagman, manty, kuyrdak, samsa, pide, durum, doner). No marketing additions.';
const models = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'];
async function run(file, texts, prompt, size) {
  const have = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}, parts = [];
  const todo = [...new Set(texts)].filter((n) => n && !have[n]); for (let i = 0; i < todo.length; i += size) parts.push(todo.slice(i, i + size));
  const one = async (names, k) => {
    for (let a = 0; a < 5; a++) try {
      const r = await fetch('https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', { method: 'POST', signal: AbortSignal.timeout(60000), headers: { authorization: `Bearer ${process.env.GEMINI_API_KEY}`, 'content-type': 'application/json' }, body: JSON.stringify({ model: models[(k + a) % 2], response_format: { type: 'json_object' }, messages: [{ role: 'system', content: prompt + ' No Cyrillic letters. Return JSON {"items":["...", ...]} in the same order and of the same length.' }, { role: 'user', content: JSON.stringify(names) }] }) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const l = JSON.parse((await r.json()).choices[0].message.content).items; if (l.length !== names.length || l.some((x) => typeof x !== 'string' || !x || /[а-яё]/i.test(x))) throw new Error('формат');
      names.forEach((n, i) => { have[n] = l[i].trim(); }); return;
    } catch (e) { console.log(k, e.message); await new Promise((r) => setTimeout(r, 4000 * (a + 1))); }
  };
  await Promise.all([0, 1, 2, 3].map(async (w) => { for (let i = w; i < parts.length; i += 4) await one(parts[i], i); }));
  writeFileSync(file, JSON.stringify(have, null, 1)); console.log(file, 'переведено', Object.keys(have).length, 'осталось', todo.filter((n) => !have[n]).length);
}
await run('data/names_en.json', menu.map((m) => m.name.trim()), NAMES, 60);
await run('data/about_en.json', menu.map((m) => (m.composition || m.description || '').replace(/\s+/g, ' ').trim()), ABOUT, 30);
