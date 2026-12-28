// Веб-чат. Все названия и цены приходят с сервера, здесь только показ.
const UI = { // подписи интерфейса: русский, қазақша, English
  add: ['Добавить', 'Қосу', 'Add'], pick: ['Выбрать', 'Таңдау', 'Choose'], inOrder: ['В заказе', 'Тапсырыста', 'In order'], hot: ['Острое', 'Ащы', 'Spicy'], count: ['вариантов: ', 'нұсқа: ', 'options: '], all: ['Показать все', 'Барлығын көрсету', 'Show all'], close: ['Закрыть', 'Жабу', 'Close'],
  less: ['Меньше', 'Азайту', 'Less'], more: ['Больше', 'Көбейту', 'More'], remove: ['Убрать', 'Алып тастау', 'Remove'], order: ['Ваш заказ', 'Тапсырысыңыз', 'Your order'], orderNo: ['Заказ №', 'Тапсырыс №', 'Order No. '], empty: ['Пока пусто. Напишите, чего хочется, и выберите блюдо.', 'Әзірге бос. Не қалайтыныңызды жазып, тағам таңдаңыз.', 'Nothing here yet. Tell the guide what you feel like and choose a dish.'],
  sent: ['Передан оператору. Статус придёт в чат.', 'Операторға жіберілді. Мәртебесі чатқа келеді.', 'Sent to the operator. Status updates will come to the chat.'], freeCity: ['Доставка по городу бесплатная', 'Қала ішінде жеткізу тегін', 'City delivery is free'], freeFar: ['Доставка за город бесплатная', 'Қала сыртына жеткізу тегін', 'Delivery outside the city is free'], leftCity: ['Ещё # до бесплатной доставки по городу', 'Қала ішіндегі тегін жеткізуге дейін #', '# more for free city delivery'], leftFar: ['Ещё # до бесплатной доставки за город', 'Қала сыртына тегін жеткізуге дейін #', '# more for free delivery outside the city'],
  total: ['Итого', 'Барлығы', 'Total'], guests: ['Гостей: ', 'Қонақ: ', 'Guests: '], budget: ['Бюджет ', 'Бюджет ', 'Budget '], delivery: ['Доставка', 'Жеткізу', 'Delivery'], pickup: ['Самовывоз', 'Өзі алып кету', 'Pickup'], go: ['Оформить заказ', 'Рәсімдеу', 'Place order'], goText: ['Оформить', 'Рәсімдеу', 'Place order'], typing: ['Гид печатает', 'Гид жазып жатыр', 'The guide is typing'], error: ['Ошибка, попробуйте ещё раз.', 'Қате, қайталап көріңіз.', 'Something went wrong, please try again.'],
  offline: ['Нет связи с сервером. Проверьте интернет и отправьте ещё раз.', 'Сервермен байланыс жоқ. Интернетті тексеріп, қайта жіберіңіз.', 'No connection to the server. Check your internet and send it again.'],
};
Object.assign(UI, {
  fresh: ['Новый диалог', 'Жаңа диалог', 'New chat'], rests: ['Рестораны', 'Мейрамханалар', 'Restaurants'], openNow: ['Сейчас открыто ресторанов: # из 8', 'Қазір 8 мейрамхананың #-і ашық', '# of 8 restaurants are open now'], open: ['Открыт', 'Ашық', 'Open'], closed: ['Закрыт', 'Жабық', 'Closed'], menu: ['Меню ', 'Мәзір ', 'Menu of '], hint: ['Например, хочу донер', 'Мысалы, донер керек', 'For example, I want a doner'], send: ['Отправить', 'Жіберу', 'Send'],
  title: ['Чего хочется сегодня?', 'Бүгін не жегіңіз келеді?', 'What are you craving today?'], intro: ['Напишите или скажите голосом по-русски, қазақша or in English: блюдо, сколько вас, бюджет. Гид подберёт ресторан MK Family и оформит заказ.', 'Қазақша, по-русски or in English жазыңыз немесе дауыспен айтыңыз: тағам, неше адам, бюджет. Гид MK Family мейрамханасын таңдап, тапсырысты рәсімдейді.', 'Type or say it in English, по-русски or қазақша: a dish, how many people, your budget. The guide picks an MK Family restaurant and places the order.'],
  proto: ['Это прототип: оплата имитируется, адрес пишите вымышленный. Голосовые распознаёт Google Gemini, запись мы не храним.', 'Бұл прототип: төлем имитация, ойдан шығарылған мекенжай жазыңыз. Дауысты Google Gemini таниды, жазбаны сақтамаймыз.', 'This is a prototype: payment is simulated, please use a made-up address. Voice is transcribed by Google Gemini, we do not keep the recording.'],
  mic: ['Сказать голосом', 'Дауыспен айту', 'Speak'], rec: ['Говорите', 'Айтыңыз', 'Speak now'], recSend: ['Отправить голосовое', 'Дауысты жіберу', 'Send voice message'], recStop: ['Отменить запись', 'Жазуды тоқтату', 'Cancel recording'], heard: ['Слушаю запись…', 'Жазбаны тыңдап жатырмын…', 'Listening…'],
  denied: ['Нет доступа к микрофону. Разрешите его в настройках браузера или напишите текстом.', 'Микрофонға рұқсат жоқ. Браузер баптауында рұқсат беріңіз немесе мәтінмен жазыңыз.', 'No microphone access. Allow it in the browser settings or type your message.'],
  unheard: ['Не расслышал. Скажите ещё раз, ближе к микрофону, или напишите текстом.', 'Естімей қалдым. Микрофонға жақынырақ қайталаңыз немесе мәтінмен жазыңыз.', 'I did not catch that. Please say it again closer to the microphone, or type it.'], voiceDown: ['Сейчас не получается распознать голос. Напишите, пожалуйста, текстом.', 'Қазір дауысты тани алмай тұрмын. Мәтінмен жазыңызшы.', 'I cannot transcribe voice right now. Please type your message.'],
});
const t = (k) => UI[k][{ kz: 1, en: 2 }[S.lang] || 0];
const $ = (x) => document.getElementById(x), log = $('log');
const el = (t, c, ...kids) => { const e = document.createElement(t); if (c) e.className = c; e.append(...kids.filter((k) => k != null && k !== false)); return e; };
const icon = (n, c = 'i') => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); s.setAttribute('class', c); s.setAttribute('aria-hidden', 'true'); u.setAttribute('href', '/assets/icons.svg#' + n); s.append(u); return s; };
const button = (c, fn, ...kids) => { const b = el('button', c, ...kids); b.type = 'button'; b.onclick = fn; return b; };
const money = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') + '\u00a0₸';
const mk = () => 'w' + Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');
const down = () => { log.scrollTop = log.scrollHeight; };
// длинный ответ показываем с начала, а не с конца
const toAnswer = () => { const u = [...log.querySelectorAll('.m.u')].at(-1); if (u) log.scrollTop = Math.min(log.scrollHeight - log.clientHeight, u.offsetTop - log.offsetTop - 12); };
const REST = { 'Taksim Fast Food': ['sandwich', 'apricot'], 'Wok Point': ['soup', 'sky'], Friday: ['drumstick', 'rose'], 'NAN Cakes&Bakes': ['croissant', 'butter'], AFSONA: ['beef', 'rose'], 'Afsona Family': ['baby', 'mint'], Sarqyt: ['utensils', 'mint'], "Traveler's Coffee": ['coffee', 'butter'] };

