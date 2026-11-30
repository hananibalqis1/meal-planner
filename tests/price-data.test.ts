// Decode contract: the compact on-disk artifact inflates to the unchanged
// PriceData shape with no runtime fetch, lazy asset or new dependency.
import { describe, expect, it } from 'vitest';
import compact from '../src/data/generated/prices.json';
import { decodePriceData, priceData } from '../src/lib/price-data';
import type { CompactPriceData } from '../src/lib/price-data';
import { shopsForCodes } from '../src/lib/shops';
import type { PremisePrice } from '../src/lib/types';

const committed = compact as unknown as CompactPriceData;

describe('decodePriceData', () => {
  it('inflates a catalog-indexed fixture into the exact PriceData shape', () => {
    const fixture: CompactPriceData = {
      meta: committed.meta,
      catalog: [
        { code: 11, item: 'ITEM A', unit: 'kg' },
        { code: 7, item: 'ITEM B', unit: 'pcs' },
      ],
      premises: [
        {
          premiseCode: 2, premise: 'SHOP TWO', address: '1 JALAN A', premiseType: 'pasar mini',
          asOf: '2026-11-25', state: 'Selangor', district: 'Petaling',
          prices: [[1, 750], [0, 1150]],
        },
        {
          premiseCode: 1, premise: 'SHOP ONE', address: '2 JALAN B', premiseType: 'hypermarket',
          asOf: '2026-11-24', state: 'Selangor', district: 'Petaling',
          prices: [[0, 1200]],
        },
      ],
    };

    const decoded = decodePriceData(fixture);
    expect(decoded.meta).toBe(fixture.meta);
    expect(decoded.states).toEqual({
      Selangor: {
        Petaling: [
          {
            premiseCode: 2, premise: 'SHOP TWO', address: '1 JALAN A', premiseType: 'pasar mini',
            asOf: '2026-11-25',
            items: [
              { itemCode: 7, item: 'ITEM B', unit: 'pcs', price: 7.5 },
              { itemCode: 11, item: 'ITEM A', unit: 'kg', price: 11.5 },
            ],
          },
          {
            premiseCode: 1, premise: 'SHOP ONE', address: '2 JALAN B', premiseType: 'hypermarket',
            asOf: '2026-11-24',
            items: [{ itemCode: 11, item: 'ITEM A', unit: 'kg', price: 12 }],
          },
        ],
      },
    });
  });

  it('decodes the committed artifact into non-empty states with resolvable premises', () => {
    expect(Object.keys(priceData.states).length).toBeGreaterThan(0);
    expect(priceData.meta.license).toMatch(/CC BY 4\.0/);
    const byCode = new Map<number, PremisePrice>();
    for (const byDistrict of Object.values(priceData.states)) {
      for (const premises of Object.values(byDistrict)) {
        for (const premise of premises) byCode.set(premise.premiseCode, premise);
      }
    }
    expect(byCode.size).toBeGreaterThan(0);
    // Codes come from the snapshot, never hardcoded, so a rebuild stays green.
    for (const code of [...byCode.keys()].slice(0, 5)) {
      expect(shopsForCodes([code])).toEqual([byCode.get(code)]);
    }
  });
});
