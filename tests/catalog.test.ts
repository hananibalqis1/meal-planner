import { describe, it, expect } from 'vitest';
import { districtCatalog, recipeSlotCoverage, slotCoverage } from '../src/lib/catalog';
import { ITEM_ALIASES } from '../src/data/item-aliases';
import { RECIPES } from '../src/data/recipes';
import { priceData } from '../src/lib/price-data';
import type { PriceData, PremisePrice, PriceRecord } from '../src/lib/types';

/** One simple priced template per slot, derived from the recipe/alias tables. */
const COVERAGE_IDS = [
  'oats-banana-egg', 'lunch-grilled-chicken-rice',
  'dinner-grilled-chicken-rice', 'supper-banana-milk-oats',
];

function codesFor(ids: string[]): number[] {
  const codes = new Set<number>();
  for (const id of ids) {
    const recipe = RECIPES.find(candidate => candidate.id === id)!;
    for (const ingredient of recipe.ingredients) {
      for (const code of ITEM_ALIASES[ingredient.name]) codes.add(code);
    }
  }
  return [...codes];
}

function coverageCodes(): number[] {
  return codesFor(COVERAGE_IDS);
}

const data: PriceData = { meta: { generatedAt: '', sourceDates: [], sourceUrls: [], license: '' },
  states: { Selangor: { Petaling: [], Klang: [{ premiseCode: 9, premise: 'Test Mart',
    address: 'A', premiseType: 'Hypermarket', asOf: '2026-11-25', items: [
      { itemCode: 1, item: 'AYAM BERSIH - STANDARD', unit: '1kg', price: 11 },
      ...coverageCodes().map(itemCode => ({ itemCode, item: `ITEM ${itemCode}`,
        unit: '1kg', price: 1 })),
    ] }] } } };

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
      Klang: premiseWithCodes([...ITEM_ALIASES['egg'], ...ITEM_ALIASES['rice'], ...coverageCodes()]),
    },
  },
};

const realData = priceData;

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

  it('picks the best-covered real district deterministically with the generated snapshot', () => {
    const first = districtCatalog(realData, 'Selangor', 'Nowhere');
    const second = districtCatalog(realData, 'Selangor', 'Nowhere');
    const candidates = Object.entries(realData.states.Selangor)
      .filter(([, list]) => list.length > 0 && slotCoverage(list).complete)
      .sort((a, b) => b[1].length - a[1].length || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
    expect(first).toEqual(second);
    expect(first.sourceDistrict).toBe(candidates[0][0]);
    expect(first.note).toMatch(new RegExp(candidates[0][0]));
    expect(first.availableIngredients.has('rice')).toBe(true);
  });
});

describe('thin price coverage', () => {
  const thinData: PriceData = {
    meta: data.meta,
    states: { Sabah: {
      KualaPenyu: premiseWithCodes([1]), // shops, but no fully priced recipe
      KotaKinabalu: premiseWithCodes(coverageCodes()),
    } },
  };

  it('falls back from a district with shops but no priced recipes to a covered district', () => {
    const c = districtCatalog(thinData, 'Sabah', 'KualaPenyu');
    expect(c.sourceDistrict).toBe('KotaKinabalu');
    expect(c.note).toMatch(/KotaKinabalu/);
    expect(c.premises).toHaveLength(1);
    expect(recipeSlotCoverage(c).complete).toBe(true);
  });

  it('aggregates a whole state when no single district can price all four slots', () => {
    const split: PriceData = {
      meta: data.meta,
      states: { Sabah: {
        BreakfastTown: premiseWithCodes(codesFor([
          'oats-banana-egg', 'supper-banana-milk-oats',
        ])),
        MainMealTown: premiseWithCodes(codesFor([
          'lunch-grilled-chicken-rice', 'dinner-grilled-chicken-rice',
        ])),
      } },
    };
    const c = districtCatalog(split, 'Sabah', 'BreakfastTown');
    expect(c.sourceDistrict).toMatch(/all districts/i);
    expect(c.note).toMatch(/all districts/i);
    expect(c.premises).toHaveLength(2);
    expect(recipeSlotCoverage(c).complete).toBe(true);
  });

  it('reaches the explicit no-data catalogue when even the state aggregate cannot cover a week', () => {
    const c = districtCatalog(
      { meta: data.meta, states: { Sabah: { KualaPenyu: premiseWithCodes([1]) } } },
      'Sabah', 'KualaPenyu',
    );
    expect(c.premises).toHaveLength(0);
    expect(c.availableIngredients.size).toBe(0);
    expect(c.note).toMatch(/no price data/i);
  });

  it('does not treat a stocked alias with an unparseable unit as available', () => {
    const coconut = ITEM_ALIASES['coconut milk'][0];
    const items: PriceRecord[] = [
      ...premiseWithCodes(coverageCodes())[0].items,
      { itemCode: coconut, item: 'SANTAN KELAPA', unit: '1 pouch', price: 3 },
    ];
    // Availability is a function of the priced packs, so check it through the
    // catalog builder with the same premise lists.
    const premises = [{ ...premiseWithCodes([])[0], items }];
    const withBadUnit = districtCatalog(
      { meta: data.meta, states: { Selangor: { Klang: premises } } },
      'Selangor', 'Klang',
    );
    expect(withBadUnit.availableIngredients.has('coconut milk')).toBe(false);

    const withVolume = districtCatalog(
      { meta: data.meta, states: { Selangor: { Klang: premises.map(premise => ({
        ...premise,
        items: premise.items.map(item => item.itemCode === coconut
          ? { ...item, unit: '500 ml' } : item),
      })) } } },
      'Selangor', 'Klang',
    );
    expect(withVolume.availableIngredients.has('coconut milk')).toBe(true);
  });
});
