// Data-level guard for the light supper pool: every supper stays a fruit/dairy
// snack well below the main meals, with kcal derived only from the nutrition table.
import { describe, it, expect } from 'vitest';
import { RECIPES } from '../src/data/recipes';
import { recipeKcal } from '../src/lib/nutrition';

const MIN_SUPPER_COUNT = 7;
const SUPPER_MIN_KCAL = 100;
const SUPPER_MAX_KCAL = 160;
const ALLOWED_SUPPER_INGREDIENTS = [
  'banana', 'papaya', 'watermelon', 'pineapple', 'grapes', 'guava',
  'dragon fruit', 'low-fat yogurt', 'milk', 'oats',
];

const suppers = RECIPES.filter(r => r.slots.includes('supper'));
const mains = RECIPES.filter(r => !r.slots.includes('supper'));

describe('light supper template data', () => {
  it('keeps at least seven uniquely identified supper templates', () => {
    expect(suppers.length, `expected at least ${MIN_SUPPER_COUNT} suppers, found ${suppers.length}`)
      .toBeGreaterThanOrEqual(MIN_SUPPER_COUNT);
    expect(new Set(suppers.map(r => r.id)).size, 'supper ids must be unique')
      .toBe(suppers.length);
  });

  it('keeps every supper between 100 and 160 kcal with kcal derived by recipeKcal', () => {
    for (const r of suppers) {
      const kcal = recipeKcal(r);
      expect(r.kcalPerServing, `${r.id}: kcalPerServing must be derived, never hand-edited`)
        .toBe(kcal);
      expect(kcal, `${r.id}: ${kcal} kcal is below the ${SUPPER_MIN_KCAL} kcal floor`)
        .toBeGreaterThanOrEqual(SUPPER_MIN_KCAL);
      expect(kcal, `${r.id}: ${kcal} kcal exceeds the ${SUPPER_MAX_KCAL} kcal ceiling`)
        .toBeLessThanOrEqual(SUPPER_MAX_KCAL);
    }
  });

  it('permits only fruit, yogurt, milk and oats in a supper', () => {
    for (const r of suppers) {
      for (const ingredient of r.ingredients) {
        expect(
          ALLOWED_SUPPER_INGREDIENTS,
          `${r.id}: '${ingredient.name}' is not a light fruit/dairy ingredient`,
        ).toContain(ingredient.name);
      }
    }
  });

  it('keeps every supper lighter than the lowest-kcal main meal', () => {
    const lowestMain = Math.min(...mains.map(recipeKcal));
    expect(Number.isFinite(lowestMain), 'at least one non-supper template is required')
      .toBe(true);
    for (const r of suppers) {
      const kcal = recipeKcal(r);
      expect(kcal, `${r.id}: ${kcal} kcal must stay below the lightest main (${lowestMain})`)
        .toBeLessThan(lowestMain);
    }
  });
});
