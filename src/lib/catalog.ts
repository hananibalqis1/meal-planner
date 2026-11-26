import { RECIPES } from '../data/recipes';
import { priceableIngredients } from './packs';
import type {
  DistrictCatalog, MealSlot, PremisePrice, PriceData, Recipe,
} from './types';

const NO_DATA_NOTE = 'No price data available for this area';
const SLOTS: MealSlot[] = ['breakfast', 'lunch', 'dinner', 'supper'];

export interface SlotCoverage {
  total: number;
  perSlot: Record<MealSlot, number>;
  /** At least one fully priceable template exists for every meal slot. */
  complete: boolean;
}

/** Exact key first, then a case-insensitive match so UI spellings still resolve. */
function resolveKey(keys: string[], requested: string): string | undefined {
  const exact = keys.find(key => key === requested);
  if (exact !== undefined) return exact;
  const needle = requested.trim().toLowerCase();
  return keys.find(key => key.trim().toLowerCase() === needle);
}

/** Templates whose every ingredient has a purchasable, gram-convertible pack. */
function eligible(premises: PremisePrice[], recipes: Recipe[]): Recipe[] {
  const available = priceableIngredients(premises);
  return recipes.filter(recipe =>
    recipe.ingredients.length > 0 &&
    recipe.ingredients.every(ingredient => available.has(ingredient.name)),
  );
}

export function slotCoverage(
  premises: PremisePrice[],
  recipes: Recipe[] = RECIPES,
): SlotCoverage {
  const templates = eligible(premises, recipes);
  const perSlot = Object.fromEntries(SLOTS.map(slot =>
    [slot, templates.filter(recipe => recipe.slots.includes(slot)).length],
  )) as Record<MealSlot, number>;
  return {
    total: templates.length,
    perSlot,
    complete: SLOTS.every(slot => perSlot[slot] > 0),
  };
}

/** Coverage of the catalogue actually shown to the user. */
export function recipeSlotCoverage(
  catalog: DistrictCatalog,
  recipes: Recipe[] = RECIPES,
): SlotCoverage {
  return slotCoverage(catalog.premises ?? [], recipes);
}

/**
 * District fallback ladder (binding per the design): exact district → another
 * district in the same state → all districts of the state aggregated → an
 * explicit no-data catalogue. A district with shops but no fully priced meal
 * templates is treated the same as an empty one: provenance always says where
 * the displayed prices really came from.
 */
export function districtCatalog(
  data: PriceData,
  state: string,
  district: string,
): DistrictCatalog {
  const states = data.states ?? {};
  const stateKey = resolveKey(Object.keys(states), state);
  const districts = stateKey === undefined ? {} : states[stateKey] ?? {};
  const districtKey = resolveKey(Object.keys(districts), district);
  const sourceState = stateKey ?? state;

  const build = (sourceDistrict: string, premises: PremisePrice[], note: string): DistrictCatalog => ({
    state,
    district,
    sourceState,
    sourceDistrict,
    premises,
    availableIngredients: priceableIngredients(premises),
    note,
  });

  if (districtKey !== undefined) {
    const premises = districts[districtKey] ?? [];
    if (premises.length > 0 && slotCoverage(premises).complete) {
      return build(districtKey, premises, `Prices from ${sourceState} — ${districtKey}.`);
    }
  }

  const fallback = Object.entries(districts)
    .filter(([name, list]) =>
      name !== districtKey && (list ?? []).length > 0 && slotCoverage(list).complete,
    )
    .sort((a, b) =>
      b[1].length - a[1].length || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0),
    )[0];
  if (fallback) {
    return build(
      fallback[0], fallback[1],
      `No complete recipe coverage for ${district}; using ${fallback[0]} (${sourceState}) instead.`,
    );
  }

  const aggregate = Object.values(districts).flat();
  if (aggregate.length > 0 && slotCoverage(aggregate).complete) {
    return build(
      'all districts', aggregate,
      `No single district in ${sourceState} can price a full week; ` +
      `using all districts in ${sourceState} instead.`,
    );
  }

  return {
    state,
    district,
    sourceState,
    sourceDistrict: districtKey ?? district,
    premises: [],
    availableIngredients: new Set<string>(),
    note: NO_DATA_NOTE,
  };
}
