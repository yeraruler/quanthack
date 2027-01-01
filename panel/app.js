// Панель ресторана: заказы, история чатов, аналитика. Гости обезличены на сервере.
const app = document.getElementById('app');
const el = (t, c, ...kids) => { const e = document.createElement(t); if (c) e.className = c; e.append(...kids.filter((k) => k != null && k !== false)); return e; };
const icon = (n, c = 'i') => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); s.setAttribute('class', c); s.setAttribute('aria-hidden', 'true'); u.setAttribute('href', '/assets/icons.svg#' + n); s.append(u); return s; };
const button = (c, fn, ...kids) => { const b = el('button', c, ...kids); b.type = 'button'; b.onclick = fn; return b; };
const money = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') + '\u00a0₸';
const time = (t) => new Date(t).toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' });
const day = (t) => (new Date(t).toDateString() === new Date().toDateString() ? 'Сегодня' : new Date(t).toLocaleDateString('ru', { day: 'numeric', month: 'long' }));
const stamp = (t) => (day(t) === 'Сегодня' ? time(t) : new Date(t).toLocaleDateString('ru', { day: 'numeric', month: 'short' }));
const ST = { new: 'Новый', cooking: 'Готовится', sent: 'В пути', done: 'Выполнен', cancelled: 'Отменён' }, PAY = { cash: 'наличные', card: 'карта', kaspi: 'Kaspi' }, CH = (c) => (c === 'whatsapp' ? 'WhatsApp' : 'Веб-чат');
let data = null, last = '', view = 'orders', open = null, chat = null, filter = 'all', cafe = '', find = '', orderFilter = 'live', ui = null;
const api = (p, o = {}) => fetch('/api/admin/' + p, { ...o, headers: { 'content-type': 'application/json' } }).then((r) => { if (r.status === 401) login(); return r; });
const card = (c, ...k) => el('section', 'bg-card rounded-3xl p-5 ' + c, ...k);

const logo = (c) => { const e = el('img', c); e.src = '/assets/emblem-app.svg'; e.alt = ''; return e; };
const login = () => location.replace('/login');
function shell() {
  const tabs = { orders: ['receipt-text', 'Заказы'], chats: ['messages-square', 'Чаты'], stats: ['chart-column', 'Аналитика'], wa: ['smartphone', 'WhatsApp'] };
  ui = { tab: {}, main: el('main', 'min-h-0 min-w-0 flex-1 flex flex-col') };
  const nav = el('nav', 'flex md:grid gap-1 content-start min-w-0 max-md:flex-1 max-md:grid max-md:grid-cols-[repeat(4,auto)]', ...Object.entries(tabs).map(([k, [i, n]]) => (ui.tab[k] = button('tab sect', () => { view = k; draw(); }, icon(i), n, el('span', 'badge ml-auto')))));
  nav.setAttribute('aria-label', 'Разделы');
  const out = button('tab flex-none max-md:w-11 max-md:px-0 max-md:justify-center', async () => { await fetch('/api/logout', { method: 'POST' }).catch(() => null); location.replace('/'); }, icon('log-out'), el('span', 'max-md:sr-only', 'Выйти'));
  const th = el('div', 'flex gap-1 rounded-2xl p-1 bg-black/20 mt-auto max-md:hidden'), paint = () => th.replaceChildren(...[['auto', 'monitor', 'Как на устройстве'], ['light', 'sun', 'Светлая'], ['dark', 'moon', 'Тёмная']].map(([k, i, n]) => { const b = button('tab flex-1 justify-center px-0! min-h-10!' + (mkTheme.get() === k ? ' on' : ''), () => { mkTheme.set(k); paint(); }, icon(i)); b.title = n; b.setAttribute('aria-label', 'Тема: ' + n); return b; })); paint();
  app.replaceChildren(el('div', 'h-full flex flex-col md:flex-row', el('aside', 'bg-deep text-white flex-none md:w-60 p-3 md:p-4 flex md:flex-col gap-2 md:gap-5', el('h1', 'flex items-center gap-2 font-extrabold text-lg max-md:hidden', logo('w-12 h-12 rounded-2xl'), 'MK Family'), nav, th, out), ui.main));
}

