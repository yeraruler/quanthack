// Время считаем в минутах по Актобе (UTC+5) от начала эпохи: так сутки не «ломаются» после полуночи.
import { R, DELIVERY } from './menu.js';

export const LEAD = DELIVERY.min_minutes;
const DAY = 1440;
let fixed = null;
export const setNow = (ms) => { fixed = ms; };
export const nowMin = () => Math.floor((fixed ?? Date.now()) / 60000) + 300;
export const dayOf = (t) => Math.floor(t / DAY);
export const minOf = (t) => ((t % DAY) + DAY) % DAY;
const HM = new Map();
const hm = (s) => { let v = HM.get(s); if (v == null) { const [h, m] = s.split(':').map(Number); HM.set(s, v = h * 60 + m); } return v; };
export const clock = (t) => { const m = minOf(t); return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };

export function dateOf(t) {
  const d = new Date((t - 300) * 60000 + 300 * 60000);
  return `${String(d.getUTCDate()).padStart(2, '0')}.${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}
export function when(t, now, lang = 'ru') {
  // 00:30 это «ночь того же дня» для гостя, поэтому день называем явно
  const d = dayOf(t) - dayOf(now);
  if (lang === 'en') return `${d === 1 && minOf(t) < 300 && minOf(now) >= 1080 ? 'tonight' : ['today', 'tomorrow'][d] ?? dateOf(t)} at ${clock(t)}`;
  if (d === 1 && minOf(t) < 300 && minOf(now) >= 1080) return lang === 'kz' ? `бүгін түнде ${clock(t)}` : `сегодня ночью к ${clock(t)}`;
  const day = lang === 'kz' ? ['бүгін', 'ертең'][d] : ['сегодня', 'завтра'][d];
  return `${day ?? dateOf(t)} ${lang === 'kz' ? clock(t) : 'к ' + clock(t)}`;
}

const branches = (rest, branch) => (branch == null || !R[rest].branches[branch] ? R[rest].branches : [R[rest].branches[branch]]);
const span = (b, d) => {
  const o = hm(b.opens); let c = hm(b.closes);
  if (c <= o) c += DAY;
  return [d * DAY + o, d * DAY + c];
};
export const isOpen = (rest, t, branch) => branches(rest, branch).some((b) => [-1, 0].some((k) => {
  const [o, c] = span(b, dayOf(t) + k); return t >= o && t < c;
}));
export const hoursText = (rest) => R[rest].branches.map((b) => `${b.opens}–${b.closes}`).join(' / ');

// Окна, когда заказ можно отдать: кухне нужен час после открытия, доставка только 10:00–24:00
function windows(rest, type, day, branch) {
  return branches(rest, branch).map((b) => {
    let [o, c] = span(b, day);
    o += LEAD;
    if (type === 'delivery') {
      o = Math.max(o, day * DAY + hm(DELIVERY.opens));
      c = Math.min(c, day * DAY + hm(DELIVERY.closes));
    }
    return [o, c];
  }).filter(([o, c]) => o <= c);
}
export function fits(rest, type, t, now, branch) {
  return t >= now + LEAD && [-1, 0].some((k) => windows(rest, type, dayOf(t) + k, branch).some(([o, c]) => t >= o && t <= c));
}
// Ближайшее реальное время не раньше from (округляем вверх до 5 минут)
export function nearest(rests, type, now, from = now, branch) {
  const list = [].concat(rests);
  let t = Math.ceil(Math.max(now + LEAD, from) / 5) * 5;
  for (let guard = 0; guard < 60; guard++) {
    const bad = list.find((r) => !fits(r, type, t, now, branch));
    if (!bad) return t;
    const next = [];
    for (let k = -1; k <= 2; k++) for (const [o] of windows(bad, type, dayOf(t) + k, branch)) if (o > t) next.push(o);
    t = Math.min(...next);
  }
  return t;
}
// Можно ли получить заказ в текущую рабочую смену
export function availableSoon(rest, type, now) {
  const kinds = type ? [type] : ['delivery', 'pickup'];
  return kinds.some((k) => nearest(rest, k, now) <= now + LEAD + 5);
}

// Разбор «7 вечера», «к 7», «завтра в 13:00», «через 10 минут»
export function resolveTime(p, now) {
  if (!p) return null;
  if (p.asap) return { asap: true };
  if (p.in != null) return { t: now + p.in };
  let day = dayOf(now) + (p.day || 0);
  if (p.h == null) return { dayOnly: p.day || 0 };
  let h = p.h; const m = p.m || 0;
  if (p.part === 'pm' && h < 12) h += 12;
  if (p.part === 'night' && h >= 8 && h < 12) h += 12;
  if ((p.part === 'night' || p.part === 'am') && h === 12) h = 0;
  if (p.part === 'night' && h === 0 && p.h === 12) h = 24;
  let t = day * DAY + h * 60 + m;
  if (!p.part && p.h >= 1 && p.h <= 11 && !p.exact) {
    const pm = t + 720;
    if (p.day ? p.h < 8 : (t < now + LEAD || (p.h < 7 && pm > now))) t = pm;
  } else if (!p.day && h < 6 && t < now) t += DAY;
  return { t, past: t < now };
}
