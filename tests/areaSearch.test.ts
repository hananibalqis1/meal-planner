// Pure ranking coverage for the offline search: leading zeros, branch order,
// postcode context, the 8-row cap and unusual input. Fixtures follow the
// tests/catalog.test.ts idiom of casting the committed JSON snapshots.
import { describe, expect, it } from 'vitest';
import areas from '../src/data/generated/areas.json';
import { searchAreas } from '../src/lib/areas';
import { priceData } from '../src/lib/price-data';
import type { AreaIndex } from '../src/lib/types';

const index = areas as AreaIndex;
const data = priceData;

/** Resolve a premiseCode through the committed snapshot, never an API. */
function contextFor(code: number): { state: string; district: string } | undefined {
  for (const [state, byDistrict] of Object.entries(data.states)) {
    for (const [district, premises] of Object.entries(byDistrict)) {
      if (premises.some(premise => premise.premiseCode === code)) return { state, district };
    }
  }
  return undefined;
}

describe('searchAreas ranked offline search', () => {
  it('resolves 01000 and the partial 1000 to the same Perlis / Kangar postcode', () => {
    for (const query of ['01000', '1000']) {
      const row = searchAreas(query).find(result => result.kind === 'postcode');
      expect(row, `${query} must produce a postcode row`).toBeDefined();
      expect(row?.key).toBe('01000');
      expect(row?.label).toBe('01000');
      expect(row?.state).toBe('Perlis');
      expect(row?.district).toBe('Kangar');
    }
  });

  it('keeps the leading-zero key five characters long without numeric coercion', () => {
    const row = searchAreas('1000')[0];
    expect(row.key).toHaveLength(5);
    expect(row.key).toBe('01000');
    expect(row.label).toBe('01000');
  });

  it('resolves postcode state and district from the snapshot premise codes', () => {
    const row = searchAreas('01000')[0];
    const codes = index.postcodes['01000'].premiseCodes;
    expect(row.kind).toBe('postcode');
    expect(row.premiseCodes).toEqual(codes);
    expect(row.state).toBe(contextFor(codes[0])?.state);
    expect(row.district).toBe(contextFor(codes[0])?.district);
    expect(row.state).not.toBe('');
    expect(row.district).not.toBe('');
  });

  it('ranks town startsWith ahead of town includes and towns ahead of districts', () => {
    // 'batu' reaches both town branches plus district startsWith in this index.
    // Only the first 8 rows are visible, so assert ordering rather than full
    // set equality — a full refresh can add many more matching towns.
    const results = searchAreas('batu');
    const startsWithKeys = new Set(Object.entries(index.towns)
      .filter(([, town]) => town.normalized.startsWith('batu'))
      .map(([key]) => key));
    const includesKeys = new Set(Object.entries(index.towns)
      .filter(([, town]) => !town.normalized.startsWith('batu') && town.normalized.includes('batu'))
      .map(([key]) => key));
    const townRows = results.filter(result => result.kind === 'town');
    expect(townRows.length).toBeGreaterThan(0);
    expect(townRows.every(row => startsWithKeys.has(row.key) || includesKeys.has(row.key)))
      .toBe(true);
    const firstIncludes = townRows.findIndex(row => includesKeys.has(row.key));
    expect(townRows.slice(0, firstIncludes < 0 ? townRows.length : firstIncludes)
      .every(row => startsWithKeys.has(row.key))).toBe(true);
    const lastTown = results.findLastIndex(result => result.kind === 'town');
    expect(results.findIndex(result => result.kind === 'district')).toBeGreaterThan(lastTown);
  });

  it('preserves the exact district-name match inside the cap on a broad query', () => {
    // Without exact-first ordering, W.P. Kuala Lumpur|Batu lands at row 9.
    const results = searchAreas('batu');
    expect(results).toHaveLength(8);
    expect(results).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: 'district', key: 'W.P. Kuala Lumpur|Batu' }),
    ]));
  });

  it('places a town includes match ahead of a district includes match', () => {
    const results = searchAreas('gajah');
    const townIndex = results.findIndex(result => result.kind === 'town');
    const districtIndex = results.findIndex(result => result.kind === 'district');
    expect(townIndex).toBeGreaterThanOrEqual(0);
    expect(districtIndex).toBeGreaterThan(townIndex);
    expect(results[townIndex].label).toBe('ALOR GAJAH');
    expect(results[districtIndex].key).toBe('Melaka|Alor Gajah');
  });

  it('caps broad queries at eight rows, deduplicates and keeps a district row', () => {
    for (const query of ['a', 'kuala', 'batu']) {
      const results = searchAreas(query);
      expect(results.length).toBeGreaterThan(0);
      expect(results.length).toBeLessThanOrEqual(8);
      expect(new Set(results.map(result => `${result.kind}|${result.key}`)).size)
        .toBe(results.length);
      expect(results.some(result => result.kind === 'district'),
        `${query} must keep a district row reachable`).toBe(true);
    }
  });

  it('returns an empty array for unusual characters and partial input without throwing', () => {
    for (const query of ['@', '@#', '!!!', '?', '1', '000000', '   ']) {
      expect(() => searchAreas(query)).not.toThrow();
      expect(searchAreas(query)).toEqual([]);
    }
  });
});
