// Вход в панель. Пароль сверяет только сервер, браузер получает случайный номер сессии в cookie, недоступной скриптам.
// Сессии и счётчик попыток лежат там же, где диалоги: в Redis на хостинге, в памяти на своём компьютере.
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { db } from './db.js';

const E = process.env, HOURS = 12, TRIES = 5, WAIT = 900; // 5 попыток за 15 минут с одного адреса
export const PASSWORD = E.ADMIN_KEY || randomBytes(9).toString('hex'), LOGIN = E.ADMIN_LOGIN || 'mkfamily';
const secure = Boolean(E.VERCEL || E.RENDER), NAME = secure ? '__Host-sid' : 'sid';
const sha = (x) => createHash('sha256').update(x).digest();
const same = (a, b) => timingSafeEqual(sha(String(a)), sha(String(b))); // хэши одной длины: по времени ответа ничего не угадать
const key = (token) => 'a:' + sha(token + '|' + LOGIN + '|' + PASSWORD).toString('hex'); // сам номер не храним; после смены пароля старые сессии не действуют
const cookie = (v, age) => `${NAME}=${v}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${secure ? '; Secure' : ''}`;
const token = (req) => { const m = String(req.headers.cookie || '').match(new RegExp(`(?:^|;\\s*)${NAME}=([a-f0-9]{64})(?:;|$)`)); return m && m[1]; };

export const signedIn = async (req) => { const t = token(req); return Boolean(t && (await db.get(key(t)))); };
// Чужой сайт не может отправить запрос от имени вошедшего
export const sameSite = (req) => { const o = req.headers.origin, s = req.headers['sec-fetch-site']; if (s && s !== 'same-origin' && s !== 'none') return false; if (!o) return true; try { return new URL(o).host === req.headers.host; } catch { return false; } };

export async function signIn(addr, login, password) {
  const k = 'f:' + sha(addr + '|' + PASSWORD).toString('hex').slice(0, 32); // адрес гостя в открытом виде не храним
  if ((await db.count(k, WAIT)) > TRIES) return { code: 429 }; // считаем до проверки, чтобы попытки нельзя было послать пачкой
  const okL = same(login, LOGIN), okP = same(password, PASSWORD); if (!okL || !okP) return { code: 401 };
  const t = randomBytes(32).toString('hex'); await db.put(key(t), '1', HOURS * 3600); await db.drop(k);
  return { code: 200, cookie: cookie(t, HOURS * 3600) };
}
export async function signOut(req) { const t = token(req); if (t) await db.drop(key(t)); return cookie('', 0); }
