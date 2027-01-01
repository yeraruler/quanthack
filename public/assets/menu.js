// Меню с фото для гостя WhatsApp. Открывается по ссылке из чата, корзина общая с ботом. Названия и цены приходят с сервера.
const UI = {
  rests: ['Выберите ресторан', 'Мейрамхананы таңдаңыз', 'Choose a restaurant'], open: ['Открыт', 'Ашық', 'Open'], closed: ['Закрыт, можно к другому времени', 'Жабық, басқа уақытқа болады', 'Closed, order for later'], find: ['Найти в меню', 'Мәзірден іздеу', 'Search the menu'], none: ['Такого блюда здесь нет.', 'Мұнда ондай тағам жоқ.', 'No such dish here.'],
  add: ['Добавить', 'Қосу', 'Add'], hot: ['Острое', 'Ащы', 'Spicy'], less: ['Меньше', 'Азайту', 'Less'], more: ['Больше', 'Көбейту', 'More'], back: ['Назад', 'Артқа', 'Back'], close: ['Закрыть', 'Жабу', 'Close'],
  order: ['Ваш заказ', 'Тапсырысыңыз', 'Your order'], total: ['За блюда', 'Тағамдар', 'Food subtotal'], done: ['Готово, в WhatsApp', 'Дайын, WhatsApp-қа', 'Done, to WhatsApp'], tip: ['В WhatsApp нажмите «Отправить», и бот продолжит заказ.', 'WhatsApp-та «Жіберу» түймесін басыңыз, бот тапсырысты жалғастырады.', 'Tap Send in WhatsApp and the bot will continue your order.'],
  expired: ['Ссылка больше не действует. Напишите боту в WhatsApp «меню», он пришлёт новую.', 'Сілтеме енді жарамсыз. WhatsApp-та ботқа «мәзір» деп жазыңыз, жаңасын жібереді.', 'This link has expired. Write “menu” to the bot in WhatsApp for a new one.'], offline: ['Нет связи. Проверьте интернет и попробуйте ещё раз.', 'Байланыс жоқ. Интернетті тексеріп, қайталап көріңіз.', 'No connection. Check your internet and try again.'],
  k_combo: ['Комбо', 'Комбо', 'Combos'], k_company: ['На компанию', 'Үлкен топқа', 'For a group'], k_main: ['Горячее', 'Ыстық тағам', 'Main dishes'], k_breakfast: ['Завтраки', 'Таңғы ас', 'Breakfast'], k_soup: ['Супы', 'Көжелер', 'Soups'], k_salad: ['Салаты', 'Салаттар', 'Salads'], k_snack: ['Закуски', 'Тіскебасар', 'Snacks'], k_side: ['Гарниры', 'Гарнирлер', 'Sides'], k_kids: ['Детям', 'Балаларға', 'For kids'], k_pastry: ['Выпечка', 'Пісірмелер', 'Pastry'], k_dessert: ['Десерты', 'Десерттер', 'Desserts'], k_bread: ['Хлеб', 'Нан', 'Bread'], k_sauce: ['Соусы', 'Тұздықтар', 'Sauces'], k_drink: ['Напитки', 'Сусындар', 'Drinks'],
};
const LOGO = { 'Taksim Fast Food': 'taksim', 'Wok Point': 'wok-point', Friday: 'friday', 'NAN Cakes&Bakes': 'nan', AFSONA: 'afsona', 'Afsona Family': 'afsona-family', Sarqyt: 'sarqyt', "Traveler's Coffee": 'travelers' };
const token = location.pathname.split('/').pop(), $ = (x) => document.getElementById(x), page = $('page');
let C = { lang: 'ru', groups: [] }, rests = [], room = null;
const L = () => ({ kz: 1, en: 2 }[C.lang] || 0), t = (k) => UI[k][L()];
const el = (n, c, ...kids) => { const e = document.createElement(n); if (c) e.className = c; e.append(...kids.filter((k) => k != null && k !== false && k !== '')); return e; };
const icon = (n, c = 'i') => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); s.setAttribute('class', c); s.setAttribute('aria-hidden', 'true'); u.setAttribute('href', '/assets/icons.svg#' + n); s.append(u); return s; };
const button = (c, fn, label, ...kids) => { const b = el('button', c, ...kids); b.type = 'button'; b.onclick = fn; if (label) b.setAttribute('aria-label', label); return b; };
const money = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') + '\u00a0₸';
const logo = (name, size) => { const i = el('img', 'logo flex-none rounded-full ' + size); i.src = `/assets/logo/${LOGO[name]}.webp`; i.alt = ''; return i; };

