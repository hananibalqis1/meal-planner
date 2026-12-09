import { recipeKcal } from './nutrition';
import type {
  Budget,
  DistrictCatalog,
  HealthProfile,
  IngredientAmount,
  MealSlot,
  PlannedDay,
  PlannedMeal,
  Profile,
  ProteinFamily,
  Recipe,
  WeekPlan,
  Weekday,
} from './types';

const WEEKDAYS: Weekday[] = [
  'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday',
];
const SLOTS: MealSlot[] = ['breakfast', 'lunch', 'dinner', 'supper'];
const BASE_FACTORS = [1, 0.9, 1.1, 0.8, 1.2, 0.7, 1.3];
const WIDE_FACTORS = [...BASE_FACTORS, 0.6, 1.4];
const MAX_VARIANTS = 5;
const TOLERANCE = 0.03;
const SUPPER_CAP = 0.2;
const STEP_LIMIT = 20000;

type Template = (Recipe | null)[]; // breakfast, lunch, dinner, supper

interface MealOption {
  factor: number;
  ingredients: IngredientAmount[];
  kcal: number;
}

interface DayResult {
  meals: PlannedMeal[];
  total: number;
  deviation: number;
  distance: number;
  capRelaxed: boolean;
}

interface WeekResult {
  results: DayResult[];
  totalDeviation: number;
  misses: number;
  capRelaxed: boolean;
  reuseScore: number;
  similarityScore: number;
}

function wrap(index: number, length: number): number {
  return ((index % length) + length) % length;
}

function eligible(recipes: Recipe[], slot: MealSlot, catalog: DistrictCatalog): Recipe[] {
  return recipes.filter(recipe =>
    recipe.slots.includes(slot) &&
    recipe.ingredients.length > 0 &&
    recipe.ingredients.every(ingredient => catalog.availableIngredients.has(ingredient.name)),
  );
}

function isNoodleRecipe(recipe: Recipe): boolean {
  return recipe.ingredients.some(ingredient => /noodles|vermicelli/i.test(ingredient.name));
}

function isRiceBased(recipe: Recipe | null): boolean {
  return recipe?.ingredients.some(ingredient => ingredient.name === 'rice') ?? false;
}

/**
 * Backtracking keeps the 12 lunches/dinners rotation-safe: no family adjacent
 * to itself and no family used more than three times, when the catalogue can
 * supply enough families. The step cap keeps a degenerate catalogue bounded;
 * an unsatisfiable rotation is reported through `warnings`.
 */
