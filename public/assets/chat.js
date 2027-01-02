// Веб-чат. Все названия и цены приходят с сервера, здесь только показ.
const UI = { // подписи интерфейса: русский, қазақша, English
  add: ['Добавить', 'Қосу', 'Add'], pick: ['Выбрать', 'Таңдау', 'Choose'], inOrder: ['В заказе', 'Тапсырыста', 'In order'], hot: ['Острое', 'Ащы', 'Spicy'], count: ['вариантов: ', 'нұсқа: ', 'options: '], all: ['Показать все', 'Барлығын көрсету', 'Show all'], close: ['Закрыть', 'Жабу', 'Close'],
  less: ['Меньше', 'Азайту', 'Less'], more: ['Больше', 'Көбейту', 'More'], remove: ['Убрать', 'Алып тастау', 'Remove'], order: ['Ваш заказ', 'Тапсырысыңыз', 'Your order'], orderNo: ['Заказ №', 'Тапсырыс №', 'Order No. '], empty: ['Пока пусто. Напишите, чего хочется, и выберите блюдо.', 'Әзірге бос. Не қалайтыныңызды жазып, тағам таңдаңыз.', 'Nothing here yet. Tell the guide what you feel like and choose a dish.'],
  sent: ['Передан оператору. Статус придёт в чат.', 'Операторға жіберілді. Мәртебесі чатқа келеді.', 'Sent to the operator. Status updates will come to the chat.'], freeCity: ['Доставка по городу бесплатная', 'Қала ішінде жеткізу тегін', 'City delivery is free'], freeFar: ['Доставка за город бесплатная', 'Қала сыртына жеткізу тегін', 'Delivery outside the city is free'], leftCity: ['Ещё # до бесплатной доставки по городу', 'Қала ішіндегі тегін жеткізуге дейін #', '# more for free city delivery'], leftFar: ['Ещё # до бесплатной доставки за город', 'Қала сыртына тегін жеткізуге дейін #', '# more for free delivery outside the city'],
  message: ['Сообщение', 'Хабарлама', 'Message'],
  from: ['С доставкой от ', 'Жеткізумен кемінде ', 'With delivery from '], limit: ['Лимит ', 'Шек ', 'Limit '],
  total: ['За блюда', 'Тағамдар', 'Food subtotal'], guests: ['Гостей: ', 'Қонақ: ', 'Guests: '], budget: ['Бюджет ', 'Бюджет ', 'Budget '], delivery: ['Доставка', 'Жеткізу', 'Delivery'], pickup: ['Самовывоз', 'Өзі алып кету', 'Pickup'], go: ['Оформить заказ', 'Рәсімдеу', 'Place order'], goText: ['Оформить', 'Рәсімдеу', 'Place order'], typing: ['Гид печатает', 'Гид жазып жатыр', 'The guide is typing'], error: ['Ошибка, попробуйте ещё раз.', 'Қате, қайталап көріңіз.', 'Something went wrong, please try again.'],
  offline: ['Нет связи с сервером. Проверьте интернет и отправьте ещё раз.', 'Сервермен байланыс жоқ. Интернетті тексеріп, қайта жіберіңіз.', 'No connection to the server. Check your internet and send it again.'],
};
Object.assign(UI, {
  g0: ['Здравствуйте!', 'Сәлеметсіз бе!', 'Hello!'], g1: ['Доброе утро!', 'Қайырлы таң!', 'Good morning!'], g2: ['Добрый день!', 'Қайырлы күн!', 'Good afternoon!'], g3: ['Добрый вечер!', 'Қайырлы кеш!', 'Good evening!'],
  hey2: ['Напишите или скажите, чего хочется. Гид подберёт блюда и передаст заказ оператору.', 'Не қалайтыныңызды жазыңыз немесе айтыңыз. Гид тағам таңдап, тапсырысты операторға береді.', 'Type or say what you want. The guide picks the dishes and sends the order to the operator.'], enter: ['Продолжить на русском', 'Қазақша жалғастыру', 'Continue in English'], back: ['Назад', 'Артқа', 'Back'], next: ['Вперёд', 'Алға', 'Next'],
  prefs: ['Настройки', 'Баптаулар', 'Settings'], lang: ['Язык', 'Тіл', 'Language'], theme: ['Тема', 'Көрініс', 'Theme'], auto: ['Как на устройстве', 'Құрылғыдағыдай', 'Same as device'], autoS: ['Авто', 'Авто', 'Auto'], light: ['Светлая', 'Жарық', 'Light'], dark: ['Тёмная', 'Қараңғы', 'Dark'],
  find: ['Найти в меню', 'Мәзірден іздеу', 'Search the menu'], none: ['Такого блюда в этом ресторане нет.', 'Бұл мейрамханада ондай тағам жоқ.', 'This restaurant does not have that dish.'], advise: ['Посоветуй здесь', 'Осы жерден ұсын', 'Suggest something here'], toCart: ['К заказу', 'Тапсырысқа', 'View order'],
  k_combo: ['Комбо', 'Комбо', 'Combos'], k_company: ['На компанию', 'Үлкен топқа', 'For a group'], k_main: ['Горячее', 'Ыстық тағам', 'Main dishes'], k_breakfast: ['Завтраки', 'Таңғы ас', 'Breakfast'], k_soup: ['Супы', 'Көжелер', 'Soups'], k_salad: ['Салаты', 'Салаттар', 'Salads'], k_snack: ['Закуски', 'Тіскебасар', 'Snacks'], k_side: ['Гарниры', 'Гарнирлер', 'Sides'], k_kids: ['Детям', 'Балаларға', 'For kids'], k_pastry: ['Выпечка', 'Пісірмелер', 'Pastry'], k_dessert: ['Десерты', 'Десерттер', 'Desserts'], k_bread: ['Хлеб', 'Нан', 'Bread'], k_sauce: ['Соусы', 'Тұздықтар', 'Sauces'], k_drink: ['Напитки', 'Сусындар', 'Drinks'],
  stage: ['Шаг # из 4: ', '4 қадамның #-і: ', 'Step # of 4: '], s1: ['выбираем блюда', 'тағам таңдау', 'choosing dishes'], s2: ['доставка и оплата', 'жеткізу және төлем', 'delivery and payment'], s3: ['проверьте заказ', 'тапсырысты тексеріңіз', 'check your order'], s4: ['у оператора', 'операторда', 'with the operator'],
  fresh: ['Новый диалог', 'Жаңа диалог', 'New chat'], rests: ['Рестораны', 'Мейрамханалар', 'Restaurants'], openNow: ['Сейчас открыто ресторанов: # из 8', 'Қазір 8 мейрамхананың #-і ашық', '# of 8 restaurants are open now'], open: ['Открыт', 'Ашық', 'Open'], closed: ['Закрыт', 'Жабық', 'Closed'], menu: ['Меню ', 'Мәзір ', 'Menu of '], hint: ['Например, хочу донер', 'Мысалы, донер керек', 'For example, I want a doner'], send: ['Отправить', 'Жіберу', 'Send'],
  title: ['Что будем есть?', 'Не жейміз?', 'What shall we eat?'], intro: ['Это MK Family: восемь ресторанов Актобе в одном чате. Помогу выбрать блюда и передам заказ оператору.', 'Бұл MK Family: Ақтөбенің сегіз мейрамханасы бір чатта. Тағам таңдауға көмектесіп, тапсырысты операторға беремін.', 'This is MK Family: eight Aktobe restaurants in one chat. I will help you choose and pass the order to the operator.'], cats: ['Чего хочется', 'Не қалайсыз', 'Browse by dish'], openOf: ['открыто # из 8', '8-ден # ашық', '# of 8 open'],
  proto: ['Это прототип: оплата имитируется, адрес пишите вымышленный. Голосовые распознаёт Google Gemini, запись мы не храним. Фото блюд: aktobefood.kz.', 'Бұл прототип: төлем имитация, ойдан шығарылған мекенжай жазыңыз. Дауысты Google Gemini таниды, жазбаны сақтамаймыз. Тағам фотолары: aktobefood.kz.', 'This is a prototype: payment is simulated, please use a made-up address. Voice is transcribed by Google Gemini, we do not keep the recording. Dish photos: aktobefood.kz.'],
  mic: ['Сказать голосом', 'Дауыспен айту', 'Speak'], rec: ['Говорите', 'Айтыңыз', 'Speak now'], recSend: ['Отправить голосовое', 'Дауысты жіберу', 'Send voice message'], recStop: ['Отменить запись', 'Жазуды тоқтату', 'Cancel recording'], heard: ['Слушаю запись…', 'Жазбаны тыңдап жатырмын…', 'Listening…'],
  denied: ['Нет доступа к микрофону. Разрешите его в настройках браузера или напишите текстом.', 'Микрофонға рұқсат жоқ. Браузер баптауында рұқсат беріңіз немесе мәтінмен жазыңыз.', 'No microphone access. Allow it in the browser settings or type your message.'],
  signin: ['Вход', 'Кіру', 'Sign in'], hintS: ['Хочу донер', 'Донер керек', 'I want a doner'],
  zoom: ['Увеличить фото', 'Фотоны үлкейту', 'Zoom photo'],
  unheard: ['Не расслышал. Скажите ещё раз, ближе к микрофону, или напишите текстом.', 'Естімей қалдым. Микрофонға жақынырақ қайталаңыз немесе мәтінмен жазыңыз.', 'I did not catch that. Please say it again closer to the microphone, or type it.'], voiceDown: ['Сейчас не получается распознать голос. Напишите, пожалуйста, текстом.', 'Қазір дауысты тани алмай тұрмын. Мәтінмен жазыңызшы.', 'I cannot transcribe voice right now. Please type your message.'],
});
const t = (k) => UI[k][{ kz: 1, en: 2 }[S.lang] || 0];
const $ = (x) => document.getElementById(x), log = $('log');
const el = (t, c, ...kids) => { const e = document.createElement(t); if (c) e.className = c; e.append(...kids.filter((k) => k != null && k !== false)); return e; };
const icon = (n, c = 'i') => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); s.setAttribute('class', c); s.setAttribute('aria-hidden', 'true'); u.setAttribute('href', '/assets/icons.svg#' + n); s.append(u); return s; };
const button = (c, fn, ...kids) => { const b = el('button', c, ...kids); b.type = 'button'; b.onclick = fn; return b; };
// фото блюд отдаёт сервер aktobefood.kz, уменьшенные под размер карточки. Нет фото или сети: спокойная заглушка
const shotUrl = (p, w) => { const i = p.lastIndexOf('/'); return `https://thb.tildacdn.pro/${p.slice(0, i)}/-/resize/${w}x/${p.slice(i + 1)}`; };
const blank = (c) => el('div', 'ph ' + c, icon('utensils'));
const px = (w) => Math.min(960, Math.round((w * Math.min(devicePixelRatio || 1, 2)) / 80) * 80);
// Снимки на светлом фоне показываем без фона: контур блюда лежит в /assets/cut (scripts/cutouts.py), само фото по-прежнему с сервера ресторана.
// CUT[путь] = [номер контура, ширина/высота кадра, x, y, ширина, высота блюда в долях кадра]
const cutPic = (p, w, c) => {
  const [n, ar, x, y, bw, bh] = CUT[p], E = 0.012, L = x < E, R = x + bw > 1 - E, T = y < E, B = y + bh > 1 - E, pad = 0.88;
  // блюдо целиком в рамке; если на снимке оно обрезано краем кадра, прижимаем этот край к краю карточки
  const wide = `${(L && R ? 100 : L || R ? 94 : 100 * pad) / bw}cqw`, tall = `${((T && B ? 100 : T || B ? 94 : 100 * pad) * ar) / bh}cqh`;
  const W = L && R && T && B ? `max(${wide},${tall})` : L && R ? wide : T && B ? tall : `min(${wide},${tall})`;
  const im = el('img'), box = el('div', 'ph cut ' + c, im), st = im.style, m = `url(/assets/cut/${n}.webp)`;
  st.setProperty('--w', W); st.aspectRatio = ar;
  st.left = L ? `calc(var(--w) * ${-x})` : R ? `calc(100cqw - var(--w) * ${x + bw})` : `calc(50cqw - var(--w) * ${x + bw / 2})`;
  st.top = T && !B ? `calc(var(--w) * ${-y / ar})` : B && !T ? `calc(100cqh - var(--w) * ${(y + bh) / ar})` : `calc(50cqh - var(--w) * ${(y + bh / 2) / ar})`;
  st.webkitMaskImage = m; st.maskImage = m;
  im.alt = ''; im.decoding = 'async'; im.loading = 'lazy'; im.draggable = false; im.onload = () => box.classList.add('in'); im.onerror = () => box.replaceWith(blank(c)); im.src = shotUrl(p, px(w / Math.max(bw, 0.45))); return box;
};
const pic = (p, w, c = '') => { if (!p) return blank(c); if (CUT[p]) return cutPic(p, w, c); const e = el('img', 'ph ' + c); e.alt = ''; e.onload = () => { if (!calm.matches && !e.dataset.in) { e.dataset.in = '1'; lib.animate(e, { opacity: [0, 1] }, { duration: 0.25 }); } }; e.decoding = 'async'; e.loading = 'lazy'; e.draggable = false; e.onerror = () => e.replaceWith(blank(c)); e.src = shotUrl(p, px(w)); return e; };
const calm = matchMedia('(prefers-reduced-motion: reduce)');
// эмблема прямо в разметке, чтобы лепестки могли загораться по одному
const PETAL = 'M0-7.2C3.6-9.6 5.3-13 5.3-16.2A5.3 5.3 0 0 0-5.3-16.2C-5.3-13-3.6-9.6 0-7.2Z';
function thinking() { const d = el('div', 'm b think'); d.innerHTML = `<svg viewBox="8 6 48 49" aria-hidden="true"><circle cx="32" cy="30.7" r="24" fill="#17181a"/><g transform="translate(32 30.7)">${Array.from({ length: 8 }, (_, i) => `<path class="p p${i}" d="${PETAL}" transform="rotate(${i * 45})" fill="${i === 1 ? '#ff5a36' : '#ffbe1a'}"/>`).join('')}<circle r="3.6" fill="#fff"/></g></svg>`; d.append(el('span', '', t('typing'))); return d; }
const money = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') + '\u00a0₸';
const mk = () => 'w' + Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');
const down = () => { log.scrollTop = log.scrollHeight; };
// длинный ответ показываем с начала, а не с конца
const toAnswer = () => { const u = [...log.querySelectorAll('.m.u')].at(-1); const last = [...log.children].filter((x) => !x.classList.contains('q')).at(-1); if (last?.classList.contains('win')) { log.scrollTop = log.scrollHeight; return; } /* варианты блюд видны сразу, не под кнопками */ if (u) log.scrollTop = Math.min(log.scrollHeight - log.clientHeight, u.offsetTop - log.offsetTop - 12); };
// фото на весь экран: увеличение щипком, колёсиком или двойным нажатием (PhotoSwipe)
let viewer = null;
async function zoom(p, name, host) {
  if (!p || viewer) return; const load = (u) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; });
  const now = host.querySelector('.can'), have = now?.matches('img') ? now : now?.querySelector('img');
  let im, mask; try { [im, mask] = await Promise.all([have?.complete && have.naturalWidth ? have : load(have?.src || shotUrl(p, 960)), CUT[p] && load(`/assets/cut/${CUT[p][0]}.webp`)]); } catch { return; }
  if (viewer || !host.open) return;
  const [, , x, y, bw, bh] = CUT[p] || [0, 0, 0, 0, 1, 1], W = im.naturalWidth, c = el('canvas');
  const draw = (im) => { const W = im.naturalWidth, H = im.naturalHeight; c.width = Math.round(W * bw); c.height = Math.round(H * bh); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, -W * x, -H * y); if (mask) { g.globalCompositeOperation = 'destination-in'; g.drawImage(mask, -W * x, -H * y, W, H); } };
  draw(im); load(shotUrl(p, 1600)).then((big) => { if (big.naturalWidth > W) draw(big); }, () => {}); // сразу то, что уже загружено, затем самый чёткий вариант
  c.setAttribute('role', 'img'); c.setAttribute('aria-label', name);
  const k = 1600 / Math.max(c.width, c.height); // мелкое блюдо в большом кадре тоже можно увеличить
  viewer = new lib.PhotoSwipe({ dataSource: [{ width: Math.round(c.width * k), height: Math.round(c.height * k), cut: 1 }], appendToEl: host, showHideAnimationType: calm.matches ? 'none' : 'fade', bgOpacity: 1, padding: { top: 56, bottom: 56, left: 16, right: 16 }, secondaryZoomLevel: (z) => Math.max(z.fit * 2.2, 1), maxZoomLevel: (z) => Math.max(z.fit * 4, 2), closeTitle: t('close'), zoomTitle: t('zoom'), errorMsg: '', arrowPrev: false, arrowNext: false, counter: false });
  viewer.on('contentLoad', (e) => { e.preventDefault(); e.content.element = c; e.content.state = 'loaded'; });
  viewer.on('destroy', () => { viewer = null; }); viewer.init();
}
const REST = { "Taksim Fast Food": "tild3462-3265-4635-b863-653439343636/_.jpg", "Wok Point": "tild6361-6633-4536-b664-326130393963/23efce4eb6f5b08e5a61.png", "Friday": "tild6561-3632-4636-b639-363962623131/___2.png", "NAN Cakes&Bakes": "tild3161-6331-4262-b735-653461313565/0f2368e90142d3eb17ce.jpg", "AFSONA": "tild6630-6238-4634-a362-376633376136/4a681a2b190fdd64ac66.jpg", "Afsona Family": "tila3531-6333-4864-b063-346531373030/___-_2026-11-23T1448.png", "Sarqyt": "tild3066-6363-4438-a165-633236613138/aa3ea8e4-6360-4547-8.png", "Traveler's Coffee": "tild6266-3364-4931-b530-396161613632/1af808ca4e700beada97.png" };
// логотипы ресторанов
const LOGO = { 'Taksim Fast Food': 'taksim', 'Wok Point': 'wok-point', Friday: 'friday', 'NAN Cakes&Bakes': 'nan', AFSONA: 'afsona', 'Afsona Family': 'afsona-family', Sarqyt: 'sarqyt', "Traveler's Coffee": 'travelers' };
function badge(name, size = 'w-12 h-12', w = 48) {
  if (!LOGO[name]) return pic(REST[name], w * 1.4, size + ' rounded-full');
  const i = el('img', 'logo flex-none rounded-full ' + size); i.src = `/assets/logo/${LOGO[name]}.webp`; i.alt = ''; i.width = i.height = w; i.decoding = 'async'; return i;
}

