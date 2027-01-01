// Где живут диалоги. На своём компьютере в памяти процесса и var/store.json. На Vercel запросы одного гостя
// попадают на разные серверы, поэтому там всё лежит в Redis (Upstash, обычные HTTP-запросы, без пакетов).
import { randomUUID } from 'node:crypto';
import { Store } from './store.js';

const E = process.env, URL_ = E.KV_REST_API_URL || E.UPSTASH_REDIS_REST_URL, TOKEN = E.KV_REST_API_TOKEN || E.UPSTASH_REDIS_REST_TOKEN;
export const redisOn = Boolean(URL_ && TOKEN);
export const durable = redisOn || !(E.VERCEL || E.RENDER); // false: данные пропадут при перезапуске
const DAY = 86400;

async function redis(cmds, path = 'pipeline') {
  const r = await fetch(`${URL_.replace(/\/$/, '')}/${path}`, { method: 'POST', signal: AbortSignal.timeout(8000), headers: { authorization: `Bearer ${TOKEN}`, 'content-type': 'application/json' }, body: JSON.stringify(cmds) });
  const j = await r.json().catch(() => null); const bad = !Array.isArray(j) ? j?.error || r.status : j.find((x) => x.error)?.error;
  if (bad) throw new Error('redis: ' + bad);
  return j.map((x) => x.result);
}
const parse = (x) => (x ? JSON.parse(x) : null);

// ---------- одна очередь на ключ: сообщения гостя идут строго по порядку ----------
const queue = new Map();
function lockLocal(key, run) {
  const p = (queue.get(key) || Promise.resolve()).then(run, run);
  queue.set(key, p); p.finally(() => { if (queue.get(key) === p) queue.delete(key); }).catch(() => {});
  return p;
}
async function lockRedis(key, run, ttl) {
  const k = 'lock:' + key, me = randomUUID(), stop = Date.now() + 20000;
  while (!(await redis([['SET', k, me, 'NX', 'PX', ttl]]))[0]) { if (Date.now() > stop) throw new Error('lock: ' + key.slice(0, 2)); await new Promise((r) => setTimeout(r, 50 + Math.random() * 60)); }
  try { return await run(); } finally { await redis([['EVAL', "if redis.call('get',KEYS[1])==ARGV[1] then return redis.call('del',KEYS[1]) end return 0", 1, k, me]]).catch(() => {}); }
}
export const lock = redisOn ? (key, run, ttl = 25000) => lockLocal(key, () => lockRedis(key, run, ttl)) : lockLocal;

// ---------- в памяти ----------
const sessions = new Map(), events = new Map(), seen = new Map(), masks = new Map(), small = new Map();
const store = redisOn ? null : new Store(E.DATA_FILE === 'off' ? null : new URL('../var/store.json', import.meta.url));
if (!redisOn) setInterval(() => {
  const old = Date.now() - DAY * 1000;
  for (const [k, s] of sessions) if (s.last < old) { sessions.delete(k); events.delete(k); masks.delete(s.mask); }
  for (const [k, x] of small) if (x.till < Date.now()) small.delete(k);
  for (const [k, t] of seen) if (t < old) seen.delete(k);
}, 60e3).unref();
// Только один локальный процесс с постоянным файлом. Не включаем на временном диске платформ.
const localFile = Boolean(store?.file && durable);
const memory = {
  localFile,
  session: async (id) => {
    const s = sessions.get(id) || null;
    return localFile && s?.step === 'confirm' ? structuredClone(s) : s;
  },
  live: async (mask) => masks.get(mask) || null,
  push: async (id, text) => { events.set(id, [...(events.get(id) || []), text]); },
  drain: async (id) => { const e = events.get(id) || []; events.delete(id); return e; },
  once: async (id) => !seen.has(id) && Boolean(seen.set(id, Date.now())),
  data: async () => store.data,
  chat: async (mask) => store.data.chats.find((c) => c.id === mask) || null,
  // Меняем заказы, статистику и переписку одним шагом, вместе с состоянием диалога
  change: async (mask, fn, s) => {
    // Подтверждение и смена статуса: сначала фиксируем снимок на диске.
    // При ошибке записи прежние заказы и ожидающая подтверждения сессия остаются доступны.
    const staged = localFile && (!s || s.step === 'confirm');
    const draft = staged ? new Store() : store;
    if (staged) draft.data = structuredClone(store.data);
    const r = fn(draft);
    if (staged && (r?.order || r?.message)) store.flush(draft.data);
    else store.save();
    if (staged) store.data = draft.data;
    if (s) { sessions.set(s.id, s); masks.set(s.mask, s.id); }
    return r;
  },
  get: async (k) => { const x = small.get(k); if (x && x.till < Date.now()) { small.delete(k); return null; } return x ? x.v : null; },
  put: async (k, v, sec) => { small.set(k, { v, till: Date.now() + sec * 1000 }); }, drop: async (k) => { small.delete(k); },
  count: async (k, sec) => { const v = ((await memory.get(k)) || 0) + 1; small.set(k, { v, till: v > 1 ? small.get(k).till : Date.now() + sec * 1000 }); return v; },
  getWa: async () => null, setWa: async () => {}, waState: async () => ({}), setWaState: async () => {},
};