function chooseMains(
  pools: { lunch: Recipe[]; dinner: Recipe[] },
  offset: number,
  warnings: string[],
  days = 6,
  avoidRiceDouble = false,
): (Recipe | null)[] {
  const slots: MealSlot[] = Array.from(
    { length: days * 2 },
    (_, index) => index % 2 === 0 ? 'lunch' : 'dinner',
  );
  const distinctFamilies = new Set(
    [...pools.lunch, ...pools.dinner].map(recipe => recipe.proteinFamily),
  ).size;

  const counts = new Map<ProteinFamily, number>();
  const picked: (Recipe | null)[] = [];
  let last: ProteinFamily | null = null;
  let steps = 0;

  const search = (index: number): boolean => {
    if (index === slots.length) return true;
    if (steps++ > STEP_LIMIT) return false;

    const pool = pools[slots[index] as 'lunch' | 'dinner'];
    if (pool.length === 0) {
      picked.push(null);
      if (search(index + 1)) return true;
      picked.pop();
      return false;
    }

    const ordered = pool.map((_, i) => pool[wrap(offset + index * 3 + i, pool.length)]);
    const allowed = avoidRiceDouble && index % 2 === 1 && isRiceBased(picked[index - 1]!)
      ? ordered.filter(recipe => !isRiceBased(recipe))
      : ordered;
    const candidates = allowed.length ? allowed : ordered;
    const different = candidates.filter(recipe => recipe.proteinFamily !== last);
    const withinCap = different.filter(recipe => (counts.get(recipe.proteinFamily) ?? 0) < 3);
    const overCap = different.filter(recipe => (counts.get(recipe.proteinFamily) ?? 0) >= 3);
    const adjacent = candidates.filter(recipe => recipe.proteinFamily === last);

    for (const recipe of [...withinCap, ...overCap, ...adjacent]) {
      const family = recipe.proteinFamily;
      const previousCount = counts.get(family) ?? 0;
      const previousLast = last;
      counts.set(family, previousCount + 1);
      last = family;
      picked.push(recipe);

      if (search(index + 1)) return true;

      picked.pop();
      last = previousLast;
      if (previousCount === 0) counts.delete(family);
      else counts.set(family, previousCount);
    }
    return false;
  };

  if (distinctFamilies < 4) {
    warnings.push(
      `Protein rotation could not be satisfied in this area: only ${distinctFamilies} ` +
      `distinct main protein ${distinctFamilies === 1 ? 'family is' : 'families are'} priced here.`,
    );
  }

  if (!search(0)) {
    if (distinctFamilies >= 4) {
      warnings.push(
        'Protein rotation could not be satisfied in this area: the 20,000-step ' +
        'search limit was reached before a valid sequence was found.',
      );
    }
    counts.clear();
    picked.length = 0;
    last = null;
    for (let index = 0; index < slots.length; index++) {
      const pool = pools[slots[index] as 'lunch' | 'dinner'];
      if (pool.length === 0) {
        picked.push(null);
        continue;
      }
      const ordered = pool.map((_, i) => pool[wrap(offset + index * 3 + i, pool.length)]);
      const allowed = avoidRiceDouble && index % 2 === 1 && isRiceBased(picked[index - 1]!)
        ? ordered.filter(recipe => !isRiceBased(recipe))
        : ordered;
      const candidates = allowed.length ? allowed : ordered;
      // Keep the 3-use cap wherever the catalogue can actually support it.
      const recipe =
        candidates.find(candidate =>
          candidate.proteinFamily !== last && (counts.get(candidate.proteinFamily) ?? 0) < 3,
        ) ??
        candidates.find(candidate => candidate.proteinFamily !== last) ??
        candidates[0];
      picked.push(recipe);
      last = recipe.proteinFamily;
      counts.set(recipe.proteinFamily, (counts.get(recipe.proteinFamily) ?? 0) + 1);
    }
  }
  return picked;
}

/** Five deterministic template combinations, varying each slot's starting point. */
function buildVariants(
  pools: Record<MealSlot, Recipe[]>,
  mains: (Recipe | null)[],
  offset: number,
  dayCount = 6,
): Template[] {
  const days: Template[] = [];
  for (let day = 0; day < dayCount; day++) {
    days.push([
      pools.breakfast[wrap(day + offset, pools.breakfast.length)] ?? null,
      mains[day * 2] ?? null,
      mains[day * 2 + 1] ?? null,
      pools.supper[wrap(day + offset, pools.supper.length)] ?? null,
    ]);
  }
  return days;
}

function optionsFor(
  recipe: Recipe | null,
  factors: number[],
  cache: Map<Recipe, MealOption[]>,
): MealOption[] {
  if (!recipe) return [{ factor: 1, ingredients: [], kcal: 0 }];
  let options = cache.get(recipe);
  if (!options) {
    options = factors.map(factor => {
      const ingredients: IngredientAmount[] = recipe.ingredients.map(ingredient => ({
        name: ingredient.name,
        grams: Math.max(1, Math.round(ingredient.grams * factor)),
      }));
      return { factor, ingredients, kcal: recipeKcal({ ingredients }) };
    });
    cache.set(recipe, options);
  }
  return options;
}

