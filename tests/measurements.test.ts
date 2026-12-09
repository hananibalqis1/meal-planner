import { expect, it } from 'vitest';
import { formatIngredientMeasure } from '../src/lib/measurements';

it('formats countable ingredients with the count and grams', () => {
  expect(formatIngredientMeasure('egg', 130)).toBe('2 eggs (130 g)');
});

it('formats common ingredients with practical kitchen measures', () => {
  expect(formatIngredientMeasure('rice', 160)).toBe('1 cup cooked (160 g)');
  expect(formatIngredientMeasure('cooking oil', 5)).toBe('1 tsp (5 g)');
  expect(formatIngredientMeasure('onion', 50)).toBe('⅓ cup (50 g)');
  expect(formatIngredientMeasure('low-fat yogurt', 130)).toBe('½ cup (130 g)');
});

it('keeps grams when no reliable household measure is available', () => {
  expect(formatIngredientMeasure('chicken breast', 150)).toBe('150 g');
});
