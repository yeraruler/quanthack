// Диалог из консоли: node scripts/talk.mjs 14:00 "фраза 1" "фраза 2"
import { newSession, handle } from '../src/dialog.js';
import { nowMin, dayOf } from '../src/hours.js';
import { Store } from '../src/store.js';
const [tm, ...msgs] = process.argv.slice(2);
const [h, m] = tm.split(':').map(Number);
const now = dayOf(nowMin()) * 1440 + h * 60 + m;
const store = new Store(); let s = newSession('t');
for (const x of msgs) { if (x === '--') { s = newSession('t'); console.log('\n================'); continue; } const r = handle(s, x, { now, store }); console.log(`\n👤 ${x}\n🤖 ${r.text}\n   [${r.buttons.join(' | ')}]`); }