// ---------- фото: сервер aktobefood.kz, светлый фон снят контуром, как в веб-чате ----------
const shotUrl = (p, w) => { const i = p.lastIndexOf('/'); return `https://thb.tildacdn.pro/${p.slice(0, i)}/-/resize/${w}x/${p.slice(i + 1)}`; };
const px = (w) => Math.min(960, Math.round((w * Math.min(devicePixelRatio || 1, 2)) / 80) * 80), blank = (c) => el('div', 'ph ' + c, icon('utensils'));
function cutPic(p, w, c) {
  const [n, ar, x, y, bw, bh] = CUT[p], E = 0.012, Lf = x < E, R = x + bw > 1 - E, T = y < E, B = y + bh > 1 - E, pad = 0.88;
  const wide = `${(Lf && R ? 100 : Lf || R ? 94 : 100 * pad) / bw}cqw`, tall = `${((T && B ? 100 : T || B ? 94 : 100 * pad) * ar) / bh}cqh`;
  const im = el('img'), box = el('div', 'ph cut ' + c, im), st = im.style, m = `url(/assets/cut/${n}.webp)`;
  st.setProperty('--w', Lf && R && T && B ? `max(${wide},${tall})` : Lf && R ? wide : T && B ? tall : `min(${wide},${tall})`); st.aspectRatio = ar;
  st.left = Lf ? `calc(var(--w) * ${-x})` : R ? `calc(100cqw - var(--w) * ${x + bw})` : `calc(50cqw - var(--w) * ${x + bw / 2})`;
  st.top = T && !B ? `calc(var(--w) * ${-y / ar})` : B && !T ? `calc(100cqh - var(--w) * ${(y + bh) / ar})` : `calc(50cqh - var(--w) * ${(y + bh / 2) / ar})`;
  st.webkitMaskImage = m; st.maskImage = m; im.alt = ''; im.decoding = 'async'; im.loading = 'lazy'; im.onload = () => box.classList.add('in'); im.onerror = () => box.replaceWith(blank(c)); im.src = shotUrl(p, px(w / Math.max(bw, 0.45))); return box;
}
const pic = (p, w, c = '') => { if (!p) return blank(c); if (CUT[p]) return cutPic(p, w, c); const e = el('img', 'ph ' + c); e.alt = ''; e.decoding = 'async'; e.loading = 'lazy'; e.onerror = () => e.replaceWith(blank(c)); e.src = shotUrl(p, px(w)); return e; };

// ---------- корзина ----------
const lines = () => C.groups.flatMap((g) => g.items), qtyOf = (id) => lines().find((x) => x.id === id)?.qty || 0;
let queue = Promise.resolve();
const change = (id, step) => (queue = queue.then(async () => { // нажатия идут строго по очереди, количество считаем от ответа сервера
  try {
    const r = await fetch('/api/wa-menu', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ t: token, id, qty: Math.max(0, Math.min(50, qtyOf(id) + step)) }) });
    if (r.status === 404) return dead('expired'); if (!r.ok) throw new Error(r.status); C = await r.json(); refresh();
  } catch { alertBar(t('offline')); refresh(); }
}));
const stepper = (id, q) => el('div', 'flex items-center justify-between gap-1', button('step', () => change(id, -1), t('less'), icon('minus')), el('b', 'tabular-nums text-lg min-w-6 text-center', String(q)), button('step', () => change(id, 1), t('more'), icon('plus')));
function paint(box) { const id = box.dataset.buy, q = qtyOf(id); box.closest('.d')?.classList.toggle('on', q > 0); box.replaceChildren(q ? stepper(id, q) : button('pick', (e) => { e.currentTarget.disabled = true; change(id, 1); }, '', t('add'))); }
const refresh = () => { document.querySelectorAll('[data-buy]').forEach(paint); foot(); };
function foot() {
  const f = $('foot'), n = lines().reduce((a, x) => a + x.qty, 0), sum = C.groups.reduce((a, g) => a + g.total, 0); f.hidden = !n; if (!n) { if ($('dish').dataset.cart) $('dish').close(); return; }
  const go = el('a', 'btn-main w-full', icon('messages-square'), t('done')); go.href = `https://wa.me/${C.phone}?text=${encodeURIComponent(C.done)}`; go.id = 'done';
  const open = button('flex items-center justify-between gap-3 w-full min-h-11 font-semibold', cartView, '', el('span', 'flex items-center gap-2', icon('shopping-bag'), `${t('order')}: ${n}`), el('b', 'tabular-nums text-lg', money(sum))); open.id = 'openCart';
  f.replaceChildren(el('div', 'grid grid-cols-[minmax(0,1fr)] gap-2 w-full max-w-[560px] mx-auto', open, C.phone ? go : '', el('p', 'text-[13px] text-mut text-center', t('tip')))); if ($('dish').dataset.cart) cartView();
}
function alertBar(x) { const a = el('p', 'fixed inset-x-4 top-20 z-20 rounded-xl bg-deep text-white p-4 text-center', x); a.setAttribute('role', 'alert'); document.body.append(a); setTimeout(() => a.remove(), 3500); }

