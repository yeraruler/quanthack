// Официальное подключение: WhatsApp Cloud API (Meta) или песочница 360dialog.
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { money } from './text.js';
import { db, redisOn } from './db.js';

const { WA_TOKEN, WA_PHONE_ID, WA_APP_SECRET, WA_VERIFY_TOKEN, D360_API_KEY, D360_WEBHOOK_KEY } = process.env;
const GRAPH = `https://graph.facebook.com/${process.env.WA_API_VERSION || 'v23.0'}/`;
const D360_URL = process.env.D360_URL || 'https://waba-sandbox.360dialog.io/v1/messages';

// Подключённые номера: из .env и из панели. Ключи лежат только на сервере (var/ не попадает в git), в панель уходят последние 4 знака.
const FILE = redisOn || process.env.DATA_FILE === 'off' ? null : new URL('../var/whatsapp.json', import.meta.url);
let saved = { verify: '', numbers: [] };
if (FILE) try { saved = { ...saved, ...JSON.parse(readFileSync(FILE, 'utf8')) }; } catch { /* ещё ничего не подключали */ }
const numbers = new Map(saved.numbers.map((n) => [n.id, { ...n, from: 'panel' }]));
if (WA_TOKEN && WA_PHONE_ID) numbers.set(WA_PHONE_ID, { id: WA_PHONE_ID, token: WA_TOKEN, secret: WA_APP_SECRET, cafe: null, from: 'env' });
if (D360_API_KEY) numbers.set('d360', { id: 'd360', token: D360_API_KEY, cafe: null, phone: 'песочница 360dialog', from: 'env' });
export const verifyToken = WA_VERIFY_TOKEN || saved.verify || (process.env.ADMIN_KEY && 'mk-' + createHash('sha256').update('webhook:' + process.env.ADMIN_KEY).digest('hex').slice(0, 18)) || 'mk-' + randomBytes(9).toString('hex');
const plain = () => [...numbers.values()].filter((n) => n.from === 'panel').map(({ id, token, secret, cafe, phone, name }) => ({ id, token, secret, cafe, phone, name }));
async function save() {
  if (redisOn) return db.setWa(plain());
  if (!FILE) return;
  mkdirSync(new URL('.', FILE), { recursive: true });
  writeFileSync(FILE, JSON.stringify({ verify: verifyToken, numbers: plain() }), { mode: 0o600 });
}
// На Vercel номер могли подключить через другой сервер: перечитываем список
export async function sync() {
  if (!redisOn) return;
  const [list, state] = await Promise.all([db.getWa(), db.waState()]);
  for (const n of [...numbers.values()]) if (n.from === 'panel' && !list.some((x) => x.id === n.id)) numbers.delete(n.id);
  for (const n of list) if (numbers.get(n.id)?.from !== 'env') numbers.set(n.id, { ...n, from: 'panel' });
  for (const n of numbers.values()) Object.assign(n, state[n.id]);
}
const mark = (n) => db.setWaState(n.id, { lastIn: n.lastIn, error: n.error }).catch(() => {});
export const waOn = () => numbers.size > 0;
export const cafeOf = (id) => numbers.get(id)?.cafe || null;
export const list = () => [...numbers.values()].map((n) => ({ id: n.id, cafe: n.cafe, phone: n.phone || '', name: n.name || '', from: n.from, token: '…' + n.token.slice(-4), lastIn: n.lastIn || 0, error: n.error || '' }));

