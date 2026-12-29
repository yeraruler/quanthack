// Вход в панель для тестов: возвращает заголовок с cookie сессии
const real = globalThis.fetch;
export const signin = async (base, password = 'k'.repeat(12), login = 'mkfamily') => { const r = await real(base + '/api/login', { method: 'POST', body: JSON.stringify({ login, password }) }); if (!r.ok) throw new Error('вход: ' + r.status); return { cookie: r.headers.get('set-cookie').split(';')[0] }; };
