import { expect, it } from 'vitest';
import { formatIngredientMeasure } from '../src/lib/measurements';

it('formats countable ingredients with the count and grams', () => {
  expect(formatIngredientMeasure('egg', 130)).toBe('2 eggs');
});

it('formats common ingredients with practical kitchen measures', () => {
  expect(formatIngredientMeasure('banana', 100)).toBe('1 medium banana');
  expect(formatIngredientMeasure('potato', 150)).toBe('1 medium potato');
  expect(formatIngredientMeasure('rice', 160)).toBe('1 cup cooked rice');
  expect(formatIngredientMeasure('cooking oil', 5)).toBe('1 tsp cooking oil');
});

it('uses a plain household fallback for ingredients without a conversion', () => {
  expect(formatIngredientMeasure('mystery ingredient', 150)).toBe('a palm-sized portion of mystery ingredient');
});

it('uses specific household labels for irregular ingredients', () => {
  expect(formatIngredientMeasure('chicken breast', 150)).toBe('1 palm-sized piece');
  expect(formatIngredientMeasure('chicken thigh', 100)).toBe('1 chicken thigh');
  expect(formatIngredientMeasure('ikan kembung', 120)).toBe('1 fish fillet');
  expect(formatIngredientMeasure('prawn', 80)).toBe('a handful of prawns');
  expect(formatIngredientMeasure('tofu', 100)).toBe('2–3 slices tofu');
});