// ---------- Redis ----------
const load = (g) => { const st = new Store(); st.data = { ...st.data, ...parse(g) }; return st; };
const remote = {
  session: async (id) => parse((await redis([['GET', 's:' + id]]))[0]),
  live: async (mask) => (await redis([['GET', 'm:' + mask]]))[0],
  push: async (id, text) => { await redis([['RPUSH', 'e:' + id, text], ['EXPIRE', 'e:' + id, DAY]]); },
  drain: async (id) => (await redis([['LPOP', 'e:' + id, 20]]))[0] || [],
  once: async (id) => Boolean((await redis([['SET', 'w:' + id, 1, 'NX', 'EX', DAY]]))[0]),
  data: async () => load((await redis([['GET', 'data']]))[0]).data,
  chat: async (mask) => { const [g, m] = await redis([['GET', 'data'], ['GET', 'c:' + mask]]); const c = load(g).data.chats.find((x) => x.id === mask); return c ? { ...c, msgs: parse(m) || [] } : null; },
  change: (mask, fn, s) => lock('data', async () => {
    const [g, m] = await redis([['GET', 'data'], ['GET', 'c:' + mask]]), st = load(g);
    for (const c of st.data.chats) c.msgs = c.id === mask ? parse(m) || [] : []; // переписки лежат отдельно, чтобы не гонять все сразу
    const r = fn(st), own = st.data.chats.find((c) => c.id === mask), out = [];
    if (own) out.push(['SET', 'c:' + mask, JSON.stringify(own.msgs), 'EX', DAY * 7]);
    out.push(['SET', 'data', JSON.stringify({ ...st.data, chats: st.data.chats.map(({ msgs, ...c }) => c) })]);
    if (s) out.push(['SET', 's:' + s.id, JSON.stringify(s), 'EX', DAY], ['SET', 'm:' + s.mask, s.id, 'EX', DAY]);
    await redis(out, 'multi-exec'); return r;
  }, 10000),
  get: async (k) => (await redis([['GET', k]]))[0], put: async (k, v, sec) => { await redis([['SET', k, v, 'EX', sec]]); }, drop: async (k) => { await redis([['DEL', k]]); },
  count: async (k, sec) => (await redis([['SET', k, 0, 'NX', 'EX', sec], ['INCR', k]], 'multi-exec'))[1],
  getWa: async () => parse((await redis([['GET', 'wa']]))[0]) || [],
  setWa: async (list) => { await redis([['SET', 'wa', JSON.stringify(list)]]); },
  waState: async () => { const a = (await redis([['HGETALL', 'wa:state']]))[0] || [], o = {}; for (let i = 0; i < a.length; i += 2) o[a[i]] = parse(a[i + 1]); return o; },
  setWaState: async (id, x) => { await redis([['HSET', 'wa:state', id, JSON.stringify(x)]]); },
};
export const db = redisOn ? remote : memory;
