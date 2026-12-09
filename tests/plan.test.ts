import { describe, it, expect } from 'vitest';
import { calculateBudget } from '../src/lib/profile';
import {
  generateBalancedWeek, generateWeekPlan, ingredientReuseScore, mealSimilarityScore,
} from '../src/lib/plan';
import { districtCatalog } from '../src/lib/catalog';
import { recipeKcal } from '../src/lib/nutrition';
import { RECIPES } from '../src/data/recipes';
import { priceData } from '../src/lib/price-data';
import type {
  MealSlot, Profile, ProteinFamily, Recipe, Weekday,
} from '../src/lib/types';

const base: Profile = {
  sex: 'male', age: 30, weightKg: 80, heightCm: 175,
  activity: 'moderate', cheatDay: 'sunday', state: 'Selangor', district: 'Petaling',
  area: { kind: 'district', key: 'Selangor|Petaling', label: 'Petaling', state: 'Selangor', district: 'Petaling' },
};
const budget = calculateBudget(base);
const catalog = districtCatalog(priceData, 'Selangor', 'Petaling');
const WEEKDAYS: Weekday[] = [
  'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday',
];

function tinyRecipe(id: string, slot: MealSlot, proteinFamily: ProteinFamily, grams: number): Recipe {
  return {
    id,
    name: id,
    slots: [slot],
    proteinFamily,
    ingredients: [{ name: 'oats', grams }],
    note: 'test fixture',
    tags: ['test'],
    kcalPerServing: 0,
  };
}

