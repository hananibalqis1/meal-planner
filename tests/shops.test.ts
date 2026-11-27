// Data-wide invariants for premise-code shop resolution. The fixture tests in
// pipeline.test.mjs prove the parse rules; only a full-snapshot scan can prove
// the D-01/D-03 contract for every bundled area record.
import { describe, expect, it } from 'vitest';
import areas from '../src/data/generated/areas.json';
import prices from '../src/data/generated/prices.json';
import { shopsForArea, shopsForCodes } from '../src/lib/shops';
import type { AreaIndex, PremisePrice, PriceData, SelectedArea } from '../src/lib/types';

const index = areas as AreaIndex;
const data = prices as PriceData;

/** Every premiseCode in the snapshot, plus its state|district pair. */
const premiseByCode = new Map<number, PremisePrice>();
const pairsByCode = new Map<number, string>();
for (const [state, byDistrict] of Object.entries(data.states)) {
  for (const [district, premises] of Object.entries(byDistrict)) {
    for (const premise of premises) {
      premiseByCode.set(premise.premiseCode, premise);
      pairsByCode.set(premise.premiseCode, `${state}|${district}`);
    }
  }
}

/** All three index branches share the same code-bearing record shape. */
const sources: [SelectedArea['kind'], Record<string, { premiseCodes: number[] }>][] = [
  ['postcode', index.postcodes],
  ['town', index.towns],
  ['district', index.districts],
];

/** First committed record whose codes point at more than one district (D-01). */
function findMultiDistrictArea(): SelectedArea & { codes: number[] } {
  for (const [kind, records] of sources) {
    for (const [key, record] of Object.entries(records)) {
      const districts = new Set(
        record.premiseCodes.map(code => pairsByCode.get(code)).filter(Boolean),
      );
      if (districts.size > 1) {
        const [state, district] = (pairsByCode.get(record.premiseCodes[0]) ?? '|').split('|');
        return { kind, key, label: key, state, district, codes: record.premiseCodes };
      }
    }
  }
  throw new Error('No multi-district area record in the committed snapshot');
}

describe('committed premise-code resolution invariants', () => {
  it('resolves every code of a multi-district area, never a nationwide catalog', () => {
    const area = findMultiDistrictArea();
    const expected: PremisePrice[] = [];
    for (const code of area.codes) {
      const premise = premiseByCode.get(code);
      if (premise !== undefined) expected.push(premise);
    }
    const shops = shopsForArea(area);
    expect(shops, `${area.kind} ${area.key} must resolve its own codes in order`).toEqual(expected);
    const districts = new Set(shops.map(shop => pairsByCode.get(shop.premiseCode)));
    expect(districts.size, `${area.key} must include shops from all referenced districts`)
      .toBeGreaterThan(1);
    expect(shops.length, 'the result stays scoped to the area, not the whole catalog')
      .toBeLessThan(premiseByCode.size);
  });

  it('skips a premise absent from prices.json and collapses a repeated code', () => {
    const code = [...premiseByCode.keys()][0];
    const premise = premiseByCode.get(code);
    const result = shopsForCodes([code, 999999, code]);
    expect(result, 'missing code skipped and duplicate code yields one row').toEqual([premise]);
    expect(result.some(shop => shop.premiseCode === 999999), 'no phantom row for 999999')
      .toBe(false);
  });

  it('returns the documented empty state when no code survives', () => {
    expect(shopsForCodes([]), 'empty input is the no-shops state, never a catalog').toEqual([]);
    const unknown: SelectedArea = {
      kind: 'postcode', key: '99999', label: '99999', state: '', district: '',
    };
    expect(shopsForArea(unknown), 'an unknown key must not widen to all shops').toEqual([]);
  });

  it('resolves a district-keyed area to exactly that district premises', () => {
    const [key, district] = Object.entries(index.districts)[0];
    const area: SelectedArea = {
      kind: 'district',
      key,
      label: district.district,
      state: district.state,
      district: district.district,
    };
    const expected: PremisePrice[] = [];
    for (const code of district.premiseCodes) {
      const premise = premiseByCode.get(code);
      if (premise !== undefined) expected.push(premise);
    }
    const shops = shopsForArea(area);
    expect(shops.map(shop => shop.premiseCode), `${key} district branch preserves record order`)
      .toEqual(district.premiseCodes);
    expect(shops, 'district area resolves only its own premises').toEqual(expected);
  });

  it('never widens any bundled area record beyond its own valid premiseCodes', () => {
    for (const [kind, records] of sources) {
      for (const [key, record] of Object.entries(records)) {
        const area: SelectedArea = { kind, key, label: key, state: '', district: '' };
        const actual = shopsForArea(area).map(shop => shop.premiseCode);
        const expected = [...new Set(record.premiseCodes)].filter(code => premiseByCode.has(code));
        expect(actual, `${kind} ${key} must stay inside its own codes (D-01/D-02)`).toEqual(expected);
      }
    }
  });
});