// ---------- заказы ----------
async function setStatus(o, status) {
  let fee;
  if (status === 'cooking' && o.limit != null && o.courier && o.confirmedFee == null) {
    const input = prompt(`Уточнённая стоимость всех курьеров, от ${money(o.courier)} до ${money(o.limit - o.total)}`);
    if (input == null) return;
    fee = Number(input);
  }
  const r = await api('status', { method: 'POST', body: JSON.stringify({ no: o.no, status, fee }) });
  if (!r.ok) alert((await r.json()).error);
  load();
}
function order(o) {
  const next = { new: [['cooking', 'Подтвердить'], ['cancelled', 'Отменить']], cooking: [[o.type === 'delivery' ? 'sent' : 'done', o.type === 'delivery' ? 'Курьер выехал' : 'Выдан']], sent: [['done', 'Доставлен']] }[o.status];
  return card('flex flex-col gap-3', el('div', 'flex items-center gap-3', el('h3', 'font-bold text-lg', '№' + o.no), el('span', 'st ' + o.status, ST[o.status]), el('b', 'ml-auto text-lg tabular-nums', money(o.total))),
    o.courier > 0 && el('p', 'font-semibold', o.confirmedFee == null ? `С доставкой от ${money(o.minimum)}` : `С доставкой ${money(o.total + o.confirmedFee)}`),
    ...o.groups.map((g) => el('div', '', el('div', 'font-semibold', g.restaurant, el('span', 'font-normal text-mut', g.delivery == null ? '' : g.delivery ? `, курьер от ${money(g.delivery)}` : ', доставка бесплатная')), ...g.items.map((i) => el('div', 'it', el('span', '', `${i.name} × ${i.qty}`), el('span', '', money(i.price * i.qty)))))),
    el('ul', 'grid gap-1.5 text-[15px]', ...[['clock', o.when], [o.type === 'delivery' ? 'map-pin' : 'store', `${o.type === 'delivery' ? 'Доставка' + (o.zone === 'suburb' ? ' за город' : ' по городу') : 'Самовывоз'}: ${o.address}`], ['wallet', PAY[o.pay] || o.pay]].map(([i, t]) => el('li', 'flex gap-2.5', icon(i, 'i text-link'), el('span', 'min-w-0 wrap-anywhere', t)))),
    o.notes.length > 0 && el('p', 'rounded-2xl bg-saf-soft px-4 py-2.5 font-semibold text-[15px]', o.notes.join('; ')),
    el('div', 'flex flex-wrap gap-2 mt-auto', ...(next || []).map(([s, t], i) => button(i ? 'btn-line' : 'btn-main', () => setStatus(o, s), t)), data.chats.some((c) => c.id === o.user) && button('btn-line', () => { view = 'chats'; filter = 'all'; find = ''; pickChat(o.user); }, icon('messages-square'), 'Чат')),
    el('p', 'text-[14px] text-mut', `${CH(o.channel)}, ${o.user}, ${day(o.created).toLowerCase()} в ${time(o.created)}`));
}
function orders() {
  const live = data.orders.filter((o) => !['done', 'cancelled'].includes(o.status)), list = orderFilter === 'live' ? live : data.orders;
  const f = (k, t) => button('chip' + (orderFilter === k ? ' on' : ''), () => { orderFilter = k; draw(); }, t);
  return el('div', 'scroll p-4 md:p-7', el('div', 'flex flex-wrap items-center gap-2 mb-5', el('h2', 'text-2xl font-bold mr-3', 'Заказы'), f('live', `В работе: ${live.length}`), f('all', `Все: ${data.orders.length}`)),
    list.length ? el('div', 'grid gap-4 grid-cols-[repeat(auto-fill,minmax(min(100%,340px),1fr))]', ...list.map(order)) : card('text-center text-mut py-14', orderFilter === 'live' ? 'Все заказы обработаны.' : 'Заказов пока нет. Оформите тестовый в веб-чате.'));
}

