// Часть 3 из 3: node --test запускает файлы параллельно
import test from 'node:test';
import { fuzz } from '../scripts/fuzz-core.mjs';
test('случайные диалоги, часть 3', () => fuzz(Number(process.env.SEED || 7) * 10 + 3, Number(process.env.N || 600)));
