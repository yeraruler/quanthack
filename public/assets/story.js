// Сцены на главной: при прокрутке пицца собирается из восьми кусков, роллы ложатся в тарелку, чизкейк складывается слоями.
// Части вырезаны из настоящих снимков меню (scripts/scenes.py), тарелки сделаны в Blender (scripts/plate.py).
// Положение каждой части зависит только от прокрутки, двигаем transform и opacity: это делает видеокарта, страница не перестраивается.
const PARTS = { // [файл, слева, сверху, ширина, высота] в процентах от квадрата сцены
  pizza: [['p0', 49.9, 49.8, 42.3, 35.7], ['p1', 41.8, 49.8, 32.2, 42.9], ['p2', 14.2, 49.8, 36, 41.8], ['p3', 7, 41.6, 43.2, 32.5], ['p4', 7.6, 14.3, 42.5, 35.8], ['p5', 26, 7.3, 32.3, 42.8], ['p6', 49.9, 8, 35.8, 42.1], ['p7', 49.9, 25.9, 43.2, 32.3]],
  sushi: [['sB', 67.8, 19.5, 25.6, 28], ['sA', 42, 17.4, 27, 29.5], ['sD', 60.3, 27, 26.7, 29.3], ['sC', 33, 25.4, 27.6, 30.3], ['sF', 49.6, 36.3, 28, 30.7], ['sE', 19.3, 34.2, 28.1, 30.9], ['sH', 35.1, 48, 33.1, 32.3], ['sG', 6.1, 45.2, 30.7, 33.6]],
  cake: [['c0', 14.5, 47.6, 63.9, 32.9], ['c1', 13.6, 21.5, 66.5, 49.5], ['c2', 13.6, 21.5, 64.4, 33.9]],
};
const TALE = [
  { id: 'MK073', part: 'pizza', h: ['Восемь ресторанов в\u00a0одном чате', 'Сегіз мейрамхана бір\u00a0чатта', 'Eight restaurants in\u00a0one chat'], p: ['Пицца, плов, роллы, бешбармак, кофе: в меню группы 763 позиции. Не нужно искать, где что готовят, гид уже знает.', 'Пицца, палау, роллдар, бешбармақ, кофе: топ мәзірінде 763 позиция бар. Қайда не пісіретінін іздеудің қажеті жоқ, гид біледі.', 'Pizza, plov, rolls, beshbarmak, coffee: the group has 763 items on the menu. No need to look for who cooks what, the guide knows.'] },
  { id: 'MK085', part: 'sushi', h: ['Скажите, чего хочется', 'Не қалайтыныңызды айтыңыз', 'Say what you feel like'], p: ['Голосом или текстом, на русском, казахском или английском. Назовите бюджет, сколько вас и что не любите. Набор соберётся сам.', 'Дауыспен не мәтінмен, қазақша, орысша не ағылшынша. Бюджетті, неше адам екеніңізді және не ұнамайтынын айтыңыз. Жиынтық өзі құралады.', 'By voice or text, in English, Russian or Kazakh. Name your budget, how many you are and what you avoid. The set comes together by itself.'] },
  { id: 'MK244', part: 'cake', h: ['Осталось назвать адрес', 'Енді мекенжайды айту қалды', 'Now just give the address'], p: ['Гид посчитает сумму и передаст заказ оператору. По городу доставка бесплатная от 7 000 ₸, за городом от 15 000 ₸.', 'Гид соманы есептеп, тапсырысты операторға береді. Қала ішінде жеткізу 7 000 ₸-ден, қала сыртында 15 000 ₸-ден бастап тегін.', 'The guide adds up the total and hands the order to the operator. Delivery is free from 7 000 ₸ in the city and from 15 000 ₸ outside it.'] },
];
const span = (x, a, b) => Math.min(1, Math.max(0, (x - a) / (b - a)));
const soft = (x) => 1 - (1 - x) ** 3, back = (x) => 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2; // мягкая остановка и остановка с небольшим перелётом
const bounce = (x) => { if (x < 0.62) return (x / 0.62) ** 2; const y = (x - 0.81) / 0.19; return 1 - 0.07 * (1 - y * y); }; // падение и один отскок

