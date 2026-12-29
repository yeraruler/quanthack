const $ = (i) => document.getElementById(i);
$('f').onsubmit = async (e) => {
  e.preventDefault(); $('go').disabled = true; $('m').hidden = true; let r = null;
  try { r = await fetch('/api/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ login: $('l').value.trim(), password: $('p').value.trim() }) }); } catch { /* нет связи */ }
  if (r?.ok) { location.replace('/panel'); return; }
  $('p').value = ''; $('go').disabled = false; $('m').hidden = false; $('p').focus();
  $('m').textContent = r?.status === 401 ? 'Неверный логин или пароль.' : r?.status === 429 ? 'Слишком много попыток. Подождите 15 минут.' : 'Нет связи, попробуйте ещё раз.';
};
