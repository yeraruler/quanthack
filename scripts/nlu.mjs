// Быстрый просмотр разбора: node scripts/nlu.mjs "фраза"
import { parse } from '../src/nlu.js';
for (const t of process.argv.slice(2)) {
  const p = parse(t);
  const o = {};
  for (const [k, v] of Object.entries(p)) if (v && !['raw', 'n', 'info', 'left', 'kz', 'ru', 'dishes'].includes(k) && !(Array.isArray(v) && !v.length)) o[k] = v;
  const inf = Object.keys(p.info).filter((k) => p.info[k]); if (inf.length) o.info = inf.join();
  o.dishes = p.dishes.map((d) => `${d.qty ?? ''}×${d.fam}@${d.rest ?? ''}${d.inRest ? '' : ' NOTIN'}${d.missing.length ? ' miss:' + d.missing : ''} [${d.items.length}] ${d.items.slice(0, 3).map((m) => m.name)}`);
  console.log('»', t, `(kz ${p.kz} ru ${p.ru})\n  `, JSON.stringify(o));
}
