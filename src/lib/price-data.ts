// Pure, offline inflation of the compact committed snapshot into the unchanged
// PriceData domain contract. No React, no fetch, and no new runtime dependency.
import compactJson from '../data/generated/prices.json';
import type { PriceData } from './types';

/** On-disk columnar encoding: one item catalog plus [catalog index, sen] pairs. */
export interface CompactPriceData {
  meta: PriceData['meta'];
  catalog: { code: number; item: string; unit: string }[];
  premises: {
    premiseCode: number;
    premise: string;
    address: string;
    premiseType: string;
    asOf: string;
    state: string;
    district: string;
    prices: [number, number][];
  }[];
}

/**
 * Restore the domain shape every downstream lib and host already consumes.
 * Item names/units come from the single catalog; integer sen divide back to the
 * rounded RM prices. Districts keep the pipeline ordering (item coverage first).
 */
export function decodePriceData(compact: CompactPriceData): PriceData {
  const states: PriceData['states'] = {};
  for (const premise of compact.premises) {
    const items = premise.prices.map(([index, sen]) => {
      const entry = compact.catalog[index];
      return {
        itemCode: entry.code,
        item: entry.item,
        unit: entry.unit,
        price: sen / 100,
      };
    });
    (states[premise.state] ??= {})[premise.district] ??= [];
    states[premise.state][premise.district].push({
      premiseCode: premise.premiseCode,
      premise: premise.premise,
      address: premise.address,
      premiseType: premise.premiseType,
      asOf: premise.asOf,
      items,
    });
  }
  for (const byDistrict of Object.values(states)) {
    for (const premises of Object.values(byDistrict)) {
      premises.sort(
        (a, b) => b.items.length - a.items.length || a.premiseCode - b.premiseCode,
      );
    }
  }
  return { meta: compact.meta, states };
}

/** Decoded once at module load; the compact JSON stays inside the bundled chunk. */
export const priceData: PriceData = decodePriceData(compactJson as CompactPriceData);
