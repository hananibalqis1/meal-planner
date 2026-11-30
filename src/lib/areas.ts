// Pure, offline area search over the committed Phase 1 index. No React, no
// fetch, and no RegExp or numeric conversion of user input.
import areasJson from '../data/generated/areas.json';
import { priceData } from './price-data';
import type {
  AreaIndex, AreaSearchResult, DistrictArea, PostcodeArea, TownArea,
} from './types';

const index = areasJson as AreaIndex;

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
  Object.entries(priceData.states).flatMap(([state, byDistrict]) =>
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
 * Search the bundled area index: town startsWith → town includes → exact
 * 5-character postcode → postcode prefix → district name (AREA-01 / AREA-03).
 *
 * Every branch is a literal string comparison — no RegExp or numeric coercion
 * of user input and no runtime data source. Rows are deduplicated by area key
 * and capped, with a district row kept whenever any district matched so no
 * shop becomes unreachable.
 */
export function searchAreas(query: string): AreaSearchResult[] {
  const trimmed = query.trim();
  if (trimmed.length === 0) return [];

  const normalized = normalize(trimmed);
  if (normalized.length === 0) return [];

  const results: AreaSearchResult[] = [];
  const seen = new Set<string>();

  const add = (result: AreaSearchResult): void => {
    if (seen.has(result.key)) return;
    seen.add(result.key);
    results.push(result);
  };

  const addPostcode = (key: string, area: PostcodeArea): void => {
    const location = premiseLocations[area.premiseCodes[0]];
    if (!location) return;
    add({
      kind: 'postcode',
      key,
      label: key,
      state: location.state,
      district: location.district,
      premiseCodes: area.premiseCodes,
    });
  };

  const addTown = (key: string, town: TownArea): void => {
    add({
      kind: 'town',
      key,
      label: town.raw,
      state: town.state,
      district: town.district,
      premiseCodes: town.premiseCodes,
    });
  };

  const addDistrict = (key: string, district: DistrictArea): void => {
    add({
      kind: 'district',
      key,
      label: district.district,
      state: district.state,
      district: district.district,
      premiseCodes: district.premiseCodes,
    });
  };

  for (const [key, town] of Object.entries(index.towns)) {
    if (town.normalized.startsWith(normalized)) addTown(key, town);
  }
  for (const [key, town] of Object.entries(index.towns)) {
    if (!town.normalized.startsWith(normalized) && town.normalized.includes(normalized)) {
      addTown(key, town);
    }
  }

  // Added in the requested town-first order: no town name in the current data
  // contains digits, so a numeric query can only produce postcode rows.
  const code = numericPostcode(trimmed);
  if (code !== null) {
    const exact = index.postcodes[code];
    if (exact) addPostcode(code, exact);
    for (const [key, area] of Object.entries(index.postcodes)) {
      if (key.startsWith(code)) addPostcode(key, area);
    }
  }

  // An exact district-name match comes first so every one of the 165 districts
  // is reachable inside the cap, then prefix and substring district matches.
  const districtName = (district: DistrictArea): string => normalize(district.district);
  for (const [key, district] of Object.entries(index.districts)) {
    if (districtName(district) === normalized) addDistrict(key, district);
  }
  for (const [key, district] of Object.entries(index.districts)) {
    const name = districtName(district);
    if (name !== normalized && name.startsWith(normalized)) addDistrict(key, district);
  }
  for (const [key, district] of Object.entries(index.districts)) {
    const name = districtName(district);
    if (!name.startsWith(normalized) && name.includes(normalized)) addDistrict(key, district);
  }

  const capped = results.slice(0, RESULT_LIMIT);
  const districtRow = results.find(result => result.kind === 'district');
  if (districtRow !== undefined && !capped.some(result => result.kind === 'district')) {
    // Reachability backstop: a broad query must not hide every district row.
    capped[capped.length - 1] = districtRow;
  }
  return capped;
}