// ---------- чаты ----------
async function pickChat(id) { open = id; chat = null; draw(); await loadChat(); }
async function loadChat() { if (!open) return; try { const r = await api('chat?id=' + encodeURIComponent(open)); if (!r.ok) return; const c = await r.json(); if (c.id !== open) return; const fresh = !chat || chat.msgs.length !== c.msgs.length || chat.last !== c.last || chat.online !== c.online; chat = c; if (fresh && view === 'chats') drawTalk(); } catch { /* нет сети */ } }
function chatList() {
  const need = data.chats.filter((c) => c.need).length, f = (k, t) => button('chip' + (filter === k ? ' on' : ''), () => { filter = k; drawList(); }, t);
  const list = data.chats.filter((c) => (filter === 'need' ? c.need : filter === 'order' ? c.orders.length : filter === 'wa' ? c.channel === 'whatsapp' : true) && (!cafe || c.cafe === cafe || c.rests.includes(cafe)) && (!find || `${c.id} ${c.preview} ${c.orders.join(' ')}`.toLowerCase().includes(find)));
  ui.chips.replaceChildren(f('all', 'Все'), f('need', `Нужен оператор: ${need}`), f('order', 'С заказом'), f('wa', 'WhatsApp'));
  ui.list.replaceChildren(...(list.length ? list.map((c) => { const b = button('row' + (c.id === open ? ' on' : ''), () => pickChat(c.id), el('div', `w-11 h-11 rounded-2xl grid place-items-center flex-none ${c.channel === 'whatsapp' ? 'bg-tint' : 'bg-tint'}`, icon(c.need ? 'headset' : 'messages-square')), el('div', 'min-w-0 flex-1', el('div', 'flex justify-between gap-2', el('b', '', c.id), el('span', 'text-[14px] text-mut tabular-nums', stamp(c.last))), el('p', 'truncate text-[15px] text-mut', c.preview), el('div', 'flex flex-wrap gap-1.5 mt-1', c.need && el('span', 'st new', 'Нужен оператор'), ...c.orders.slice(-2).map((n) => el('span', 'st done', 'Заказ №' + n)), ...(c.cafe ? [c.cafe] : c.rests.slice(0, 2)).map((n) => el('span', 'st', n))))); if (c.id === open) b.setAttribute('aria-current', 'true'); return b; }) : [el('p', 'text-mut p-4', data.chats.length ? 'Ничего не нашлось.' : 'Диалогов пока нет.')]));
}
const drawList = () => chatList();
function drawTalk() {
  const t = ui.talk; if (!t) return; ui.chats.classList.toggle('talking', !!open); ui.left.classList.toggle('max-md:hidden', !!open); t.classList.toggle('max-md:hidden', !open);
  if (!open) return t.replaceChildren(el('div', 'm-auto text-center text-mut grid justify-items-center gap-3 p-6', icon('messages-square', 'i w-10! h-10!'), 'Выберите диалог слева, чтобы прочитать переписку.'));
  if (!chat) return t.replaceChildren(el('p', 'm-auto text-mut', 'Загружаю переписку…'));
  const draft = t.querySelector('input')?.value || '', focused = document.activeElement === t.querySelector('input');
  const back = button('step md:hidden', () => { open = null; chat = null; draw(); }, icon('arrow-left')); back.setAttribute('aria-label', 'К списку');
  const body = el('div', 'scroll flex-1 flex flex-col gap-2 p-4 md:px-7 bg-page'); let d = '';
  chat.msgs.forEach((m) => {
    if (day(m.at) !== d) { d = day(m.at); body.append(el('div', 'self-center text-[14px] text-mut font-semibold py-1', d)); }
    const who = { guest: 'Гость', bot: 'Бот', operator: 'Оператор' }[m.from], b = el('div', `m ${m.from === 'guest' ? 'b' : m.from === 'operator' ? 'ev self-end rounded-br-md' : 'u'}`);
    m.text.split(/(\*[^*\n]+\*)/).forEach((p) => b.append(/^\*[^*]+\*$/.test(p) ? el('b', '', p.slice(1, -1)) : p));
    if (m.cards) b.append(el('div', 'mt-2 pt-2 border-t border-white/25 text-[14px] flex items-center gap-1.5', icon('layout-grid', 'i w-4! h-4!'), `Окно с вариантами: ${m.cards}`));
    body.append(b, el('div', `text-[13px] text-mut -mt-1 mb-1 ${m.from === 'guest' ? 'self-start pl-3' : 'self-end pr-3'}`, `${who}, ${time(m.at)}`));
  });
  const inp = el('input', 'flex-1 min-w-0 rounded-xl border border-line px-5 min-h-12 placeholder:text-mut'), go = el('button', 'btn-main max-sm:px-4', icon('send'), el('span', 'max-sm:sr-only', 'Ответить')), err = el('p', 'text-bad font-semibold px-5 pb-3'); err.hidden = true; err.setAttribute('role', 'alert');
  inp.placeholder = chat.online ? 'Ответить гостю от имени оператора' : 'Гость ушёл из чата, ответить уже нельзя'; inp.setAttribute('aria-label', 'Ответ гостю'); inp.maxLength = 1000; inp.disabled = go.disabled = !chat.online; inp.value = draft;
  const form = el('form', 'flex gap-2 p-4 bg-card', inp, go); form.onsubmit = async (e) => { e.preventDefault(); const text = inp.value.trim(); if (!text) return; go.disabled = true; const r = await api('message', { method: 'POST', body: JSON.stringify({ chat: open, text }) }).catch(() => null); go.disabled = false; if (r?.ok) { inp.value = ''; await loadChat(); load(); } else { err.textContent = r?.status === 409 ? 'Гость уже не в чате: диалог закрылся после перезапуска сервера.' : 'Не отправилось. Попробуйте ещё раз.'; err.hidden = false; } };
  t.replaceChildren(el('div', 'flex items-center gap-3 px-4 md:px-7 py-3.5 bg-card border-b border-line', back, el('div', 'min-w-0', el('h3', 'font-bold', chat.id), el('p', 'text-[14px] text-mut', `${CH(chat.channel)}${chat.cafe ? ', ' + chat.cafe : ''}, сообщений: ${chat.msgs.length}${chat.orders.length ? ', заказы: №' + chat.orders.join(', №') : ''}`)), chat.need && el('span', 'st new ml-auto', 'Нужен оператор')), body, form, err);
  body.scrollTop = body.scrollHeight; if (focused) inp.focus();
}
function chats() {
  const s = el('input', 'w-full rounded-xl border border-line bg-card pl-11 pr-4 min-h-11 placeholder:text-mut'); s.type = 'search'; s.placeholder = 'Гость, текст или номер заказа'; s.setAttribute('aria-label', 'Поиск по чатам'); s.value = find; s.oninput = () => { find = s.value.trim().toLowerCase(); drawList(); };
  ui.chips = el('div', 'flex flex-wrap gap-1.5'); ui.list = el('div', 'scroll overflow-x-hidden! flex-1 grid grid-cols-[minmax(0,1fr)] content-start gap-1 -mx-2'); ui.talk = el('div', 'flex-1 min-w-0 min-h-0 flex flex-col bg-page');
  ui.left = el('div', 'w-full md:w-[360px] flex-none min-h-0 flex flex-col gap-3 bg-card p-4 md:border-r border-line', el('h2', 'text-2xl font-bold', 'История чатов'), el('div', 'relative', icon('search', 'i absolute left-4 top-3 text-mut'), s), pickCafe(cafe, 'Все кафе', (v) => { cafe = v; drawList(); }), ui.chips, ui.list);
  return (ui.chats = el('div', 'flex-1 min-h-0 flex', ui.left, ui.talk));
}

