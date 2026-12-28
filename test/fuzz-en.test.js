// Случайные английские диалоги: цены из базы, заказ верный, в ответах нет русского текста
import test from 'node:test';
import { fuzz } from '../scripts/fuzz-core.mjs';
test('случайные диалоги на английском', () => fuzz(Number(process.env.SEED || 7) * 10 + 4, Number(process.env.N || 600), 'en'));
