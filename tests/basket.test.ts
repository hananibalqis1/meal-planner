import { describe, it, expect } from 'vitest';
import { buildBasket } from '../src/lib/basket';
import { ITEM_ALIASES } from '../src/data/item-aliases';
import type {
  Budget, IngredientAmount, PriceRecord, DistrictCatalog, PremisePrice, WeekPlan,
} from '../src/lib/types';

const budget: Budget = {
  bmr: 1500, tdee: 2200, bmi: 26.1, targetWeightKg: 75, weeklyBudget: 15400,
  cheatLimit: 2200, plannedDayTarget: 2200, weeksToGoal: 12, floor: 1800,
  warning: null, maintenance: false,
};

const DAYS = [
  'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday',
] as const;

function ing(name: string, grams: number): IngredientAmount {
  return { name, grams };
}

/** One planned day per ingredient list, so cross-day sums are exercised too. */
function planWith(days: IngredientAmount[][]): WeekPlan {
  return {
    days: days.map((ingredients, index) => ({
      day: DAYS[index],
      isCheat: false,
      targetKcal: 2200,
      meals: [{
        slot: 'lunch' as const,
        recipeId: 'test-meal',
        name: 'Test meal',
        kcal: 0,
        ingredients,
      }],
      totalKcal: 0,
    })),
    budget,
    cheatLogKcal: 0,
    weeklyActualKcal: 0,
    status: 'met',
    targetMiss: null,
    warnings: [],
  };
}

function item(itemCode: number, name: string, unit: string, price: number): PriceRecord {
  return { itemCode, item: name, unit, price };
}

function premise(premiseCode: number, name: string, items: PriceRecord[]): PremisePrice {
  return {
    premiseCode,
    premise: name,
    address: `${name} address`,
    premiseType: 'Hypermarket',
    asOf: '2026-11-25',
    items,
  };
}

/** Mirrors districtCatalog(): available ingredients are those with a priced alias code. */
function catalogOf(
  premises: PremisePrice[],
  note = 'Prices from Selangor — Petaling.',
): DistrictCatalog {
  const codes = new Set(premises.flatMap(p => p.items.map(i => i.itemCode)));
  const available = new Set<string>();
  for (const [name, aliases] of Object.entries(ITEM_ALIASES)) {
    if (aliases.some(code => codes.has(code))) available.add(name);
  }
  return {
    state: 'Selangor',
    district: 'Petaling',
    sourceState: 'Selangor',
    sourceDistrict: 'Petaling',
    premises,
    availableIngredients: available,
    note,
  };
}

const RICE_SMALL = 'BERAS SUPER CAP RAMBUTAN 5% (IMPORT)';
const RICE_BIG = 'BERAS SUPER CAP JATI TWR 5% (IMPORT)';
const OATS = 'QUAKER OATS INSTANT OATMEALS';
const CHICKEN = 'AYAM BERSIH - STANDARD';