function plateful(part, eager) { // блюдо из частей: всё в процентах, поэтому одинаково на любом экране
  const put = (n, x, y, w, h, c) => { const i = el('img', c); i.src = `/assets/scene/${n}.webp`; i.alt = ''; i.decoding = 'async'; i.draggable = false; if (!eager) i.loading = 'lazy'; i.style.cssText = `left:${x}%;top:${y}%;width:${w}%;height:${h}%`; return i; };
  const bits = PARTS[part].map((a) => put(...a, 'bit')), base = part === 'sushi' ? put('plate-dark', -13, 22, 127, 76.2, 'plate') : part === 'cake' ? put('plate-light', -11, 20, 120, 72, 'plate') : null, shade = part === 'cake' ? put('cs', 14, 52, 75, 32.7) : null;
  const box = el('div', 'food ' + part, base, shade, ...bits); box.setAttribute('aria-hidden', 'true'); return { box, bits, base, shade };
}

// Полупрозрачный фон: названия всех ресторанов группы рядами, ряды едут навстречу друг другу
function wall(rows) {
  const names = rests.map((r) => r.name), lines = Array.from({ length: rows }, (_, i) => el('p', '', ...Array.from({ length: 4 }, (_, j) => el('span', (i + j) % 2 ? 'line' : '', names[(i * 4 + (i >> 1) * 2 + j) % names.length]))));
  lines.forEach((e, i) => e.style.setProperty('--i', i));
  const two = [0, 1].map((k) => el('div', '', ...lines.filter((_, i) => i % 2 === k))), box = el('div', 'wall', ...two); box.setAttribute('aria-hidden', 'true'); // всего два слоя: слабому телефону так заметно легче
  return { box, move(p, vw) { two.forEach((e, k) => { e.style.transform = `translateX(${k ? -vw * 0.3 + p * vw * 0.3 : -vw * 0.08 - p * vw * 0.3}px)`; }); } };
}

