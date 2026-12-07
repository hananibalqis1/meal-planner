import { expect, it } from 'vitest';
import { RECIPES } from '../src/data/recipes';
import { balancedBudget } from '../src/lib/profile';
import { generateBalancedWeek } from '../src/lib/plan';
import { recipeKcal } from '../src/lib/nutrition';

const profile = { sex: 'male', age: 30, weightKg: 80, heightCm: 175, activity: 'moderate', cheatDay: 'sunday' } as const;
it('redistributes maintenance calories using actual portions for seven days', () => {
  const b = balancedBudget(profile);
  const week = generateBalancedWeek(profile, b, RECIPES, 0);
  expect(b.weeklyBudget).toBe(7 * b.tdee);
  expect(b.cheatLimit).toBe(Math.round(1.5 * b.tdee));
  let total = 0;
  for (const day of week.days) {
    if (day.isCheat) {
      expect(day.meals).toEqual([]);
      expect(day.totalKcal).toBe(0);
      continue;
    }
    expect(day.meals).toHaveLength(4);
    for (const meal of day.meals) expect(meal.kcal).toBe(recipeKcal(meal));
    expect(day.totalKcal).toBe(day.meals.reduce((n, m) => n + m.kcal, 0));
    total += day.totalKcal;
  }
  expect(week.weeklyActualKcal).toBe(total + b.cheatLimit);
  expect(Math.abs(week.weeklyActualKcal - b.weeklyBudget)).toBeLessThan(b.weeklyBudget * 0.01);
  const cheat = week.days.find(d => d.isCheat)!;
  expect(cheat.totalKcal).toBe(0);
  const regular = week.days.filter(d => !d.isCheat).map(d => d.totalKcal);
  expect(Math.max(...regular) - Math.min(...regular)).toBeGreaterThan(b.plannedDayTarget * 0.05);
  expect(generateBalancedWeek(profile, b, RECIPES, 1).days).not.toEqual(week.days);
});

it('never substitutes an untagged supper when no light recipe is available', () => {
  const recipes = RECIPES.map(r => ({ ...r, tags: [] }));
  const week = generateBalancedWeek(profile, balancedBudget(profile), recipes, 1);
  expect(week.days.flatMap(d => d.meals).some(m => m.slot === 'supper')).toBe(false);
  expect(week.warnings.join(' ')).toMatch(/supper/i);
});

it('reports an impossible target instead of inflating missing meal kcal', () => {
  const budget = balancedBudget(profile);
  const week = generateBalancedWeek(profile, budget, [], 0);
  expect(week.weeklyActualKcal).toBe(0);
  expect(week.targetMiss).toContain(`0 of ${budget.weeklyBudget}`);
  expect(week.days.every(day => day.meals.length === 0)).toBe(true);
});

it('finds asymmetric variation when the average is just above the calorie floor', () => {
  const health = { ...profile, sex: 'female', age: 45, weightKg: 52, heightCm: 155, activity: 'sedentary' } as const;
  const b = balancedBudget(health);
  const days = generateBalancedWeek(health, b, RECIPES, 0).days.filter(d => !d.isCheat);
  const totals = days.map(d => d.totalKcal);
  expect(Math.min(...totals)).toBeGreaterThanOrEqual(b.floor);
  expect(Math.max(...totals) - Math.min(...totals)).toBeGreaterThan(b.plannedDayTarget * 0.05);
});

it('replays a seed and hits both portions of the weekly budget for a smaller profile', () => {
  const health = { ...profile, sex: 'female', age: 48, activity: 'light', weightKg: 63, heightCm: 161 } as const;
  const b = balancedBudget(health);
  const week = generateBalancedWeek(health, b, RECIPES, 3);
  expect(generateBalancedWeek(health, b, RECIPES, 3)).toEqual(week);
  const regular = week.days.filter(d => !d.isCheat).reduce((n, d) => n + d.totalKcal, 0);
  expect(Math.abs(regular - (b.weeklyBudget - b.cheatLimit))).toBeLessThan((b.weeklyBudget - b.cheatLimit) * 0.01);
  expect(week.targetMiss).toBeNull();
});