function pickCafe(value, all, fn) {
  const s = el('select', 'field w-full', new Option(all, ''), ...data.restaurants.map((n) => new Option(n, n))); s.value = value; s.setAttribute('aria-label', 'Кафе'); s.onchange = () => fn(s.value); return s;
}

// ---------- WhatsApp ----------
function numbersList() {
  const w = data.wa; ui.wa.replaceChildren(...(w.numbers.length ? w.numbers.map((n) => {
    const err = el('p', 'text-bad font-semibold text-[15px]', n.error); err.hidden = !n.error;
    const off = n.from === 'panel' && button('btn-line ml-auto', async (e) => { if (!off.dataset.sure) { off.dataset.sure = 1; off.textContent = 'Точно отключить?'; return; } off.disabled = true; await api('whatsapp/remove', { method: 'POST', body: JSON.stringify({ id: n.id }) }).catch(() => null); load(); }, 'Отключить');
    return card('flex flex-col gap-2', el('div', 'flex items-center gap-3', el('div', 'w-11 h-11 rounded-2xl grid place-items-center flex-none bg-tint', icon('smartphone')), el('div', 'min-w-0', el('h3', 'font-bold', n.phone || 'Номер из настроек сервера'), el('p', 'text-[14px] text-mut', n.cafe || 'Все 8 ресторанов')), off),
      el('p', 'text-[15px] ' + (n.lastIn ? 'text-ok font-semibold' : 'text-mut'), n.lastIn ? `Работает. Последнее сообщение: ${stamp(n.lastIn)}` : 'Ключи приняты. Сообщений ещё не было: напишите на этот номер из WhatsApp.'), n.max && el('p', 'text-[15px] ' + (n.max - n.sent < 6 ? 'text-bad font-semibold' : 'text-mut'), `Отправлено ${n.sent} из ${n.max} сообщений песочницы`), n.hook && el('div', 'grid gap-1', el('span', 'font-semibold text-[15px]', 'Вставьте этот адрес в Vonage в оба поля, Inbound и Status'), el('code', 'rounded-2xl bg-soft px-4 py-2.5 text-[15px] wrap-anywhere select-all', location.origin + n.hook)), err, el('p', 'text-[14px] text-mut', `Токен ${n.token}${n.name ? ', ' + n.name : ''}`));
  }) : [card('text-mut', 'Пока ни одного номера. Подключите песочницу, и чаты из WhatsApp появятся в разделе «Чаты».')]));
}
function whatsapp() {
  const local = !location.protocol.startsWith('https'), f = {};
  const field = (k, name, hint, type = 'text') => { const i = f[k] = el('input', 'field w-full'); i.type = type; i.autocomplete = 'off'; i.spellcheck = false; i.name = 'wa-' + k; return el('label', 'grid gap-1', el('span', 'font-semibold', name), el('span', 'text-[14px] text-mut', hint), i); };
  const copy = (name, text) => { const b = button('btn-line flex-none px-4', async () => { try { await navigator.clipboard.writeText(text); b.lastChild.textContent = 'Скопировано'; } catch { getSelection().selectAllChildren(v); } }, icon('copy'), el('span', '', 'Копировать')), v = el('code', 'min-w-0 flex-1 wrap-anywhere text-[15px]', text); return el('div', 'grid gap-1', el('span', 'font-semibold', name), el('div', 'flex items-center gap-3 rounded-2xl bg-soft px-4 py-2.5', v, b)); };
  let own = ''; const sel = pickCafe('', 'Все 8 ресторанов (один общий номер)', (v) => { own = v; });
  const go = el('button', 'btn-main', 'Проверить и подключить'), msg = el('p', 'font-semibold'); msg.hidden = true; msg.setAttribute('role', 'status');
  const form = el('form', 'bg-card rounded-3xl p-5 grid gap-4', el('h3', 'font-bold text-lg', '2. Подключите номер'), el('label', 'grid gap-1', el('span', 'font-semibold', 'Кафе'), el('span', 'text-[14px] text-mut', 'Для одного кафе бот начнёт подбор с его меню'), sel),
    field('phoneId', 'Phone number ID', 'WhatsApp → API Setup, под тестовым номером'), field('token', 'Access token', 'Там же, кнопка Generate access token', 'password'), field('secret', 'App secret', 'App settings → Basic → Show', 'password'), field('waba', 'WhatsApp Business Account ID, необязательно', 'API Setup. Нужен, если сообщения не приходят'), go, msg);
  form.onsubmit = async (e) => {
    e.preventDefault(); go.disabled = true; go.textContent = 'Проверяю в Meta…'; msg.hidden = true;
    const r = await api('whatsapp', { method: 'POST', body: JSON.stringify({ cafe: own, ...Object.fromEntries(Object.entries(f).map(([k, i]) => [k, i.value])) }) }).catch(() => null), j = await r?.json().catch(() => null);
    go.disabled = false; go.textContent = 'Проверить и подключить'; msg.hidden = false; msg.className = 'font-semibold ' + (r?.ok ? 'text-ok' : 'text-bad'); msg.textContent = r?.ok ? 'Ключи верные, номер подключён. Осталось настроить webhook, шаг 3.' : j?.error || 'Нет связи с сервером.';
    if (r?.ok) { for (const i of Object.values(f)) i.value = ''; load(); }
  };
  const step = (title, ...k) => card('grid gap-3', el('h3', 'font-bold text-lg', title), ...k);
  const link = (t, href) => { const a = el('a', 'text-link font-semibold underline', t); a.href = href; a.target = '_blank'; a.rel = 'noopener'; return a; };
  // быстрый способ: песочница 360dialog, нужен один ключ
  let own2 = ''; const k360 = el('input', 'field w-full'), go360 = el('button', 'btn-main', 'Подключить'), msg360 = el('p', 'font-semibold'); k360.type = 'password'; k360.autocomplete = 'off'; k360.name = 'wa-360'; msg360.hidden = true; msg360.setAttribute('role', 'status');
  const form360 = el('form', 'grid gap-3', el('label', 'grid gap-1', el('span', 'font-semibold', 'Ключ из ответа'), el('span', 'text-[14px] text-mut', 'Скопируйте его из сообщения 360dialog целиком'), k360), el('label', 'grid gap-1', el('span', 'font-semibold', 'Кафе'), pickCafe('', 'Все 8 ресторанов', (v) => { own2 = v; })), go360, msg360);
  form360.onsubmit = async (e) => {
    e.preventDefault(); go360.disabled = true; go360.textContent = 'Подключаю…'; msg360.hidden = true;
    const r = await api('whatsapp', { method: 'POST', body: JSON.stringify({ kind: 'd360', token: k360.value, cafe: own2 }) }).catch(() => null), j = await r?.json().catch(() => null);
    go360.disabled = false; go360.textContent = 'Подключить'; msg360.hidden = false; msg360.className = 'font-semibold ' + (r?.ok ? 'text-ok' : 'text-bad'); msg360.textContent = r?.ok ? 'Готово. Напишите боту в том же чате WhatsApp, например «Хочу плов».' : j?.error || 'Нет связи с сервером.'; if (r?.ok) { k360.value = ''; load(); }
  };
  const start = link('Открыть WhatsApp и отправить START', 'https://wa.me/551146733492?text=START'); start.className = 'btn-main';
  const fast = card('grid gap-4', el('h3', 'font-bold text-lg', 'Быстрый способ: песочница 360dialog'), el('p', '', 'Бесплатно и без регистрации. Отправьте START со своего телефона, в ответ придёт ключ. Вставьте его сюда, остальное панель настроит сама.'), start, form360, el('p', 'rounded-2xl bg-saf-soft px-4 py-2.5 text-[15px]', 'Песочница отвечает только вашему телефону и отправляет не больше 25 сообщений. Берегите их для видео.'));
  ui.wa = el('div', 'grid gap-3 content-start');
  // песочница Vonage: ключ, секрет и номер из кабинета
  const vf = {}, vin = (k, name, hint, type = 'text') => { const i = vf[k] = el('input', 'field w-full'); i.type = type; i.autocomplete = 'off'; i.spellcheck = false; i.name = 'vonage-' + k; return el('label', 'grid gap-1', el('span', 'font-semibold', name), el('span', 'text-[14px] text-mut', hint), i); };
  const vgo = el('button', 'btn-main', 'Подключить'), vmsg = el('p', 'font-semibold'); vmsg.hidden = true; vmsg.setAttribute('role', 'status');
  const vform = el('form', 'grid gap-3', vin('key', 'API key', 'Главная страница кабинета Vonage'), vin('secret', 'API secret', 'Там же, рядом с ключом', 'password'), vin('phone', 'Номер песочницы', 'Страница Messages Sandbox, 11 цифр целиком'), vgo, vmsg);
  vform.onsubmit = async (e) => {
    e.preventDefault(); vgo.disabled = true; vgo.textContent = 'Подключаю…'; vmsg.hidden = true;
    const r = await api('whatsapp', { method: 'POST', body: JSON.stringify({ kind: 'vonage', cafe: '', ...Object.fromEntries(Object.entries(vf).map(([k, i]) => [k, i.value])) }) }).catch(() => null), j = await r?.json().catch(() => null);
    vgo.disabled = false; vgo.textContent = 'Подключить'; vmsg.hidden = false; vmsg.className = 'font-semibold ' + (r?.ok ? 'text-ok' : 'text-bad'); vmsg.textContent = r?.ok ? 'Ключи верные. Теперь скопируйте адрес из «Подключённых номеров» в Vonage.' : j?.error || 'Нет связи с сервером.'; if (r?.ok) { for (const i of Object.values(vf)) i.value = ''; load(); }
  };
  const vonage = card('grid gap-4', el('h3', 'font-bold text-lg', 'Песочница Vonage, до 100 сообщений в месяц'), el('p', '', 'Нужна бесплатная регистрация. Откройте ', link('страницу Messages Sandbox', 'https://dashboard.nexmo.com/messages/sandbox'), ' и отправьте с телефона код, который там показан. Потом вставьте сюда ключи.'), vform);
  const meta = el('details', 'max-w-[1200px] mt-6', el('summary', 'cursor-pointer font-bold text-lg py-2 mb-2', 'Другой способ: тестовый номер Meta'), el('div', 'grid gap-4 xl:grid-cols-2 items-start',
    el('div', 'grid gap-4', step('1. Создайте тестовый номер', el('p', '', 'Откройте ', link('developers.facebook.com', 'https://developers.facebook.com/apps'), ', создайте приложение и добавьте WhatsApp. На странице API Setup будет бесплатный тестовый номер. Там же в поле To добавьте свой телефон, иначе бот не сможет вам ответить.'), el('p', 'rounded-2xl bg-saf-soft px-4 py-2.5 text-[15px]', 'Настоящий номер MK Family подключать нельзя, это запрещено правилами кейса.')), form),
    el('div', 'grid gap-4', step('3. Вставьте webhook в Meta', el('p', '', 'WhatsApp → Configuration → Webhook → Edit. После сохранения подпишитесь на поле messages.'), copy('Callback URL', location.origin + '/webhook'), copy('Verify token', data.wa.verify),
      local && el('p', 'rounded-2xl bg-saf-soft px-4 py-2.5 text-[15px]', 'Сейчас панель открыта без https. Meta принимает только публичный адрес https: откройте панель по ссылке с Vercel и скопируйте адрес там.')))));
  const box = el('div', 'scroll p-4 md:p-7', el('h2', 'text-2xl font-bold mb-5', 'WhatsApp'), el('div', 'grid gap-4 xl:grid-cols-2 items-start max-w-[1200px]', el('div', 'grid gap-4', vonage, fast), el('div', 'grid gap-4', el('h3', 'font-bold text-lg px-1', 'Подключённые номера'), data.wa.temporary && el('p', 'rounded-2xl bg-saf-soft px-4 py-2.5 text-[15px]', 'К серверу не подключена база Redis: после перезапуска номер и чаты пропадут. Подключите её в Vercel → Storage.'), ui.wa)), meta);
  numbersList(); return box;
}

