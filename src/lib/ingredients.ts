import { nutrition } from '../data/nutrition';
import { HOUSEHOLD_MEASURES } from './measurements';
import { gramsForUnit, purchaseGrams } from './nutrition';
import type { WeekPlan } from './types';

export interface IngredientQuantity {
  name: string;
  quantity: number;
  unit: string;
}

export interface AggregatedIngredient {
  /** Sentence-case ingredient label for display and downstream consumers. */
  name: string;
  quantity: number;
  unit: string;
  /** True when this ingredient had more than one incompatible unit. */
  unitConflict: boolean;
  /** Other units kept separate from this line because they cannot be converted. */
  incompatibleUnits: string[];
}

export interface IngredientMeal {
  /** One meal's ingredient quantities in the source unit. */
  ingredients: readonly IngredientQuantity[];
}

interface UnitDefinition {
  group: string;
  factor: number;
  baseUnit: string;
  label: string;
}

interface UnitGroup {
  definition: UnitDefinition;
  quantity: number;
  units: Set<string>;
}

const WEIGHT_UNITS: Record<string, number> = {
  g: 1,
  gram: 1,
  grams: 1,
  kg: 1000,
  kilogram: 1000,
  kilograms: 1000,
};

const VOLUME_UNITS: Record<string, number> = {
  ml: 1,
  millilitre: 1,
  millilitres: 1,
  l: 1000,
  litre: 1000,
  litres: 1000,
};

function sentenceCase(value: string): string {
  const normalized = value.trim().toLowerCase();
  return normalized ? normalized[0].toUpperCase() + normalized.slice(1) : normalized;
}

function unitDefinition(unit: string): UnitDefinition {
  const normalized = unit.trim().toLowerCase();
  if (Object.hasOwn(WEIGHT_UNITS, normalized)) {
    return { group: 'weight', factor: WEIGHT_UNITS[normalized], baseUnit: 'g', label: normalized };
  }
  if (Object.hasOwn(VOLUME_UNITS, normalized)) {
    return { group: 'volume', factor: VOLUME_UNITS[normalized], baseUnit: 'ml', label: normalized };
  }
  if (normalized === 'egg' || normalized === 'eggs') {
    return { group: 'egg', factor: 1, baseUnit: 'egg', label: 'egg' };
  }
  return { group: `unit:${normalized}`, factor: 1, baseUnit: normalized, label: normalized };
}

function rounded(value: number): number {
  return Number(value.toFixed(3));
}

function displayQuantity(group: UnitGroup): { quantity: number; unit: string } {
  const baseQuantity = group.quantity;
  if (group.definition.group === 'weight' && baseQuantity >= 1000) {
    return { quantity: rounded(baseQuantity / 1000), unit: 'kg' };
  }
  if (group.definition.group === 'volume' && baseQuantity >= 1000) {
    return { quantity: rounded(baseQuantity / 1000), unit: 'L' };
  }
  return { quantity: rounded(baseQuantity), unit: group.definition.baseUnit };
}

/**
 * Aggregates meal ingredient quantities by normalized name and compatible unit.
 *
 * Weight (g/kg) and volume (ml/L) are converted to a sensible display unit.
 * Other units are merged only when their normalized unit is identical; separate
 * lines are returned and flagged when units cannot be reconciled.
 */