// Возвращает { top, end, stop }: сцены, финал и отключение
function story(l, dishes) {
  const name = (d) => el('p', 'what', el('b', '', d.name), ` ${d.restaurant}, ${money(d.price)}`);
  const acts = TALE.map((a, i) => { const d = dishes.find((x) => x.id === a.id), f = plateful(a.part, i === 0), txt = el('div', 'txt', el('h3', 'text-balance', a.h[l]), el('p', 'text-pretty', a.p[l].replace(/(\d) (?=\d{3}|₸)/g, '$1\u00a0')), d && el('div', 'deal', name(d), button('want', () => send(d.name, { id: d.id }), ['Заказать', 'Тапсырыс беру', 'Order'][l], icon('arrow-right')))); const bg = wall(8); return { ...f, a, txt, bg, sc: el('div', 'act act' + i, bg.box, txt, el('div', 'dishbox', f.box)) }; });
  const wipes = [el('i', 'wipe w1'), el('i', 'wipe w2')], stage = el('div', 'stage', ...wipes, ...acts.map((x) => x.sc)), top = el('section', 'story', stage);
  const back0 = wall(3), trio = ['sushi', 'pizza', 'cake'].map((p) => plateful(p)), end = el('section', 'finish', back0.box, el('h3', 'text-balance', ['Голодны? Просто напишите', 'Қарныңыз ашты ма? Жаза салыңыз', 'Hungry? Just write'][l]), button('want', () => { log.scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' }); $('t').focus({ preventScroll: true }); }, ['Написать гиду', 'Гидке жазу', 'Write to the guide'][l], icon('arrow-up')), el('div', 'trio', ...trio.map((x) => x.box)));
  let vh = 1, vw = 1, size = 1, len = 1, tall = false, cur = null, raf = 0, last = 0, dead = false;
  const seen = new WeakMap(), put = (e, k, v) => { let m = seen.get(e); if (!m) seen.set(e, m = {}); if (m[k] === v) return; m[k] = v; if (k === 'inert') e.inert = v; else e.style[k] = v; }; // пишем в страницу только то, что изменилось
  const set = (e, tr, o) => { put(e, 'transform', tr); if (o != null) put(e, 'opacity', String(Math.round(o * 1000) / 1000)); };
  const measure = () => { vh = log.clientHeight; vw = log.clientWidth; top.style.setProperty('--vh', vh + 'px'); len = Math.max(vh * 1.05, 420); top.style.height = vh + len * 2.62 + 'px'; size = acts[0].box.offsetWidth || 1; tall = matchMedia('(max-aspect-ratio: 4/5) and (min-height: 441px)').matches; cur = null; wake(); };
  function draw(u, y) { // y: где сейчас финал, размеры читаем до записи, чтобы не считать страницу дважды
    const turn = calm.matches ? 0.25 : 1; // на устройстве просили меньше движения: крутим и бросаем слабее
    wipes.forEach((w, i) => { const q = soft(span(u, i + 0.8, i + 1.06)); set(w, `scale(${q * Math.hypot(vw, vh) / 330})`); });
    acts.forEach((x, k) => {
      const p = u - k, on = p > (k ? -0.2 : -9) && p < (k < 2 ? 1.12 : 9); put(x.sc, 'visibility', on ? 'visible' : 'hidden'); if (!on) { put(x.txt, 'inert', true); return; }
      const out = k < 2 ? span(p, 0.78, 1.06) : 0, into = k ? span(p, 0, 0.2) : span(p, -0.75, -0.3), gone = k < 2 ? span(p, 0.78, 0.92) : 0;
      set(x.txt, `translateY(${(1 - soft(into)) * 60 - gone * 60}px)`, into * (1 - gone)); put(x.txt, 'inert', into < 0.5 || gone > 0.5);
      x.bg.move(p, vw); put(x.bg.box, 'opacity', String(Math.round(into * (1 - gone) * 100) / 100));
      const go = out * out;
      if (k === 0) {
        const all = soft(span(p, -0.6, 0.55)); set(x.box, `translateX(${-go * (vw * 0.5 + size)}px) rotate(${((1 - all) * -150 + p * 24 - go * 260) * turn}deg)`);
        x.bits.forEach((b, i) => { const q = back(span(p, -0.42 + i * 0.045, 0.16 + i * 0.045)), t = ((11 + 45 * i + 22.5) * Math.PI) / 180, far = (1 - q) * size * (tall ? 0.36 : 0.5); set(b, `translate(${Math.cos(t) * far}px,${Math.sin(t) * far}px) rotate(${(1 - q) * (i % 2 ? 50 : -50) * turn}deg)`); });
      } else {
        set(x.box, `translateY(${-go * (vh + size) * 0.75}px) rotate(${go * -18 * turn}deg)`); const pl = soft(span(p, -0.14, 0.12)); set(x.base, `translateY(${(1 - pl) * vh * 0.8}px)`, 1);
        const step = k === 1 ? 0.042 : 0.13, drop = tall ? size * 0.45 : vh * 0.85; // на телефоне падают из-под текста, а не поверх него
        if (x.shade) put(x.shade, 'opacity', String(span(p, 0.2, 0.26)));
        x.bits.forEach((b, i) => { const s = 0.05 + i * step, q = span(p, s, s + 0.2), side = i % 2 ? 1 : -1; set(b, `translate(${(1 - q) * side * size * (k === 1 ? 0.16 : 0.05)}px,${(bounce(q) - 1) * drop}px) rotate(${(1 - Math.min(1, q / 0.62)) * side * (k === 1 ? 70 : 16) * turn}deg)`, tall ? span(q, 0.02, 0.3) : q > 0 ? 1 : 0); });
      }
    });
    const e = span(vh - y.top, 0, y.h); if (!e) return; back0.move(e, vw); trio.forEach((x, i) => set(x.box, `translateY(${(1 - soft(e)) * (i === 1 ? 70 : 110)}%) rotate(${i === 1 ? (1 - e) * 120 * turn : 0}deg)`));
  }
  // Плавно догоняем прокрутку. Когда догнали, цикл останавливается и не тратит батарею
  function frame(now) {
    raf = 0; if (dead || !top.isConnected) return; const y0 = log.getBoundingClientRect().top, to = -(top.getBoundingClientRect().top - y0) / len, fin = end.getBoundingClientRect(), y = { top: fin.top - y0, h: fin.height }, dt = Math.min(now - last, 50); last = now;
    cur = cur == null ? to : cur + (to - cur) * (1 - Math.exp(-dt / 70)); if (Math.abs(to - cur) < 0.0006) cur = to; draw(cur, y); if (cur !== to) raf = requestAnimationFrame(frame);
  }
  function wake() { if (!raf && !dead) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  const ro = new ResizeObserver(measure); ro.observe(log); log.addEventListener('scroll', wake, { passive: true });
  // колесо мыши прокручивает плавно, на телефоне остаётся родная прокрутка
  const lenis = !calm.matches && matchMedia('(hover: hover) and (pointer: fine)').matches ? new lib.Lenis({ wrapper: log, content: log.firstElementChild, lerp: 0.12, autoRaf: true }) : null;
  return { top, end, stop() { dead = true; ro.disconnect(); log.removeEventListener('scroll', wake); lenis?.destroy(); if (raf) cancelAnimationFrame(raf); } };
}
