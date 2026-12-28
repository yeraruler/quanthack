// Тема: как на устройстве, светлая или тёмная. Грузится до показа страницы, чтобы экран не мигал
(() => {
  const dark = matchMedia('(prefers-color-scheme: dark)'); let pick = 'auto';
  try { pick = localStorage.mkTheme || 'auto'; } catch { /* приватный режим */ }
  const paint = () => { const d = pick === 'dark' || (pick === 'auto' && dark.matches); document.documentElement.dataset.theme = d ? 'dark' : 'light'; const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = d ? '#1b1c1f' : '#ffffff'; };
  window.mkTheme = { get: () => pick, set: (k) => { pick = k; try { localStorage.mkTheme = k; } catch { /* приватный режим */ } paint(); } };
  dark.addEventListener('change', paint); addEventListener('storage', (e) => { if (e.key === 'mkTheme') { pick = e.newValue || 'auto'; paint(); } }); paint();
})();
// движение: как настроено на устройстве, либо как гость выбрал кнопкой на главной
window.mkCalm = (() => {
  const q = matchMedia('(prefers-reduced-motion: reduce)'); let v = null; try { v = localStorage.mkCalm ?? null; } catch { /* приватный режим */ }
  const on = () => (v === null ? q.matches : v === '1'), put = () => document.documentElement.toggleAttribute('data-calm', on()); q.addEventListener('change', put); put();
  return { on, asked: () => v !== null, set: (x, once) => { v = x ? '1' : '0'; if (!once) try { localStorage.mkCalm = v; } catch { /* приватный режим */ } put(); } };
})();
