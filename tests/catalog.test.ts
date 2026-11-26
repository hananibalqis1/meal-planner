import { describe, it, expect } from 'vitest';
import { districtCatalog } from '../src/lib/catalog';
import type { PriceData, PremisePrice } from '../src/lib/types';
import { ITEM_ALIASES } from '../src/data/item-aliases';
import prices from '../src/data/generated/prices.json';

const data: PriceData = { meta: { generatedAt: '', sourceDates: [], sourceUrls: [], license: '' },
  states: { Selangor: { Petaling: [], Klang: [{ premiseCode: 9, premise: 'Test Mart',
    address: 'A', premiseType: 'Hypermarket', asOf: '2026-11-25', items: [
      { itemCode: 1, item: 'AYAM BERSIH - STANDARD', unit: '1kg', price: 11 }] }] } } };

function premiseWithCodes(codes: number[]): PremisePrice[] {
  return [{
    premiseCode: 42,
    premise: 'Alias Mart',
    address: 'B',
    premiseType: 'Pasar Raya',
    asOf: '2026-11-25',
    items: codes.map(itemCode => ({ itemCode, item: `ITEM ${itemCode}`, unit: '1kg', price: 1 })),
  }];
}

const withAliases: PriceData = {
  meta: data.meta,
  states: {
    Selangor: {
      Klang: premiseWithCodes([...ITEM_ALIASES['egg'], ...ITEM_ALIASES['rice']]),
    },
  },
};

const realData = prices as PriceData;

describe('districtCatalog', () => {
  it('falls back from an empty district to another district in the same state', () => {
    const c = districtCatalog(data, 'Selangor', 'Petaling');
    expect(c.sourceDistrict).toBe('Klang');
    expect(c.premises).toHaveLength(1);
    expect(c.note).toMatch(/Klang/);
  });
  it('returns an empty catalogue with a no-data note when a state has no prices', () => {
    const c = districtCatalog(data, 'Perlis', 'Kangar');
    expect(c.premises).toHaveLength(0);
    expect(c.note).toMatch(/no price data/i);
  });

  it('uses the exact district when it has premises and reports its provenance', () => {
    const c = districtCatalog(data, 'Selangor', 'Klang');
    expect(c.state).toBe('Selangor');
    expect(c.district).toBe('Klang');
    expect(c.sourceState).toBe('Selangor');
    expect(c.sourceDistrict).toBe('Klang');
    expect(c.premises).toHaveLength(1);
    expect(c.note).toMatch(/Klang/);
  });

  it('populates availableIngredients from alias codes present in the selected premises', () => {
    const c = districtCatalog(withAliases, 'Selangor', 'Klang');
    expect(c.availableIngredients.has('egg')).toBe(true);
    expect(c.availableIngredients.has('rice')).toBe(true);
    expect(c.availableIngredients.has('mutton')).toBe(false);
  });

  it('keeps the requested provenance fields and an empty ingredient set when no data exists', () => {
    const c = districtCatalog(data, 'Perlis', 'Kangar');
    expect(c.sourceState).toBe('Perlis');
    expect(c.sourceDistrict).toBe('Kangar');
    expect(c.availableIngredients.size).toBe(0);
    expect(c.note).toBe('No price data available for this area');
  });

  it('breaks equal-premise-count fallbacks deterministically with the generated snapshot', () => {
    const first = districtCatalog(realData, 'Selangor', 'Nowhere');
    const second = districtCatalog(realData, 'Selangor', 'Nowhere');
    expect(first).toEqual(second);
    expect(first.sourceDistrict).toBe('Gombak');
    expect(first.note).toMatch(/Gombak/);
    expect(first.availableIngredients.has('rice')).toBe(true);
  });
});
