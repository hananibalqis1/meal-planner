import { expect, it } from 'vitest';
import { RECIPES } from '../src/data/recipes';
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

it('uses category-appropriate measures for partial and missing ingredients', () => {
  expect(formatIngredientMeasure('milk', 100)).toBe('½ cup milk');
  expect(formatIngredientMeasure('low-fat yogurt', 30)).toBe('2 tbsp yogurt');
  expect(formatIngredientMeasure('low-fat yogurt', 203)).toBe('¾ cup yogurt');
  expect(formatIngredientMeasure('cooking oil', 3)).toBe('½ tsp cooking oil');
  expect(formatIngredientMeasure('onion', 20)).toBe('a few slices onion');
  expect(formatIngredientMeasure('bayam', 80)).toBe('2 handfuls bayam');
  expect(formatIngredientMeasure('coconut milk', 30)).toBe('2 tbsp coconut milk');
  expect(formatIngredientMeasure('lime', 10)).toBe('1 lime');
  expect(formatIngredientMeasure('egg noodles', 70)).toBe('1 cup egg noodles');
});

it('gives every recipe ingredient a deliberate non-gram household label', () => {
  const names = new Set(RECIPES.flatMap(recipe => recipe.ingredients.map(ingredient => ingredient.name)));
  for (const name of names) {
    const label = formatIngredientMeasure(name, 100);
    expect(label, name).not.toMatch(/\d+ g/);
    expect(label, name).not.toBe(`a palm-sized portion of ${name}`);
  }
});
