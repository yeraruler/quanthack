// Нормализация текста. Каждый символ переходит ровно в один символ,
// поэтому позиции в нормализованной строке совпадают с позициями в исходной.
const MAP = { ё: 'е', ә: 'а', ғ: 'г', қ: 'к', ң: 'н', ө: 'о', ұ: 'у', ү: 'у', і: 'и', һ: 'х', i: 'i' };

export function norm(s) {
  let out = '';
  for (const ch of String(s)) {
    const l = ch.toLowerCase();
    const one = l.length === ch.length ? l : ch;
    out += MAP[one] ?? one;
  }
  return out.replace(/[\u00a0\u202f\t]/g, ' ');
}

// \b в JS не видит кириллицу, поэтому границы слова задаём сами
export const W = '(?<![a-zа-я0-9])';
export const E = '(?![a-zа-я0-9])';
const compiled = {};
export function re(src, flags = 'g') { // шаблоны одни и те же в каждом сообщении, поэтому собираем их один раз
  const map = (compiled[flags || 'none'] ??= new Map()); let r = map.get(src);
  if (!r) map.set(src, r = new RegExp(src.replace(/</g, (m, i) => (src[i - 1] === '?' ? '<' : W)).replace(/~/g, E), flags));
  r.lastIndex = 0; return r;
}

export const words = (s) => norm(s).match(/[a-zа-я0-9]+/g) || [];

const ENDINGS = ['иями', 'ями', 'ами', 'ого', 'его', 'ому', 'ему', 'ыми', 'ими', 'лары', 'лери', 'ардын',
  'лар', 'лер', 'дар', 'дер', 'тар', 'тер', 'мен', 'пен', 'бен', 'нын', 'нин', 'дын', 'дин', 'тын', 'тин',
  'ов', 'ев', 'ой', 'ей', 'ом', 'ем', 'ам', 'ям', 'ах', 'ях', 'ый', 'ий', 'ая', 'яя', 'ое', 'ее', 'ые', 'ие', 'ую', 'юю', 'ых', 'их',
  'ты', 'ти', 'ды', 'ди', 'ны', 'ни', 'а', 'я', 'ы', 'и', 'у', 'ю', 'е', 'о', 'ь'];
export function stem(w) {
  if (w.length < 4 || /\d/.test(w)) return w;
  for (const e of ENDINGS) if (w.endsWith(e) && w.length - e.length >= 3) return w.slice(0, -e.length);
  return w;
}

export function lev(a, b, max = 2) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (cur[j] < best) best = cur[j];
    }
    if (best > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

// Похожи ли два слова с учётом окончаний и одной-двух опечаток
export function similar(a, b) {
  if (a === b) return true;
  const x = stem(a), y = stem(b);
  if (x === y) return true;
  const m = Math.min(x.length, y.length);
  if (m < 5 || x[0] !== y[0]) return false;
  if (m === 5 && x.length === y.length && x.slice(0, 3) !== y.slice(0, 3)) return false; // «туган» это не «Туран»
  if (m === 5 && x.length === y.length && x[4] === y[4] && x[3] !== y[3]) return false;
  return lev(x, y, m >= 8 ? 2 : 1) <= (m >= 8 ? 2 : 1);
}

export const money = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₸';
