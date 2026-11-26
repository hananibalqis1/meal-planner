import { ITEM_ALIASES } from '../data/item-aliases';
import type { DistrictCatalog, PremisePrice, PriceData } from './types';

const NO_DATA_NOTE = 'No price data available for this area';

/** Exact key first, then a case-insensitive match so UI spellings still resolve. */
function resolveKey(keys: string[], requested: string): string | undefined {
  const exact = keys.find(key => key === requested);
  if (exact !== undefined) return exact;
  const needle = requested.trim().toLowerCase();
  return keys.find(key => key.trim().toLowerCase() === needle);
}

function availableFor(premises: PremisePrice[]): Set<string> {
  const codes = new Set(premises.flatMap(premise => premise.items.map(item => item.itemCode)));
  const ingredients = new Set<string>();
  for (const [name, aliases] of Object.entries(ITEM_ALIASES)) {
    if (aliases.some(code => codes.has(code))) ingredients.add(name);
  }
  return ingredients;
}

/**
 * District fallback ladder: exact district -> district in the same state with
 * the most priced premises (ties broken alphabetically) -> empty catalogue.
 * Ingredients are canonical alias names whose item codes are actually stocked
 * by the selected premises.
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

  let sourceState = stateKey ?? state;
  let sourceDistrict = districtKey ?? district;
  let premises = districtKey === undefined ? [] : districts[districtKey] ?? [];
  let note: string;

  if (premises.length > 0) {
    note = `Prices from ${sourceState} — ${sourceDistrict}.`;
  } else {
    const best = Object.entries(districts)
      .map(([name, list]) => ({ name, count: (list ?? []).length }))
      .filter(entry => entry.count > 0)
      .sort((a, b) =>
        b.count - a.count || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0),
      )[0];

    if (best) {
      sourceDistrict = best.name;
      premises = districts[best.name];
      note = `No price data for ${district}; using ${best.name} (${sourceState}) instead.`;
    } else {
      premises = [];
      note = NO_DATA_NOTE;
    }
  }

  return {
    state,
    district,
    sourceState,
    sourceDistrict,
    premises,
    availableIngredients: availableFor(premises),
    note,
  };
}