// ---------- аналитика ----------
function bars(title, rows, empty) { const max = Math.max(1, ...rows.map((r) => r[1])); return card('', el('h3', 'font-bold text-lg mb-3', title), ...(rows.length ? rows.map(([n, c]) => { const i = el('i'); i.style.width = (c / max) * 100 + '%'; i.style.background = 'var(--color-brand)'; return el('div', 'mb-3', el('div', 'flex justify-between gap-3 mb-1', el('span', 'min-w-0 wrap-anywhere', n), el('b', 'tabular-nums', String(c))), el('div', 'track', i)); }) : [el('p', 'text-mut', empty)])); }
function stats() {
  const act = data.orders.filter((o) => o.status !== 'cancelled'), sum = act.reduce((a, o) => a + o.total, 0), s = data.stats, rest = {};
  act.forEach((o) => o.groups.forEach((g) => { rest[g.restaurant] = (rest[g.restaurant] || 0) + 1; }));
  const impact = data.extraSummary;
  const facts = [['Заказы', act.length], ['Сумма заказов', money(sum)], ['Средний чек', act.length ? money(Math.round(sum / act.length)) : 'нет данных'], ['Диалоги', s.dialogs], ['Допродажа принята', s.upsellShown ? `${s.upsellTaken} из ${s.upsellShown}` : 'нет данных']];
  return el('div', 'scroll p-4 md:p-7', el('h2', 'text-2xl font-bold mb-5', 'Аналитика'), el('dl', 'flex flex-wrap gap-x-10 gap-y-4 bg-deep text-white rounded-3xl p-6 mb-4', ...facts.map(([n, v]) => el('div', '', el('dt', 'text-[#c9cbcf]', n), el('dd', 'text-2xl font-bold tabular-nums', String(v))))),
    el('div', 'grid gap-4 md:grid-cols-2 items-start',
      impact && card('', el('h3', 'font-bold text-lg mb-3', 'Добавки в выполненных заказах'),
        el('p', 'text-mut', 'Демо · из последних 100 заказов с учётом доступных данных'),
        ...(impact.completed ? [['С добавкой', `${impact.kept} из ${impact.completed}`], ['Цена добавок', money(impact.food)], ['Разница с доставкой по минимуму', (impact.delta > 0 ? '+' : '') + money(impact.delta)]].map(([name, value]) => el('div', 'it', el('span', '', name), el('b', 'tabular-nums', value))) : [el('p', 'it', 'Пока нет данных.')]),
        el('p', 'text-mut', 'Сравнение с теми же заказами без принятой добавки. Фактическая оплата не учитывается.')),
      bars('Искали, но не нашли', data.notFound, 'Пока всё находилось.'), bars('Популярные запросы', data.queries, 'Запросов пока нет.'), bars('Заказы по ресторанам', Object.entries(rest).sort((a, b) => b[1] - a[1]), 'Заказов пока нет.'),
      card('', el('h3', 'font-bold text-lg mb-3', 'Вопросы оператору'), ...(data.requests.length ? data.requests.slice(0, 12).map((x) => el('div', 'it', el('span', 'min-w-0 wrap-anywhere', `${x.type}: ${x.text}`), el('span', 'font-normal! text-mut', stamp(x.at)))) : [el('p', 'text-mut', 'Вопросов нет.')]))));
}