/** Pick the closest in-tolerance gram scaling for one day, respecting the supper cap. */
function scaleDay(
  template: Template,
  target: number,
  factors: number[],
  cache: Map<Recipe, MealOption[]>,
): DayResult {
  const [breakfasts, lunches, dinners, suppers] = template.map(recipe =>
    optionsFor(recipe, factors, cache),
  );
  let best: DayResult | null = null;

  const consider = (cap: boolean): void => {
    for (const breakfast of breakfasts) {
      for (const lunch of lunches) {
        for (const dinner of dinners) {
          const mainTotal = breakfast.kcal + lunch.kcal + dinner.kcal;
            const noSupper = template[3] !== null && mainTotal >= target;
          const supperOptions = noSupper
            ? [{ factor: 0, ingredients: [], kcal: 0 }]
            : suppers;
          for (const supper of supperOptions) {
            const total = breakfast.kcal + lunch.kcal + dinner.kcal + supper.kcal;
            if (cap && supper.kcal > Math.floor(total * SUPPER_CAP)) continue;
            const deviation = Math.abs(total - target);
            const distance =
              Math.abs(breakfast.factor - 1) +
              Math.abs(lunch.factor - 1) +
              Math.abs(dinner.factor - 1) +
              Math.abs(supper.factor - 1);
            if (
              !best ||
              deviation < best.deviation - 1e-9 ||
              (Math.abs(deviation - best.deviation) <= 1e-9 && distance < best.distance)
            ) {
              best = {
                meals: [
                  { slot: 'breakfast', recipeId: template[0]?.id ?? 'unavailable',
                    name: template[0]?.name ?? 'No priced recipe available',
                    kcal: breakfast.kcal, ingredients: breakfast.ingredients },
                  { slot: 'lunch', recipeId: template[1]?.id ?? 'unavailable',
                    name: template[1]?.name ?? 'No priced recipe available',
                    kcal: lunch.kcal, ingredients: lunch.ingredients },
                  { slot: 'dinner', recipeId: template[2]?.id ?? 'unavailable',
                    name: template[2]?.name ?? 'No priced recipe available',
                    kcal: dinner.kcal, ingredients: dinner.ingredients },
                  { slot: 'supper',
                    recipeId: supper.factor === 0 ? 'no-supper' : template[3]?.id ?? 'unavailable',
                    name: supper.factor === 0 ? 'No supper planned'
                      : template[3]?.name ?? 'No priced recipe available',
                    kcal: supper.kcal, ingredients: supper.ingredients },
                ],
                total,
                deviation,
                distance,
                capRelaxed: !cap,
              };
            }
          }
        }
      }
    }
  };

  consider(true);
  if (!best) consider(false); // degenerate: no cap-respecting combination exists
  if (!best) throw new Error('No gram scaling options available for a planned day');
  return best;
}