let S = { id: mk(), h: [], q: [], cart: null }, busy = false;
try { const old = JSON.parse(localStorage.mk3 || 'null'); if (old && Date.now() - old.at < 864e5) S = old; } catch { /* приватный режим */ }
const save = () => { try { S.h = S.h.slice(-60); S.at = Date.now(); localStorage.mk3 = JSON.stringify(S); } catch { /* приватный режим */ } };

// ---------- сообщения ----------
function rich(d, line) { line.split(/(\*[^*\n]+\*)/).forEach((p) => (/^\*[^*]+\*$/.test(p) ? d.append(el('b', '', p.slice(1, -1))) : d.append(p))); }
function bubble(text, cls) {
  const d = el('div', 'm ' + cls); let after = true;
  text.split('\n').forEach((l) => {
    const i = cls[0] === 'b' && l.match(/^• (.+) — ([\d ]+ ₸)( \(.+\))?(, .+)?$/);
    if (i) { d.append(el('div', 'it', el('span', '', i[1] + (i[4] || '')), el('span', '', i[2].replace(/ /g, '\u00a0')))); after = true; } else { if (!after) d.append('\n'); rich(d, l.replace(/(\d) (?=\d{3}|₸)/g, '$1\u00a0')); after = false; }
  });
  log.append(d); down();
}
function dish(x, mode) {
  const b = button('pick', () => { $('all').close(); send(x.name, { id: x.id }); });
  const d = el('article', 'd', el('div', 'flex gap-3', el('div', 'tile t-' + x.tone, icon(x.icon)), el('div', 'min-w-0', el('h4', 'font-semibold leading-snug', x.name), x.orig && el('div', 'text-[14px] text-mut', x.orig), el('div', 'text-[14px] text-mut', x.restaurant + (x.portion ? ', ' + x.portion : '')))),
    x.about && el('p', 'text-[14px] leading-snug text-mut mt-2', x.about), x.spicy && el('div', 'flex items-center gap-1 text-[14px] font-semibold text-bad mt-1', icon('flame', 'i w-4! h-4!'), t('hot')),
    el('div', 'flex items-center justify-between gap-2 mt-auto pt-3', el('b', 'text-lg tabular-nums', money(x.price)), b));
  d.dataset.id = x.id; d.dataset.mode = mode; mark(d); return d;
}
// отмечаем карточки, которые уже лежат в заказе
function mark(d) { const on = !!S.cart?.groups.some((g) => g.items.some((i) => i.id === d.dataset.id)), b = d.querySelector('.pick'); d.classList.toggle('on', on); b.replaceChildren(...(on ? [icon('check'), t('inOrder')] : [t(d.dataset.mode === 'replace' ? 'pick' : 'add')])); b.disabled = on; }
function windowOf(c) {
  const head = el('div', 'flex items-baseline justify-between gap-3 mb-3', el('h3', 'font-bold text-lg', c.title), el('span', 'text-[14px] text-mut flex-none', t('count') + c.items.length));
  const w = el('section', 'win', head, el('div', 'grid-d', ...c.items.slice(0, 4).map((x) => dish(x, c.mode)))); w.setAttribute('aria-label', c.title);
  if (c.items.length > 4) w.append(button('btn-line w-full mt-3', () => openAll(c), icon('layout-grid'), `${t('all')}: ${c.items.length}`));
  log.append(w); down();
}
function openAll(c) {
  const d = $('all'), close = button('step', () => d.close(), icon('x')); close.setAttribute('aria-label', t('close'));
  d.replaceChildren(el('div', 'flex items-center justify-between gap-3 px-5 pt-5 pb-3', el('h2', 'font-bold text-2xl', c.title), close), el('div', 'scroll px-5 pb-6', el('div', 'grid-d', ...c.items.map((x) => dish(x, c.mode)))));
  d.showModal();
}
$('all').onclick = (e) => { if (e.target === $('all')) $('all').close(); };
function show(x) { if (x.cards) windowOf(x.cards); else bubble(x.t, x.c); }
function add(x) { S.h.push(x); save(); show(x); }
function quick(list) {
  document.querySelectorAll('.q').forEach((x) => x.remove()); S.q = list || []; save(); if (!S.q.length) return;
  log.append(el('div', 'q flex flex-wrap gap-2', ...S.q.map((t, i) => button(i ? 'btn-line' : 'btn-main', () => send(t), t)))); down();
}

