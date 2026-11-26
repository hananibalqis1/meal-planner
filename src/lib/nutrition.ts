import { ALIAS_GRAMS_PER_UNIT } from '../data/item-aliases';
import { nutrition } from '../data/nutrition';
import type { IngredientAmount, Recipe } from './types';

/** Energy in kcal for `grams` of a curated ingredient (never sourced from prices). */
export function ingredientKcal(name: string, grams: number): number {
  const entry = nutrition[name];
  if (!entry) {
    throw new Error(`No nutrition entry for ingredient: ${name}`);
  }
  return Math.round(grams * entry.kcalPer100g / 100);
}

/**
 * Grams to buy for `grams` of prepared ingredient. Defaults to 1:1, except
 * where a yield conversion is recorded (rice: 200 g cooked needs 80 g raw).
 */
export function purchaseGrams(name: string, grams: number): number {
  const entry = nutrition[name];
  if (!entry) {
    throw new Error(`No nutrition entry for ingredient: ${name}`);
  }
  return Math.round(grams * (entry.purchaseGramsPerGram ?? 1));
}

/** Sum of the kcal of every ingredient in a recipe serving. */
export function recipeKcal(recipe: Pick<Recipe, 'ingredients'>): number {
  return recipe.ingredients.reduce(
    (total: number, ingredient: IngredientAmount) =>
      total + ingredientKcal(ingredient.name, ingredient.grams),
    0,
  );
}

const normalise = (unit: string): string => unit.trim().toLowerCase().replace(/\s+/g, ' ');

/**
 * Edible grams for a pack unit that has no plain numeric weight (e.g. '1 biji
 * egg' = 65 g). Whole counts such as '30 biji' are resolved from the '1 biji'
 * override. Returns null for unknown names or units so callers can skip and
 * report them instead of guessing a quantity.
 */
export function gramsForUnit(name: string, unit: string): number | null {
  const key = normalise(unit);
  const aliasUnits = ALIAS_GRAMS_PER_UNIT[name] ?? {};
  const nutritionUnits = nutrition[name]?.gramsPerUnit ?? {};

  const exact = aliasUnits[key] ?? nutritionUnits[key];
  if (exact !== undefined) return exact;

  const counted = /^(\d+)\s+(biji|tin|gelas|ekor)$/.exec(key);
  if (counted) {
    const perUnit = aliasUnits[`1 ${counted[2]}`] ?? nutritionUnits[`1 ${counted[2]}`];
    if (perUnit !== undefined) return Number(counted[1]) * perUnit;
  }

  return null;
}
