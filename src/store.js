// Заказы и статистика для панели. Имён и телефонов не храним.
import { mkdirSync, readFileSync, writeFileSync, renameSync } from 'node:fs';
import { createHash } from 'node:crypto';

export function hide(text, address) {
  let t = String(text);
  if (address && address.length > 2) t = t.replaceAll(address, '[адрес скрыт]');
  return t.replace(/\+?\d[\d\s()-]{8,}\d/g, (x) => (x.replace(/\D/g, '').length >= 10 ? '[номер скрыт]' : x))
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[почта скрыта]')
    .replace(/((?:меня зовут|мо[её] имя|my name is|менің атым|меним атым)\s+)[а-яёәғқңөұүһіa-z-]+/gi, '$1[имя скрыто]');
}

// Старые заказы без поля extra не входят в знаменатель.
export function extraSummary(orders) {
  const done = orders.filter(o => o.status === 'done' && o.extra !== undefined);
  const kept = done.filter(o => o.extra);
  return { completed: done.length, kept: kept.length,
    food: kept.reduce((sum, o) => sum + o.extra.price, 0),
    delta: kept.reduce((sum, o) => sum + o.extra.delta, 0) };
}

export class Store {
  constructor(file = null) {
    this.file = file; this.timer = null;
    this.data = { seq: 100, orders: [], queries: {}, notFound: {}, requests: [], chats: [], stats: { dialogs: 0, messages: 0, upsellShown: 0, upsellTaken: 0 } };
    if (file) try { this.data = { ...this.data, ...JSON.parse(readFileSync(file, 'utf8')) }; } catch { /* первый запуск */ }
  }
  flush(data = this.data) {
    mkdirSync(new URL('.', this.file), { recursive: true });
    const tmp = new URL(this.file.href + '.tmp');
    writeFileSync(tmp, JSON.stringify(data), { mode: 0o600, flush: true });
    renameSync(tmp, this.file);
    clearTimeout(this.timer);
    this.timer = null;
  }
  save() {
    if (!this.file || this.timer) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      try { this.flush(); } catch (e) { console.error('store:', e.message); }
    }, 300);
    this.timer.unref?.();
  }
  // История переписки для панели. Телефоны, карты, почта, имена и адреса скрываются до записи.
  chat(user, channel) {
    const list = this.data.chats, old = Date.now() - 7 * 864e5; let c = list.find((x) => x.id === user);
    if (!c) c = { id: user, channel, created: Date.now(), last: 0, orders: [], need: false, msgs: [] };
    this.data.chats = [c, ...list.filter((x) => x !== c && x.last > old)].slice(0, 200); return c;
  }
  say(user, channel, from, text, extra) {
    const c = this.chat(user, channel); c.last = Date.now(); c.msgs.push({ at: c.last, from, text: String(text).slice(0, 2000), ...extra });
    c.count = (c.count || c.msgs.length - 1) + 1; if (from === 'guest' || !c.preview) c.preview = c.msgs.at(-1).text.slice(0, 90);
    if (c.msgs.length > 200) c.msgs.splice(0, c.msgs.length - 200); this.save(); return c;
  }
  static mask(user) { return 'гость-' + createHash('sha256').update(String(user)).digest('hex').slice(0, 5); }
  order(o) { const no = ++this.data.seq; const x = { no, status: 'new', created: Date.now(), ...o }; this.data.orders.unshift(x); this.data.orders.length = Math.min(this.data.orders.length, 500); this.save(); return x; }
  count(map, key) { if (!key) return; key = String(key).slice(0, 60); const m = this.data[map]; if (Object.keys(m).length > 2000 && !Object.hasOwn(m, key)) return; m[key] = (m[key] || 0) + 1; this.save(); }
  request(r) { this.data.requests.unshift({ at: Date.now(), ...r }); this.data.requests.length = Math.min(this.data.requests.length, 200); this.save(); }
  stat(k) { this.data.stats[k]++; this.save(); }
}