// ---------- заказ ----------
function track(g) { const full = g.total >= g.free, i = el('i'); i.style.width = Math.min(100, (g.total / g.free) * 100) + '%'; return el('div', 'track' + (full ? ' full' : ''), i); }
function stepper(i, locked) {
  if (locked) return el('span', 'text-mut tabular-nums', '× ' + i.qty);
  const b = (n, name, label) => { const x = button('step', () => send(`${i.name} × ${n}`, { id: i.id, qty: n }), icon(name)); x.setAttribute('aria-label', `${label}: ${i.name}`); return x; };
  return el('div', 'flex items-center gap-2', b(i.qty - 1, i.qty > 1 ? 'minus' : 'trash-2', t(i.qty > 1 ? 'less' : 'remove')), el('b', 'min-w-5 text-center tabular-nums', String(i.qty)), b(i.qty + 1, 'plus', t('more')));
}
function cart(c) {
  S.cart = c; save(); document.querySelectorAll('.d').forEach(mark);
  const a = $('cart'), mini = $('mini'), has = c && c.groups.length;
  const x = button('step lg:hidden', () => sheet(false), icon('x')); x.setAttribute('aria-label', t('close'));
  const box = el('div', 'bg-white rounded-3xl p-5 shadow-sm', el('div', 'flex items-center justify-between mb-2', el('h2', 'font-bold text-xl', c?.no ? t('orderNo') + c.no : t('order')), x));
  a.replaceChildren(box);
  if (!has) { box.append(el('div', 'text-center text-mut py-6 grid justify-items-center gap-3', el('div', 'w-16 h-16 rounded-3xl t-mint grid place-items-center', icon('shopping-bag', 'i w-8! h-8!')), t('empty'))); mini.hidden = true; sheet(false); return; }
  if (c.no) box.append(el('p', 'rounded-2xl bg-[#dcf3e6] text-ok font-semibold px-4 py-3 mb-2', t('sent')));
  let sum = 0;
  c.groups.forEach((g) => {
    sum += g.total; const [ic, tone] = REST[g.restaurant] || ['utensils', 'mint'];
    box.append(el('div', 'flex items-center gap-2 pt-3', el('div', `w-9 h-9 rounded-xl grid place-items-center t-${tone}`, icon(ic)), el('h3', 'font-bold', g.restaurant)));
    g.items.forEach((i) => box.append(el('div', 'py-3 border-b border-line', el('div', 'leading-snug', i.name), el('div', 'flex items-center justify-between mt-2', stepper(i, !!c.no), el('b', 'tabular-nums', money(i.sum))))));
    if (c.type !== 'pickup') { const far = c.zone === 'suburb' ? 'Far' : 'City'; box.append(el('div', 'pt-3', track(g), el('p', 'text-[14px] text-mut mt-1.5', g.total >= g.free ? t('free' + far) : t('left' + far).replace('#', money(g.free - g.total))))); }
  });
  box.append(el('div', 'flex justify-between text-xl font-bold tabular-nums pt-4', el('span', '', t('total')), el('span', '', money(sum))));
  const facts = [['users', c.people && t('guests') + c.people], ['wallet', c.budget && t('budget') + money(c.budget)], [c.type === 'pickup' ? 'store' : 'bike', c.type && t(c.type)], ['map-pin', c.address], ['clock', c.when]].filter((f) => f[1]);
  if (facts.length) box.append(el('ul', 'grid gap-2 mt-4 pt-4 border-t border-line text-[15px]', ...facts.map(([n, t]) => el('li', 'flex gap-2.5 text-ink', icon(n, 'i text-brand'), el('span', 'min-w-0 wrap-anywhere', t)))));
  if (!c.no && c.step === 'offer') box.append(button('btn-main w-full mt-5', () => send(t('goText')), t('go')));
  mini.hidden = false; mini.replaceChildren(el('span', 'flex items-center gap-2 font-semibold', icon('shopping-bag', 'i text-brand'), el('span', 'truncate', c.no ? t('orderNo') + c.no : c.groups.map((g) => g.restaurant).join(' + ')), el('span', 'ml-auto tabular-nums', money(sum)), icon('chevron-right')));
}
function sheet(open) { const a = $('cart'); ['max-lg:hidden'].forEach((k) => a.classList.toggle(k, !open)); ['max-lg:fixed', 'max-lg:inset-0', 'max-lg:z-10', 'max-lg:bg-deep/60', 'max-lg:content-end', 'max-lg:grid'].forEach((k) => a.classList.toggle(k, open)); }
$('mini').onclick = () => sheet(true); $('cart').onclick = (e) => { if (e.target === $('cart')) sheet(false); };
addEventListener('keydown', (e) => { if (e.key === 'Escape') sheet(false); });

