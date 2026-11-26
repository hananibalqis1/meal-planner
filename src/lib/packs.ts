import { ITEM_ALIASES } from '../data/item-aliases';
import { gramsForUnit } from './nutrition';
import type { PremisePrice } from './types';

const WEIGHT = /^\s*(?:\+-\s*|±\s*)?(\d+(?:\.\d+)?)\s*(kg|g)\s*$/i;

/**
 * Edible grams in one pack. Plain weights are parsed directly (including the
 * snapshot's '+- 500g' spelling); piece/volume units need a curated override.
 * Returns null for anything else so callers can skip and report it, never
 * guess. Shared by the basket and the catalog so an ingredient that cannot be
 * bought never makes a recipe eligible.
 */
export function packGrams(name: string, unit: string): number | null {
  const weight = WEIGHT.exec(unit);
  if (weight) {
    const grams = Number(weight[1]) * (weight[2].toLowerCase() === 'kg' ? 1000 : 1);
    return grams > 0 ? grams : null;
  }
  return gramsForUnit(name, unit);
}

/**
 * Canonical ingredients stocked by these premises in at least one pack whose
 * grams can be converted. Alias codes with only unparseable units are skipped.
 */
export function priceableIngredients(premises: PremisePrice[]): Set<string> {
  const namesByCode = new Map<number, string[]>();
  for (const [name, codes] of Object.entries(ITEM_ALIASES)) {
    for (const code of codes) {
      const names = namesByCode.get(code) ?? [];
      names.push(name);
      namesByCode.set(code, names);
    }
  }

  const gramsCache = new Map<string, number | null>();
  const available = new Set<string>();
  for (const premise of premises) {
    for (const record of premise.items) {
      for (const name of namesByCode.get(record.itemCode) ?? []) {
        const cacheKey = `${name}\u0000${record.unit}`;
        let grams = gramsCache.get(cacheKey);
        if (grams === undefined) {
          grams = packGrams(name, record.unit);
          gramsCache.set(cacheKey, grams);
        }
        if (grams !== null) available.add(name);
      }
    }
  }
  return available;
}
