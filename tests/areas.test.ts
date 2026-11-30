// Data-wide invariants over the committed areas.json artifact. The fixture
// tests in pipeline.test.mjs prove the parse rules; only a full-snapshot scan
// can prove every bundled shop stays reachable and no phantom key slipped in.
import { describe, expect, it } from 'vitest';
import areas from '../src/data/generated/areas.json';
import { searchAreas } from '../src/lib/areas';
import { priceData } from '../src/lib/price-data';
import type { AreaIndex } from '../src/lib/types';

const index = areas as AreaIndex;

/** Every premiseCode in the snapshot, plus its state|district pair. */
const shopCodes = new Set<number>();
const snapshotPairs = new Set<string>();
for (const [state, byDistrict] of Object.entries(priceData.states)) {
  for (const [district, shops] of Object.entries(byDistrict)) {
    snapshotPairs.add(`${state}|${district}`);
    for (const shop of shops) shopCodes.add(shop.premiseCode);
  }
}

/** Every premiseCode referenced by any postcode/town/district area key. */
const referencedCodes = new Set<number>([
  ...Object.values(index.postcodes),
  ...Object.values(index.towns),
  ...Object.values(index.districts),
].flatMap(record => record.premiseCodes));

describe('committed areas.json data-wide invariants', () => {
  it('references exactly the snapshot shops and covers each district fallback exactly', () => {
    expect(referencedCodes).toEqual(shopCodes);
    // G-03-14: the 2-per-district cap is gone, so all priced premises are indexed.
    expect(shopCodes.size).toBeGreaterThan(325);
    for (const [state, byDistrict] of Object.entries(priceData.states)) {
      for (const [district, shops] of Object.entries(byDistrict)) {
        const key = `${state}|${district}`;
        const expected = shops.map(shop => shop.premiseCode).sort((a, b) => a - b);
        const actual = (index.districts[key]?.premiseCodes ?? []).slice().sort((a, b) => a - b);
        expect(actual, `${key} district fallback must list exactly its own premises`).toEqual(expected);
      }
    }
  });

  it('has exactly the snapshot state|district pairs as district keys', () => {
    const districtKeys = Object.keys(index.districts);
    expect(districtKeys.length).toBe(165);
    expect(new Set(districtKeys)).toEqual(snapshotPairs);
  });

  it('only indexes real five-character postcodes, never identifier values', () => {
    for (const [postcode, record] of Object.entries(index.postcodes)) {
      expect(postcode, `postcode key ${postcode}`).toMatch(/^\d{5}$/);
      expect(record.premiseCodes.every(code => shopCodes.has(code)),
        `postcode ${postcode} references a non-existent premiseCode`).toBe(true);
    }
    expect(index.postcodes).not.toHaveProperty('37087');
    expect(index.postcodes).not.toHaveProperty('81995');
  });

  it('uses normalizedTown|state|district tuple keys with a raw display token', () => {
    for (const [key, record] of Object.entries(index.towns)) {
      expect((key.match(/\|/g) ?? []).length, `town key ${key}`).toBe(2);
      expect(key.startsWith(record.normalized), `town key ${key} must start with normalized`).toBe(true);
      expect(record.raw.trim(), `town key ${key} needs a raw display token (D-08)`).not.toBe('');
      expect(key, 'town key must be the normalizedTown|state|district tuple (D-07)')
        .toBe(`${record.normalized}|${record.state}|${record.district}`);
    }
  });

  it('keeps rebuild-stable metadata: fixed schemaVersion and no wall-clock timestamp', () => {
    expect(index.meta.schemaVersion).toBe(1);
    expect(index.meta).not.toHaveProperty('generatedAt');
  });

  it('returns every district name as its own labeled district row within the cap', () => {
    for (const [key, district] of Object.entries(index.districts)) {
      const results = searchAreas(district.district);
      expect(results.length, `${key} search must stay inside the cap`).toBeLessThanOrEqual(8);
      const row = results.find(result => result.kind === 'district' && result.key === key);
      expect(row, `${district.district} must stay reachable as a district row`).toBeDefined();
      expect(row?.state).toBe(district.state);
      expect(row?.district).toBe(district.district);
      expect(row?.label).toBe(district.district);
    }
    expect(Object.keys(index.districts)).toHaveLength(165);
  });
});