export function generateBalancedWeek(
  profile: HealthProfile, budget: Budget, recipes: Recipe[], seed: number,
): WeekPlan {
  const pools = Object.fromEntries(SLOTS.map(slot => [slot, recipes.filter(r =>
    r.ingredients.length && !isNoodleRecipe(r) && r.slots.includes(slot) &&
      (slot !== 'supper' || r.tags.includes('light')),
  )])) as Record<MealSlot, Recipe[]>;
  const warnings = SLOTS.filter(slot => !pools[slot].length).map(slot => `No eligible ${slot} recipe.`);
  const remaining = budget.weeklyBudget - budget.cheatLimit;
  const average = remaining / 6;
  const variation = Math.min(average * 0.016, Math.max(0, (average - budget.floor - 3) / 3));
  let best: PlannedDay[] = [];
  let bestScore = Infinity;
  let bestReuseScore = Infinity;
  let bestSimilarityScore = Infinity;
  for (let variant = 0; variant < MAX_VARIANTS; variant++) {
    const offset = seed + variant;
    const mains = chooseMains(pools, offset, [], 7, true);
    const templates = buildVariants(pools, mains, offset, 7);
    let regularCount = 0;
    let residual = 0;
    const days = WEEKDAYS.map((day, i) => {
      const isCheat = day === profile.cheatDay;
      const index = (regularCount + seed) % 6;
      const asymmetric = variant % 2 === 1;
      const spread = asymmetric ? [-1, -1, -1, 5, -1, -1][index] : [-3, 1, -1, 3, -2, 2][index];
      const step = asymmetric ? Math.min(average * 0.016, Math.max(0, average - budget.floor - 1)) : variation;
      const target = isCheat ? budget.cheatLimit : average + step * spread;
      const aim = target + (isCheat ? 0 : residual / (6 - regularCount));
      const template = templates[i];
      const serving = template.reduce((n, r) => n + (r?.kcalPerServing ?? 0), 0);
      // Re-centre the bounded portion search on this particular menu, then
      // score integer-gram combinations with the same nutrition math as legacy weeks.
      const factors = [...new Set([0.9, 0.96, 1, 1.04, 1.1].map(f =>
        Math.max(0.4, Math.min(3.5, f * aim / Math.max(serving, 1)))))];
      const result = scaleDay(template, aim, factors, new Map());
      if (!isCheat) {
        residual += target - result.total;
        regularCount++;
      }
      return isCheat
        ? { day, isCheat, targetKcal: Math.round(target), totalKcal: 0, meals: [] }
        : { day, isCheat, targetKcal: Math.round(target), totalKcal: result.total,
          meals: result.meals.filter(m => m.recipeId !== 'unavailable') };
    });
    const cheat = budget.cheatLimit;
    const regular = days.filter(d => !d.isCheat).map(d => d.totalKcal);
    const sum = regular.reduce((n, v) => n + v, 0);
    const spread = Math.max(...regular) - Math.min(...regular);
    const misses = [Math.abs(cheat - budget.cheatLimit) / budget.cheatLimit,
      Math.abs(sum - remaining) / remaining, Math.abs(sum + cheat - budget.weeklyBudget) / budget.weeklyBudget];
    const score = misses.filter(e => e > 0.01).length * 100 +
      regular.filter(v => v < budget.floor).length * 10 +
      Number(spread < average * 0.05) + Math.max(...misses);
    const reuseScore = ingredientReuseScore(days);
    const similarityScore = mealSimilarityScore(days);
    if (
      score < bestScore - 1e-9 ||
      (Math.abs(score - bestScore) <= 1e-9 && (
        reuseScore < bestReuseScore ||
        (reuseScore === bestReuseScore && similarityScore < bestSimilarityScore)
      ))
    ) {
      best = days;
      bestScore = score;
      bestReuseScore = reuseScore;
      bestSimilarityScore = similarityScore;
    }
  }
  const regular = best.filter(d => !d.isCheat);
  const hasMeals = regular.some(day => day.meals.length > 0);
  const cheat = hasMeals ? budget.cheatLimit : 0;
  const weeklyActualKcal = regular.reduce((n, d) => n + d.totalKcal, 0) + cheat;
  for (const day of regular.filter(d => d.totalKcal < budget.floor)) {
    warnings.push(`${day.day}: ${day.totalKcal} kcal is below your ${budget.floor} kcal floor.`);
  }
  const totals = regular.map(d => d.totalKcal);
  if (Math.max(...totals) - Math.min(...totals) < average * 0.05) warnings.push('Limited regular-day calorie variation.');
  const delta = weeklyActualKcal - budget.weeklyBudget;
  const missed = Math.abs(delta) > budget.weeklyBudget * 0.01 ||
    Math.abs(cheat - budget.cheatLimit) > budget.cheatLimit * 0.01 ||
    Math.abs(weeklyActualKcal - cheat - remaining) > remaining * 0.01;
  return { budget, days: best, weeklyActualKcal, cheatLogKcal: 0, warnings,
    status: Math.abs(delta) <= budget.weeklyBudget * 0.01 ? 'met' : delta > 0 ? 'over' : 'under',
    targetMiss: missed ? `Closest portions: ${weeklyActualKcal} of ${budget.weeklyBudget} kcal this week; ${cheat} of ${budget.cheatLimit} kcal on cheat day.` : null };
}