export function aggregateIngredients(meals: readonly IngredientMeal[]): AggregatedIngredient[] {
  const byName = new Map<string, { name: string; groups: Map<string, UnitGroup> }>();

  for (const meal of meals) {
    for (const ingredient of meal.ingredients) {
      const name = ingredient.name.trim();
      const nameKey = name.toLowerCase();
      const definition = unitDefinition(ingredient.unit);
      const unitKey = definition.group;
      let entry = byName.get(nameKey);
      if (!entry) {
        entry = { name: sentenceCase(name), groups: new Map() };
        byName.set(nameKey, entry);
      }
      const group = entry.groups.get(unitKey);
      if (group) {
        group.quantity += ingredient.quantity * definition.factor;
        group.units.add(definition.label);
      } else {
        entry.groups.set(unitKey, {
          definition,
          quantity: ingredient.quantity * definition.factor,
          units: new Set([definition.label]),
        });
      }
    }
  }

  return [...byName.values()].flatMap(entry => {
    const groups = [...entry.groups.values()];
    const conflict = groups.length > 1;
    return groups.map(group => {
      const display = displayQuantity(group);
      const incompatibleUnits = conflict
        ? groups
          .filter(other => other !== group)
          .flatMap(other => [...other.units])
          .sort()
        : [];
      return {
        name: entry.name,
        quantity: display.quantity,
        unit: display.unit,
        unitConflict: conflict,
        incompatibleUnits,
      };
    });
  });
}

/**
 * Adapts the current normalized WeekPlan shape (grams per ingredient) to the
 * reusable quantity/unit aggregator. Its input is the current week's plan only.
 */
export function aggregateWeekIngredients(
  plan: Pick<WeekPlan, 'days'>,
): AggregatedIngredient[] {
  const meals: IngredientMeal[] = plan.days.flatMap(day => day.meals.map(meal => ({
    ingredients: meal.ingredients.map(ingredient => ({
      name: ingredient.name,
      quantity: ingredient.grams,
      unit: 'g',
    })),
  })));
  return aggregateIngredients(meals);
}

export interface WeeklyBuyItem {
  /** Sentence-case ingredient label for display. */
  name: string;
  /** Amount to buy in shopper units, or null when no conversion is known. */
  amount: string | null;
}

function trimNumber(value: number): string {
  return String(Math.round(value * 100) / 100);
}

function formatBuyAmount(key: string, purchase: number): string {
  const biji = gramsForUnit(key, '1 biji');
  if (biji) {
    const count = Math.ceil(purchase / biji);
    return `${count} ${count === 1 ? 'pc' : 'pcs'}`;
  }
  const countMeasure = HOUSEHOLD_MEASURES[key]?.find(measure => measure.kind === 'count');
  if (countMeasure) {
    const count = Math.ceil(purchase / countMeasure.grams);
    return `${count} ${count === 1 ? 'pc' : 'pcs'}`;
  }
  const tin = gramsForUnit(key, '1 tin');
  if (tin) {
    const count = Math.ceil(purchase / tin);
    return `${count} ${count === 1 ? 'tin' : 'tins'}`;
  }
  const litre = gramsForUnit(key, '1 liter');
  if (litre) {
    return purchase >= litre ? `${trimNumber(purchase / litre)} L` : `${purchase} ml`;
  }
  return purchase >= 1000 ? `${trimNumber(purchase / 1000)} kg` : `${purchase} g`;
}

/**
 * Weekly buy list: summed recipe grams per ingredient, converted to purchase
 * grams (the same yield conversion Step 3 pricing uses), then shown in
 * shopper units — pieces/tins rounded up where a curated per-piece weight
 * exists, litres for liquids with a known litre weight, otherwise kg/g.
 * Ingredients with no nutrition entry keep their name with no amount rather
 * than a guessed quantity. Sorted A-Z by ingredient name.
 */
export function weeklyBuyItems(plan: Pick<WeekPlan, 'days'>): WeeklyBuyItem[] {
  const totals = new Map<string, { name: string; grams: number }>();
  for (const day of plan.days) {
    for (const meal of day.meals) {
      for (const ingredient of meal.ingredients) {
        const key = ingredient.name.trim().toLowerCase();
        const entry = totals.get(key);
        if (entry) entry.grams += ingredient.grams;
        else totals.set(key, { name: sentenceCase(ingredient.name), grams: ingredient.grams });
      }
    }
  }
  return [...totals.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([key, entry]) => ({
      name: entry.name,
      amount: Object.hasOwn(nutrition, key) ? formatBuyAmount(key, purchaseGrams(key, entry.grams)) : null,
    }));
}
