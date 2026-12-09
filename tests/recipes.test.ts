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

describe('approved meal catalogue', () => {
  it('contains the agreed breakfast, lunch, dinner and supper counts', () => {
    expect(RECIPES.filter(recipe => recipe.slots.includes('breakfast'))).toHaveLength(10);
    expect(RECIPES.filter(recipe => recipe.slots.includes('lunch'))).toHaveLength(9);
    expect(RECIPES.filter(recipe => recipe.slots.includes('dinner'))).toHaveLength(16);
    expect(RECIPES.filter(recipe => recipe.slots.includes('supper'))).toHaveLength(15);
  });

  it('includes the approved named meals and avoids the removed noodle meals', () => {
    const names = new Set(RECIPES.map(recipe => recipe.name));
    for (const name of [
      'Banana Kurma Milkshake',
      'Banana Oat with Peanut Butter',
      'Boiled or Half-Boiled Eggs',
      'Quarter-Quarter-Half Chicken Plate',
      'Grilled Chicken Salad',
      'Healthy Chicken Soup with Mixed Vegetables',
      'Potato Bowl',
      'Steamed Egg with Chicken',
      'Chicken with Potato Gravy',
      'Egg Salad',
    ]) {
      expect(names, `missing approved meal: ${name}`).toContain(name);
    }
    expect([...names].some(name => /bihun|noodle/i.test(name) && /breakfast|lunch/i.test(name)))
      .toBe(false);
  });

  it('removes near-duplicate meal templates', () => {
    const ids = new Set(RECIPES.map(recipe => recipe.id));
    expect(ids).not.toContain('sardine-tomato-potato-breakfast');
    expect(ids).not.toContain('potato-egg-vegetable-bowl');
    expect(ids).not.toContain('lunch-chicken-rice-bowl');
  });

  it('offers at least two fruit-only supper choices', () => {
    const fruitOnly = suppers.filter(recipe =>
      recipe.ingredients.every(ingredient =>
        ['banana', 'papaya', 'watermelon', 'pineapple', 'grapes', 'guava', 'dragon fruit']
          .includes(ingredient.name),
      ),
    );
    expect(fruitOnly.length).toBeGreaterThanOrEqual(2);
  });

  it('derives every meal calorie value from its ingredient quantities', () => {
    for (const recipe of RECIPES) {
      expect(recipe.kcalPerServing, recipe.id).toBe(recipeKcal(recipe));
      expect(recipe.ingredients.every(ingredient => ingredient.grams > 0), recipe.id).toBe(true);
    }
  });

  it('does not offer rice as a breakfast ingredient', () => {
    for (const recipe of RECIPES.filter(candidate => candidate.slots.includes('breakfast'))) {
      expect(recipe.ingredients.map(ingredient => ingredient.name), recipe.id)
        .not.toContain('rice');
    }
  });
});