/**
 * Lower scores mean a smaller, more reusable grocery list. Unique ingredients
 * dominate the score, while repeated appearances provide a small bonus.
 * Unavailable and zero-calorie placeholder meals never affect the score.
 */
export function ingredientReuseScore(
  days: Array<Pick<PlannedDay, 'meals'>>,
): number {
  const counts = new Map<string, number>();
  for (const day of days) {
    for (const meal of day.meals) {
      if (meal.recipeId === 'unavailable' || meal.recipeId === 'no-supper' || meal.kcal <= 0) continue;
      for (const ingredient of meal.ingredients) {
        const name = ingredient.name.trim().toLowerCase();
        if (name) counts.set(name, (counts.get(name) ?? 0) + 1);
      }
    }
  }
  const appearances = [...counts.values()].reduce((sum, count) => sum + count, 0);
  return counts.size * 100 - appearances;
}

/**
 * Higher overlap between two meal ingredient signatures means more repetition.
 * Pantry quantities are excluded so small seasoning changes do not create a
 * false variety signal.
 */
export function mealSimilarityScore(
  days: Array<Pick<PlannedDay, 'meals'>>,
): number {
  const signatures = days.flatMap(day => day.meals)
    .filter(meal => meal.recipeId !== 'unavailable' && meal.recipeId !== 'no-supper' && meal.kcal > 0)
    .map(meal => new Set(
      meal.ingredients
        .map(ingredient => ingredient.name.trim().toLowerCase())
        .filter(name => name !== 'cooking oil' && name !== 'salt'),
    ));
  let score = 0;
  for (let i = 0; i < signatures.length; i++) {
    for (let j = i + 1; j < signatures.length; j++) {
      const intersection = [...signatures[i]].filter(name => signatures[j].has(name)).length;
      const union = new Set([...signatures[i], ...signatures[j]]).size;
      if (union > 0 && intersection / union >= 0.6) score += intersection;
    }
  }
  return score;
}

function scoreWeek(
  templates: Template[],
  target: number,
  factors: number[],
  cache: Map<Recipe, MealOption[]>,
): WeekResult {
  const results = templates.map(template => scaleDay(template, target, factors, cache));
  return {
    results,
    totalDeviation: results.reduce((sum, result) => sum + result.deviation, 0),
    misses: results.filter(result => result.deviation >= target * TOLERANCE).length,
    capRelaxed: results.some(result => result.capRelaxed),
    reuseScore: ingredientReuseScore(results),
    similarityScore: mealSimilarityScore(results),
  };
}

function betterWeek(candidate: WeekResult, current: WeekResult | null): boolean {
  if (!current) return true;
  if (candidate.misses !== current.misses) return candidate.misses < current.misses;
  if (candidate.reuseScore !== current.reuseScore) {
    return candidate.reuseScore < current.reuseScore;
  }
  if (candidate.similarityScore !== current.similarityScore) {
    return candidate.similarityScore < current.similarityScore;
  }
  if (Math.abs(candidate.totalDeviation - current.totalDeviation) > 1e-9) {
    return candidate.totalDeviation < current.totalDeviation;
  }
  return Number(candidate.capRelaxed) < Number(current.capRelaxed);
}

/**
 * Build a deterministic Monday-to-Sunday plan. The cheat day is meal-less and
 * capped at TDEE; the other six days use four templates each, with protein
 * rotation across their 12 main meals and per-meal gram scaling to the daily
 * target. Maintenance profiles are planned at TDEE, never at a deficit.
 */
