// Pure, offline premise-code resolution over the committed area/price snapshot.
// No React, no fetch, and no new runtime dependency.
import areasJson from '../data/generated/areas.json';
import pricesJson from '../data/generated/prices.json';
import type { AreaIndex, PremisePrice, PriceData, SelectedArea } from './types';

const index = areasJson as AreaIndex;
const data = pricesJson as PriceData;

/**
 * Immutable premise-code to shop lookup derived once from the committed
 * snapshot. Area records carry only codes, so this is the single place that
 * maps them back to real premise rows (D-01).
 */
const premiseByCode: Record<number, PremisePrice> = Object.fromEntries(
  Object.entries(data.states).flatMap(([, byDistrict]) =>
    Object.entries(byDistrict).flatMap(([, premises]) =>
      premises.map((premise): [number, PremisePrice] => [premise.premiseCode, premise]),
    ),
  ),
) as Record<number, PremisePrice>;

/**
 * Resolve codes in input order. Unknown codes are skipped (D-03) and duplicates
 * collapse to one row. An empty input is the documented no-shops state and must
 * never widen to a nationwide catalog.
 */
export function shopsForCodes(codes: number[]): PremisePrice[] {
  const seen = new Set<number>();
  const shops: PremisePrice[] = [];
  for (const code of codes) {
    const premise = premiseByCode[code];
    if (premise === undefined || seen.has(code)) continue; // D-03: skip missing codes
    seen.add(code);
    shops.push(premise);
  }
  return shops;
}

/**
 * Resolve the chosen area's own premiseCodes from areas.json by its verbatim
 * index key. We deliberately look the record up by key instead of adding
 * premiseCodes to SelectedArea: D-04 and the UI-SPEC forbid changing the
 * version 2 persisted Profile shape, so STATE_VERSION and storage.ts stay put.
 */
export function shopsForArea(area: SelectedArea): PremisePrice[] {
  let codes: number[] = [];
  if (area.kind === 'postcode') {
    codes = index.postcodes[area.key]?.premiseCodes ?? [];
  } else if (area.kind === 'town') {
    codes = index.towns[area.key]?.premiseCodes ?? [];
  } else {
    codes = index.districts[area.key]?.premiseCodes ?? [];
  }
  return shopsForCodes(codes);
}
