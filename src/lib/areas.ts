// Pure, offline area search over the committed Phase 1 index. No React, no
// fetch, and no RegExp or numeric conversion of user input.
import areasJson from '../data/generated/areas.json';
import pricesJson from '../data/generated/prices.json';
import type { AreaIndex, AreaSearchResult, PriceData } from './types';

const index = areasJson as AreaIndex;
const data = pricesJson as PriceData;

/** Upper bound on the rows returned for any one query. */
const RESULT_LIMIT = 8;

interface PremiseLocation {
  state: string;
  district: string;
}

/**
 * Immutable premise-code to location lookup, derived once from the committed
 * snapshot. Postcode records carry only premise codes, so their state and
 * district context is resolved here (UI-SPEC "Picker interaction rules").
 */
const premiseLocations: Record<number, PremiseLocation> = Object.fromEntries(
  Object.entries(data.states).flatMap(([state, byDistrict]) =>
    Object.entries(byDistrict).flatMap(([district, premises]) =>
      premises.map(premise => [premise.premiseCode, { state, district }]),
    ),
  ),
) as Record<number, PremiseLocation>;

/** Normalize for matching only; address-derived labels stay verbatim for display. */
function normalize(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

/** Accept only 1-5 literal ASCII digits, then pad to the 5-character postcode key. */
function numericPostcode(value: string): string | null {
  if (value.length < 1 || value.length > 5) return null;
  for (const char of value) {
    if (char < '0' || char > '9') return null;
  }
  return value.padStart(5, '0');
}

/**
 * Search the bundled area index without any runtime data source.
 *
 * The tracer slice wires the exact-postcode branch end to end; ranked town and
 * district branches are added in 02-02 without changing this signature.
 */
export function searchAreas(query: string): AreaSearchResult[] {
  const trimmed = query.trim();
  if (trimmed.length === 0) return [];

  const results: AreaSearchResult[] = [];
  const code = numericPostcode(trimmed);
  if (code !== null) {
    const area = index.postcodes[code];
    if (area) {
      const location = premiseLocations[area.premiseCodes[0]];
      if (location) {
        results.push({
          kind: 'postcode',
          key: code,
          label: code,
          state: location.state,
          district: location.district,
          premiseCodes: area.premiseCodes,
        });
      }
    }
  }

  // Ranked town/district branches reuse `normalize` and the RESULT_LIMIT cap in 02-02.
  void normalize;

  return results.slice(0, RESULT_LIMIT);
}
