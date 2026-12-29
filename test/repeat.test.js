import test from 'node:test';
import assert from 'node:assert/strict';
import { newSession, handle } from '../src/dialog.js';
const run = (...d) => { const s = newSession('r' + Math.random(), 'whatsapp'); for (const t of d) handle(s, t, { now: 19 * 60 }); return s.cart.map((x) => x.qty); };
test('повтор блюда уточняет заказ, а не прибавляет порции', () => {
  assert.deepEqual(run('Хочу плов', 'Привет хочу плов нас двое на 12 000 т'), [2]);
  assert.deepEqual(run('Хочу плов', 'хочу плов'), [1]);
  assert.deepEqual(run('Хочу плов, нас двое', 'хочу плов'), [2]);
  assert.deepEqual(run('Хочу плов', 'добавь ещё плов'), [2]);
  assert.deepEqual(run('Хочу плов', '3 плова'), [3]);
});