// ---------- окна ----------
const sheet = (label, ...kids) => { const d = $('dish'); d.setAttribute('aria-label', label); d.replaceChildren(...kids); if (!d.open) d.showModal(); };
const closer = (c = '') => button('step ' + c, () => $('dish').close(), t('close'), icon('x'));
$('dish').onclose = () => { delete $('dish').dataset.cart; }; $('dish').onclick = (e) => { if (e.target === $('dish')) $('dish').close(); };
function cartView() {
  $('dish').dataset.cart = '1';
  sheet(t('order'), el('div', 'p-5 grid gap-4 overflow-y-auto', el('div', 'flex items-center justify-between gap-3', el('h2', 'text-2xl font-bold', t('order')), closer()),
    ...C.groups.map((g) => el('section', 'grid gap-3', el('div', 'flex items-center gap-3 font-bold', logo(g.restaurant, 'w-10 h-10'), g.restaurant), ...g.items.map((x) => el('div', 'grid grid-cols-[minmax(0,1fr)_132px] items-center gap-3', el('div', '', el('div', 'leading-snug', x.name), el('div', 'text-mut tabular-nums', money(x.sum))), stepper(x.id, x.qty))))),
    el('div', 'flex justify-between font-bold text-xl border-t border-line pt-4', t('total'), el('span', 'tabular-nums', money(C.groups.reduce((a, g) => a + g.total, 0))))));
}
const buy = (id) => { const b = el('div', ''); b.dataset.buy = id; return b; };
function detail(x) {
  delete $('dish').dataset.cart; const b = buy(x.id);
  sheet(x.name, el('div', 'd-full', el('div', 'relative', pic(x.photo, 460, 'w-full aspect-square max-h-[44dvh]'), closer('absolute! right-3 top-3 z-1 bg-card!')), el('div', 'p-5 grid gap-2', el('h2', 'text-2xl font-bold leading-tight', x.name), el('p', 'text-mut', [x.restaurant, x.portion].filter(Boolean).join(', ')), x.spicy && el('p', 'flex items-center gap-1.5 font-semibold text-bad', icon('flame'), t('hot')), x.about && el('p', '', x.about), el('div', 'buy', el('b', 'text-2xl tabular-nums whitespace-nowrap', money(x.price)), b)))); paint(b);
}
function dish(x) {
  const b = buy(x.id), d = el('article', 'd', el('div', 'shot', pic(x.photo, 214)), x.spicy && el('span', 'hot', icon('flame', 'i w-4! h-4!'), t('hot')), el('div', 'flex flex-col flex-1 gap-0.5 p-3', el('b', 'text-[17px] tabular-nums', money(x.price)), el('h4', 'leading-snug text-[15px]', x.name), el('div', 'text-[14px] text-mut pb-3', x.portion), el('div', 'mt-auto', b)));
  d.tabIndex = 0; d.setAttribute('aria-label', x.name); d.dataset.n = fold(`${x.name} ${x.orig}`); d.dataset.q = d.dataset.n + ' ' + fold(x.about); d.onclick = (e) => { if (!b.contains(e.target)) detail(x); }; d.onkeydown = (e) => { if (e.key === 'Enter' && e.target === d) detail(x); }; paint(b); return d;
}