const WHY_FAIL = { 190: 'Токен неверный или истёк. Временный токен Meta живёт недолго: создайте новый и подключите номер ещё раз.', 100: 'Meta не нашла такой Phone number ID или у токена нет к нему доступа.', 10: 'У токена нет прав whatsapp_business_messaging.', 200: 'У токена нет прав whatsapp_business_messaging.', 131030: 'Номер гостя не добавлен в список получателей тестового номера (API Setup → To).', 131047: 'Прошло больше 24 часов с последнего сообщения гостя, WhatsApp не разрешает ответить.' };
const explain = (code, status) => WHY_FAIL[code] || `Meta вернула ошибку ${code || status}.`;
async function graph(path, token, options = {}) {
  let res; try { res = await fetch(GRAPH + path, { ...options, signal: AbortSignal.timeout(10000), headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' } }); } catch { throw new Error('Не удалось связаться с Meta. Проверьте интернет и повторите.'); }
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.error) throw Object.assign(new Error(explain(body.error?.code, res.status)), { code: body.error?.code });
  return body;
}
// Проверяем ключи до сохранения: сначала токен и номер, потом App secret (Meta сверяет подпись токена)
export async function connect({ phoneId, token, secret, waba, cafe }) {
  const id = String(phoneId || '').trim(); token = String(token || '').trim(); secret = String(secret || '').trim(); waba = String(waba || '').trim();
  if (!/^\d{8,20}$/.test(id)) throw new Error('Phone number ID состоит только из цифр. Это не номер телефона: ID написан под номером в API Setup.');
  if (!/^[\x21-\x7e]{20,1000}$/.test(token)) throw new Error('Вставьте Access token целиком, без пробелов.');
  if (!/^[a-f0-9]{32}$/i.test(secret)) throw new Error('App secret это 32 символа из App settings → Basic.');
  if (waba && !/^\d{8,20}$/.test(waba)) throw new Error('WhatsApp Business Account ID состоит только из цифр.');
  if (numbers.get(id)?.from === 'env') throw new Error('Этот номер уже подключён через настройки сервера (.env).');
  const info = await graph(id + '?fields=display_phone_number,verified_name', token);
  if (!info.display_phone_number) throw new Error(WHY_FAIL[100]);
  await graph(`${id}?fields=id&appsecret_proof=${createHmac('sha256', secret).update(token).digest('hex')}`, token).catch((e) => { throw e.code === 100 ? new Error('App secret не подходит к этому токену. Возьмите его из того же приложения.') : e; });
  if (waba) await graph(waba + '/subscribed_apps', token, { method: 'POST' });
  const old = numbers.get(id);
  numbers.set(id, { id, token, secret, cafe: cafe || null, phone: info.display_phone_number, name: info.verified_name || '', from: 'panel', lastIn: old?.lastIn });
  await save(); return id;
}
export async function disconnect(id) { if (numbers.get(id)?.from !== 'panel') return false; numbers.delete(id); await save(); return true; }

const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };
export function verify(query) {
  return query.get('hub.mode') === 'subscribe' && same(query.get('hub.verify_token') || '', verifyToken) ? query.get('hub.challenge') : null;
}
// Без проверки подписи webhook не принимаем: иначе кто угодно пришлёт «заказ» от чужого номера.
// Возвращает номера, чьим ключом подписано сообщение: чужой номер этим ключом не подделать.
export function signed(raw, headers, query) {
  const got = headers['x-hub-signature-256'];
  if (got) return [...numbers.values()].filter((n) => n.secret && same(got, 'sha256=' + createHmac('sha256', n.secret).update(raw).digest('hex'))).map((n) => n.id);
  return D360_API_KEY && D360_WEBHOOK_KEY && same(query.get('key') || '', D360_WEBHOOK_KEY) ? ['d360'] : [];
}
export function incoming(body, allowed) {
  const values = body.entry ? body.entry.flatMap((e) => (e.changes || []).map((c) => c.value || {})) : [body];
  return values.flatMap((v) => {
    const own = allowed.includes('d360') ? 'd360' : v.metadata?.phone_number_id || (allowed.length === 1 ? allowed[0] : null);
    if (!allowed.includes(own)) return []; // сообщение для номера, который здесь не подключён
    return (v.messages || []).map((m) => ({ ...m, number: own }));
  }).map((m) => ({
    id: m.id, from: m.from, number: m.number,
    pick: /^dish:MK\d+$/.test(m.interactive?.list_reply?.id || '') ? m.interactive.list_reply.id.slice(5) : null,
    text: m.text?.body ?? m.interactive?.list_reply?.title ?? m.interactive?.button_reply?.title ?? m.button?.text ?? null, type: m.type,
  })).filter((m) => m.id && m.from).map((m) => { const n = numbers.get(m.number); if (n) n.lastIn = Date.now(); return m; });
}
const cut = (t, n) => (t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t);
// Окно выбора в WhatsApp: официальное сообщение-список, до 10 строк
function listMessage(base, c) {
  const en = c.lang === 'en', rows = c.items.slice(0, 10).map((x) => ({ id: 'dish:' + x.id, title: cut(x.name, 24), description: cut(`${money(x.price)}, ${x.restaurant}${x.spicy ? (en ? ', spicy' : ', острое') : ''}. ${x.name.length > 24 ? x.name : x.about}`, 72) }));
  return { ...base, type: 'interactive', interactive: { type: 'list', body: { text: en ? `${c.title}: tap to choose.` : `${c.title}: нажмите и выберите.` }, action: { button: en ? 'Options' : 'Варианты', sections: [{ title: cut(c.title, 24), rows }] } } };
}
export function payloads(to, { text, buttons = [], cards }) {
  const list = cards ? [listMessage({ messaging_product: 'whatsapp', recipient_type: 'individual', to }, cards)] : [];
  return [...textPayloads(to, text, buttons), ...list];
}
function textPayloads(to, text, buttons) {
  const base = { messaging_product: 'whatsapp', recipient_type: 'individual', to };
  const plain = (body) => ({ ...base, type: 'text', text: { body: body.slice(0, 4096) } });
  const b = buttons.filter((x) => x.length <= 20).slice(0, 3);
  if (!b.length) return [plain(text)];
  const out = []; let body = text;
  if (text.length > 1024) { // у сообщения с кнопками лимит 1024 символа
    const i = text.lastIndexOf('\n\n'); const tail = text.slice(i + 2);
    if (i > 0 && tail.length <= 1024) { out.push(plain(text.slice(0, i))); body = tail; } else return [plain(text)];
  }
  out.push({ ...base, type: 'interactive', interactive: { type: 'button', body: { text: body }, action: { buttons: b.map((t, i) => ({ type: 'reply', reply: { id: `b${i}`, title: t } })) } } });
  return out;
}
export async function send(number, to, reply) {
  const n = numbers.get(number); if (!n) return false;
  for (const p of payloads(to, reply)) {
    const [url, headers] = n.id === 'd360' ? [D360_URL, { 'D360-API-KEY': n.token }] : [`${GRAPH}${n.id}/messages`, { authorization: `Bearer ${n.token}` }];
    const r = await fetch(url, { method: 'POST', signal: AbortSignal.timeout(10000), headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(p) });
    if (!r.ok) { const e = await r.json().catch(() => ({})); n.error = explain(e.error?.code, r.status); console.error('WhatsApp', r.status, n.error); await mark(n); return false; }
  }
  n.error = ''; await mark(n); return true;
}
