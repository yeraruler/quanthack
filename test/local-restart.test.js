import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, cpSync, readFileSync, rmSync, mkdirSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { signin } from './signin.js';

// Свой процесс и пустой временный каталог. Ни .env, ни var проекта не копируются.
async function fixture(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'mk-order-'));
  let child, base;
  async function stop() {
    if (child?.exitCode === null && !child.signalCode) {
      const exit = once(child, 'exit');
      child.kill('SIGKILL');
      await exit;
    }
  }
  t.after(async () => { await stop(); rmSync(cwd, { recursive: true, force: true }); });
  for (const f of ['src', 'panel', 'public', 'data', 'package.json', 'vercel.json']) {
    cpSync(new URL('../' + f, import.meta.url), join(cwd, f), { recursive: true });
  }
  async function start() {
    child = spawn(process.execPath, ['--input-type=module', '-e', `
      globalThis.fetch = () => { throw Error('offline'); };
      const {setNow} = await import('./src/hours.js');
      setNow(Date.UTC(2027,0,6,9));
      const {server} = await import('./src/server.js');
      server.listen(0,'127.0.0.1',()=>process.send(server.address().port));
    `], { cwd, env: { NODE_ENV: 'test', ADMIN_KEY: 'k'.repeat(12) }, stdio: ['ignore', 'ignore', 'inherit', 'ipc'] });
    const [port] = await Promise.race([once(child, 'message'), once(child, 'exit').then(() => { throw Error('startup'); })]);
    base = 'http://127.0.0.1:' + port;
  }
  await start();
  const post = (path, body, headers) => fetch(base + path, { method: 'POST', headers, body: JSON.stringify(body) });
  return {
    file: join(cwd, 'var', 'store.json'),
    restart: async () => { await stop(); await start(); },
    chat: (id, text, requestId = randomUUID()) => post('/api/chat', { id, text, requestId }),
    orders: async () => (await (await fetch(base + '/api/admin/data', { headers: await signin(base) })).json()).orders,
    cancel: async no => post('/api/admin/status', { no, status: 'cancelled' }, await signin(base))
  };
}

const scripts = [
  ['ru', '2 плова из AFSONA', 'да, доставка по городу ул. Тестовая 5 к 19:00 картой', 'нет', 'да'],
  ['kz', 'екі палау керек', 'иә, қала ішіне жеткізу, Тест көшесі 5, кешкі 7, картамен', 'жоқ', 'иә'],
  ['en', 'I want two pilafs', 'yes, city delivery, 5 Test Street at 7 pm by card', 'no', 'yes']
];
test('Локальный файл: остановка сразу после ответа, повтор и отмена', async t => {
  const app = await fixture(t);
  let count = 0;
  for (const [lang, start, address, no, yes] of scripts) {
    const id = randomUUID(), key = randomUUID();
    for (const text of [start, address]) await app.chat(id, text);
    assert.equal((await (await app.chat(id, no)).json()).cart.step, 'confirm');
    const result = await (await app.chat(id, yes, key)).json();
    assert.equal(result.order, 101 + count++);
    await app.restart();
    assert.equal((await app.orders()).length, count, 'заявка потеряна после HTTP 200');
    const disk = readFileSync(app.file, 'utf8');
    for (const raw of [id, key, 'webReplies']) assert.ok(!disk.includes(raw));
    assert.ok(!(await (await app.chat(randomUUID(), yes, key)).json()).order);
    for (let i = 0; i < 2; i++) {
      const retry = await (await app.chat(id, yes, key)).json();
      assert.equal(retry.order, result.order);
      assert.equal(retry.lang, lang);
      assert.equal(retry.cart.no, result.order);
      assert.doesNotMatch(retry.text, /Тестовая|Test Street|Тест көшесі/);
    }
    assert.equal((await app.orders()).length, count);
    assert.ok((await app.cancel(result.order)).ok);
    await app.restart();
    const cancelled = await (await app.chat(id, yes, key)).json();
    assert.ok(!cancelled.order);
    assert.match(cancelled.text, /отменён|тоқтатылды|cancelled/);
    assert.equal((await app.orders())[0].status, 'cancelled');
  }
});

test('Ошибка записи не создаёт фантомный заказ, повтор возможен после восстановления', async t => {
  const app = await fixture(t);
  const id = randomUUID(), key = randomUUID(), [, start, address, no, yes] = scripts[0];
  for (const text of [start, address, no]) await app.chat(id, text);
  const obstacle = app.file + '.tmp';
  mkdirSync(obstacle, { recursive: true });
  assert.equal((await app.chat(id, yes, key)).status, 500);
  assert.equal((await app.orders()).length, 0);
  rmSync(obstacle, { recursive: true });
  assert.equal((await (await app.chat(id, yes, key)).json()).order, 101);
  assert.equal((await app.orders()).length, 1);
});