// ---------- рестораны и меню ----------
const KZ = { ә: 'а', ғ: 'г', қ: 'к', ң: 'н', ө: 'о', ұ: 'у', ү: 'у', і: 'и', һ: 'х', ё: 'е' }, SAME = { палау: 'плов', коже: 'суп', кауап: 'шашлык', манти: 'манты', тауык: 'кури', шай: 'чай', нан: 'лепешк', балык: 'рыб', ет: 'мяс', сут: 'молок', картошка: 'карто', картошку: 'карто', картоп: 'карто' };
const fold = (s) => s.toLowerCase().replace(/[әғқңөұүіһё]/g, (c) => KZ[c]), words = (s) => fold(s).trim().split(/\s+/).filter(Boolean).map((x) => SAME[x] || (x.length > 5 ? x.slice(0, -1) : x));
const head = (name, sub, at) => { $('h').textContent = name; $('sub').textContent = sub; $('back').hidden = !at; $('logo').replaceChildren(at ? logo(name, 'w-11 h-11') : Object.assign(el('img', 'w-11 h-11'), { src: '/assets/emblem.svg', alt: '' })); };
function home() {
  room = null; $('tools').hidden = true; page.onscroll = null; head('MK Family', t('rests'));
  page.replaceChildren(el('div', 'grid gap-3 pt-4 sm:grid-cols-2', ...rests.map((r) => button('flex items-center gap-4 rounded-3xl border border-line bg-card p-4 text-left hover:border-ink', () => { history.pushState({ r: r.name }, ''); menu(r); }, '', logo(r.name, 'w-18 h-18'), el('span', 'min-w-0 flex-1 grid gap-0.5', el('b', 'text-lg leading-tight', r.name), el('span', 'text-[15px] text-mut leading-snug', r.about[L()]), el('span', 'text-[14px] font-semibold', `${t(r.open ? 'open' : 'closed')}, ${r.hours}`)), icon('chevron-right', 'i flex-none text-mut'))))); page.scrollTop = 0;
}
async function menu(r) {
  room = r.name; head(r.name, `${t(r.open ? 'open' : 'closed')}, ${r.hours}`, true); $('tools').hidden = true; page.replaceChildren(el('div', 'grid-d pt-4', ...Array.from({ length: 6 }, () => el('div', 'rounded-3xl bg-tint h-72')))); page.scrollTop = 0;
  let m; try { const x = await fetch(`/api/menu?r=${encodeURIComponent(r.name)}&lang=${C.lang}`); if (!x.ok) throw new Error(x.status); m = await x.json(); } catch { page.replaceChildren(el('p', 'text-mut py-10 text-center', t('offline'))); return; } if (room !== r.name) return;
  const secs = m.groups.map((g) => el('section', 'pt-5', el('h2', 'font-bold text-xl mb-3', t('k_' + g.kind)), el('div', 'grid-d', ...g.items.map(dish)))), cards = secs.flatMap((s) => [...s.querySelectorAll('.d')]), none = el('p', 'text-mut py-10 text-center', t('none')); none.hidden = true; page.replaceChildren(...secs, none);
  const q = el('input', 'field w-full pl-12! rounded-xl! bg-page!'); q.type = 'search'; q.placeholder = t('find'); q.setAttribute('aria-label', t('find'));
  q.oninput = () => { const w = words(q.value); let n = 0; const by = cards.some((c) => w.every((x) => c.dataset.n.includes(x))) ? 'n' : 'q'; /* сначала по названию, по описанию только если названия не нашлись */ cards.forEach((c) => { c.hidden = !w.every((x) => c.dataset[by].includes(x)); if (!c.hidden) n++; }); secs.forEach((s) => { s.hidden = !s.querySelector('.d:not([hidden])'); }); none.hidden = n > 0; page.scrollTop = 0; };
  const chips = el('div', 'strip -mx-4! px-4!', ...m.groups.map((g, i) => button('chip flex-none', () => { if (q.value) { q.value = ''; q.oninput(); } page.scrollTo({ top: secs[i].offsetTop - page.offsetTop, behavior: 'smooth' }); }, '', t('k_' + g.kind))));
  $('tools').replaceChildren(el('div', 'relative', icon('search', 'i absolute left-4 top-3.5 text-mut'), q), chips); $('tools').hidden = false;
  let was = -1; page.onscroll = () => { let n = 0; secs.forEach((s, i) => { if (!s.hidden && s.offsetTop - page.offsetTop <= page.scrollTop + 60) n = i; }); if (n === was) return; was = n; [...chips.children].forEach((c, i) => c.classList.toggle('on', i === n)); chips.scrollTo({ left: chips.children[n].offsetLeft - chips.offsetLeft - 60 }); }; page.onscroll();
}
function dead(k) { $('dish').close(); $('foot').hidden = true; $('tools').hidden = true; page.onscroll = null; head('MK Family', ''); page.replaceChildren(el('p', 'text-lg text-center py-16 max-w-[420px] mx-auto', t(k))); }
$('back').onclick = () => history.back(); $('back').setAttribute('aria-label', UI.back[0]);
onpopstate = (e) => { $('dish').close(); const r = rests.find((x) => x.name === e.state?.r); if (r) menu(r); else home(); };
const pull = async () => { const r = await fetch('/api/wa-menu?t=' + encodeURIComponent(token)); if (r.status === 404 || r.status === 400) { dead('expired'); return false; } if (!r.ok) throw new Error(r.status); C = await r.json(); return true; };
document.addEventListener('visibilitychange', () => { if (!document.hidden && rests.length) pull().then((ok) => ok && refresh()).catch(() => {}); }); // в чате корзина могла измениться
(async () => {
  try {
    const [ok, info] = await Promise.all([pull(), fetch('/api/info').then((r) => r.json())]); if (!ok) return;
    rests = info; document.documentElement.lang = { kz: 'kk', en: 'en' }[C.lang] || 'ru'; $('back').setAttribute('aria-label', t('back')); history.replaceState(null, ''); home(); foot();
  } catch { dead('offline'); }
})();