// ---------- отправка ----------
async function send(text, act, audio) {
  text = text.trim(); if (!text || busy) return; busy = true; sheet(false); $('hello')?.remove(); quick(); let wait; if (audio) { bubble(text, 'u'); wait = log.lastChild; } else add({ t: text, c: 'u' });
  const w = el('div', 'm b dots', el('i'), el('i'), el('i')); w.setAttribute('aria-label', t('typing')); log.append(w); down();
  try {
    const r = audio ? await fetch('/api/voice?id=' + S.id, { method: 'POST', headers: { 'content-type': 'audio/wav' }, body: audio }) : await fetch('/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: S.id, text, act }) }); const j = await r.json(); w.remove(); wait?.remove();
    if (audio) { if (j.heard) add({ t: '🎤 ' + j.heard, c: 'u' }); else { add({ t: t(r.status === 422 ? 'unheard' : 'voiceDown'), c: 'b' }); busy = false; return; } }
    if (j.cart) { if (S.lang !== j.cart.lang) { S.lang = j.cart.lang; labels(); } cart(j.cart); } add({ t: j.text || t('error'), c: j.order ? 'b ord' : 'b' }); if (j.cards) add({ cards: j.cards }); quick(j.buttons); toAnswer();
  } catch { w.remove(); wait?.remove(); add({ t: t('offline'), c: 'b' }); if (!act && !audio) quick([text]); }
  busy = false; if (matchMedia('(min-width:1024px)').matches) $('t').focus({ preventScroll: true });
}
$('f').onsubmit = (e) => { e.preventDefault(); if (busy) return; const v = $('t').value; $('t').value = ''; send(v); };

// ---------- голос ----------
// Запись переводим в WAV 16 кГц прямо в браузере: такой формат одинаково понятен серверу с любого телефона
async function toWav(blob) {
  const ac = new (window.AudioContext || window.webkitAudioContext)(), a = await ac.decodeAudioData(await blob.arrayBuffer()); ac.close();
  const off = new OfflineAudioContext(1, Math.ceil(a.duration * 16000), 16000), src = off.createBufferSource(); src.buffer = a; src.connect(off.destination); src.start(); const x = (await off.startRendering()).getChannelData(0);
  const v = new DataView(new ArrayBuffer(44 + x.length * 2)), s = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  s(0, 'RIFF'); v.setUint32(4, 36 + x.length * 2, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 16000, true); v.setUint32(28, 32000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, x.length * 2, true);
  let loud = 0; for (let i = 0; i < x.length; i++) { const y = Math.max(-1, Math.min(1, x[i])); loud = Math.max(loud, Math.abs(y)); v.setInt16(44 + i * 2, y * 32767, true); }
  return { wav: new Blob([v], { type: 'audio/wav' }), quiet: a.duration < 0.5 || loud < 0.01 };
}
let rec = null;
async function record() {
  if (busy || rec) return; rec = {}; let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); } catch { rec = null; $('hello')?.remove(); add({ t: t('denied'), c: 'b' }); return; }
  const m = new MediaRecorder(stream), parts = [], from = Date.now(); let ok = false; m.ondataavailable = (e) => parts.push(e.data);
  const time = el('b', 'tabular-nums', '0:00'), stop = (send) => { ok = send; if (m.state !== 'inactive') m.stop(); };
  const no = button('step w-13! h-13!', () => stop(false), icon('x')), yes = button('grid place-items-center w-13 h-13 rounded-full bg-saf hover:bg-[#ffcb57] flex-none', () => stop(true), icon('arrow-up')); no.setAttribute('aria-label', t('recStop')); yes.setAttribute('aria-label', t('recSend'));
  const bar = el('div', 'flex gap-2 px-4 sm:px-8 pt-2 pb-4', no, el('div', 'flex-1 min-w-0 rounded-full bg-white border border-line px-5 min-h-13 flex items-center gap-3', el('i', 'recdot'), el('span', 'truncate', t('rec')), el('span', 'ml-auto'), time), yes); bar.id = 'rec';
  const tick = setInterval(() => { const s = Math.floor((Date.now() - from) / 1000); time.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; if (s >= 60) stop(true); }, 250);
  m.onstop = async () => {
    clearInterval(tick); stream.getTracks().forEach((x) => x.stop()); bar.remove(); $('f').hidden = false; rec = null; if (!ok) return;
    try { const { wav, quiet } = await toWav(new Blob(parts, { type: m.mimeType })); if (quiet) { $('hello')?.remove(); add({ t: t('unheard'), c: 'b' }); } else send(t('heard'), null, wav); } catch { add({ t: t('voiceDown'), c: 'b' }); }
  };
  $('f').hidden = true; $('f').after(bar); yes.focus(); m.start();
}
if (navigator.mediaDevices?.getUserMedia && window.MediaRecorder) $('mic').onclick = record; else $('mic').hidden = true;

