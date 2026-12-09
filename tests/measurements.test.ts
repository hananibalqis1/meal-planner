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
  expect(formatIngredientMeasure('chicken breast', 150)).toBe('a small portion of chicken breast');
});
