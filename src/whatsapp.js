// Официальное подключение: WhatsApp Cloud API (Meta), песочница 360dialog или песочница Vonage.
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { money } from './text.js';
import { db, redisOn } from './db.js';

const { WA_TOKEN, WA_PHONE_ID, WA_APP_SECRET, WA_VERIFY_TOKEN, D360_API_KEY, D360_WEBHOOK_KEY } = process.env;
const GRAPH = `https://graph.facebook.com/${process.env.WA_API_VERSION || 'v23.0'}/`;
const D360 = 'https://waba-sandbox.360dialog.io/v1/', D360_MAX = 25; // песочница даёт 25 сообщений на всё время
const VONAGE = 'https://messages-sandbox.nexmo.com/v1/messages', VONAGE_MAX = 100; // песочница Vonage: 100 сообщений в месяц, одно в секунду
export const SANDBOX = new Set(['d360', 'vonage']); // без голосовых и с одним сообщением на ответ

// Подключённые номера: из .env и из панели. Ключи лежат только на сервере (var/ не попадает в git), в панель уходят последние 4 знака.
const FILE = redisOn || process.env.DATA_FILE === 'off' ? null : new URL('../var/whatsapp.json', import.meta.url);
let saved = { verify: '', numbers: [] };
if (FILE) try { saved = { ...saved, ...JSON.parse(readFileSync(FILE, 'utf8')) }; } catch { /* ещё ничего не подключали */ }
const numbers = new Map(saved.numbers.map((n) => [n.id, { ...n, from: 'panel' }]));
if (WA_TOKEN && WA_PHONE_ID) numbers.set(WA_PHONE_ID, { id: WA_PHONE_ID, token: WA_TOKEN, secret: WA_APP_SECRET, cafe: null, from: 'env' });
if (D360_API_KEY) numbers.set('d360', { id: 'd360', token: D360_API_KEY, hook: D360_WEBHOOK_KEY, cafe: null, phone: '+55 11 4673-3492', name: 'песочница 360dialog', from: 'env' });
export const verifyToken = WA_VERIFY_TOKEN || saved.verify || (process.env.ADMIN_KEY && 'mk-' + createHash('sha256').update('webhook:' + process.env.ADMIN_KEY).digest('hex').slice(0, 18)) || 'mk-' + randomBytes(9).toString('hex');
const plain = () => [...numbers.values()].filter((n) => n.from === 'panel').map(({ id, token, secret, hook, cafe, phone, name }) => ({ id, token, secret, hook, cafe, phone, name }));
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
const mark = (n) => db.setWaState(n.id, { lastIn: n.lastIn, error: n.error, sent: n.sent, plain: n.plain, month: n.month }).catch(() => {});
export const waOn = () => numbers.size > 0;
export const cafeOf = (id) => numbers.get(id)?.cafe || null;
export const phoneOf = (id) => String(numbers.get(id)?.phone || '').replace(/\D/g, ''); // куда вернуться из меню с фото
export const list = () => [...numbers.values()].map((n) => ({ id: n.id, cafe: n.cafe, phone: n.phone || '', name: n.name || '', from: n.from, token: '…' + n.token.slice(-4), lastIn: n.lastIn || 0, error: n.error || '', ...(SANDBOX.has(n.id) && { sent: n.sent || 0, max: n.id === 'd360' ? D360_MAX : VONAGE_MAX }), ...(n.id === 'vonage' && { hook: `/webhook?key=${n.hook}` }) }));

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
// Песочница 360dialog: нужен один ключ, адрес для сообщений прописываем сами
export async function connect360({ token, cafe }, origin) {
  token = String(token || '').trim();
  if (!/^[\x21-\x7e]{10,300}$/.test(token)) throw new Error('Вставьте ключ целиком, без пробелов. Он приходит в WhatsApp в ответ на START.');
  if (!origin.startsWith('https://')) throw new Error('Откройте панель на сайте с https: на localhost сообщения из WhatsApp не придут.');
  if (numbers.get('d360')?.from === 'env') throw new Error('Песочница уже подключена через настройки сервера.');
  const old = numbers.get('d360'), hook = randomBytes(18).toString('hex'); let res;
  try { res = await fetch(D360 + 'configs/webhook', { method: 'POST', signal: AbortSignal.timeout(10000), headers: { 'D360-API-KEY': token, 'content-type': 'application/json' }, body: JSON.stringify({ url: `${origin}/webhook?key=${hook}` }) }); } catch { throw new Error('Не удалось связаться с 360dialog. Повторите через минуту.'); }
  if (!res.ok) throw new Error([401, 403].includes(res.status) ? 'Ключ не подошёл. Скопируйте его из ответа 360dialog в WhatsApp ещё раз.' : `360dialog вернула ошибку ${res.status}. Повторите через минуту.`);
  const again = old?.token === token, n = { id: 'd360', token, hook, cafe: cafe || null, phone: '+55 11 4673-3492', name: 'песочница 360dialog', from: 'panel', sent: again ? old.sent : 0, plain: again ? old.plain : false, lastIn: again ? old.lastIn : 0, error: '' };
  numbers.set('d360', n); await save(); await mark(n);
}
// Песочница Vonage: ключ и секрет из кабинета, адрес для сообщений человек вставляет на странице песочницы сам
export async function connectVonage({ key, secret, phone, cafe }, origin) {
  key = String(key || '').trim(); secret = String(secret || '').trim(); phone = String(phone || '').replace(/\D/g, '');
  if (!/^[\w-]{6,40}$/.test(key)) throw new Error('API key это 8 букв и цифр с главной страницы кабинета Vonage.');
  if (!/^[\x21-\x7e]{8,100}$/.test(secret)) throw new Error('Вставьте API secret целиком, без пробелов.');
  if (!/^\d{10,15}$/.test(phone) || (phone[0] === '1' && phone.length !== 11)) throw new Error('Номер песочницы вставьте целиком, как на странице Messages Sandbox: в американском номере 11 цифр.');
  if (!origin.startsWith('https://')) throw new Error('Откройте панель на сайте с https: на localhost сообщения из WhatsApp не придут.');
  const token = Buffer.from(`${key}:${secret}`).toString('base64'); let res;
  try { res = await fetch(VONAGE, { method: 'POST', signal: AbortSignal.timeout(10000), headers: { authorization: 'Basic ' + token, 'content-type': 'application/json' }, body: '{}' }); } catch { throw new Error('Не удалось связаться с Vonage. Повторите через минуту.'); }
  // пустой запрос никому не уходит: 401 значит неверный ключ, 400 или 422 значит ключ верный, а сообщения в запросе нет
  if (![400, 422].includes(res.status)) console.error('Vonage connect', res.status);
  if (!res.ok && ![400, 422].includes(res.status)) throw new Error(res.status === 401 ? 'Vonage не приняла API secret. Нужен именно API secret, не Signature secret. Новый секрет начинает работать через пару минут.' : `Vonage вернула ошибку ${res.status}. Повторите через минуту.`);
  const old = numbers.get('vonage'), again = old?.token === token;
  const n = { id: 'vonage', token, hook: old?.hook || randomBytes(18).toString('hex'), cafe: cafe || null, phone: '+' + phone, name: 'песочница Vonage', from: 'panel', sent: again ? old.sent : 0, plain: false, lastIn: again ? old.lastIn : 0, error: '' };
  numbers.set('vonage', n); await save(); await mark(n);
}
const month = () => new Date().toISOString().slice(0, 7);
export const vonageLeft = () => { const n = numbers.get('vonage'); return n ? Math.max(0, VONAGE_MAX - (n.month && n.month !== month() ? 0 : n.sent || 0)) : 0; };
export const vonageReady = () => vonageLeft() > 0;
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
  return [...SANDBOX].filter((id) => { const d = numbers.get(id); return d?.hook && same(query.get('key') || '', d.hook); });
}
// Vonage присылает одно сообщение без вложенности; статусы доставки приходят без message_type, их пропускаем
function fromVonage(b) {
  if (b.channel !== 'whatsapp' || typeof b.message_type !== 'string' || !b.message_uuid || !/^\d{6,20}$/.test(String(b.from || ''))) return [];
  console.log('Vonage: входящее', b.message_type);
  const id = String(b.reply?.id || ''), n = numbers.get('vonage'); if (n) n.lastIn = Date.now();
  return [{ id: String(b.message_uuid), from: String(b.from), number: 'vonage', pick: /^dish:MK\d+$/.test(id) ? id.slice(5) : null, text: typeof b.text === 'string' ? b.text : b.reply?.title ?? b.button?.text ?? null, type: b.message_type, audio: b.message_type === 'audio' ? 'vonage' : null }];
}
export function incoming(body, allowed) {
  if (allowed.includes('vonage')) return fromVonage(body);
  const values = body.entry ? body.entry.flatMap((e) => (e.changes || []).map((c) => c.value || {})) : [body];
  return values.flatMap((v) => {
    const own = allowed.includes('d360') ? 'd360' : v.metadata?.phone_number_id || (allowed.length === 1 ? allowed[0] : null);
    if (!allowed.includes(own)) return []; // сообщение для номера, который здесь не подключён
    return (v.messages || []).map((m) => ({ ...m, number: own }));
  }).map((m) => ({
    id: m.id, from: m.from || m.from_user_id, number: m.number, // from_user_id: гость скрыл телефон
    pick: /^dish:MK\d+$/.test(m.interactive?.list_reply?.id || '') ? m.interactive.list_reply.id.slice(5) : null,
    text: m.text?.body ?? m.interactive?.list_reply?.title ?? m.interactive?.button_reply?.title ?? m.button?.text ?? null, type: m.type, audio: m.audio?.id || m.voice?.id || null,
  })).filter((m) => m.id && m.from).map((m) => { const n = numbers.get(m.number); if (n) n.lastIn = Date.now(); return m; });
}
export async function noVoice(id) { const n = numbers.get(id); n.error = 'Пришло голосовое, но песочница не отдаёт аудиофайлы. Пишите текстом, голос работает в веб-чате и с номером Meta.'; await mark(n); }
// Голосовое: Meta сначала даёт ссылку, по ней файл
export async function media(number, id) {
  const n = numbers.get(number); if (!n || !/^[\w.-]{1,200}$/.test(id)) return null;
  const { url } = await graph(id, n.token), h = new URL(url); if (h.protocol !== 'https:' || !/(^|\.)(fbsbx|facebook|whatsapp)\.(com|net)$/.test(h.hostname)) return null;
  const r = await fetch(url, { headers: { authorization: `Bearer ${n.token}` }, signal: AbortSignal.timeout(8000) }); if (!r.ok) { console.error('WhatsApp media', r.status); return null; }
  const data = Buffer.from(await r.arrayBuffer()); return data.length > 3e6 ? null : { data, type: r.headers.get('content-type') || 'audio/ogg' };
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
// Для песочницы: весь ответ одним сообщением, чтобы 25 хватило на съёмку. Кнопки становятся первыми строками списка
export function compact(to, { text, buttons = [], cards }, plain) {
  const base = { messaging_product: 'whatsapp', recipient_type: 'individual', ...(/^\d+$/.test(to) ? { to } : { recipient: to }) };
  if (plain) return { ...base, type: 'text', text: { body: [text, buttons.length && `[ ${buttons.join(' / ')} ]`].filter(Boolean).join('\n\n').slice(0, 4096) } };
  if (cards && text.length <= 1024) {
    const m = listMessage(base, cards), rows = buttons.filter((x) => x.length <= 24).slice(0, 3).map((t, i) => ({ id: 'b' + i, title: t })), a = m.interactive.action;
    m.interactive.body.text = text; a.sections[0].rows = a.sections[0].rows.slice(0, 10 - rows.length); if (rows.length) a.sections.unshift({ title: { kz: 'Тапсырыс', en: 'Order' }[cards.lang] || 'Заказ', rows }); return m;
  }
  const b = buttons.filter((x) => x.length <= 20).slice(0, 3);
  if (!b.length || text.length > 1024) return compact(to, { text, buttons }, true);
  return { ...base, type: 'interactive', interactive: { type: 'button', body: { text }, action: { buttons: b.map((t, i) => ({ type: 'reply', reply: { id: `b${i}`, title: t } })) } } };
}
// Для резюме проверяем и тело ответа. Meta возвращает id отправленного сообщения.
async function accepted(r, n, reply) {
  if (!reply.waAttempt) return true;
  const body = await r.json().catch(() => null);
  const msg = body?.messages?.[0];
  const valid = body && typeof body === 'object' && !Array.isArray(body) && !body.error && !body.errors;
  if (valid && (!msg?.message_status || msg.message_status === 'accepted') &&
      (SANDBOX.has(n.id) || (typeof msg?.id === 'string' && msg.id.trim()))) return true;
  n.error = 'Провайдер не подтвердил отправку резюме заказа.';
  await mark(n);
  return false;
}
async function send360(n, to, reply) {
  for (const plain of n.plain ? [true] : [false, true]) {
    const p = compact(to, reply, plain); n.sent = (n.sent || 0) + 1;
    const r = await fetch(D360 + 'messages', { method: 'POST', signal: AbortSignal.timeout(10000), headers: { 'D360-API-KEY': n.token, 'content-type': 'application/json' }, body: JSON.stringify(p) });
    if (r.ok) { if (!await accepted(r, n, reply)) return false; if (plain && p.type === 'text' && n.retry) n.plain = true; n.retry = false; n.error = ''; await mark(n); return true; }
    n.error = { 401: 'Ключ 360dialog больше не действует. Отправьте NEW KEY на номер песочницы и подключите новый.', 403: 'Песочница отвечает только телефону, с которого отправляли START.', 429: 'Лимит песочницы исчерпан: 25 сообщений.' }[r.status] || `360dialog вернула ошибку ${r.status}.`;
    console.error('360dialog', r.status); if ([401, 403, 429].includes(r.status) || r.status >= 500 || p.type === 'text') break;
    n.retry = true; // кнопки не приняты: дальше пишем простым текстом
  }
  n.retry = false; await mark(n); return false;
}
async function sendVonage(n, to, reply) {
  if (n.month !== month()) { if (n.month) n.sent = 0; n.month = month(); } // лимит месячный
  for (const plain of n.plain ? [true] : [false, true]) {
    const p = compact(to, reply, plain), text = p.type === 'text'; n.sent = (n.sent || 0) + 1;
    const post = () => fetch(VONAGE, { method: 'POST', signal: AbortSignal.timeout(10000), headers: { authorization: 'Basic ' + n.token, 'content-type': 'application/json' }, body: JSON.stringify({ from: phoneOf('vonage'), to, channel: 'whatsapp', ...(text ? { message_type: 'text', text: p.text.body } : { message_type: 'custom', custom: { type: 'interactive', interactive: p.interactive } }) }) });
    let r = await post(); for (let i = 1; r.status === 429 && i <= 3; i++) { await new Promise((ok) => setTimeout(ok, 1100 * i)); r = await post(); } // не больше одного сообщения в секунду: ждём и повторяем
    if (r.ok) { if (!await accepted(r, n, reply)) return false; n.error = ''; await mark(n); return true; }
    n.error = { 401: 'Vonage не приняла ключ. Подключите песочницу заново.', 403: 'Этот телефон не добавлен в песочницу Vonage. Отправьте код со страницы Messages Sandbox.', 429: 'Vonage просит подождать: одно сообщение в секунду и не больше 100 в месяц.' }[r.status] || `Vonage вернула ошибку ${r.status}.`;
    console.error('Vonage', r.status); if ([401, 403, 429].includes(r.status) || r.status >= 500 || text) break; // иначе кнопки не приняты: повторяем простым текстом
  }
  await mark(n); return false;
}
export async function send(number, to, reply) {
  const n = numbers.get(number); if (!n) return false;
  if (reply.waAttempt && reply.text.length > 4096) {
    n.error = 'Резюме не помещается в сообщение WhatsApp. Нужна помощь оператора.';
    await mark(n); return false;
  }
  try {
    return await sendParts(n, to, reply);
  } catch (e) {
    if (reply.waAttempt) {
      n.error = 'Нет подтверждения отправки резюме заказа. Проверьте связь с WhatsApp.';
      await mark(n);
    }
    throw e;
  }
}
async function sendParts(n, to, reply) {
  if (n.id === 'd360') return send360(n, to, reply);
  if (n.id === 'vonage') return sendVonage(n, to, reply);
  for (const p of payloads(to, reply)) {
    const r = await fetch(`${GRAPH}${n.id}/messages`, { method: 'POST', signal: AbortSignal.timeout(10000), headers: { 'content-type': 'application/json', authorization: `Bearer ${n.token}` }, body: JSON.stringify(p) });
    if (!r.ok) { const e = await r.json().catch(() => ({})); n.error = explain(e.error?.code, r.status); console.error('WhatsApp', r.status, n.error); await mark(n); return false; }
    if (!await accepted(r, n, reply)) return false;
  }
  n.error = ''; await mark(n); return true;
}
