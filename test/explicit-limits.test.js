import test from 'node:test';
import assert from 'node:assert/strict';
import { talk } from './helpers.js';
import { parse, mergeParsed } from '../src/nlu.js';

for (const text of [
  'Хочу два донера, бюджет на всё с доставкой 6000 тенге',
  'Два донера, 6000 тенге максимум уже с доставкой',
  'Хочу 2 донера, строго 6000 тенге на всё с доставкой',
  'Два донера, уложись в 6000 тенге за всё, в том числе доставка',
  'Two doners, 6000 tenge total with delivery',
  'Two doners, 6000 tenge all in with delivery',
  'Екі донер, жеткізу ақысын қосқанда барлығы 6000 теңгеден аспасын',
  'Екі донер, жеткізуді қоса алғанда 6000 теңгеден аспасын',
]) test('общий предел на весь заказ — ' + text, () => {
  const p = parse(text);
  assert.ok(!p.address, text);
  assert.equal(p.budget, 6000);
  assert.equal(p.allIn, true);
  const a = talk('14:00', text, 'нет', 'по городу, ул. Тестовая 5, к 19:00, картой', 'да');
  assert.equal(a.s.prefs.limit, 6000);
  assert.ok(!a.order || a.order.minimum <= 6000);
});

test('отдельный выбор доставки не расширяет смысл бюджета на еду', () => {
  for (const text of ['да, с доставкой', 'да, уже с доставкой', '6000 тенге только на еду, с доставкой']) {
    assert.ok(!parse(text).allIn);
  }
});

for (const text of ['Орехи строго противопоказаны. Хочу пахлаву', 'Орехи и кунжут противопоказаны, хочу пахлаву']) {
  test(text, () => {
    const a = talk('14:00', text);
    assert.ok(a.s.prefs.exclude?.includes('nuts'));
    assert.equal(a.total, 0);
    const b = talk('14:00', 'Хочу пахлаву, самовывоз к 19:00 картой', 'нет', text, 'да');
    assert.ok(!b.order);
  });
}

test('нулевое количество не становится одной порцией', () => {
  const text = 'Хочу 0 донеров';
  assert.equal(talk('14:00', text).total, 0);
  assert.equal(mergeParsed(parse(text), parse('хочу донер')).invalidQty, true);
  assert.equal(talk('14:00', 'хочу плов', 'добавь 0 донеров').total, talk('14:00', 'хочу плов').total);
});
