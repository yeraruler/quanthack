// Один сервер: веб-чат, webhook WhatsApp и панель ресторана. Сторонних пакетов для запуска не нужно, нужен Node 22.9+.
import { createServer } from 'node:http';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash, randomBytes } from 'node:crypto';
import { newSession, handle, setFromMenu, isMenuDone, MENU_DONE } from './dialog.js';
import { Store, hide, extraSummary } from './store.js';
import { cardsView, hasPhoto } from './cards.js';
import { BY_ID, MENU, RESTAURANTS, title } from './menu.js';
import { nameEn } from './en.js';
import { toEn } from './en-text.js';
import { estimate, groups, freeFrom, WHY } from './recommend.js';
import { isOpen, hoursText, nowMin, when } from './hours.js';
import { parse, mergeParsed } from './nlu.js';
import { understand, llmOn } from './llm.js';
import * as wa from './whatsapp.js';
import { transcribe, voiceOn, AUDIO } from './voice.js';
import { db, lock, durable, redisOn } from './db.js';
import { signIn, signOut, signedIn, sameSite, LOGIN, PASSWORD } from './auth.js';

const PORT = Number(process.env.PORT || 3000);
const page = (f) => readFileSync(new URL(`../public/${f}`, import.meta.url));
const PAGES = { '/': page('index.html'), '/login': page('login.html'), '/whatsapp': page('whatsapp.html') }, WA_MENU = page('menu.html');
const PANEL = { '/panel': [page('../panel/index.html'), 'text/html; charset=utf-8'], '/panel/app.js': [page('../panel/app.js'), 'text/javascript; charset=utf-8'] }; // только после входа, в открытой папке этих файлов нет
const SAFE = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url))).headers[0].headers.map((h) => [h.key.toLowerCase(), h.value]); // защитные заголовки одни и те же здесь и на Vercel
const TYPES = { css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', svg: 'image/svg+xml', woff2: 'font/woff2', txt: 'text/plain; charset=utf-8', png: 'image/png', webp: 'image/webp', webmanifest: 'application/manifest+json' };
const ASSETS = Object.fromEntries(readdirSync(new URL('../public/assets', import.meta.url)).filter((f) => f.includes('.')).map((f) => ['/assets/' + f, [page('assets/' + f), TYPES[f.split('.').pop()] || 'application/octet-stream']]));

const KIND_ORDER = ['main', 'company', 'combo', 'breakfast', 'soup', 'salad', 'snack', 'side', 'kids', 'pastry', 'dessert', 'bread', 'sauce', 'drink'];
const hits = new Map(); // защита от потока сообщений, счёт за минуту
setInterval(() => hits.clear(), 60e3).unref();

// Корзина для боковой панели веб-чата: те же данные, что и в тексте бота
function cartView(s) {
  const d = s.d;
  return {
    ...estimate(s.cart, d), limit: s.prefs.limit,
    lang: s.lang, step: s.step, no: s.step === 'placed' ? s.orderNo : null, people: s.prefs.people || null, budget: s.prefs.budget || null,
    type: d.type || null, zone: d.zone || null, when: d.t ? when(d.t, nowMin(), s.lang) : null, address: d.type === 'delivery' ? d.address || null : null,
    groups: groups(s.cart).map((g) => ({ restaurant: g.restaurant, total: g.total, free: freeFrom(d.zone), items: g.items.map((x) => ({ id: x.id, name: (s.lang === 'en' ? nameEn : title)(BY_ID[x.id]), qty: x.qty, sum: BY_ID[x.id].price * x.qty })) })),
  };
}

// Пишем переписку в панель. Адрес и номера скрываем до записи.
function record(store, s, before, text, parsed, r, act, voice) {
  const maybeAddress = before.askedAddress && !act && !s.d.address && !parsed.type && !parsed.pay && !parsed.time && !parsed.dishes.length && !parsed.yes && !parsed.no;
  let guest = parsed?.address ? hide(text, parsed.address) : hide(text, s.d.address);
  if (maybeAddress || (parsed?.address && guest === text)) guest = '[адрес скрыт]';
  store.say(s.mask, s.channel, 'guest', (voice ? 'Голосовое: ' : '') + guest);
  const c = store.say(s.mask, s.channel, 'bot', hide(r.text, s.d.address), r.cards && { cards: r.cards.ids.length });
  if (s.home) c.cafe = s.home;
  c.rests = [...new Set([...(c.rests || []), ...s.cart.map((x) => BY_ID[x.id].restaurant)])]; // по каким кафе был разговор
  if (r.order) c.orders.push(r.order.no);
  if (store.data.requests[0] !== before.request) c.need = true;
}

export const reply = (id, channel, text, act, voice, lang, requestId, langExplicit) => lock('s:' + id, async () => { // сообщения одного гостя обрабатываем строго по очереди
  let s = await db.session(id); const fresh = !s;
  if (fresh) { s = newSession(id, channel, channel === 'whatsapp' ? wa.cafeOf(id.split(':')[1]) : null); s.mask = Store.mask(id); if (['kz', 'en'].includes(lang)) s.lang = lang; } // язык, выбранный на входе; дальше решает язык фразы
  const now = Date.now();
  const recent = requestId && channel === 'web' ? (s.webReplies || []).filter(x => x.until > now) : null;
  const cached = recent?.find(x => x.id === requestId);
  if (cached && (!db.localFile || !cached.response.order)) return cached.response;
  // Если процесс успел записать заказ, но ответ потерялся, возвращаем прежний номер.
  // На диске только отпечаток пары (гость, запрос) и номер, без копии сессии.
  const key = db.localFile && recent && createHash('sha256').update(id + ':' + requestId).digest('hex');
  if (key) {
    const data = await db.data();
    const ticket = data.receipts?.find(x => x.key === key && x.until > now);
    const o = ticket && data.orders.find(x => x.no === ticket.no);
    if (o?.status === 'cancelled') {
      const text = o.lang === 'en' ? `Order No. ${o.no} was cancelled.`
        : o.lang === 'kz' ? `№${o.no} тапсырыс тоқтатылды.` : `Заказ №${o.no} отменён.`;
      return { lang: o.lang, text, buttons: [] };
    }
    if (cached) return cached.response;
    if (o) {
      if (fresh) {
        s.lang = o.lang; s.step = 'placed'; s.orderNo = o.no;
        s.cart = o.groups.flatMap(g => g.items.map(({ id, qty }) => ({ id, qty })));
        s.d = { type: o.type, zone: o.zone, t: o.t }; s.prefs.limit = o.limit;
        await db.change(s.mask, () => {}, s);
      }
      const text = o.lang === 'en' ? `Order No. ${o.no} was already recorded. No duplicate created.`
        : o.lang === 'kz' ? `№${o.no} тапсырыс бұрын тіркелген. Қайта жасалмады.`
        : `Заказ №${o.no} уже зарегистрирован. Повторный заказ не создан.`;
      return { lang: o.lang, text, order: o.no, buttons: [], cart: cartView(s) };
    }
  }
  const selected = langExplicit === true && ['ru', 'kz', 'en'].includes(lang) ? lang : undefined;
  s.last = now;
  let parsed = null, off = false; const menu = !act && isMenuDone(text) && s.step !== 'placed' && (s.cart.length > 0 || Boolean(s.mt));
  if (menu) parsed = parse('', { await: [] });
  else if (!act) {
    parsed = parse(text, { await: s.await });
    // Модель зовём, только если разбор чего-то не понял. Адрес ей не отправляем.
    const probe = llmOn && !s.await.includes('address') && !parsed.address && !parsed.injection && !parsed.phone && !parsed.card && !parsed.fromRest && !parsed.absent && !parsed.dishes.some((x) => x.missing?.length || x.inRest === false) && !(parsed.showAll && s.more?.length) && !(parsed.greet && text.trim().split(/\s+/).length <= 3);
    if (probe && (parsed.odd.length || handle(structuredClone(s), text, { parsed: structuredClone(parsed) }).unsure)) {
      const m = await understand(text);
      if (m?.kind === 'offtopic') off = !parsed.dishes.length && !parsed.cuisine && !parsed.restaurant && !parsed.budget && !parsed.people;
      else if (m) parsed = mergeParsed(parsed, parse(m.text, { await: s.await }));
    }
  }
  if (channel === 'whatsapp') s.mt ??= randomBytes(16).toString('base64url'); // секретный ключ ссылки на меню: по нему видна только корзина, номера телефона в ссылке нет
  const r = await db.change(s.mask, (store) => {
    if (fresh) store.stat('dialogs');
    const before = { pending: s.pending, askedAddress: s.await.includes('address'), request: store.data.requests[0] };
    const x = handle(s, text, { store, act, parsed, offtopic: off, menu, selected });
    record(store, s, before, text, parsed, x, act, voice);
    const response = { lang: s.lang, text: x.text, buttons: x.buttons, cards: cardsView(x.cards, s.lang), cart: channel === 'web' ? cartView(s) : undefined, order: x.order?.no };
    if (key && x.order) {
      const tickets = (store.data.receipts || []).filter(t => t.until > now);
      store.data.receipts = [{ key, no: x.order.no, until: now + 600_000 }, ...tickets.slice(0, 499)];
    }
    // confirmText создаёт новый pending для каждого полного резюме, включая повтор.
    if (channel === 'whatsapp' && s.pending?.k === 'confirm' && s.pending !== before.pending) {
      response.waAttempt = s.pending.waAttempt = randomBytes(16).toString('hex');
    }
    // Ответ и переход диалога сохраняются вместе, до освобождения блокировки сессии.
    if (recent) s.webReplies = [{ id: requestId, until: Date.now() + 600_000, response }, ...recent.slice(0, 7)];
    return response;
  }, s);
  // ссылка нужна, пока гость выбирает; на адресе, оплате и подтверждении она мешает
  const pick = s.mt && (['idle', 'ask', 'offer'].includes(s.step) || s.pending?.k === 'upsell' || /меню|м[әа]з[іи]р|menu/i.test(text));
  if (pick) await db.put('wm:' + s.mt, id, 86400);
  return { ...r, menu: pick ? s.mt : undefined };
});

const toGuest = (id, r) => { const [, number, to] = id.split(':'); return wa.send(number, to, r).catch((e) => { console.error('WhatsApp', e.name); return false; }); }; // id: wa:<номер бота>:<номер гостя>
const tell = (id, text) => (id.startsWith('wa:') ? toGuest(id, { text }) : db.push(id, text).then(() => true)); // сообщение гостю не в ответ
const read = (req, max = 65536) => new Promise((ok, no) => { const a = []; let n = 0; req.on('data', (c) => { n += c.length; if (n > max) { no(Object.assign(new Error('too big'), { code: 413 })); req.destroy(); } else a.push(c); }); req.on('end', () => ok(Buffer.concat(a))); req.on('error', no); });
const json = (res, code, o) => { res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(JSON.stringify(o)); };
const MENU_LINK = { ru: 'Меню с фото', kz: 'Фото мәзір', en: 'Menu with photos' };
const withMenu = (r, host) => { const l = `\n\n📋 ${MENU_LINK[r.lang] || MENU_LINK.ru}: ${/^(localhost|127\.)/.test(host) ? 'http' : 'https'}://${host}/m/${r.menu}`; if (r.menu && r.text.length + l.length <= 1024) r.text += l; }; // 1024: предел сообщения с кнопками
const limited = (key, max) => { const n = (hits.get(key) || 0) + 1; hits.set(key, n); return n > max; };
const body = async (req, max) => { const b = JSON.parse(await read(req, max)); if (!b || typeof b !== 'object') throw new SyntaxError('body'); return b; };
const ip = (req) => String(req.headers['x-forwarded-for'] || req.socket.remoteAddress).split(',').pop().trim();
const STATUS = { cooking: ['подтверждён оператором, готовится', 'расталды, дайындалып жатыр', 'is confirmed by the operator and being prepared'], sent: ['в пути', 'жолда', 'is on the way'], done: ['выполнен. Спасибо!', 'орындалды. Рахмет!', 'is completed. Thank you!'], cancelled: ['отменён оператором', 'оператор тоқтатты', 'is cancelled by the operator'] };

export const server = createServer(async (req, res) => {
  for (const [k, v] of SAFE) res.setHeader(k, v);
  let url; try { url = new URL(req.url, 'http://x'); } catch { return json(res, 400, { error: 'bad request' }); } // кривой адрес не должен ронять сервер
  const path = url.pathname;
  try {
    if (req.method === 'GET' && PAGES[path]) { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return res.end(PAGES[path]); }
    if (req.method === 'GET' && /^\/assets\/(cut|scene|logo)\/[a-z0-9-]+\.webp$/i.test(path)) { let b; try { b = readFileSync(new URL('../public' + path, import.meta.url)); } catch { return json(res, 404, { error: 'not found' }); } res.writeHead(200, { 'content-type': 'image/webp', 'cache-control': 'public, max-age=604800' }); return res.end(b); }
    if (req.method === 'GET' && ASSETS[path]) { res.writeHead(200, { 'content-type': ASSETS[path][1], 'cache-control': /\.(woff2|bin)$/.test(path) ? 'public, max-age=86400' : 'no-cache' }); return res.end(ASSETS[path][0]); }
    if (path === '/health') return json(res, 200, { ok: true, storage: redisOn ? 'redis' : 'memory', whatsapp: wa.waOn(), voice: voiceOn, llm: llmOn });

    if (path === '/api/login' && req.method === 'POST') {
      if (!sameSite(req)) return json(res, 403, { error: 'origin' });
      const b = await body(req, 2048), r = await signIn(ip(req), b.login, b.password); if (r.cookie) res.setHeader('set-cookie', r.cookie);
      return json(res, r.code, { ok: r.code === 200 });
    }
    if (path === '/api/logout' && req.method === 'POST') { if (!sameSite(req)) return json(res, 403, { error: 'origin' }); res.setHeader('set-cookie', await signOut(req)); return json(res, 200, { ok: true }); }
    if (PANEL[path] && req.method === 'GET') {
      if (!(await signedIn(req))) { if (path !== '/panel') return json(res, 404, { error: 'not found' }); res.writeHead(302, { location: '/login', 'cache-control': 'no-store' }); return res.end(); }
      res.writeHead(200, { 'content-type': PANEL[path][1], 'cache-control': 'no-store' }); return res.end(PANEL[path][0]);
    }

    if (path === '/api/info') return json(res, 200, RESTAURANTS.map((r) => ({ name: r.name, about: [...WHY[r.name], toEn(WHY[r.name][0])], hours: hoursText(r.name), open: isOpen(r.name, nowMin()) })));

    if (path === '/api/wa-info') { if (limited('wi' + ip(req), 60)) return json(res, 429, { error: 'limit' }); await wa.sync(); return json(res, 200, { ok: wa.vonageReady() }); } // отвечает ли сейчас тестовый номер

    if (path === '/api/tale') return json(res, 200, cardsView({ ids: ['MK073', 'MK085', 'MK244'] }, ['kz', 'en'].includes(url.searchParams.get('lang')) ? url.searchParams.get('lang') : 'ru').items); // блюда из сцен на главной, цены из базы

    if (path === '/api/menu') { // страница ресторана: адреса, часы и всё меню по разделам, цены из базы
      const r = RESTAURANTS.find((x) => x.name === url.searchParams.get('r')); if (!r) return json(res, 404, { error: 'not found' });
      const lang = ['kz', 'en'].includes(url.searchParams.get('lang')) ? url.searchParams.get('lang') : 'ru', by = {};
      for (const m of MENU) if (m.restaurant === r.name) (by[m.kind] ??= []).push(m.id);
      for (const k in by) by[k].sort((a, b) => !hasPhoto(a) - !hasPhoto(b)); // сначала блюда с фото
      return json(res, 200, { name: r.name, branches: r.branches, groups: KIND_ORDER.filter((k) => by[k]).map((kind) => ({ kind, items: cardsView({ ids: by[kind] }, lang).items })) });
    }

    if (req.method === 'GET' && /^\/m\/[\w-]{22}$/.test(path)) { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' }); return res.end(WA_MENU); }
    if (path === '/api/wa-menu') { // корзина гостя WhatsApp на странице меню: доступ только по ключу из его же чата
      if (limited('mi' + ip(req), 300)) return json(res, 429, { error: 'limit' });
      const post = req.method === 'POST'; if (post && !sameSite(req)) return json(res, 403, { error: 'origin' });
      const b = post ? await body(req, 1024) : { t: url.searchParams.get('t') };
      if (!/^[\w-]{22}$/.test(b.t || '')) return json(res, 400, { error: 'bad request' });
      if (post && (typeof b.id !== 'string' || !Object.hasOwn(BY_ID, b.id) || !Number.isInteger(b.qty) || b.qty < 0 || b.qty > 50)) return json(res, 400, { error: 'bad act' });
      const id = await db.get('wm:' + b.t); if (!id) return json(res, 404, { error: 'expired' });
      await wa.sync();
      return lock('s:' + id, async () => {
        const s = await db.session(id); if (!s || s.mt !== b.t) return json(res, 404, { error: 'expired' });
        if (post) { setFromMenu(s, b.id, b.qty); s.last = Date.now(); await db.change(s.mask, () => {}, s); }
        const c = cartView(s); return json(res, 200, { lang: s.lang, placed: s.step === 'placed', groups: s.step === 'placed' ? [] : c.groups, phone: wa.phoneOf(id.split(':')[1]), done: MENU_DONE[s.lang] || MENU_DONE.ru });
      });
    }

    if (path === '/api/chat' && req.method === 'POST') {
      const b = await body(req, 8192);
      if (typeof b.id !== 'string' || !/^[a-z0-9-]{8,64}$/i.test(b.id) || typeof b.text !== 'string' || !b.text.trim()) return json(res, 400, { error: 'bad request' });
      if (b.requestId !== undefined && (typeof b.requestId !== 'string' || !/^[a-z0-9_-]{1,64}$/i.test(b.requestId))) return json(res, 400, { error: 'bad requestId' });
      if (limited('c' + b.id, 60) || limited('i' + ip(req), 300)) return json(res, 429, { text: 'Слишком много сообщений подряд, подождите минуту.', buttons: [] });
      let act; // нажатие на карточку или количество: принимаем только блюдо из базы
      if (b.act != null) { const { id, qty, add } = b.act; if (typeof id !== 'string' || !Object.hasOwn(BY_ID, id) || (qty != null && !(Number.isInteger(qty) && qty >= 0 && qty <= 50))) return json(res, 400, { error: 'bad act' }); act = { id, ...(qty != null && { qty }), ...(add === true && { add }) }; }
      return json(res, 200, await reply('web:' + b.id, 'web', act ? `${title(BY_ID[act.id])}${act.qty != null ? ` × ${act.qty}` : ''}` : b.text, act, false, b.lang, b.requestId, b.langExplicit));
    }
    if (path === '/api/voice' && req.method === 'POST') { // голосовое из веб-чата: распознаём и отвечаем как на обычный текст
      const id = url.searchParams.get('id') || '', type = String(req.headers['content-type'] || '');
      if (!/^[a-z0-9-]{8,64}$/i.test(id) || !AUDIO[type.split(';')[0].trim()]) return json(res, 400, { error: 'bad request' });
      if (limited('v' + id, 12) || limited('vi' + ip(req), 60)) return json(res, 429, { error: 'limit' });
      const heard = await transcribe(await read(req, 3e6), type);
      if (heard == null) return json(res, 503, { error: 'voice' }); if (!/[\p{L}\d]/u.test(heard)) return json(res, 422, { error: 'unheard' });
      return json(res, 200, { heard, ...(await reply('web:' + id, 'web', heard, undefined, true, url.searchParams.get('lang'))) });
    }
    if (path === '/api/events') { const id = url.searchParams.get('id') || ''; return json(res, 200, /^[a-z0-9-]{8,64}$/i.test(id) && !limited('e' + ip(req), 300) ? await db.drain('web:' + id) : []); }

    if (path === '/webhook') await wa.sync();
    if (path === '/webhook' && req.method === 'GET') { const c = wa.verify(url.searchParams); res.writeHead(c ? 200 : 403, { 'content-type': 'text/plain' }); return res.end(c || 'forbidden'); }
    if (path === '/webhook' && req.method === 'POST') {
      const raw = await read(req, 1e6);
      const own = wa.signed(raw, req.headers, url.searchParams); if (!own.length) { console.error('webhook отклонён: ключ в адресе не наш', raw.length); return json(res, 401, { error: 'signature' }); }
      const msgs = wa.incoming(JSON.parse(raw), own); // отвечаем Meta в конце: на Vercel сервер засыпает сразу после ответа
      await Promise.all(msgs.map(async (m) => {
        if (!(await db.once(m.id))) return;
        if (limited('w' + m.from, 60)) return;
        if (m.number === 'vonage' && /^\s*join \w+ \w+\s*$/i.test(m.text || '')) return; // код входа в песочницу: на него отвечает сама Vonage
        if (m.number === 'vonage') { // бережём общий лимит песочницы: гостю до 40 ответов в сутки, последний ответ ведёт в веб-чат
          const n = await db.count('vq:' + m.from, 86400), last = wa.vonageLeft() === 1; if (n > 41 && !last) return;
          if (n > 40 || last) { const u = `https://${req.headers.host}`; await toGuest(`wa:vonage:${m.from}`, { text: `В тестовом WhatsApp закончился лимит сообщений. Тот же бот отвечает здесь без ограничений: ${u}\n\nWhatsApp лимиті бітті, бот осында жауап береді: ${u}\n\nThe WhatsApp test limit is over, the same bot answers here: ${u}`, buttons: [] }); return; }
        }
        let r, text = m.text, voice = false;
        if (!text && m.audio && wa.SANDBOX.has(m.number)) return wa.noVoice(m.number); // файл не получить, а ответ потратил бы сообщение из лимита
        if (!text && m.audio) { const a = await wa.media(m.number, m.audio).catch(() => null); text = a && await transcribe(a.data, a.type); voice = true; if (!/[\p{L}\d]/u.test(text || '')) text = null; }
        if (text) { r = await reply(`wa:${m.number}:${m.from}`, 'whatsapp', text, m.pick && Object.hasOwn(BY_ID, m.pick) ? { id: m.pick } : undefined, voice); withMenu(r, String(req.headers.host || '')); if (voice) r.text = `«${text}»\n\n${r.text}`; }
        else if (voice) r = { text: 'Не удалось разобрать голосовое. Напишите, пожалуйста, текстом.\nДауыстық хабарды түсіне алмадым, мәтінмен жазыңызшы.\nI could not make out the voice message, please type it.', buttons: [] };
        else r = { text: 'Понимаю текст и голосовые. Напишите, чего хочется, сколько вас и бюджет.\nМәтін мен дауыстық хабарды түсінемін.\nI understand text and voice messages.', buttons: [] };
        const id = `wa:${m.number}:${m.from}`;
        const accepted = await toGuest(id, r);
        if (accepted && r.waAttempt) await lock('s:' + id, async () => {
          // Пока шла отправка, гость мог изменить заказ или запросить новое резюме.
          const current = await db.session(id);
          if (current?.pending?.waAttempt !== r.waAttempt) return;
          current.pending.waAccepted = true;
          await db.change(current.mask, () => {}, current);
        });
      }).map((p) => p.catch((e) => console.error('webhook', e.message))));
      return json(res, 200, { ok: true });
    }

    if (path.startsWith('/api/admin')) {
      if (limited('a' + ip(req), 200)) return json(res, 429, { error: 'limit' });
      if (!(await signedIn(req))) return json(res, 401, { error: 'login' });
      if (req.method !== 'GET' && !sameSite(req)) return json(res, 403, { error: 'origin' });
      await wa.sync();
      if (path === '/api/admin/data') { const d = await db.data(), orders = d.orders.slice(0, 100); const top = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 12); return json(res, 200, { orders, extraSummary: extraSummary(orders), requests: d.requests.slice(0, 40), stats: d.stats, queries: top(d.queries), notFound: top(d.notFound), wa: { numbers: wa.list(), verify: wa.verifyToken, temporary: !durable }, restaurants: RESTAURANTS.map((r) => r.name), chats: d.chats.map((c) => ({ id: c.id, channel: c.channel, cafe: c.cafe || null, rests: c.rests || [], last: c.last, need: c.need, orders: c.orders, count: c.count || 0, preview: c.preview || '' })) }); }
      if (path === '/api/admin/chat') { const c = await db.chat(url.searchParams.get('id')); return c ? json(res, 200, { ...c, online: Boolean(await db.live(c.id)) }) : json(res, 404, { error: 'not found' }); }
      if (path === '/api/admin/message' && req.method === 'POST') { // ответ оператора гостю
        const b = await body(req, 8192), text = typeof b.text === 'string' ? b.text.trim().slice(0, 1000) : '', c = await db.chat(String(b.chat)), id = c && (await db.live(c.id));
        if (!text || !c) return json(res, 400, { error: 'bad' });
        if (!id) return json(res, 409, { error: 'offline' });
        if (!(await tell(id, 'Оператор: ' + text))) return json(res, 502, { error: 'send' });
        await db.change(c.id, (store) => { store.say(c.id, c.channel, 'operator', hide(text)).need = false; }); return json(res, 200, { ok: true });
      }
      if (path === '/api/admin/whatsapp' && req.method === 'POST') { // подключить номер
        const b = await body(req, 8192); if (b.cafe && !RESTAURANTS.some((r) => r.name === b.cafe)) return json(res, 400, { error: 'Такого ресторана нет в базе.' });
        const local = /^(localhost|127\.)/.test(req.headers.host || '');
        const origin = `${local ? 'http' : 'https'}://${req.headers.host}`;
        try { if (b.kind === 'd360') await wa.connect360(b, origin); else if (b.kind === 'vonage') await wa.connectVonage(b, origin); else await wa.connect(b); } catch (e) { return json(res, 400, { error: e.message }); }
        return json(res, 200, { ok: true });
      }
      if (path === '/api/admin/whatsapp/remove' && req.method === 'POST') { const b = await body(req, 1024); return (await wa.disconnect(String(b.id))) ? json(res, 200, { ok: true }) : json(res, 400, { error: 'Номер из настроек сервера отключается в .env.' }); }
      if (path === '/api/admin/status' && req.method === 'POST') {
        const b = await body(req, 1024), o = (await db.data()).orders.find((x) => x.no === b.no);
        if (!o || typeof b.status !== 'string' || !Object.hasOwn(STATUS, b.status)) return json(res, 400, { error: 'bad' });
        const id = await db.live(o.user), text = o.lang === 'en' ? `Order No. ${o.no} ${STATUS[b.status][2]}` : o.lang === 'kz' ? `№${o.no} тапсырыс: ${STATUS[b.status][1]}` : `Заказ №${o.no} ${STATUS[b.status][0]}`;
        // Проверка и запись в одном db.change под блокировкой данных.
        const result = await db.change(o.user, (store) => {
          const order = store.data.orders.find((x) => x.no === o.no);
          if (!order) return { error: 'Заказ недоступен' };
          if (order.status === b.status) {
            if (b.fee != null && order.confirmedFee !== b.fee) return { error: 'Тариф уже подтверждён' };
            return {}; // повтор без уведомления
          }
          const next = { new: ['cooking', 'cancelled'], cooking: [order.type === 'delivery' ? 'sent' : 'done'], sent: ['done'] };
          if (!next[order.status]?.includes(b.status)) return { error: 'Недопустимый переход статуса' };
          let message = text;
          if (order.limit != null && order.courier > 0 && b.status !== 'cancelled') {
            if (order.confirmedFee == null) {
              if (b.status !== 'cooking' || !Number.isSafeInteger(b.fee) || b.fee < order.courier || order.total + b.fee > order.limit) {
                return { error: 'Проверьте тариф и лимит. При превышении согласуйте новый заказ в чате.' };
              }
              order.confirmedFee = b.fee;
              message += ` · ${order.total + b.fee} ₸`;
            } else if (b.fee != null) {
              return { error: 'Тариф уже подтверждён' };
            }
          }
          order.status = b.status;
          if (id) store.say(order.user, order.channel, 'bot', message);
          return { message };
        });
        if (result.error) return json(res, 400, result);
        if (id && result.message) await tell(id, result.message);
        return json(res, 200, { ok: true });
      }
    }
    json(res, 404, { error: 'not found' });
  } catch (e) {
    if (!(e instanceof SyntaxError) && e.code !== 413) console.error(e);
    if (!res.headersSent) json(res, e instanceof SyntaxError ? 400 : e.code === 413 ? 413 : 500, { error: 'error', text: 'Что-то пошло не так, напишите ещё раз, пожалуйста.', buttons: [] });
  }
});
if (process.env.NODE_ENV !== 'test' && !process.env.VERCEL) server.listen(PORT, () => {
  console.log(`Веб-чат: http://localhost:${PORT}\nПанель:  http://localhost:${PORT}/login${process.env.ADMIN_KEY ? '' : `  (логин ${LOGIN}, пароль на этот запуск: ${PASSWORD})`}\nWhatsApp: ${wa.waOn() ? 'подключён' : 'не подключён, добавьте номер в панели'}, языковая модель: ${llmOn ? 'включена' : 'нет ключа, работаем по правилам'}`);
});