let rests = [];
let S = { id: mk(), h: [], q: [], cart: null }, busy = false;
try { const old = JSON.parse(localStorage.mk3 || 'null'); if (old && Date.now() - old.at < 864e5) S = old; } catch { /* приватный режим */ }
const save = () => { try { S.h = S.h.slice(-60); S.at = Date.now(); localStorage.mk3 = JSON.stringify(S); } catch { /* приватный режим */ } };

// ---------- сообщения ----------
function rich(d, line) { line.split(/(\*[^*\n]+\*)/).forEach((p) => (/^\*[^*]+\*$/.test(p) ? d.append(el('b', '', p.slice(1, -1))) : d.append(p))); }
function bubble(text, cls, voice) {
  const d = el('div', 'm ' + cls); let after = true; if (voice) d.append(icon('mic', 'i inline w-4! h-4! mr-1.5 align-[-2px]'));
  text.split('\n').forEach((l) => {
    if (!l) { d.append(el('div', 'h-2.5')); after = true; return; }
    const i = cls[0] === 'b' && l.match(/^• (.+) — ([\d ]+ ₸)( \(.+\))?(, .+)?$/);
    if (i) { d.append(el('div', 'it', el('span', '', i[1] + (i[4] || '')), el('span', '', i[2].replace(/ /g, '\u00a0')))); after = true; } else { if (!after) d.append('\n'); rich(d, l.replace(/(\d) (?=\d{3}|₸)/g, '$1\u00a0')); after = false; }
  });
  log.append(d); down();
}
function dish(x, mode) {
  const b = button('pick', () => { if (mode === 'stay') { if (busy) return; b.disabled = true; b.textContent = '…'; send(x.name, { id: x.id, add: true }); return; } $('all').close(); $('dish').close(); send(x.name, { id: x.id }); });
  const d = el('article', 'd', el('div', 'shot', pic(x.photo, 214)), x.spicy && el('span', 'hot', icon('flame', 'i w-4! h-4!'), t('hot')),
    el('div', 'flex flex-col flex-1 gap-0.5 p-3', el('b', 'text-[17px] tabular-nums', money(x.price)), el('h4', 'leading-snug text-[15px]', x.name), el('div', 'text-[14px] text-mut pb-3', [mode === 'stay' ? '' : x.restaurant, x.portion].filter(Boolean).join(', ')), el('div', 'mt-auto', b)));
  d.tabIndex = 0; d.setAttribute('aria-label', x.name); d.onclick = (e) => { if (!b.contains(e.target)) detail(x, mode); }; d.onkeydown = (e) => { if (e.key === 'Enter' && e.target === d) detail(x, mode); };
  d.dataset.id = x.id; d.dataset.mode = mode; mark(d); return d;
}
// карточка блюда крупно: большое фото и полное описание
function detail(x, mode) {
  const d = $('dish'), close = button('step absolute! right-3 top-3 z-1 bg-card!', () => d.close(), icon('x')); close.setAttribute('aria-label', t('close'));
  const c = dish(x, mode); const b = c.querySelector('.pick'); b.className = 'pick btn-main w-full'; const old = b.onclick; b.onclick = () => { old(); d.close(); };
  const photo = pic(x.photo, 460, 'w-full aspect-square max-h-[44dvh]'); if (x.photo) photo.classList.add('can');
  const box = el('div', 'd-full', el('div', 'relative', photo, x.photo && el('span', 'zoomhint', icon('zoom-in')), close), el('div', 'p-5 grid gap-2', el('h2', 'text-2xl font-bold leading-tight', x.name), x.orig && el('p', 'text-mut', x.orig), el('p', 'text-mut', [x.restaurant, x.portion].filter(Boolean).join(', ')), x.spicy && el('p', 'flex items-center gap-1.5 font-semibold text-bad', icon('flame'), t('hot')), x.about && el('p', '', x.about), el('div', 'buy', el('b', 'text-2xl tabular-nums whitespace-nowrap', money(x.price)), b)));
  if (x.photo) { const z = button('zoomer', () => zoom(x.photo, x.name, d)); z.setAttribute('aria-label', t('zoom')); box.firstChild.insertBefore(z, close); }
  d.oncancel = (e) => { if (viewer) e.preventDefault(); }; d.setAttribute('aria-label', x.name); d.replaceChildren(box); if (!d.open) d.showModal();
}
// отмечаем карточки, которые уже лежат в заказе
function mark(d) { const on = !!S.cart?.groups.some((g) => g.items.some((i) => i.id === d.dataset.id)), b = d.querySelector('.pick'); d.classList.toggle('on', on); b.replaceChildren(...(on ? [icon('check'), t('inOrder')] : [t(d.dataset.mode === 'replace' ? 'pick' : 'add')])); b.disabled = on; }
function windowOf(c) {
  const some = c.items.slice(0, 10), lane = el('div', 'lane', ...some.map((x) => dish(x, c.mode))), view = el('div', 'emb', lane);
  const prev = button('arrow', () => e.scrollPrev(), icon('chevron-left')), next = button('arrow', () => e.scrollNext(), icon('chevron-right')); prev.setAttribute('aria-label', t('back')); next.setAttribute('aria-label', t('next'));
  const nav = el('div', 'flex gap-2 ml-auto max-sm:hidden', prev, next), many = c.items.length > 3 && button('font-semibold underline underline-offset-4 decoration-line hover:decoration-ink min-h-11', () => openAll(c), `${t('all')}: ${c.items.length}`);
  const w = el('section', 'win', el('div', 'flex items-center gap-4 mb-2', el('h3', 'font-bold text-lg', c.title), many, nav), view); w.setAttribute('aria-label', c.title);
  log.append(w); const e = lib.Embla(view, { align: 'start', dragFree: true, containScroll: 'trimSnaps' }), sync = () => { prev.disabled = !e.canScrollPrev(); next.disabled = !e.canScrollNext(); nav.hidden = prev.disabled && next.disabled; }; e.on('select', sync).on('reInit', sync).on('scroll', sync); sync(); down();
}
function openAll(c) {
  const d = $('all'), close = button('step', () => d.close(), icon('x')); close.setAttribute('aria-label', t('close'));
  d.replaceChildren(el('div', 'flex items-center justify-between gap-3 px-5 pt-5 pb-3', el('h2', 'font-bold text-2xl', c.title), close), el('div', 'scroll px-5 pb-6', el('div', 'grid-d', ...c.items.map((x) => dish(x, c.mode)))));
  d.showModal();
}
for (const k of ['all', 'places', 'place', 'prefs', 'dish']) $(k).onclick = (e) => { if (e.target === $(k)) $(k).close(); };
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
  const d = $('place'), l = S.lang || 'ru', key = r.name + l, close = button('step absolute! right-4 top-4', () => d.close(), icon('x')); close.setAttribute('aria-label', t('close')); here = key;
  const info = el('div', 'min-w-0 pr-10', el('h2', 'font-extrabold text-2xl sm:text-3xl leading-tight', r.name), el('p', 'text-[15px] text-mut mt-0.5', r.about[L()]), el('p', 'text-[15px] font-semibold mt-1', `${t(r.open ? 'open' : 'closed')}, ${r.hours}`));
  const body = el('div', 'scroll flex-1 min-h-0 px-4 sm:px-6 pb-6', el('div', 'grid-d pt-4', ...Array.from({ length: 6 }, () => el('div', 'rounded-3xl bg-tint h-72')))), foot = el('div', 'px-4 sm:px-6 pt-2 pb-[max(14px,env(safe-area-inset-bottom))]'); foot.id = 'placeFoot';
  const tools = el('div', 'tools grid grid-cols-[minmax(0,1fr)] gap-2.5 px-4 sm:px-6 py-3 border-b border-line');
  d.setAttribute('aria-label', r.name); d.replaceChildren(el('div', 'hero relative flex-none flex items-center gap-4 p-4 sm:p-6 border-b border-line', close, badge(r.name, 'w-24 h-24 sm:w-32 sm:h-32', 128), info), tools, body, foot); if (!d.open) d.showModal(); footer();
  let m; try { m = menus[key] ??= await (await fetch('/api/menu?r=' + encodeURIComponent(r.name) + '&lang=' + l)).json(); } catch { delete menus[key]; body.replaceChildren(el('p', 'text-mut py-10 text-center', t('offline'))); return; } if (here !== key) return;
  info.append(el('p', 'text-[14px] text-mut mt-0.5', m.branches.map((b) => b.address).join('; ')));
  const q = el('input', 'field w-full pl-12! rounded-xl! bg-page!'); q.type = 'search'; q.placeholder = t('find'); q.setAttribute('aria-label', t('find'));
  const secs = m.groups.map((g) => { const s = el('section', 'pt-5', el('h3', 'font-bold text-xl mb-3', t('k_' + g.kind)), el('div', 'grid-d', ...g.items.map((x) => { const c = dish(x, 'stay'); c.dataset.q = fold(`${x.name} ${x.orig} ${x.about}`); return c; }))); return s; });
  const none = el('p', 'text-mut py-10 text-center', t('none')); none.hidden = true; body.replaceChildren(...secs, none);
  const chips = el('div', 'strip -mx-4! px-4! sm:-mx-6! sm:px-6!', ...m.groups.map((g, i) => button('chip flex-none', () => { q.value = ''; q.oninput(); body.scrollTo({ top: secs[i].offsetTop - body.offsetTop, behavior: 'smooth' }); }, t('k_' + g.kind))));
  // сначала точное совпадение, если его нет, Fuse.js ищет с опечатками: «чизкекй» найдёт чизкейк
  const cards = secs.flatMap((s) => [...s.querySelectorAll('.d')]), fuse = new lib.Fuse(cards.flatMap((c) => fold(c.getAttribute('aria-label')).split(/[^а-яa-z0-9]+/).filter((x) => x.length > 2).map((x) => ({ w: x, c }))), { keys: ['w'], threshold: 0.34, distance: 10, includeScore: true });
  const similar = (x) => { const f = fuse.search(x), best = f[0]?.score ?? 0; return new Set(f.filter((y) => y.score <= best + 0.06).map((y) => y.item.c)); }; // только самые похожие слова
  q.oninput = () => {
    const w = words(q.value); let hit = new Set(cards.filter((c) => w.every((x) => c.dataset.q.includes(x)))); if (w.length && !hit.size) { const near = fold(q.value).trim().split(/\s+/).map(similar); hit = new Set([...near[0]].filter((c) => near.every((n) => n.has(c)))); }
    cards.forEach((c) => { c.hidden = !hit.has(c); }); secs.forEach((s) => { s.hidden = !s.querySelector('.d:not([hidden])'); }); none.hidden = hit.size > 0;
  };
  tools.replaceChildren(el('div', 'flex gap-2', el('div', 'relative flex-1 min-w-0', icon('search', 'i absolute left-4 top-3.5 text-mut'), q), button('btn-line max-sm:px-3.5 min-h-12!', () => { d.close(); send(t('menu') + r.name); }, icon('messages-square', 'i sm:hidden'), el('span', 'max-sm:sr-only', t('advise')))), chips);
  body.onscroll = () => { let n = 0; secs.forEach((s, i) => { if (!s.hidden && s.offsetTop - body.offsetTop <= body.scrollTop + 60) n = i; }); [...chips.children].forEach((c, i) => { if (c.classList.toggle('on', i === n) && c.dataset.on !== '1') { chips.scrollTo({ left: c.offsetLeft - chips.offsetLeft - 60 }); } c.dataset.on = i === n ? '1' : ''; }); }; body.onscroll();
}
function footer() { const f = $('placeFoot'); if (!f) return; const c = S.cart, has = c?.groups.length && !c.no; f.hidden = !has; if (has) f.replaceChildren(button('bar', () => { $('place').close(); if (!matchMedia('(min-width:1024px)').matches) sheet(true); }, icon('shopping-bag', 'i text-saf'), el('span', '', t('toCart')), el('span', 'ml-auto tabular-nums', money(c.groups.reduce((a, g) => a + g.total, 0))), icon('chevron-right'))); }
// язык и тема: в шапке на компьютере, в окне настроек на телефоне
const segment = (box, list, now, pick) => box.replaceChildren(...list.map(([k, ...kids]) => { const b = button(k === now ? 'on' : '', () => pick(k), ...kids); b.setAttribute('aria-pressed', k === now); return b; }));
const LANGS = [['kz', 'Қаз'], ['ru', 'Рус'], ['en', 'Eng']], THEMES = [['auto', 'monitor'], ['light', 'sun'], ['dark', 'moon']];
function themes() { const now = mkTheme.get(), pick = (k) => { mkTheme.set(k); themes(); }; segment($('theme'), THEMES.map(([k, i]) => [k, icon(i)]), now, pick); $('theme').setAttribute('aria-label', t('theme')); [...$('theme').children].forEach((b, i) => { b.title = t(THEMES[i][0]); b.setAttribute('aria-label', b.title); }); const w = $('themeW'); if (w) segment(w, THEMES.map(([k, i]) => [k, icon(i), t(k === 'auto' ? 'autoS' : k)]), now, pick); }
function openPrefs() {
  const d = $('prefs'), close = button('step', () => d.close(), icon('x')); close.setAttribute('aria-label', t('close')); const lw = el('div', 'seg wide'), tw = el('div', 'seg wide'); tw.id = 'themeW';
  segment(lw, [['kz', 'Қазақша'], ['ru', 'Русский'], ['en', 'English']], S.lang || 'ru', (k) => { setLang(k); openPrefs(); });
  d.replaceChildren(el('div', 'px-5 pt-5 pb-6 grid gap-4', el('div', 'flex items-center justify-between', el('h2', 'font-bold text-2xl', t('prefs')), close), el('div', 'grid gap-2', el('h3', 'font-semibold', t('lang')), lw), el('div', 'grid gap-2', el('h3', 'font-semibold', t('theme')), tw))); themes(); if (!d.open) d.showModal();
}
$('prefsB').onclick = openPrefs;
function show(x) { if (x.cards) windowOf(x.cards); else bubble(x.t, x.c, x.v); }
function add(x) { S.h.push(x); save(); show(x); }
function quick(list, retry) {
  S.retry = retry;
  document.querySelectorAll('.q').forEach((x) => x.remove()); S.q = list || []; save(); if (!S.q.length) return;
  log.append(el('div', 'q flex flex-wrap gap-2', ...S.q.map((t, i) => button(i ? 'btn-line' : 'btn-main', () => send(t, undefined, undefined, retry), t)))); down();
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
  const box = el('div', 'bg-card rounded-3xl p-5', el('div', 'grip'), el('div', 'flex items-center justify-between mb-3', el('h2', 'font-bold text-xl', c?.no ? t('orderNo') + c.no : t('order')), x));
  a.replaceChildren(box);
  if (!has) { box.append(el('p', 'text-mut pb-2', t('empty'))); mini.hidden = true; sheet(false); return; }
  box.append(stage(c));
  if (c.no) box.append(el('p', 'rounded-2xl bg-done text-ok font-semibold px-4 py-3 mb-2', t('sent')));
  let sum = 0;
  c.groups.forEach((g) => {
    sum += g.total;
    box.append(el('div', 'flex items-center gap-2 pt-3', badge(g.restaurant, 'w-10 h-10', 40), el('h3', 'font-bold', g.restaurant)));
    g.items.forEach((i) => box.append(el('div', 'py-3 border-b border-line', el('div', 'leading-snug', i.name), el('div', 'flex items-center justify-between mt-2', stepper(i, !!c.no), el('b', 'tabular-nums', money(i.sum))))));
    if (c.type !== 'pickup' && !c.no) { const far = c.zone === 'suburb' ? 'Far' : 'City'; box.append(el('div', 'pt-3', track(g), el('p', 'text-[14px] text-mut mt-1.5', g.total >= g.free ? t('free' + far) : t('left' + far).replace('#', money(g.free - g.total))))); }
  });
  box.append(el('div', 'flex justify-between text-xl font-bold tabular-nums pt-4', el('span', '', t('total')), el('span', '', money(sum))));
  if (c.type === 'delivery' && c.minimum != null) box.append(el('p', 'font-semibold', t('from') + money(c.minimum)));
  const facts = [['users', c.people && t('guests') + c.people], ['wallet', c.limit != null ? t('limit') + money(c.limit) : c.budget && t('budget') + money(c.budget)], [c.type === 'pickup' ? 'store' : 'bike', c.type && t(c.type)], ['map-pin', c.address], ['clock', c.when]].filter((f) => f[1]);
  if (facts.length) box.append(el('ul', 'grid gap-2 mt-4 pt-4 border-t border-line text-[15px]', ...facts.map(([n, t]) => el('li', 'flex gap-2.5 text-ink', icon(n, 'i text-link'), el('span', 'min-w-0 wrap-anywhere', t)))));
  if (!c.no && c.step === 'offer' && !(c.limit != null && c.minimum > c.limit)) box.append(button('btn-main w-full mt-5', () => send(t('goText')), t('go')));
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
// Заказ у оператора: в сообщении прорисовывается галочка
function party() {
  const m = [...log.querySelectorAll('.m.ord')].at(-1); if (!m) return; const s = icon('check', 'i w-7! h-7! text-ok mb-1 block'); m.prepend(s); down();
  requestAnimationFrame(() => { const p = s.querySelector('use'); if (!calm.matches && p) lib.animate(s, { transform: ['scale(0)', 'scale(1.25)', 'scale(1)'] }, { duration: 0.5 }); });
}
async function send(text, act, audio, retry) {
  if (retry && retry.until <= Date.now()) { quick(); add({ t: t('error'), c: 'b' }); return; }
  const msg = retry || { requestId: crypto.randomUUID?.() || mk(), lang: S.lang, langExplicit: !!S.langExplicit, until: Date.now() + 300_000 };
  text = text.trim(); if (!text || busy) return; busy = true; if (!audio && !retry) S.langExplicit = false; sheet(false); leave(); quick(); let wait; if (audio) { bubble(text, 'u'); wait = log.lastChild; } else add({ t: text, c: 'u' });
  const w = thinking(); log.append(w); down();
  try {
    const r = audio ? await fetch('/api/voice?id=' + S.id + '&lang=' + (S.lang || 'ru'), { method: 'POST', headers: { 'content-type': 'audio/wav' }, body: audio }) : await fetch('/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: S.id, lang: msg.lang, langExplicit: msg.langExplicit, requestId: msg.requestId, text, act }) }); const j = await r.json(); w.remove(); wait?.remove();
    if (audio) { if (j.heard) add({ t: j.heard, c: 'u', v: 1 }); else { add({ t: t(r.status === 422 ? 'unheard' : 'voiceDown'), c: 'b' }); busy = false; return; } }
    if (j.cart) { if (!S.langExplicit && S.lang !== j.cart.lang) { S.lang = j.cart.lang; labels(); } cart(j.cart); } add({ t: j.text || t('error'), c: j.order ? 'b ord' : 'b' }); if (j.cards) add({ cards: j.cards }); quick(j.buttons); toAnswer(); if (j.order) party();
  } catch { w.remove(); wait?.remove(); add({ t: t('offline'), c: 'b' }); if (!act && !audio) quick([text], msg); }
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
  if (busy || rec) return; rec = {}; let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); } catch { rec = null; leave(); add({ t: t('denied'), c: 'b' }); return; }
  const m = new MediaRecorder(stream), parts = [], from = Date.now(); let ok = false; m.ondataavailable = (e) => parts.push(e.data);
  const time = el('b', 'tabular-nums', '0:00'), stop = (send) => { ok = send; if (m.state !== 'inactive') m.stop(); };
  const no = button('step w-13! h-13!', () => stop(false), icon('x')), yes = button('grid place-items-center w-13 h-13 rounded-xl bg-saf text-coal hover:bg-[#ffcc4d] flex-none', () => stop(true), icon('arrow-up')); no.setAttribute('aria-label', t('recStop')); yes.setAttribute('aria-label', t('recSend'));
  const bar = el('div', 'flex gap-2', no, el('div', 'flex-1 min-w-0 rounded-xl bg-card border border-line px-5 min-h-13 flex items-center gap-3', el('i', 'recdot'), el('span', 'truncate', t('rec')), el('span', 'ml-auto'), time), yes); bar.id = 'rec';
  const tick = setInterval(() => { const s = Math.floor((Date.now() - from) / 1000); time.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; if (s >= 60) stop(true); }, 250);
  m.onstop = async () => {
    clearInterval(tick); stream.getTracks().forEach((x) => x.stop()); bar.remove(); $('f').hidden = false; rec = null; if (!ok) return;
    try { const { wav, quiet } = await toWav(new Blob(parts, { type: m.mimeType })); if (quiet) { leave(); add({ t: t('unheard'), c: 'b' }); } else send(t('heard'), null, wav); } catch { add({ t: t('voiceDown'), c: 'b' }); }
  };
  $('f').hidden = true; $('f').after(bar); yes.focus(); m.start();
}
if (navigator.mediaDevices?.getUserMedia && window.MediaRecorder) $('mic').onclick = record; else $('mic').hidden = true;

