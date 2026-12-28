// Веб-чат. Все названия и цены приходят с сервера, здесь только показ.
const UI = { // подписи интерфейса: русский, қазақша, English
  add: ['Добавить', 'Қосу', 'Add'], pick: ['Выбрать', 'Таңдау', 'Choose'], inOrder: ['В заказе', 'Тапсырыста', 'In order'], hot: ['Острое', 'Ащы', 'Spicy'], count: ['вариантов: ', 'нұсқа: ', 'options: '], all: ['Показать все', 'Барлығын көрсету', 'Show all'], close: ['Закрыть', 'Жабу', 'Close'],
  less: ['Меньше', 'Азайту', 'Less'], more: ['Больше', 'Көбейту', 'More'], remove: ['Убрать', 'Алып тастау', 'Remove'], order: ['Ваш заказ', 'Тапсырысыңыз', 'Your order'], orderNo: ['Заказ №', 'Тапсырыс №', 'Order No. '], empty: ['Пока пусто. Напишите, чего хочется, и выберите блюдо.', 'Әзірге бос. Не қалайтыныңызды жазып, тағам таңдаңыз.', 'Nothing here yet. Tell the guide what you feel like and choose a dish.'],
  sent: ['Передан оператору. Статус придёт в чат.', 'Операторға жіберілді. Мәртебесі чатқа келеді.', 'Sent to the operator. Status updates will come to the chat.'], freeCity: ['Доставка по городу бесплатная', 'Қала ішінде жеткізу тегін', 'City delivery is free'], freeFar: ['Доставка за город бесплатная', 'Қала сыртына жеткізу тегін', 'Delivery outside the city is free'], leftCity: ['Ещё # до бесплатной доставки по городу', 'Қала ішіндегі тегін жеткізуге дейін #', '# more for free city delivery'], leftFar: ['Ещё # до бесплатной доставки за город', 'Қала сыртына тегін жеткізуге дейін #', '# more for free delivery outside the city'],
  total: ['Итого', 'Барлығы', 'Total'], guests: ['Гостей: ', 'Қонақ: ', 'Guests: '], budget: ['Бюджет ', 'Бюджет ', 'Budget '], delivery: ['Доставка', 'Жеткізу', 'Delivery'], pickup: ['Самовывоз', 'Өзі алып кету', 'Pickup'], go: ['Оформить заказ', 'Рәсімдеу', 'Place order'], goText: ['Оформить', 'Рәсімдеу', 'Place order'], typing: ['Гид печатает', 'Гид жазып жатыр', 'The guide is typing'], error: ['Ошибка, попробуйте ещё раз.', 'Қате, қайталап көріңіз.', 'Something went wrong, please try again.'],
  offline: ['Нет связи с сервером. Проверьте интернет и отправьте ещё раз.', 'Сервермен байланыс жоқ. Интернетті тексеріп, қайта жіберіңіз.', 'No connection to the server. Check your internet and send it again.'],
};
Object.assign(UI, {
  hey: ['Привет! Я гид по еде', 'Сәлем! Мен тағам гидімін', 'Hi! I am your food guide'], hey2: ['8 ресторанов MK Family в одном чате. Скажите, чего хочется, и я оформлю заказ.', 'MK Family-дің 8 мейрамханасы бір чатта. Не қалайтыныңызды айтыңыз, тапсырысты рәсімдеймін.', '8 MK Family restaurants in one chat. Tell me what you want and I will place the order.'], enter: ['Начать на русском', 'Қазақша бастау', 'Start in English'],
  prefs: ['Настройки', 'Баптаулар', 'Settings'], lang: ['Язык', 'Тіл', 'Language'], theme: ['Тема', 'Көрініс', 'Theme'], auto: ['Как на устройстве', 'Құрылғыдағыдай', 'Same as device'], autoS: ['Авто', 'Авто', 'Auto'], light: ['Светлая', 'Жарық', 'Light'], dark: ['Тёмная', 'Қараңғы', 'Dark'],
  find: ['Найти в меню', 'Мәзірден іздеу', 'Search the menu'], none: ['Такого блюда в этом ресторане нет.', 'Бұл мейрамханада ондай тағам жоқ.', 'This restaurant does not have that dish.'], advise: ['Посоветуй здесь', 'Осы жерден ұсын', 'Suggest something here'], toCart: ['К заказу', 'Тапсырысқа', 'View order'],
  k_combo: ['Комбо', 'Комбо', 'Combos'], k_company: ['На компанию', 'Үлкен топқа', 'For a group'], k_main: ['Горячее', 'Ыстық тағам', 'Main dishes'], k_breakfast: ['Завтраки', 'Таңғы ас', 'Breakfast'], k_soup: ['Супы', 'Көжелер', 'Soups'], k_salad: ['Салаты', 'Салаттар', 'Salads'], k_snack: ['Закуски', 'Тіскебасар', 'Snacks'], k_side: ['Гарниры', 'Гарнирлер', 'Sides'], k_kids: ['Детям', 'Балаларға', 'For kids'], k_pastry: ['Выпечка', 'Пісірмелер', 'Pastry'], k_dessert: ['Десерты', 'Десерттер', 'Desserts'], k_bread: ['Хлеб', 'Нан', 'Bread'], k_sauce: ['Соусы', 'Тұздықтар', 'Sauces'], k_drink: ['Напитки', 'Сусындар', 'Drinks'],
  stage: ['Шаг # из 4: ', '4 қадамның #-і: ', 'Step # of 4: '], s1: ['выбираем блюда', 'тағам таңдау', 'choosing dishes'], s2: ['доставка и оплата', 'жеткізу және төлем', 'delivery and payment'], s3: ['проверьте заказ', 'тапсырысты тексеріңіз', 'check your order'], s4: ['у оператора', 'операторда', 'with the operator'],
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
const img = (n, c) => { const e = el('img', c); e.src = `/assets/food-${n}.svg`; e.alt = ''; e.draggable = false; return e; };
// эмблема прямо в разметке, чтобы лепестки могли загораться по одному
const PETAL = 'M0-7.2C3.6-9.6 5.3-13 5.3-16.2A5.3 5.3 0 0 0-5.3-16.2C-5.3-13-3.6-9.6 0-7.2Z';
function thinking() { const d = el('div', 'm b think'); d.innerHTML = `<svg viewBox="8 6 48 49" aria-hidden="true"><circle cx="32" cy="30.7" r="24" fill="#0b4a4a"/><g transform="translate(32 30.7)">${Array.from({ length: 8 }, (_, i) => `<path class="p p${i}" d="${PETAL}" transform="rotate(${i * 45})" fill="${i === 1 ? '#ff6a4d' : '#ffc53d'}"/>`).join('')}<circle r="3.6" fill="#fff"/></g></svg>`; d.append(el('span', '', t('typing'))); return d; }
const money = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') + '\u00a0₸';
const mk = () => 'w' + Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');
const down = () => { log.scrollTop = log.scrollHeight; };
// длинный ответ показываем с начала, а не с конца
const toAnswer = () => { const u = [...log.querySelectorAll('.m.u')].at(-1); if (u) log.scrollTop = Math.min(log.scrollHeight - log.clientHeight, u.offsetTop - log.offsetTop - 12); };
const REST = { 'Taksim Fast Food': ['stuffed-flatbread', 'apricot'], 'Wok Point': ['steaming-bowl', 'sky'], Friday: ['poultry-leg', 'rose'], 'NAN Cakes&Bakes': ['croissant', 'butter'], AFSONA: ['cooked-rice', 'apricot'], 'Afsona Family': ['dumpling', 'mint'], Sarqyt: ['cut-of-meat', 'rose'], "Traveler's Coffee": ['hot-beverage', 'butter'] };
const badge = (name, size = 'w-11 h-11', pic = 'w-8 h-8') => { const [n, tone] = REST[name] || ['fork-and-knife-with-plate', 'mint']; return el('div', `${size} rounded-2xl grid place-items-center flex-none t-${tone}`, img(n, pic)); };

let rests = [];
let S = { id: mk(), h: [], q: [], cart: null }, busy = false;
try { const old = JSON.parse(localStorage.mk3 || 'null'); if (old && Date.now() - old.at < 864e5) S = old; } catch { /* приватный режим */ }
const save = () => { try { S.h = S.h.slice(-60); S.at = Date.now(); localStorage.mk3 = JSON.stringify(S); } catch { /* приватный режим */ } };

// ---------- сообщения ----------
function rich(d, line) { line.split(/(\*[^*\n]+\*)/).forEach((p) => (/^\*[^*]+\*$/.test(p) ? d.append(el('b', '', p.slice(1, -1))) : d.append(p))); }
function bubble(text, cls) {
  const d = el('div', 'm ' + cls); let after = true;
  text.split('\n').forEach((l) => {
    if (!l) { d.append(el('div', 'h-2.5')); after = true; return; }
    const i = cls[0] === 'b' && l.match(/^• (.+) — ([\d ]+ ₸)( \(.+\))?(, .+)?$/);
    if (i) { d.append(el('div', 'it', el('span', '', i[1] + (i[4] || '')), el('span', '', i[2].replace(/ /g, '\u00a0')))); after = true; } else { if (!after) d.append('\n'); rich(d, l.replace(/(\d) (?=\d{3}|₸)/g, '$1\u00a0')); after = false; }
  });
  log.append(d); down();
}
function dish(x, mode) {
  const b = button('pick', () => { if (mode === 'stay') { if (busy) return; b.disabled = true; b.textContent = '…'; send(x.name, { id: x.id, add: true }); return; } $('all').close(); send(x.name, { id: x.id }); });
  const d = el('article', 'd', el('div', 'top flex gap-3', el('div', 'tile t-' + x.tone, img(x.icon)), el('div', 'min-w-0', el('h4', 'font-semibold leading-snug', x.name), x.orig && el('div', 'text-[14px] text-mut', x.orig), el('div', 'text-[14px] text-mut', [x.restaurant, x.portion].filter(Boolean).join(', ')))),
    x.about && el('p', 'text-[14px] leading-snug text-mut mt-2', x.about), x.spicy && el('div', 'flex items-center gap-1 text-[14px] font-semibold text-bad mt-1', icon('flame', 'i w-4! h-4!'), t('hot')),
    el('div', 'end flex items-center justify-between gap-2 mt-auto pt-3', el('b', 'text-lg tabular-nums', money(x.price)), b));
  d.onclick = (e) => { if (!b.disabled && !b.contains(e.target)) b.click(); }; d.dataset.id = x.id; d.dataset.mode = mode; mark(d); return d;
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
for (const k of ['all', 'places', 'place', 'prefs']) $(k).onclick = (e) => { if (e.target === $(k)) $(k).close(); };
function openPlaces() {
  const d = $('places'), close = button('step', () => d.close(), icon('x')); close.setAttribute('aria-label', t('close'));
  d.replaceChildren(el('div', 'flex items-center justify-between gap-3 px-5 pt-5 pb-2', el('h2', 'font-bold text-2xl', t('rests')), close), el('div', 'scroll px-3 pb-5 grid gap-1', ...rests.map((r) => place(r, () => d.close())))); d.showModal();
}
$('placesB').onclick = openPlaces;
// страница ресторана: адрес, часы, поиск и всё меню. Блюда добавляются, не выходя из неё
// поиск по меню понимает казахские слова и окончания: «палау» найдёт плов, «курица» найдёт «с курицей»
const KZ = { ә: 'а', ғ: 'г', қ: 'к', ң: 'н', ө: 'о', ұ: 'у', ү: 'у', і: 'и', һ: 'х', ё: 'е' }, SAME = { палау: 'плов', коже: 'суп', сорпа: 'сорпа', кауап: 'шашлык', манти: 'манты', тауык: 'кури', шай: 'чай', нан: 'лепешк', балык: 'рыб', ет: 'мяс', сут: 'молок', plov: 'плов', doner: 'донер' };
const fold = (s) => s.toLowerCase().replace(/[әғқңөұүіһё]/g, (c) => KZ[c]), words = (s) => fold(s).trim().split(/\s+/).filter(Boolean).map((x) => SAME[x] || (x.length > 5 ? x.slice(0, -1) : x));
const menus = {}; let here = null;
async function openPlace(r) {
  const d = $('place'), l = S.lang || 'ru', key = r.name + l, [, tone] = REST[r.name] || ['', 'mint'], close = button('step absolute! right-4 top-4 bg-card!', () => d.close(), icon('x')); close.setAttribute('aria-label', t('close')); here = key;
  const info = el('div', 'min-w-0 pr-10', el('h2', 'font-extrabold text-2xl sm:text-3xl leading-tight', r.name), el('p', 'text-[15px] mt-0.5', r.about[L()]), el('p', 'text-[15px] font-semibold mt-1', `${t(r.open ? 'open' : 'closed')}, ${r.hours}`));
  const body = el('div', 'scroll flex-1 min-h-0 px-4 sm:px-6 pb-6', el('div', 'grid-d pt-4', ...Array.from({ length: 6 }, () => el('div', 'rounded-2xl bg-soft h-40')))), foot = el('div', 'px-4 sm:px-6 pt-2 pb-[max(14px,env(safe-area-inset-bottom))]'); foot.id = 'placeFoot';
  const tools = el('div', 'tools grid grid-cols-[minmax(0,1fr)] gap-2.5 px-4 sm:px-6 py-3 border-b border-line');
  d.setAttribute('aria-label', r.name); d.replaceChildren(el('div', `hero relative flex-none flex items-center gap-4 p-5 sm:p-6 t-${tone}`, close, badge(r.name, 'w-16 h-16 sm:w-20 sm:h-20 bg-card!', 'w-12 h-12 sm:w-15 sm:h-15'), info), tools, body, foot); if (!d.open) d.showModal(); footer();
  let m; try { m = menus[key] ??= await (await fetch('/api/menu?r=' + encodeURIComponent(r.name) + '&lang=' + l)).json(); } catch { delete menus[key]; body.replaceChildren(el('p', 'text-mut py-10 text-center', t('offline'))); return; } if (here !== key) return;
  info.append(el('p', 'text-[14px] mt-1', m.branches.map((b) => b.address).join('; ')));
  const q = el('input', 'field w-full pl-12! rounded-full! bg-page!'); q.type = 'search'; q.placeholder = t('find'); q.setAttribute('aria-label', t('find'));
  const secs = m.groups.map((g) => { const s = el('section', 'pt-5', el('h3', 'font-bold text-xl mb-3', t('k_' + g.kind)), el('div', 'grid-d', ...g.items.map((x) => { const c = dish({ ...x, restaurant: '' }, 'stay'); c.dataset.q = fold(`${x.name} ${x.orig} ${x.about}`); return c; }))); return s; });
  const none = el('p', 'text-mut py-10 text-center', t('none')); none.hidden = true; body.replaceChildren(...secs, none);
  const chips = el('div', 'strip -mx-4! px-4! sm:-mx-6! sm:px-6!', ...m.groups.map((g, i) => button('chip flex-none', () => { q.value = ''; q.oninput(); body.scrollTo({ top: secs[i].offsetTop - body.offsetTop, behavior: 'smooth' }); }, t('k_' + g.kind))));
  q.oninput = () => { const w = words(q.value); let any = false; secs.forEach((s) => { let on = false; s.querySelectorAll('.d').forEach((c) => { c.hidden = !w.every((x) => c.dataset.q.includes(x)); on ||= !c.hidden; }); s.hidden = !on; any ||= on; }); none.hidden = any; };
  tools.replaceChildren(el('div', 'flex gap-2', el('div', 'relative flex-1 min-w-0', icon('search', 'i absolute left-4 top-3.5 text-mut'), q), button('btn-line max-sm:px-3.5 min-h-12!', () => { d.close(); send(t('menu') + r.name); }, icon('sparkles'), el('span', 'max-sm:sr-only', t('advise')))), chips);
  body.onscroll = () => { let n = 0; secs.forEach((s, i) => { if (!s.hidden && s.offsetTop - body.offsetTop <= body.scrollTop + 60) n = i; }); [...chips.children].forEach((c, i) => { if (c.classList.toggle('on', i === n) && c.dataset.on !== '1') { chips.scrollTo({ left: c.offsetLeft - chips.offsetLeft - 60 }); } c.dataset.on = i === n ? '1' : ''; }); }; body.onscroll();
}
function footer() { const f = $('placeFoot'); if (!f) return; const c = S.cart, has = c?.groups.length && !c.no; f.hidden = !has; if (has) f.replaceChildren(button('bar', () => { $('place').close(); if (!matchMedia('(min-width:1024px)').matches) sheet(true); }, icon('shopping-bag', 'i text-saf'), el('span', '', t('toCart')), el('span', 'ml-auto tabular-nums', money(c.groups.reduce((a, g) => a + g.total, 0))), icon('chevron-right'))); }
// язык и тема: в шапке на компьютере, в окне настроек на телефоне
const segment = (box, list, now, pick) => box.replaceChildren(...list.map(([k, ...kids]) => { const b = button(k === now ? 'on' : '', () => pick(k), ...kids); b.setAttribute('aria-pressed', k === now); return b; }));
const LANGS = [['ru', 'Рус'], ['kz', 'Қаз'], ['en', 'Eng']], THEMES = [['auto', 'monitor'], ['light', 'sun'], ['dark', 'moon']];
function themes() { const now = mkTheme.get(), pick = (k) => { mkTheme.set(k); themes(); }; segment($('theme'), THEMES.map(([k, i]) => [k, icon(i)]), now, pick); $('theme').setAttribute('aria-label', t('theme')); [...$('theme').children].forEach((b, i) => { b.title = t(THEMES[i][0]); b.setAttribute('aria-label', b.title); }); const w = $('themeW'); if (w) segment(w, THEMES.map(([k, i]) => [k, icon(i), t(k === 'auto' ? 'autoS' : k)]), now, pick); }
function openPrefs() {
  const d = $('prefs'), close = button('step', () => d.close(), icon('x')); close.setAttribute('aria-label', t('close')); const lw = el('div', 'seg wide'), tw = el('div', 'seg wide'); tw.id = 'themeW';
  segment(lw, [['ru', 'Русский'], ['kz', 'Қазақша'], ['en', 'English']], S.lang || 'ru', (k) => { setLang(k); openPrefs(); });
  d.replaceChildren(el('div', 'px-5 pt-5 pb-6 grid gap-4', el('div', 'flex items-center justify-between', el('h2', 'font-bold text-2xl', t('prefs')), close), el('div', 'grid gap-2', el('h3', 'font-semibold', t('lang')), lw), el('div', 'grid gap-2', el('h3', 'font-semibold', t('theme')), tw))); themes(); if (!d.open) d.showModal();
}
$('prefsB').onclick = openPrefs;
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
function stage(c) { const n = c.no ? 4 : { checkout: 2, confirm: 3 }[c.step] || 1; return el('div', 'mb-3', el('div', 'steps', ...[1, 2, 3, 4].map((i) => el('i', i <= n ? 'on' : ''))), el('p', 'text-[14px] text-mut mt-2', t('stage').replace('#', n) + t('s' + n))); }
function cart(c) {
  S.cart = c; save(); document.querySelectorAll('.d').forEach(mark); footer();
  const a = $('cart'), mini = $('mini'), has = c && c.groups.length;
  const x = button('step lg:hidden!', () => sheet(false), icon('x')); x.setAttribute('aria-label', t('close'));
  const box = el('div', 'bg-card rounded-3xl p-5 shadow-sm', el('div', 'grip'), el('div', 'flex items-center justify-between mb-3', el('h2', 'font-bold text-xl', c?.no ? t('orderNo') + c.no : t('order')), x));
  a.replaceChildren(box);
  if (!has) { box.append(el('div', 'text-center text-mut py-6 grid justify-items-center gap-3', img('fork-and-knife-with-plate', 'w-20 h-20'), t('empty'))); mini.hidden = true; sheet(false); return; }
  box.append(stage(c));
  if (c.no) box.append(el('p', 'rounded-2xl bg-done text-ok font-semibold px-4 py-3 mb-2', t('sent')));
  let sum = 0;
  c.groups.forEach((g) => {
    sum += g.total;
    box.append(el('div', 'flex items-center gap-2 pt-3', badge(g.restaurant, 'w-10 h-10', 'w-7 h-7'), el('h3', 'font-bold', g.restaurant)));
    g.items.forEach((i) => box.append(el('div', 'py-3 border-b border-line', el('div', 'leading-snug', i.name), el('div', 'flex items-center justify-between mt-2', stepper(i, !!c.no), el('b', 'tabular-nums', money(i.sum))))));
    if (c.type !== 'pickup' && !c.no) { const far = c.zone === 'suburb' ? 'Far' : 'City'; box.append(el('div', 'pt-3', track(g), el('p', 'text-[14px] text-mut mt-1.5', g.total >= g.free ? t('free' + far) : t('left' + far).replace('#', money(g.free - g.total))))); }
  });
  box.append(el('div', 'flex justify-between text-xl font-bold tabular-nums pt-4', el('span', '', t('total')), el('span', '', money(sum))));
  const facts = [['users', c.people && t('guests') + c.people], ['wallet', c.budget && t('budget') + money(c.budget)], [c.type === 'pickup' ? 'store' : 'bike', c.type && t(c.type)], ['map-pin', c.address], ['clock', c.when]].filter((f) => f[1]);
  if (facts.length) box.append(el('ul', 'grid gap-2 mt-4 pt-4 border-t border-line text-[15px]', ...facts.map(([n, t]) => el('li', 'flex gap-2.5 text-ink', icon(n, 'i text-link'), el('span', 'min-w-0 wrap-anywhere', t)))));
  if (!c.no && c.step === 'offer') box.append(button('btn-main w-full mt-5', () => send(t('goText')), t('go')));
  mini.hidden = false; mini.replaceChildren(el('span', 'flex items-center gap-2.5 w-full min-w-0', icon('shopping-bag', 'i text-saf'), el('span', 'truncate', c.no ? t('orderNo') + c.no : c.groups.map((g) => g.restaurant).join(' + ')), el('span', 'ml-auto tabular-nums', money(sum)), icon('chevron-right')));
}
function sheet(open) { const a = $('cart'), was = a.classList.contains('open'); a.classList.toggle('open', open); document.querySelector('main').inert = open; document.querySelector('header').inert = open; if (open) a.querySelector('.step')?.focus(); else if (was) $('mini').focus({ preventScroll: true }); }
let pullY = null; // шторку можно смахнуть вниз
$('cart').addEventListener('touchstart', (e) => { const b = $('cart').firstChild; pullY = b.contains(e.target) && b.scrollTop <= 0 ? e.touches[0].clientY : null; }, { passive: true });
$('cart').addEventListener('touchend', (e) => { if (pullY !== null && e.changedTouches[0].clientY - pullY > 80) sheet(false); pullY = null; });
matchMedia('(min-width:1024px)').addEventListener('change', () => sheet(false));
$('mini').onclick = () => sheet(true); $('cart').onclick = (e) => { if (e.target === $('cart')) sheet(false); };
addEventListener('keydown', (e) => { if (e.key === 'Escape') sheet(false); });

// ---------- отправка ----------
// Салют, когда заказ передан оператору. Библиотека грузится только в этот момент
function party() {
  const go = () => window.confetti?.create(undefined, { useWorker: false, resize: true })({ particleCount: 110, spread: 80, origin: { y: 0.75 }, colors: ['#ffc53d', '#ff6a4d', '#0b6e6b', '#d3efdf'], disableForReducedMotion: true });
  if (window.confetti) return go(); const s = el('script'); s.src = '/assets/confetti.js'; s.onload = go; document.head.append(s);
}
async function send(text, act, audio) {
  text = text.trim(); if (!text || busy) return; busy = true; sheet(false); $('hello')?.remove(); quick(); let wait; if (audio) { bubble(text, 'u'); wait = log.lastChild; } else add({ t: text, c: 'u' });
  const w = thinking(); log.append(w); down();
  try {
    const r = audio ? await fetch('/api/voice?id=' + S.id, { method: 'POST', headers: { 'content-type': 'audio/wav' }, body: audio }) : await fetch('/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: S.id, text, act }) }); const j = await r.json(); w.remove(); wait?.remove();
    if (audio) { if (j.heard) add({ t: '🎤 ' + j.heard, c: 'u' }); else { add({ t: t(r.status === 422 ? 'unheard' : 'voiceDown'), c: 'b' }); busy = false; return; } }
    if (j.cart) { if (S.lang !== j.cart.lang) { S.lang = j.cart.lang; labels(); } cart(j.cart); } add({ t: j.text || t('error'), c: j.order ? 'b ord' : 'b' }); if (j.cards) add({ cards: j.cards }); quick(j.buttons); toAnswer(); if (j.order) party();
  } catch { w.remove(); wait?.remove(); add({ t: t('offline'), c: 'b' }); if (!act && !audio) quick([text]); }
  busy = false; document.querySelectorAll('.d').forEach(mark); if (matchMedia('(min-width:1024px)').matches && !document.querySelector('dialog[open]')) $('t').focus({ preventScroll: true });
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
  const no = button('step w-13! h-13!', () => stop(false), icon('x')), yes = button('grid place-items-center w-13 h-13 rounded-full bg-saf text-coal hover:bg-[#ffd368] flex-none', () => stop(true), icon('arrow-up')); no.setAttribute('aria-label', t('recStop')); yes.setAttribute('aria-label', t('recSend'));
  const bar = el('div', 'flex gap-2', no, el('div', 'flex-1 min-w-0 rounded-full bg-card border border-line px-5 min-h-13 flex items-center gap-3', el('i', 'recdot'), el('span', 'truncate', t('rec')), el('span', 'ml-auto'), time), yes); bar.id = 'rec';
  const tick = setInterval(() => { const s = Math.floor((Date.now() - from) / 1000); time.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; if (s >= 60) stop(true); }, 250);
  m.onstop = async () => {
    clearInterval(tick); stream.getTracks().forEach((x) => x.stop()); bar.remove(); $('f').hidden = false; rec = null; if (!ok) return;
    try { const { wav, quiet } = await toWav(new Blob(parts, { type: m.mimeType })); if (quiet) { $('hello')?.remove(); add({ t: t('unheard'), c: 'b' }); } else send(t('heard'), null, wav); } catch { add({ t: t('voiceDown'), c: 'b' }); }
  };
  $('f').hidden = true; $('f').after(bar); yes.focus(); m.start();
}
if (navigator.mediaDevices?.getUserMedia && window.MediaRecorder) $('mic').onclick = record; else $('mic').hidden = true;

// ---------- начало ----------
// Приветствие при первом входе: гость выбирает язык одним нажатием
function intro() {
  const d = $('intro'), mine = L(), ring = el('div', 'flower'); ring.setAttribute('aria-hidden', 'true');
  ring.innerHTML = `<svg viewBox="-22 -22 44 44">${Array.from({ length: 8 }, (_, i) => `<g transform="rotate(${i * 45})"><path class="petal" style="animation-delay:${i * 70}ms" d="${PETAL}" fill="${i === 1 ? '#ff6a4d' : '#ffc53d'}"/></g>`).join('')}<circle r="3.6" fill="#fff"/></svg>`;
  Object.values(REST).forEach(([n], i) => { const g = img(n), a = (i / 8) * 2 * Math.PI; g.style.transform = `translate(${Math.sin(a) * 214}%, ${-Math.cos(a) * 214}%)`; g.style.animationDelay = 250 + i * 70 + 'ms'; ring.append(g); });
  // рисунки выходят вместе, когда все загрузились, но ждём не дольше двух секунд
  ring.classList.add('wait'); Promise.race([Promise.all([...ring.querySelectorAll('img')].map((x) => x.decode().catch(() => {}))), new Promise((ok) => setTimeout(ok, 2000))]).then(() => ring.classList.remove('wait'));
  const go = (k) => { try { localStorage.mkIn = '1'; } catch { /* приватный режим */ } setLang(k); d.classList.add('bye'); setTimeout(() => { d.close(); d.classList.remove('bye'); d.replaceChildren(); }, 320); };
  d.replaceChildren(el('div', 'hey', ring, el('div', 'grid gap-3 w-full', el('h2', 'text-balance', t('hey')), el('p', 'text-[#cfe4e1] text-balance mb-2', t('hey2')), ...LANGS.map(([k], i) => button('enter' + (i === mine ? ' on' : ''), () => go(k), UI.enter[i])))));
  d.oncancel = (e) => { e.preventDefault(); go(S.lang || 'ru'); }; d.showModal(); d.querySelector('.enter.on').focus({ preventScroll: true });
}
const CRAVE = [['stuffed-flatbread', 'apricot', 'Донер', 'Донер', 'Doner'], ['sushi', 'sky', 'Роллы', 'Роллдар', 'Rolls'], ['cooked-rice', 'butter', 'Плов', 'Палау', 'Plov'], ['hamburger', 'rose', 'Бургер', 'Бургер', 'Burger'], ['cut-of-meat', 'rose', 'Шашлык', 'Кәуап', 'Shashlik'], ['pot-of-food', 'mint', 'Суп', 'Көже', 'Soup'], ['shortcake', 'apricot', 'Десерт', 'Десерт', 'Dessert'], ['hot-beverage', 'butter', 'Кофе', 'Кофе', 'Coffee']];
const L = () => ({ kz: 1, en: 2 }[S.lang] || 0), want = (n) => [`Хочу ${n.toLowerCase()}`, `Маған ${n.toLowerCase()} керек`, `I want ${n.toLowerCase()}`][L()];
const ASK = ['Хочу что-нибудь азиатское, нас двое, до 7 000 ₸', 'Маған екі адамға бірдеңе, ащы емес', 'Something Asian for two, not spicy, up to 8 000 ₸'];
function hello() {
  log.replaceChildren(); S = { id: mk(), h: [], q: [], cart: null, lang: S.lang }; labels(); cart(null); save();
  const h = el('section', 'w-full my-auto py-1', el('h2', 'text-[28px] sm:text-4xl font-extrabold leading-tight tracking-tight text-balance', t('title')), el('p', 'text-mut mt-2 mb-5 max-w-[56ch]', t('intro')),
    el('div', 'grid grid-cols-4 gap-2 sm:gap-3', ...CRAVE.map(([i, tone, ...n]) => button(`rounded-2xl t-${tone} py-3 sm:py-4 grid justify-items-center gap-1.5 font-semibold hover:brightness-95 active:scale-95 transition max-sm:text-[14px]`, () => send(want(n[L()])), img(i, 'w-11 h-11 sm:w-14 sm:h-14'), n[L()]))),
    el('div', 'grid gap-2 mt-5', ...ASK.map((t) => button('flex items-center justify-between gap-3 text-left rounded-2xl bg-card border border-line hover:border-brand px-4 py-3', () => send(t), t.replace(/(\d) (?=\d{3}|₸)/g, '$1\u00a0'), icon('chevron-right', 'i text-mut')))),
    el('div', 'strip mt-5 xl:hidden', ...rests.map((r) => button('rest', () => openPlace(r), badge(r.name, 'w-10 h-10', 'w-7 h-7'), el('span', '', el('b', 'block leading-tight whitespace-nowrap', r.name), el('span', 'text-[14px] ' + (r.open ? 'text-ok' : 'text-bad'), t(r.open ? 'open' : 'closed')))))),
    el('p', 'text-[14px] text-mut mt-4', t('proto')));
  h.id = 'hello'; log.append(h); log.scrollTop = 0;
}
$('new').onclick = () => { if (!busy && !rec) hello(); };
// подписи вокруг чата: язык меняется переключателем или сам, когда гость пишет на другом языке
const place = (r, before) => button('row hover:bg-card!', () => { before?.(); openPlace(r); }, badge(r.name), el('div', 'min-w-0', el('b', 'block leading-snug', r.name), el('span', 'block text-[14px] leading-snug text-mut', r.about[L()].split(':')[0]), el('span', `block text-[14px] font-semibold ${r.open ? 'text-ok' : 'text-bad'}`, `${t(r.open ? 'open' : 'closed')}, ${r.hours}`)));
function setLang(k) { S.lang = k; save(); if (S.h.length) { cart(S.cart); labels(); } else hello(); }
function labels() {
  document.documentElement.lang = S.lang === 'kz' ? 'kk' : S.lang || 'ru'; $('newT').textContent = t('fresh'); $('rsT').textContent = $('placesT').textContent = t('rests'); $('prefsB').setAttribute('aria-label', t('prefs')); themes(); $('t').placeholder = t('hint'); $('go').setAttribute('aria-label', t('send')); $('mic').setAttribute('aria-label', t('mic')); $('mic').title = t('mic');
  segment($('lang'), LANGS, S.lang || 'ru', setLang);
  if (!rests.length) return; $('openNow').textContent = t('openNow').replace('#', rests.filter((r) => r.open).length);
  $('rs').replaceChildren(...rests.map((r) => place(r)));
}
S.lang ||= /^en/i.test(navigator.language) ? 'en' : /^kk/i.test(navigator.language) ? 'kz' : 'ru';
if (S.h.length) { labels(); cart(S.cart); S.h.forEach(show); quick(S.q); } else { hello(); let been = false; try { been = localStorage.mkIn === '1'; } catch { /* приватный режим */ } if (!been) intro(); }
fetch('/api/info').then((r) => r.json()).then((l) => { rests = l; if (S.h.length || busy || rec) labels(); else hello(); }).catch(() => {});
setInterval(async () => { if (busy || document.hidden || !S.h.length) return; try { (await (await fetch('/api/events?id=' + S.id)).json()).forEach((t) => add({ t, c: 'b ev' })); } catch { /* нет сети */ } }, 4000);