function draw() {
  if (!data) return; if (!ui) shell();
  const n = { orders: data.orders.filter((o) => o.status === 'new').length, chats: data.chats.filter((c) => c.need).length };
  for (const [k, b] of Object.entries(ui.tab)) { b.classList.toggle('on', k === view); if (k === view) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); const g = b.querySelector('.badge'); g.hidden = !n[k]; g.textContent = n[k] || ''; }
  if (view === 'chats') { if (ui.shown !== 'chats') ui.main.replaceChildren(chats()); ui.shown = 'chats'; drawList(); drawTalk(); return; }
  if (view === 'wa') { if (ui.shown !== 'wa') { ui.shown = 'wa'; ui.main.replaceChildren(whatsapp()); } else numbersList(); return; } // форму не перерисовываем, чтобы не стереть ввод
  const y = ui.shown === view ? ui.main.firstChild?.scrollTop : 0; ui.shown = view; ui.main.replaceChildren(view === 'orders' ? orders() : stats()); ui.main.firstChild.scrollTop = y || 0;
}
// короткий звук, когда пришёл новый заказ. Браузер разрешает его после первого нажатия на странице
function ding() { try { const c = new AudioContext(); [660, 880].forEach((f, i) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0.12, c.currentTime + i * 0.16); g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + i * 0.16 + 0.3); o.connect(g).connect(c.destination); o.start(c.currentTime + i * 0.16); o.stop(c.currentTime + i * 0.16 + 0.32); }); setTimeout(() => c.close(), 900); } catch { /* звук запрещён */ } }
async function load() {
  let r; try { r = await api('data'); } catch { return; }
  if (!r.ok) return;
  const t = await r.text(); if (t !== last) { const was = data?.orders[0] ? Math.max(...data.orders.map((o) => o.no)) : 0, first = !data; last = t; data = JSON.parse(t); const fresh = data.orders.filter((o) => o.status === 'new').length; document.title = (fresh ? `(${fresh}) ` : '') + 'Панель MK Family'; if (!first && data.orders.some((o) => o.no > was)) ding(); if (view === 'chats' && ui?.shown === 'chats') { drawList(); const b = data.chats.filter((c) => c.need).length, g = ui.tab.chats.querySelector('.badge'); g.hidden = !b; g.textContent = b || ''; } else draw(); }
  if (view === 'chats') loadChat();
}
load(); setInterval(() => { if (!document.hidden) load(); }, 4000);
