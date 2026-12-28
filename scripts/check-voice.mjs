// Проверка голосовых: node scripts/check-voice.mjs https://адрес папка-с-wav
import { readdirSync, readFileSync } from 'node:fs';
const [B, dir] = process.argv.slice(2);
for (const f of readdirSync(dir).filter((x) => x.endsWith('.wav'))) {
  const t = Date.now(), r = await fetch(`${B}/api/voice?id=voice-${crypto.randomUUID()}`, { method: 'POST', headers: { 'content-type': 'audio/wav' }, body: readFileSync(`${dir}/${f}`) }), j = await r.json();
  console.log(`${f} ${r.status} ${Date.now() - t} мс\n  услышал: ${j.heard || j.error}\n  ответил: ${(j.text || '').replace(/\s+/g, ' ').slice(0, 170)}`); await new Promise((r) => setTimeout(r, 2500));
}