// ---------- начало ----------
const CRAVE = [['sandwich', 'apricot', 'Донер', 'Донер', 'Doner'], ['fish', 'sky', 'Роллы', 'Роллдар', 'Rolls'], ['utensils', 'butter', 'Плов', 'Палау', 'Plov'], ['hamburger', 'rose', 'Бургер', 'Бургер', 'Burger'], ['beef', 'rose', 'Шашлык', 'Кәуап', 'Shashlik'], ['soup', 'mint', 'Суп', 'Көже', 'Soup'], ['cake-slice', 'apricot', 'Десерт', 'Десерт', 'Dessert'], ['coffee', 'butter', 'Кофе', 'Кофе', 'Coffee']];
const L = () => ({ kz: 1, en: 2 }[S.lang] || 0), want = (n) => [`Хочу ${n.toLowerCase()}`, `Маған ${n.toLowerCase()} керек`, `I want ${n.toLowerCase()}`][L()];
const ASK = ['Хочу что-нибудь азиатское, нас двое, до 7 000 ₸', 'Маған екі адамға бірдеңе, ащы емес', 'Something Asian for two, not spicy, up to 8 000 ₸'];
function hello() {
  log.replaceChildren(); S = { id: mk(), h: [], q: [], cart: null, lang: S.lang }; labels(); cart(null); save();
  const h = el('section', 'w-full max-w-[680px] mx-auto my-auto py-2', el('h2', 'text-3xl sm:text-4xl font-extrabold leading-tight tracking-tight text-balance', t('title')), el('p', 'text-mut mt-2 mb-5 max-w-[56ch]', t('intro')),
    el('div', 'grid grid-cols-4 gap-2 sm:gap-3', ...CRAVE.map(([i, tone, ...n]) => button(`rounded-2xl t-${tone} py-4 grid justify-items-center gap-1.5 font-semibold hover:brightness-95 transition max-sm:text-[14px]`, () => send(want(n[L()])), icon(i, 'i w-8! h-8!'), n[L()]))),
    el('div', 'grid gap-2 mt-5', ...ASK.map((t) => button('flex items-center justify-between gap-3 text-left rounded-2xl bg-white border border-line hover:border-brand px-4 py-3', () => send(t), t.replace(/(\d) (?=\d{3}|₸)/g, '$1\u00a0'), icon('chevron-right', 'i text-mut')))),
    el('p', 'text-[14px] text-mut mt-4', t('proto')));
  h.id = 'hello'; log.append(h); log.scrollTop = 0;
}
$('new').onclick = () => { if (!busy && !rec) hello(); };
// подписи вокруг чата: язык меняется переключателем или сам, когда гость пишет на другом языке
let rests = [];
function labels() {
  document.documentElement.lang = S.lang === 'kz' ? 'kk' : S.lang || 'ru'; $('newT').textContent = t('fresh'); $('rsT').textContent = t('rests'); $('t').placeholder = t('hint'); $('go').setAttribute('aria-label', t('send')); $('mic').setAttribute('aria-label', t('mic')); $('mic').title = t('mic');
  $('lang').replaceChildren(...[['ru', 'Рус'], ['kz', 'Қаз'], ['en', 'Eng']].map(([k, n]) => { const on = (S.lang || 'ru') === k, b = button('rounded-full px-2.5 py-1.5 ' + (on ? 'bg-white text-deep' : 'text-white'), () => { S.lang = k; save(); if (S.h.length) { cart(S.cart); labels(); } else hello(); }, n); b.setAttribute('aria-pressed', on); return b; }));
  if (!rests.length) return; $('openNow').textContent = t('openNow').replace('#', rests.filter((r) => r.open).length);
  $('rs').replaceChildren(...rests.map((r) => { const [ic, tone] = REST[r.name] || ['utensils', 'mint']; return button('row hover:bg-white!', () => send(t('menu') + r.name), el('div', `w-11 h-11 rounded-2xl grid place-items-center flex-none t-${tone}`, icon(ic)), el('div', 'min-w-0', el('b', 'block leading-snug', r.name), el('span', 'block text-[14px] leading-snug text-mut', r.about[L()].split(':')[0]), el('span', `block text-[14px] font-semibold ${r.open ? 'text-ok' : 'text-bad'}`, `${t(r.open ? 'open' : 'closed')}, ${r.hours}`))); }));
}
S.lang ||= /^en/i.test(navigator.language) ? 'en' : /^kk/i.test(navigator.language) ? 'kz' : 'ru';
if (S.h.length) { labels(); cart(S.cart); S.h.forEach(show); quick(S.q); } else hello();
fetch('/api/info').then((r) => r.json()).then((l) => { rests = l; labels(); }).catch(() => {});
setInterval(async () => { if (busy || document.hidden || !S.h.length) return; try { (await (await fetch('/api/events?id=' + S.id)).json()).forEach((t) => add({ t, c: 'b ev' })); } catch { /* нет сети */ } }, 4000);