// ---------- начало ----------
// Герой страницы: барсёнок-повар из Blender (scripts/hero.py). Кадры лежат одним файлом, рисуем их на canvas:
// сначала появление (0-39), потом бесконечная петля (40-111). Прозрачность и точная стыковка работают во всех браузерах.
const guide = (() => {
  const IN = 40, LOOP = 72, FPS = 24, still = el('img', 'still'), c = el('canvas'), box = el('div', 'guide', still, c); box.setAttribute('aria-hidden', 'true'); still.alt = '';
  still.src = '/assets/hero.webp';
  const net = navigator.connection;
  if (calm.matches || net?.saveData || ['slow-2g', '2g', '3g'].includes(net?.effectiveType)) {
    c.hidden = true;
    return box;
  }
  still.hidden = true;
  const frames = []; let last = 0, at = 0, shown = -1, wait = false; const g = c.getContext('2d');
  const draw = async (i) => { wait = true; try { const b = await createImageBitmap(frames[i]); if (c.width !== b.width) { c.width = b.width; c.height = b.height; } g.clearRect(0, 0, c.width, c.height); g.drawImage(b, 0, 0); b.close(); shown = i; still.hidden = true; } catch { /* кадр пропускаем */ } wait = false; };
  const tick = (now) => {
    requestAnimationFrame(tick); const d = Math.min(now - last, 100); last = now; if (wait || document.hidden || !box.isConnected) return; const y = box.getBoundingClientRect(); if (y.bottom < 0 || y.top > innerHeight || !y.width) return;
    const was = at; at += d / 1000; const f = Math.floor(at * FPS), i = f < IN + LOOP ? f : IN + ((f - IN) % LOOP); if (!frames[i]) at = was; else if (i !== shown) draw(i); // кадр ещё едет по сети: ждём его
  };
  // Анимация идёт сама и начинается, не дожидаясь конца загрузки: кадры разбираем по мере поступления
  (async () => {
    const late = setTimeout(() => { still.hidden = shown >= 0; }, 1500);
    try {
      const r = await fetch(`/assets/hero-${innerWidth >= 820 ? 'l' : 's'}.bin`); if (!r.ok) throw 0;
      let buf = new Uint8Array(4e6), have = 0, p = 0, size = null;
      for (const rd = r.body.getReader(); ;) {
        const { done, value } = await rd.read(); if (done) break;
        if (have + value.length > buf.length) { const b = new Uint8Array((have + value.length) * 2); b.set(buf); buf = b; } buf.set(value, have); have += value.length;
        if (!size && have >= 4) { const n = new Uint32Array(buf.buffer, 0, 1)[0]; if (have >= 4 + n * 4) { size = [...new Uint32Array(buf.buffer, 4, n)]; p = 4 + n * 4; } }
        while (size && frames.length < size.length && have >= p + size[frames.length]) { const k = size[frames.length]; frames.push(new Blob([buf.slice(p, p + k)], { type: 'image/webp' })); p += k; if (frames.length === 12) { last = performance.now(); requestAnimationFrame(tick); } }
      }
    } catch { still.hidden = shown >= 0; } clearTimeout(late);
  })();
  return box;
})();
// Приветствие при первом входе: гость выбирает язык одним нажатием, барсёнок переезжает на главную
function intro() {
  const d = $('intro'), mine = S.lang || 'ru';
  const go = (k) => { try { localStorage.mkIn = '1'; } catch { /* приватный режим */ } const next = () => { d.close(); d.replaceChildren(); setLang(k); }; if (document.startViewTransition && !calm.matches) document.startViewTransition(next); else next(); };
  const mark = el('img', 'w-12 h-12'); mark.src = '/assets/emblem.svg'; mark.alt = '';
  const box = el('div', 'hey', el('div', 'flex items-center gap-3 font-bold text-xl mb-5 sm:mb-8', mark, 'MK Family'), el('h2', '', el('span', '', 'Қош келдіңіз!'), el('span', '', 'Добро пожаловать!'), el('span', '', 'Welcome!')), el('p', 'mt-3 mb-6 sm:text-lg text-pretty', t('hey2')), el('div', 'grid gap-2.5', ...LANGS.map(([k]) => button('enter' + (k === mine ? ' on' : ''), () => go(k), UI.enter[{ ru: 0, kz: 1, en: 2 }[k]], icon('arrow-right')))));
  d.replaceChildren(box, guide); d.oncancel = (e) => { e.preventDefault(); go(S.lang || 'ru'); }; d.showModal(); d.querySelector('.enter.on').focus({ preventScroll: true });
  if (!calm.matches) lib.animate([...box.children], { opacity: [0, 1], transform: ['translateY(14px)', 'none'] }, { duration: 0.5, delay: lib.stagger(0.07), ease: 'easeOut' });
}
const CRAVE = [["tild3462-3265-4635-b863-653439343636/_.jpg","Донер","Донер","Doner"],["tild6462-3330-4037-b239-636662613538/a082ca2c04ee2707c2a7.png","Роллы","Роллдар","Rolls"],["tild3436-3234-4261-b865-663865383936/8b637ef81e28f4717a9f.jpg","Плов","Палау","Plov"],["tild3165-3666-4966-b133-353134396332/0e2343e25c76ba82694d.png","Бургер","Бургер","Burger"],["tild3737-6564-4365-b661-346437353438/ec383da3fe9dc3cfdcab.jpg","Шашлык","Кәуап","Shashlik"],["tild6238-3830-4332-b934-663833323861/ca3c0b1536283cc7e93f.jpg","Суп","Көже","Soup"],["tild6231-6234-4335-a362-346263386665/7e38272b2dbe68dde1c2.png","Десерт","Десерт","Dessert"],["tild6266-3364-4931-b530-396161613632/1af808ca4e700beada97.png","Кофе","Кофе","Coffee"]];
const L = () => ({ kz: 1, en: 2 }[S.lang] || 0), want = (n) => [`Хочу ${n.toLowerCase()}`, `Маған ${n.toLowerCase()} керек`, `I want ${n.toLowerCase()}`][L()];
const CHIPS = [
  ['users', 'Азиатское на двоих до 7 000 ₸', 'Екі адамға азиялық тағам, 7 000 ₸ дейін', 'Asian for two, up to 7 000 ₸'],
  ['utensils', 'Казахская кухня на шестерых', 'Алты адамға қазақ тағамы', 'Kazakh food for 6 people'],
  ['receipt-text', 'Обед на 12 человек до 40 000 ₸', '12 адамға түскі ас, 40 000 ₸ дейін', 'Lunch for 12 people, up to 40 000 ₸'],
];
// главная: поле ввода стоит в баннере, а когда начинается переписка, возвращается под чат
const home = () => document.body.classList.contains('home');
let tale = null; const tales = {}; // сцены при прокрутке (story.js) и блюда для них
function leave() { if (!home()) return; tale?.stop(); tale = null; $('dock').append($('f')); if ($('rec')) $('f').after($('rec')); document.body.classList.remove('home'); $('hello')?.remove(); }
// приветствие по времени Актобе: утро, день, вечер, ночь
function greet() { const h = new Date(Date.now() + 5 * 36e5).getUTCHours(); return t(h < 5 || h > 22 ? 'g0' : h < 12 ? 'g1' : h < 18 ? 'g2' : 'g3'); }
function hello() {
  const f = $('f'), typing = document.activeElement === $('t'), first = !home();
  const at = first ? 0 : log.scrollTop; tale?.stop(); tale = null;
  S = { id: mk(), h: [], q: [], cart: null, lang: S.lang }; document.body.classList.add('home'); labels(); cart(null); save(); const l = L();
  const slot = el('div', 'slot'), lane = el('div', 'lane', ...rests.map((r) => button('rest', () => openPlace(r), el('span', 'block relative', pic(REST[r.name], 300), el('span', 'hours' + (r.open ? '' : ' shut'), icon('clock', 'i w-4! h-4!'), r.open ? r.hours : t('closed'))), el('span', 'flex gap-3 p-4', badge(r.name, 'w-14 h-14', 56), el('span', 'block min-w-0', el('b', 'block text-lg leading-tight', r.name), el('span', 'block text-[15px] mt-1 text-mut line-clamp-2', r.about[l]))))));
  const view = el('div', 'emb', lane), prev = button('arrow', () => e.scrollPrev(), icon('chevron-left')), next = button('arrow', () => e.scrollNext(), icon('chevron-right')); prev.setAttribute('aria-label', t('back')); next.setAttribute('aria-label', t('next'));
  const hero = el('div', 'banner', el('div', 'say', el('h2', '', greet()), el('p', 'text-pretty', t('intro')), el('h3', 'ask-t', t('title')), slot, el('div', 'asks', ...CHIPS.map(([i, ...n]) => button('ask', () => send(n[l]), icon(i, 'i w-4.5! h-4.5!'), n[l].replace(/(\d|до|to|на) (?=\d|₸)/g, '$1\u00a0'))))), $('intro').open ? null : guide);
  const crew = rests.length > 0 && el('nav', 'crew', ...rests.map((r) => button('', () => openPlace(r), badge(r.name, '', 88), el('span', '', r.name)))); if (crew) crew.setAttribute('aria-label', t('rests'));
  const signin = el('a', 'btn-line', t('signin')); signin.href = '/login'; signin.rel = 'nofollow'; const inWa = el('a', 'btn-line', 'WhatsApp'); inWa.href = '/whatsapp';
  const h = el('section', 'w-full', hero, crew, el('div', 'tale'),
    el('h3', 'part', t('cats')), el('div', 'cats', ...CRAVE.map(([p, ...n]) => button('crave group', () => send(want(n[l])), el('span', 'block overflow-hidden rounded-3xl mb-2', pic(p, 170, 'w-full aspect-square group-hover:scale-105 transition-transform duration-300')), n[l]))),
    rests.length > 0 && el('div', 'flex items-center gap-3', el('h3', 'part', t('rests')), el('span', 'text-mut mt-6', t('openOf').replace('#', rests.filter((r) => r.open).length)), el('div', 'flex gap-2 ml-auto mt-6 max-sm:hidden', prev, next)), rests.length > 0 && view,
    el('div', 'tail'), el('div', 'flex flex-wrap items-center justify-between gap-x-6 gap-y-2 mt-6', el('p', 'text-[14px] text-mut max-w-[70ch]', t('proto')), el('div', 'flex gap-2', inWa, signin)));
  h.id = 'hello'; log.replaceChildren(h); slot.append(f); if ($('rec')) f.after($('rec')); if (typing) $('t').focus({ preventScroll: true }); log.scrollTop = at;
  if (first && !calm.matches) lib.animate([...hero.firstChild.children], { opacity: [0, 1], transform: ['translateY(18px)', 'none'] }, { duration: 0.6, delay: lib.stagger(0.08), ease: 'easeOut' });
  if (!rests.length) return;
  const build = () => { if (!h.isConnected) return; tale = story(l, tales[l] || []); h.querySelector('.tale').replaceChildren(tale.top); h.querySelector('.tail').replaceChildren(tale.end); if (at) log.scrollTop = at; };
  if (tales[l]) build(); else fetch('/api/tale?lang=' + ['ru', 'kz', 'en'][l]).then((r) => r.json()).then((d) => { tales[l] = d; }).catch(() => {}).finally(build);
  if (!calm.matches) for (const row of h.querySelectorAll('.cats, .emb .lane')) { const kids = [...row.children].slice(0, 8); kids.forEach((k) => { k.style.opacity = 0; }); lib.inView(row, () => { lib.animate(kids, { opacity: [0, 1], transform: ['translateY(40px)', 'none'] }, { duration: 0.6, delay: lib.stagger(0.06), ease: 'easeOut' }); }, { root: log, amount: 0.15 }); }
  const e = lib.Embla(view, { align: 'start', dragFree: true, containScroll: 'trimSnaps' }), sync = () => { prev.disabled = !e.canScrollPrev(); next.disabled = !e.canScrollNext(); }; e.on('select', sync).on('reInit', sync).on('scroll', sync); sync();
}
$('new').onclick = () => { if (!busy && !rec) hello(); };
// подписи вокруг чата: язык меняется переключателем или сам, когда гость пишет на другом языке
const place = (r, before) => button('row hover:bg-card!', () => { before?.(); openPlace(r); }, badge(r.name), el('div', 'min-w-0', el('b', 'block leading-snug', r.name), el('span', 'block text-[14px] leading-snug text-mut', r.about[L()].split(':')[0]), el('span', `block text-[14px] ${r.open ? 'text-mut' : 'text-bad font-semibold'}`, r.open ? r.hours : `${t('closed')}, ${r.hours}`)));
function setLang(k) { S.lang = k; S.langExplicit = true; save(); if (S.h.length) { cart(S.cart); labels(); } else hello(); }
function labels() {
  document.documentElement.lang = S.lang === 'kz' ? 'kk' : S.lang || 'ru'; $('newT').textContent = t('fresh'); $('rsT').textContent = $('placesT').textContent = t('rests'); $('prefsB').setAttribute('aria-label', t('prefs')); themes(); $('t').setAttribute('aria-label', t('message')); $('cart').setAttribute('aria-label', t('order')); $('t').placeholder = t(innerWidth < 480 ? 'hintS' : 'hint'); $('go').setAttribute('aria-label', t('send')); $('mic').setAttribute('aria-label', t('mic')); $('mic').title = t('mic');
  segment($('lang'), LANGS, S.lang || 'ru', setLang);
  if (!rests.length) return; $('openNow').textContent = t('openNow').replace('#', rests.filter((r) => r.open).length);
  $('rs').replaceChildren(...rests.map((r) => place(r)));
}
S.lang ||= /^en/i.test(navigator.language) ? 'en' : /^kk/i.test(navigator.language) ? 'kz' : 'ru';
if (S.h.length) { labels(); cart(S.cart); S.h.forEach(show); quick(S.q, S.retry); } else { hello(); let been = false; try { been = localStorage.mkIn === '1'; } catch { /* приватный режим */ } if (!been) intro(); }
fetch('/api/info').then((r) => r.json()).then((l) => { rests = l; if (S.h.length || busy || rec) labels(); else hello(); }).catch(() => {});
setInterval(async () => { if (busy || document.hidden || !S.h.length) return; try { (await (await fetch('/api/events?id=' + S.id)).json()).forEach((t) => add({ t, c: 'b ev' })); } catch { /* нет сети */ } }, 4000);
// Клавиатура на iPhone не меняет высоту страницы, а накрывает её: подгоняем высоту сами, чтобы поле ввода всегда было видно
if (window.visualViewport) { const v = visualViewport, fit = () => { const kb = innerHeight - v.height * v.scale > 120 && v.scale < 1.05; document.body.style.height = kb ? v.height + 'px' : ''; if (kb) scrollTo(0, 0); }; v.addEventListener('resize', fit); v.addEventListener('scroll', fit); }