describe('buildBasket', () => {
  it('chooses the smallest pack that covers the required grams', () => {
    // 2000 g cooked rice needs only 800 g of raw grain.
    const plan = planWith([[ing('rice', 2000)]]);
    const catalogWithPacks = catalogOf([premise(3178, 'AEON BIG SUBANG JAYA', [
      item(904, RICE_SMALL, '500 g', 7.5),
      item(1583, RICE_BIG, '1kg', 13.9),
      item(2068, 'BERAS CAP JASMINE SUPER 5 SPECIAL (IMPORT)', '10 kg', 34.99),
    ])]);
    const b = buildBasket(plan, catalogWithPacks);
    const line = b.stores[0].lines.find(l => l.ingredient === 'rice')!;
    expect(line.qty).toBe(1);
    expect(line.unit).toBe('1kg');
  });

  it('requires full coverage before comparing store cost', () => {
    const plan = planWith([[ing('rice', 250), ing('oats', 100), ing('chicken breast', 200)]]);
    // The cheap store has rice and oats but no chicken: it cannot be a candidate.
    const catalogWhereCheapStoreMissesAnItem = catalogOf([
      premise(5274, 'MYDIN USJ', [
        item(904, RICE_SMALL, '1kg', 1),
        item(1964, OATS, '1kg', 1),
      ]),
      premise(3178, 'AEON BIG SUBANG JAYA', [
        item(1583, RICE_BIG, '1kg', 10),
        item(1964, OATS, '1kg', 10),
        item(1, CHICKEN, '1kg', 10),
      ]),
    ]);
    const b = buildBasket(plan, catalogWhereCheapStoreMissesAnItem);
    expect(b.unpriced).toEqual([]);
    expect(b.stores.every(s => s.lines.length > 0)).toBe(true);
    // The ingredient only stocked by the expensive store is still on the list.
    expect(b.stores.flatMap(s => s.lines).some(l => l.ingredient === 'chicken breast')).toBe(true);
  });

  it('uses a second store only when it is at least 5% cheaper', () => {
    const plan = planWith([[ing('rice', 2500), ing('oats', 1000)]]);
    const fullPriceStore = premise(3178, 'AEON BIG SUBANG JAYA', [
      item(1583, RICE_BIG, '1kg', 50),
      item(1964, OATS, '1kg', 50),
    ]);
    // Both stores total 100 alone; splitting costs 96 (4%) or 92 (8%).
    const catalogWith4PercentSaving = catalogOf([
      fullPriceStore,
      premise(5274, 'MYDIN USJ', [
        item(904, RICE_SMALL, '1kg', 46),
        item(1964, OATS, '1kg', 54),
      ]),
    ]);
    const catalogWith8PercentSaving = catalogOf([
      fullPriceStore,
      premise(5274, 'MYDIN USJ', [
        item(904, RICE_SMALL, '1kg', 42),
        item(1964, OATS, '1kg', 58),
      ]),
    ]);
    expect(buildBasket(plan, catalogWith4PercentSaving).stores).toHaveLength(1);
    expect(buildBasket(plan, catalogWith8PercentSaving).stores).toHaveLength(2);
    expect(buildBasket(plan, catalogWith8PercentSaving).grandTotal).toBeCloseTo(92, 2);
  });

  it('skips piece units with no gram override and reports them', () => {
    const plan = planWith([[ing('egg', 60), ing('oats', 100)]]);
    const catalogWithUnknownUnit = catalogOf([premise(3178, 'AEON BIG SUBANG JAYA', [
      item(1109, 'EGG GRED A', '1 pack', 5), // no gramsForUnit override for '1 pack'
      item(1964, OATS, '1kg', 10),
    ])]);
    const b = buildBasket(plan, catalogWithUnknownUnit);
    expect(b.unpriced).toContain('egg');
    expect(b.stores.flatMap(s => s.lines).some(l => /egg/i.test(l.item))).toBe(false);
  });

  it('sums store subtotals into the grand total', () => {
    const plan = planWith([[ing('rice', 2000)]]);
    const catalogWithPacks = catalogOf([premise(3178, 'AEON BIG SUBANG JAYA', [
      item(904, RICE_SMALL, '500 g', 7.5),
      item(1583, RICE_BIG, '1kg', 13.9),
      item(2068, 'BERAS CAP JASMINE SUPER 5 SPECIAL (IMPORT)', '10 kg', 34.99),
    ])]);
    const b = buildBasket(plan, catalogWithPacks);
    expect(b.grandTotal).toBeCloseTo(b.stores.reduce((s, x) => s + x.subtotal, 0), 2);
    expect(b.grandTotal).toBeCloseTo(13.9, 2);
  });

  it('converts cooked rice grams to raw purchase grams before choosing a pack', () => {
    // 500 g cooked is 200 g raw: the 250 g pack covers it, the 1 kg pack is not needed.
    const plan = planWith([[ing('rice', 500)]]);
    const b = buildBasket(plan, catalogOf([premise(1, 'NEARBY', [
      item(904, RICE_SMALL, '250 g', 3),
      item(1583, RICE_BIG, '1kg', 8),
    ])]));
    expect(b.stores[0].lines).toHaveLength(1);
    expect(b.stores[0].lines[0]).toMatchObject({ unit: '250 g', qty: 1, ingredient: 'rice' });
  });

  it('sums ingredient grams across days before aggregating packs', () => {
    // Two days of 250 g cooked rice (100 g raw each) need 200 g of raw grain.
    const plan = planWith([[ing('rice', 250)], [ing('rice', 250)]]);
    const b = buildBasket(plan, catalogOf([premise(1, 'NEARBY', [
      item(904, RICE_SMALL, '250 g', 3),
      item(1583, RICE_BIG, '1kg', 8),
    ])]));
    expect(b.stores[0].lines[0]).toMatchObject({ unit: '250 g', qty: 1 });
  });

  it('combines packs with minimum surplus, preferring fewer packs', () => {
    // 1750 g cooked rice = 700 g raw; 500 g + 200 g covers exactly.
    const plan = planWith([[ing('rice', 1750)]]);
    const b = buildBasket(plan, catalogOf([premise(1, 'NEARBY', [
      item(904, 'RICE 500G', '500 g', 5),
      item(992, 'RICE 200G', '200 g', 2.5),
    ])]));
    expect(b.stores[0].lines.map(l => [l.unit, l.qty])).toEqual([['500 g', 1], ['200 g', 1]]);
    expect(b.grandTotal).toBeCloseTo(7.5, 2);

    // Only 500 g packs: two are needed, leaving 300 g surplus.
    const onlyOneSize = buildBasket(plan, catalogOf([premise(1, 'NEARBY', [
      item(904, 'RICE 500G', '500 g', 5),
    ])]));
    expect(onlyOneSize.stores[0].lines[0].qty).toBe(2);

    // 900 g raw: 500+400 and 300+300+300 both cover exactly; fewer packs wins.
    const preferFewer = buildBasket(planWith([[ing('rice', 2250)]]), catalogOf([
      premise(1, 'NEARBY', [
        item(904, 'RICE 500G', '500 g', 5),
        item(992, 'RICE 400G', '400 g', 4),
        item(1583, 'RICE 300G', '300 g', 2),
      ]),
    ]));
    expect(preferFewer.stores[0].lines.map(l => [l.unit, l.qty])).toEqual([
      ['500 g', 1], ['400 g', 1],
    ]);
  });

  it('uses gramsForUnit overrides for piece and counted packs', () => {
    const one = buildBasket(planWith([[ing('egg', 60)]]), catalogOf([
      premise(1, 'NEARBY', [
        item(1109, 'TELUR AYAM GRED A', '1 biji', 0.6), // 65 g
        item(1110, 'TELUR AYAM GRED B', '30 biji', 13), // 1950 g
      ]),
    ]));
    expect(one.stores[0].lines[0]).toMatchObject({ unit: '1 biji', qty: 1 });

    const tray = buildBasket(planWith([[ing('egg', 1000)]]), catalogOf([
      premise(1, 'NEARBY', [item(1109, 'TELUR AYAM GRED A', '30 biji', 13)]),
    ]));
    expect(tray.stores[0].lines[0]).toMatchObject({ unit: '30 biji', qty: 1 });
  });

  it('prices volume-pack coconut milk using its gram overrides', () => {
    const plan = planWith([[ing('coconut milk', 300)]]);
    const b = buildBasket(plan, catalogOf([premise(3178, 'AEON BIG SUBANG JAYA', [
      item(103, 'SANTAN KELAPA', '500 ml', 6.5),
      item(1151, 'SANTAN KELAPA', '200 ml', 3),
    ])]));
    expect(b.unpriced).toEqual([]);
    expect(b.stores[0].lines).toHaveLength(1);
    expect(b.stores[0].lines[0]).toMatchObject({
      ingredient: 'coconut milk', unit: '500 ml', qty: 1, lineTotal: 6.5,
    });
  });

  it('records exact line fields, store metadata and provenance', () => {
    const plan = planWith([[ing('rice', 2000)]]);
    const note = 'No price data for Klang; using Petaling (Selangor) instead.';
    const b = buildBasket(plan, catalogOf([premise(3178, 'AEON BIG SUBANG JAYA', [
      item(1583, RICE_BIG, '1kg', 13.9),
    ])], note));
    expect(b.stores[0]).toMatchObject({
      premiseCode: 3178,
      premise: 'AEON BIG SUBANG JAYA',
      address: 'AEON BIG SUBANG JAYA address',
      premiseType: 'Hypermarket',
      asOf: '2026-11-25',
    });
    expect(b.stores[0].lines[0]).toEqual({
      itemCode: 1583,
      item: RICE_BIG,
      unit: '1kg',
      qty: 1,
      unitPrice: 13.9,
      lineTotal: 13.9,
      ingredient: 'rice',
    });
    expect(b.stores[0].subtotal).toBeCloseTo(13.9, 2);
    expect(b.sourceNote).toBe(note);
    expect(b.unpriced).toEqual([]);
  });

  it('reports ingredients with no priced alias and never invents a line for them', () => {
    const plan = planWith([[ing('tofu', 100), ing('oats', 100)]]);
    const b = buildBasket(plan, catalogOf([premise(1, 'NEARBY', [
      item(1964, OATS, '1kg', 10),
    ])]));
    expect(b.unpriced).toEqual(['tofu']);
    expect(b.stores.flatMap(s => s.lines).map(l => l.ingredient)).toEqual(['oats']);
  });
});
