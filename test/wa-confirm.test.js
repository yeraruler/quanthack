import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac, randomUUID } from 'node:crypto';
import { setNow } from '../src/hours.js';

const number = '100000000012', secret = 'local-fixture';
Object.assign(process.env, { NODE_ENV: 'test', DATA_FILE: 'off', WA_PHONE_ID: number, WA_APP_SECRET: secret,
  WA_TOKEN: 'fixture', GEMINI_API_KEY: '', LLM_API_KEY: '', KV_REST_API_URL: '', UPSTASH_REDIS_REST_URL: '' });
setNow(Date.UTC(2027, 0, 6, 9));
const { server } = await import('../src/server.js');
const { db } = await import('../src/db.js');
const http = globalThis.fetch, sent = [], replies = [];
const ok = () => Response.json({ messages: [{ id: randomUUID() }] });
const fail = () => Response.json({ error: { code: 2 } }, { status: 500 });
globalThis.fetch = async (url, options) => {
  assert.equal(new URL(url).hostname, 'graph.facebook.com');
  sent.push(JSON.parse(options.body));
  return (replies.shift() || ok)();
};
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
test.after(() => { globalThis.fetch = http; server.close(); setNow(null); });

let seq = 0;
async function guest() {
  const from = '120255501' + String(++seq).padStart(2, '0');
  const session = () => db.session('wa:' + number + ':' + from);
  const orders = async () => {
    const s = await session();
    return (await db.data()).orders.filter(o => o.user === s.mask);
  };
  const say = async (value, id = randomUUID()) => {
    const data = typeof value === 'string' ? { type: 'text', text: { body: value } }
      : { type: 'interactive', interactive: { type: 'button_reply', button_reply: value } };
    const body = JSON.stringify({ metadata: { phone_number_id: number }, messages: [{ id, from, ...data }] });
    const signature = createHmac('sha256', secret).update(body).digest('hex');
    const res = await http('http://127.0.0.1:' + server.address().port + '/webhook', {
      method: 'POST', body, headers: { 'x-hub-signature-256': 'sha256=' + signature }
    });
    assert.equal(res.status, 200);
    await res.json();
  };
  await say('Хочу плов, самовывоз, к 19:00, картой');
  assert.equal((await session()).pending.k, 'upsell');
  return { say, session, orders };
}

test('после сбоя повторяем резюме, затем принимаем отдельное согласие ровно один раз', async () => {
  const { say, orders } = await guest();
  replies.push(fail);
  await say('да', 'upsell');
  const summary = sent.at(-1), n = sent.length;
  assert.match(summary.interactive.body.text, /Проверьте заказ.*4 480/s);
  await say('да', 'upsell');
  assert.equal(sent.length, n);
  const button = summary.interactive.action.buttons[0].reply;
  await say(button);
  assert.equal((await orders()).length, 0);
  const retry = sent.at(-1).interactive;
  assert.equal(retry.body.text, summary.interactive.body.text.slice(summary.interactive.body.text.indexOf('*Проверьте заказ:')));
  assert.deepEqual(retry.action, summary.interactive.action);
  await Promise.all([say(button, 'final'), say(button, 'final')]);
  assert.deepEqual((await orders()).map(o => o.total), [4480]);
});

test('ошибка второй части, ответ с ошибкой при HTTP 200 и обрыв не разрешают заказ', async () => {
  const { say, session, orders } = await guest();
  (await session()).notes.push('т'.repeat(1200));
  replies.push(ok, fail, () => Response.json({ error: { code: 2 } }), () => { throw new Error('offline'); });
  await say('да');
  assert.equal(sent.at(-2).type, 'text');
  assert.equal(sent.at(-1).type, 'interactive');
  for (let i = 0; i < 3; i++) {
    await say('да');
    assert.equal((await orders()).length, 0);
  }
  await say('да');
  assert.equal((await orders()).length, 1);
});

test('HTTP 200 без id или с отложенным статусом не разрешает оформление', async () => {
  const { say, orders } = await guest();
  replies.push(() => Response.json({}), () => Response.json({ messages: [{ id: 'later', message_status: 'held_for_quality_assessment' }] }));
  await say('нет');
  await say('да');
  await say('да');
  assert.equal((await orders()).length, 0);
  await say('да');
  assert.equal((await orders()).length, 1);
});

test('при изменении корзины нужно заново принять полное резюме', async () => {
  const { say, orders } = await guest();
  await say('нет');
  const old = sent.at(-1).interactive.action.buttons[0].reply;
  replies.push(fail);
  await say('добавь айран');
  assert.match(sent.at(-1).interactive.body.text, /Проверьте заказ.*айран/is);
  await say(old);
  assert.equal((await orders()).length, 0);
  assert.match(sent.at(-1).interactive.body.text, /Проверьте заказ.*айран/is);
  await say('отменить');
  await say('да');
  assert.equal((await orders()).length, 0);
});

test('обрезанное резюме не должно разрешить подтверждение', async () => {
  const { say, session, orders } = await guest();
  (await session()).notes.push('т'.repeat(4200));
  const n = sent.length;
  await say('нет');
  await say('да');
  assert.equal((await orders()).length, 0);
  assert.equal(sent.length, n);
});

test('запоздалый успех первого резюме не разрешает изменённый заказ', async () => {
  const { say, orders } = await guest();
  const started = Promise.withResolvers(), delayed = Promise.withResolvers();
  replies.push(() => { started.resolve(); return delayed.promise; }, fail);
  const first = say('нет');
  await started.promise;
  try { await say('к 20:00'); } finally { delayed.resolve(ok()); await first; }
  await say('да');
  assert.equal((await orders()).length, 0);
  assert.match(sent.at(-1).interactive.body.text, /20:00/);
  await say('да');
  assert.match((await orders())[0].when, /20:00/);
});
