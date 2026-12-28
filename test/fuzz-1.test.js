// Часть 1 из 3: node --test запускает файлы параллельно
import test from 'node:test';
import { fuzz } from '../scripts/fuzz-core.mjs';
test('случайные диалоги, часть 1', () => fuzz(Number(process.env.SEED || 7) * 10 + 1, Number(process.env.N || 600)));