export function generateWeekPlan(
  profile: Profile,
  budget: Budget,
  catalog: DistrictCatalog,
  recipes: Recipe[],
): WeekPlan {
  const pools = Object.fromEntries(
    SLOTS.map(slot => [slot, eligible(recipes, slot, catalog)]),
  ) as Record<MealSlot, Recipe[]>;

  const warnings: string[] = [];
  const mains = chooseMains({ lunch: pools.lunch, dinner: pools.dinner }, 0, warnings);
  const variants: Template[][] = Array.from({ length: MAX_VARIANTS }, (_, offset) =>
    buildVariants(pools, mains, offset),
  );

  const dayTarget = budget.maintenance ? budget.tdee : budget.plannedDayTarget;
  const baseCache = new Map<Recipe, MealOption[]>();
  const wideCache = new Map<Recipe, MealOption[]>();

  let chosen: WeekResult | null = null;
  let usedWide = false;
  for (const [factors, cache, wide] of [
    [BASE_FACTORS, baseCache, false],
    [WIDE_FACTORS, wideCache, true],
  ] as [number[], Map<Recipe, MealOption[]>, boolean][]) {
    let bestForBounds: WeekResult | null = null;
    for (const variant of variants) {
      const candidate = scoreWeek(variant, dayTarget, factors, cache);
      if (betterWeek(candidate, bestForBounds)) bestForBounds = candidate;
    }
    if (bestForBounds?.misses === 0) {
      chosen = bestForBounds;
      usedWide = wide;
      break;
    }
  }

  if (!chosen) {
    // No combination reached tolerance: keep the closest wide-bound result.
    chosen = variants
      .map(variant => scoreWeek(variant, dayTarget, WIDE_FACTORS, wideCache))
      .reduce((best, candidate) => betterWeek(candidate, best) ? candidate : best);
    usedWide = true;
  }

  const plannedWeekdays = WEEKDAYS.filter(day => day !== profile.cheatDay);
  const plannedDays: PlannedDay[] = chosen.results.map((result, index) => ({
    day: plannedWeekdays[index],
    isCheat: false,
    targetKcal: dayTarget,
    meals: result.meals,
    totalKcal: result.total,
  }));

  const days: PlannedDay[] = WEEKDAYS.map(day =>
    day === profile.cheatDay
      ? { day, isCheat: true, targetKcal: budget.cheatLimit, meals: [], totalKcal: 0 }
      : plannedDays.find(planned => planned.day === day)!,
  );

  const weeklyActualKcal = plannedDays.reduce((sum, day) => sum + day.totalKcal, 0);
  const delta = budget.weeklyBudget > 0
    ? (weeklyActualKcal - budget.weeklyBudget) / budget.weeklyBudget
    : 0;

  let targetMiss: string | null = null;
  if (chosen.misses > 0) {
    const noPrices = catalog.availableIngredients.size === 0 ||
      /no price data/i.test(catalog.note ?? '');
    const detail = chosen.results
      .map((result, index) => `${plannedWeekdays[index]}: ${Math.round(result.total)} kcal`)
      .join('; ');
    targetMiss = `${noPrices ? 'No price data available for this area; ' : ''}` +
      `Daily target ${dayTarget} kcal not met on ${chosen.misses} day(s) ` +
      `(${usedWide ? '60-140%' : '70-130%'} gram bounds); closest: ${detail}.`;
  }

  if (chosen.capRelaxed) {
    warnings.push(
      'Supper could not be kept at or below 20% of daily kcal in this area; ' +
      'the closest plan was kept with the cap relaxed.',
    );
  }

  return {
    days,
    budget: { ...budget },
    cheatLogKcal: 0,
    weeklyActualKcal,
    status: Math.abs(delta) <= 0.01 ? 'met' : delta > 0 ? 'over' : 'under',
    targetMiss,
    warnings,
  };
}