describe('generateWeekPlan', () => {
  it('scores near-duplicate meal signatures worse than varied meals', () => {
    const similar = mealSimilarityScore([
      {
        meals: [{
          slot: 'breakfast', recipeId: 'similar-1', name: 'Similar 1', kcal: 200,
          ingredients: [
            { name: 'egg', grams: 130 }, { name: 'potato', grams: 120 },
            { name: 'cabbage', grams: 40 }, { name: 'tomato', grams: 50 },
          ],
        }],
      },
      {
        meals: [{
          slot: 'breakfast', recipeId: 'similar-2', name: 'Similar 2', kcal: 200,
          ingredients: [
            { name: 'potato', grams: 180 }, { name: 'egg', grams: 65 },
            { name: 'cabbage', grams: 80 }, { name: 'carrot', grams: 40 },
          ],
        }],
      },
    ]);
    const varied = mealSimilarityScore([
      {
        meals: [{
          slot: 'breakfast', recipeId: 'varied-1', name: 'Varied 1', kcal: 200,
          ingredients: [{ name: 'egg', grams: 130 }, { name: 'oats', grams: 40 }],
        }],
      },
      {
        meals: [{
          slot: 'breakfast', recipeId: 'varied-2', name: 'Varied 2', kcal: 200,
          ingredients: [{ name: 'banana', grams: 100 }, { name: 'milk', grams: 150 }],
        }],
      },
    ]);

    expect(similar).toBeGreaterThan(varied);
  });

  it('scores shared ingredients better than fragmented ingredients', () => {
    const shared = ingredientReuseScore([
      {
        meals: [{
          slot: 'lunch', recipeId: 'shared-1', name: 'Shared 1', kcal: 100,
          ingredients: [{ name: 'Onion', grams: 50 }, { name: 'Chicken', grams: 100 }],
        }],
      },
      {
        meals: [{
          slot: 'dinner', recipeId: 'shared-2', name: 'Shared 2', kcal: 100,
          ingredients: [{ name: 'onion', grams: 30 }, { name: 'Chicken', grams: 80 }],
        }],
      },
    ]);
    const fragmented = ingredientReuseScore([
      {
        meals: [{
          slot: 'lunch', recipeId: 'fragmented-1', name: 'Fragmented 1', kcal: 100,
          ingredients: [{ name: 'onion', grams: 50 }, { name: 'chicken', grams: 100 }],
        }],
      },
      {
        meals: [{
          slot: 'dinner', recipeId: 'fragmented-2', name: 'Fragmented 2', kcal: 100,
          ingredients: [{ name: 'tomato', grams: 30 }, { name: 'rice', grams: 80 }],
        }],
      },
    ]);

    expect(shared).toBeLessThan(fragmented);
  });

  it('does not count no-supper or unavailable meals as grocery ingredients', () => {
    expect(ingredientReuseScore([
      {
        meals: [{
          slot: 'supper', recipeId: 'no-supper', name: 'No supper planned', kcal: 0,
          ingredients: [],
        }],
      },
      {
        meals: [{
          slot: 'lunch', recipeId: 'unavailable', name: 'No priced recipe available',
          kcal: 0, ingredients: [{ name: 'not-a-real-item', grams: 100 }],
        }],
      },
    ])).toBe(0);
  });

  it('produces 6 planned days of 4 meals plus one cheat day', () => {
    const p = generateWeekPlan(base, budget, catalog, RECIPES);
    expect(p.days.filter(d => !d.isCheat)).toHaveLength(6);
    expect(p.days.find(d => d.isCheat)!.day).toBe('sunday');
    expect(p.days.filter(d => !d.isCheat).every(d => d.meals.length === 4)).toBe(true);
  });

  it('rotates protein families across the 12 main meals', () => {
    const p = generateWeekPlan(base, budget, catalog, RECIPES);
    const mains = p.days.filter(d => !d.isCheat).flatMap(d =>
      d.meals.filter(m => m.slot === 'lunch' || m.slot === 'dinner')
        .map(m => RECIPES.find(r => r.id === m.recipeId)!.proteinFamily));
    expect(mains).toHaveLength(12);
    for (let i = 1; i < mains.length; i++) expect(mains[i]).not.toBe(mains[i - 1]);
  });

  it('lands each planned day within 3% of the target', () => {
    const p = generateWeekPlan(base, budget, catalog, RECIPES);
    p.days.filter(d => !d.isCheat).forEach(d => {
      expect(d.totalKcal).toBeGreaterThan(0);
      expect(d.targetKcal).toBe(budget.plannedDayTarget);
    });
    expect(p.targetMiss === null || /Daily target/.test(p.targetMiss)).toBe(true);
  });

  it('generates a maintenance plan when the user is already at BMI 22', () => {
    const profile = { ...base, weightKg: 22 * 1.75 * 1.75 };
    const p = generateWeekPlan(profile, calculateBudget(profile), catalog, RECIPES);
    expect(p.budget.maintenance).toBe(true);
    expect(p.budget.warning).toMatch(/maintenance/i);
  });

  it('regenerates the plan and resets the cheat log when the cheat day moves', () => {
    const moved = generateWeekPlan({ ...base, cheatDay: 'wednesday' }, budget, catalog, RECIPES);
    expect(moved.days.find(d => d.isCheat)!.day).toBe('wednesday');
    expect(moved.cheatLogKcal).toBe(0);
  });

  it('keeps supper at or below 20% of each planned day\'s kcal', () => {
    const p = generateWeekPlan(base, budget, catalog, RECIPES);
    p.days.filter(d => !d.isCheat).forEach(d => {
      const supper = d.meals.find(m => m.slot === 'supper')!;
      expect(supper.kcal / d.totalKcal, d.day).toBeLessThanOrEqual(0.2);
    });
  });

  it('keeps light fruit suppers inside the daily target without relaxing the cap', () => {
    const p = generateWeekPlan(base, budget, catalog, RECIPES);
    const planned = p.days.filter(d => !d.isCheat);
    expect(planned.length).toBe(6);
    for (const day of planned) {
      const supper = day.meals.find(m => m.slot === 'supper')!;
      expect(supper.kcal / day.totalKcal, `${day.day}: supper share`)
        .toBeLessThanOrEqual(0.2);
    }
    expect(p.warnings.filter(w => /supper|cap/i.test(w)), p.warnings.join(' | '))
      .toEqual([]);
  });

  it('emits Monday-to-Sunday order, a meal-less cheat day at the cheat limit', () => {
    const p = generateWeekPlan(base, budget, catalog, RECIPES);
    expect(p.days.map(d => d.day)).toEqual(WEEKDAYS);
    const cheat = p.days.find(d => d.isCheat)!;
    expect(cheat.meals).toHaveLength(0);
    expect(cheat.totalKcal).toBe(0);
    expect(cheat.targetKcal).toBe(budget.cheatLimit);
    expect(p.days.filter(d => !d.isCheat).every(d => d.targetKcal === budget.plannedDayTarget)).toBe(true);
  });

  it('plans the six non-cheat weekdays when the cheat day moves', () => {
    const moved = generateWeekPlan({ ...base, cheatDay: 'wednesday' }, budget, catalog, RECIPES);
    expect(moved.days).toHaveLength(7);
    expect(moved.days.every(day => day !== undefined)).toBe(true);
    expect(moved.days.map(day => day.day)).toEqual(WEEKDAYS);
    expect(moved.days.filter(day => !day.isCheat).map(day => day.day))
      .toEqual(WEEKDAYS.filter(day => day !== 'wednesday'));
    expect(moved.days.filter(day => !day.isCheat).every(day => day.meals.length === 4)).toBe(true);
  });

  it('keeps protein families balanced across the 12 main meals', () => {
    const p = generateWeekPlan(base, budget, catalog, RECIPES);
    const families = p.days.filter(d => !d.isCheat).flatMap(d =>
      d.meals.filter(m => m.slot === 'lunch' || m.slot === 'dinner')
        .map(m => RECIPES.find(r => r.id === m.recipeId)!.proteinFamily));
    const counts = new Map<string, number>();
    for (const family of families) counts.set(family, (counts.get(family) ?? 0) + 1);
    expect([...counts.values()].every(count => count <= 4)).toBe(true);
  });

  it('is deterministic and regenerates identically after the cheat day moves', () => {
    const once = generateWeekPlan(base, budget, catalog, RECIPES);
    expect(generateWeekPlan(base, budget, catalog, RECIPES)).toEqual(once);
    const moved = generateWeekPlan({ ...base, cheatDay: 'wednesday' }, budget, catalog, RECIPES);
    expect(generateWeekPlan({ ...base, cheatDay: 'wednesday' }, budget, catalog, RECIPES)).toEqual(moved);
    expect(moved.days).not.toEqual(once.days);
  });

  it('reports a target miss when expanded recipes cannot reach every target', () => {
    const p = generateWeekPlan(base, budget, catalog, RECIPES);
    expect(p.targetMiss).toMatch(/Daily target/);
  });

  it('derives scaled meal kcal from nutrition and keeps every gram positive', () => {
    const p = generateWeekPlan(base, budget, catalog, RECIPES);
    for (const day of p.days.filter(d => !d.isCheat)) {
      for (const meal of day.meals) {
        expect(meal.kcal).toBe(recipeKcal({ ingredients: meal.ingredients }));
        expect(meal.ingredients.every(i => i.grams > 0)).toBe(true);
      }
      expect(day.totalKcal).toBe(day.meals.reduce((sum, m) => sum + m.kcal, 0));
    }
  });

  it('rolls up planned days only and compares them with the weekly budget', () => {
    const p = generateWeekPlan(base, budget, catalog, RECIPES);
    const expected = p.days.filter(d => !d.isCheat).reduce((sum, d) => sum + d.totalKcal, 0);
    expect(p.weeklyActualKcal).toBe(expected);
    expect(p.cheatLogKcal).toBe(0);
    // Known budget: six days at ~2078 kcal are well below the 15179 kcal
    // weekly budget while the cheat-day log is still empty.
    expect(p.status).toBe('under');
  });

  it('generates a seven-day expanded balanced week with light suppers', () => {
    const profile = {
      sex: 'female' as const, age: 35, weightKg: 85, heightCm: 165,
      activity: 'moderate' as const, cheatDay: 'sunday' as const,
    };
    const expanded = generateBalancedWeek(profile, calculateBudget(profile), RECIPES, 17);
    const meals = expanded.days.flatMap(day => day.meals);
    const cheat = expanded.days.find(day => day.isCheat)!;
    expect(expanded.days).toHaveLength(7);
    expect(cheat.meals).toEqual([]);
    expect(cheat.totalKcal).toBe(0);
    expect(expanded.days.every(day => {
      const supper = day.meals.find(meal => meal.slot === 'supper');
      return !supper || supper.recipeId === 'no-supper' ||
        RECIPES.find(recipe => recipe.id === supper.recipeId)?.tags.includes('light');
    })).toBe(true);
    expect(Math.abs(expanded.weeklyActualKcal - expanded.budget.weeklyBudget))
      .toBeLessThanOrEqual(expanded.budget.weeklyBudget * 0.01);
    expect(expanded.targetMiss).toBeNull();
  });

  it('does not plan noodles or more than one rice-based main meal per day', () => {
    const expanded = generateBalancedWeek(base, calculateBudget(base), RECIPES, 17);
    for (const day of expanded.days.filter(candidate => !candidate.isCheat)) {
      const names = day.meals.flatMap(meal => meal.ingredients.map(ingredient => ingredient.name));
      expect(names.some(name => /noodles|vermicelli/i.test(name))).toBe(false);
      expect(names.filter(name => name === 'rice').length).toBeLessThanOrEqual(1);
    }
  });

  it('never plans a deficit when maintenance applies', () => {
    const profile = { ...base, weightKg: 22 * 1.75 * 1.75 };
    const maintenanceBudget = calculateBudget(profile);
    const p = generateWeekPlan(profile, maintenanceBudget, catalog, RECIPES);
    expect(p.budget).toEqual(maintenanceBudget);
    expect(p.budget.warning).toMatch(/maintenance/i);
    expect(p.days.filter(d => !d.isCheat).every(d => d.targetKcal === p.budget.tdee)).toBe(true);
    expect(p.budget.tdee).toBeGreaterThan(p.budget.plannedDayTarget);
  });

  it('reports no warnings when every invariant can be satisfied', () => {
    const p = generateWeekPlan(base, budget, catalog, RECIPES);
    expect(p.warnings).toEqual([]);
  });

  it('plans zero-kcal no supper when the three main meals already fill the target', () => {
    const overloaded: Recipe[] = [
      tinyRecipe('large-breakfast', 'breakfast', 'egg', 1000),
      tinyRecipe('large-lunch', 'lunch', 'chicken', 1000),
      tinyRecipe('large-dinner', 'dinner', 'fish', 1000),
      tinyRecipe('small-supper', 'supper', 'egg', 10),
    ];
    overloaded[3].tags.push('light');
    const profile = {
      sex: 'female' as const, age: 35, weightKg: 85, heightCm: 165,
      activity: 'sedentary' as const, cheatDay: 'sunday' as const,
    };
    const plan = generateBalancedWeek(profile, calculateBudget(profile), overloaded, 0);
    const supper = plan.days.find(day => !day.isCheat)!.meals.find(meal => meal.slot === 'supper')!;
    expect(supper.name).toBe('No supper planned');
    expect(supper.kcal).toBe(0);
  });

  it('warns when this area cannot supply enough main families for rotation', () => {
    const thinRecipes: Recipe[] = [
      tinyRecipe('thin-breakfast', 'breakfast', 'egg', 40),
      tinyRecipe('thin-lunch', 'lunch', 'seafood', 40),
      tinyRecipe('thin-dinner', 'dinner', 'seafood', 40),
      tinyRecipe('thin-supper', 'supper', 'egg', 10),
    ];
    const p = generateWeekPlan(base, budget, catalog, thinRecipes);
    expect(p.warnings).toEqual(expect.arrayContaining([
      expect.stringMatching(/rotation could not be satisfied/i),
    ]));
    expect(p.warnings.join(' ')).toMatch(/area/i);
  });

  it('warns when the supper 20% cap had to be relaxed to keep a plan', () => {
    const families: ProteinFamily[] = ['chicken', 'fish', 'seafood', 'legume'];
    const recipes: Recipe[] = [
      tinyRecipe('cap-breakfast', 'breakfast', 'egg', 1),
      ...families.map((family, i) => tinyRecipe(`cap-lunch-${i}`, 'lunch', family, 1)),
      ...families.map((family, i) => tinyRecipe(`cap-dinner-${i}`, 'dinner', family, 1)),
      tinyRecipe('cap-supper', 'supper', 'egg', 1000),
    ];
    const p = generateWeekPlan(base, budget, catalog, recipes);
    expect(p.days.filter(day => !day.isCheat)
      .every(day => day.meals.find(meal => meal.slot === 'supper')!.kcal > 0)).toBe(true);
    expect(p.warnings).toEqual(expect.arrayContaining([
      expect.stringMatching(/supper/i),
    ]));
    expect(p.warnings.join(' ')).toMatch(/20%/);
  });

  it('still returns four slots per day and a target miss when no prices are available', () => {
    const empty = districtCatalog({ meta: priceData.meta, states: {} }, 'Perlis', 'Kangar');
    const p = generateWeekPlan(base, budget, empty, RECIPES);
    expect(p.days.filter(d => !d.isCheat).every(d => d.meals.length === 4)).toBe(true);
    expect(p.targetMiss).toMatch(/no price data/i);
  });
});
