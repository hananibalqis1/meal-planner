import { describe, it, expect } from 'vitest';
import { buildBasket, compareBaskets } from '../src/lib/basket';
import { ITEM_ALIASES } from '../src/data/item-aliases';
import type {
  Basket, Budget, IngredientAmount, PriceRecord, DistrictCatalog, PremisePrice, WeekPlan,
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

/**
 * Original fixtures tick every premise in the fixture catalog; the 4-arg
 * contract is applied here so no legacy 2-arg call site survives (D-01).
 */
function basketFor(plan: WeekPlan, catalog: DistrictCatalog): Basket {
  return buildBasket(plan, catalog, catalog.premises.map(p => p.premiseCode), catalog.premises);
}

it('compares actual pack cost and never ranks an incomplete single store', () => {
  const code = ITEM_ALIASES.oats[0];
  const needs = planWith([[ing('oats', 240), ing('banana', 100)]]);
  const a = premise(1, 'A', [item(code, 'Oats', '250 g', 5), item(ITEM_ALIASES.banana[0], 'Banana', '1 kg', 3)]);
  const b = premise(2, 'B', [item(code, 'Oats', '1 kg', 2)]);
  const result = compareBaskets(needs, [a, b]);
  expect(result.cheapest?.subtotal).toBe(8);
  expect(result.singles[1].missing).toEqual(['banana']);
  expect(result.splitTotal).toBe(5);
  expect(result.savings).toBe(3);
  expect(compareBaskets(needs, [b]).savings).toBeNull();
  const multipack = premise(3, 'C', [item(code, 'Oats', '100 g', 0.40), item(code, 'Oats', '250 g', 4),
    item(ITEM_ALIASES.banana[0], 'Banana', '1 kg', 3)]);
  const mixed = compareBaskets(needs, [a, multipack]);
  expect(mixed.cheapest?.subtotal).toBe(4.20);
  expect(mixed.cheapest?.lines.find(line => line.ingredient === 'oats')?.qty).toBe(3);
  expect(mixed.savings).toBe(0);
  const noStores = compareBaskets(needs, []);
  expect(noStores.needs.get('oats')).toBe(240);
  expect(noStores.savings).toBeNull();
});

it('reports every unmapped ingredient once and excludes it from both totals', () => {
  const plan = planWith([[ing('not-in-the-nutrition-table', 100), ing('tofu', 100), ing('oats', 100)]]);
  const shop = premise(1, 'A', [item(ITEM_ALIASES.oats[0], 'Oats', '1 kg', 10)]);
  const result = compareBaskets(plan, [shop]);

  expect(result.unmapped).toEqual(['not-in-the-nutrition-table', 'tofu']);
  expect(result.splitTotal).toBe(10);
  expect(result.singles[0].subtotal).toBe(10);
  expect(result.singles[0].lines.map(line => line.ingredient)).toEqual(['oats']);
});

it('recomputes aggregated weekly quantities when the plan changes', () => {
  const shop = premise(1, 'A', [item(ITEM_ALIASES.oats[0], 'Oats', '250 g', 3)]);
  const first = compareBaskets(planWith([[ing('oats', 100)]]), [shop]);
  const second = compareBaskets(planWith([[ing('oats', 400)]]), [shop]);

  expect(first.splitTotal).toBe(3);
  expect(second.splitTotal).toBe(6);
});

it('uses stable premise and item-code tie-breakers for equal prices', () => {
  const riceCode = ITEM_ALIASES.rice[0];
  const alternateRiceCode = ITEM_ALIASES.rice[1];
  const first = premise(2, 'B', [
    item(riceCode, 'Rice', '1 kg', 5),
    item(alternateRiceCode, 'Rice alternate', '1 kg', 5),
  ]);
  const second = premise(1, 'A', [item(riceCode, 'Rice', '1 kg', 5)]);
  const result = compareBaskets(planWith([[ing('rice', 500)]]), [first, second]);

  expect(result.split[0].shop.premiseCode).toBe(1);
  expect(result.split[0].lines[0].itemCode).toBe(riceCode);
  expect(result.cheapest?.shop.premiseCode).toBe(1);
});

it('retains an unknown legacy ingredient without pricing it or dropping it from coverage', () => {
  const result = compareBaskets(planWith([[ing('retired ingredient', 123)]]), []);
  expect(result.missing).toEqual(['retired ingredient']);
  expect(result.unmapped).toEqual(['retired ingredient']);
  expect(result.savings).toBeNull();
});

it('buys enough whole packs even when the pack weight has decimal grams', () => {
  const shop = premise(1, 'A', [item(ITEM_ALIASES.oats[0], 'Oats', '49.6 g', 1)]);
  const result = compareBaskets(planWith([[ing('oats', 100)]]), [shop]);
  expect(result.splitTotal).toBe(3);
});

/** Explicit 4-arg call for selected-subset and estimate-ladder scenarios. */
function pricedBy(
  plan: WeekPlan,
  catalog: DistrictCatalog,
  selectedCodes: number[],
  areaShops: PremisePrice[],
): Basket {
  return buildBasket(plan, catalog, selectedCodes, areaShops);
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
    const b = basketFor(plan, catalogWithPacks);
    const line = b.stores[0].lines.find(l => l.ingredient === 'rice')!;
    expect(line.qty).toBe(1);
    expect(line.unit).toBe('1kg');
  });

  it('never drops an ingredient a ticked shop lacks: a strict subset is a D-02 estimate', () => {
    const plan = planWith([[ing('rice', 250), ing('oats', 100), ing('chicken breast', 200)]]);
    // The cheap store has rice and oats but no chicken; the strict-subset
    // ingredient is estimated from the stocking ticker, never dropped.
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
    const b = basketFor(plan, catalogWhereCheapStoreMissesAnItem);
    expect(b.unpriced).toEqual([]);
    const lines = b.stores.flatMap(s => s.lines);
    for (const name of ['rice', 'oats', 'chicken breast']) {
      expect(lines.filter(l => l.ingredient === name)).toHaveLength(1);
    }
    // Labelled D-02 estimate on one ticked host; no unselected section is added.
    expect(lines.find(l => l.ingredient === 'chicken breast')).toMatchObject({
      estimated: true, estimateSource: 'selected', unitPrice: 10,
    });
    expect(b.stores.map(s => s.premiseCode)).toEqual([5274, 3178]);
    expect(b.stores[0].lines.some(l => l.ingredient === 'chicken breast')).toBe(true);
    expect(b.confirmedTotal).toBeCloseTo(2, 2);
    expect(b.estimatedTotal).toBeCloseTo(10, 2);
    expect(b.grandTotal).toBeCloseTo(12, 2);
  });

  it('assigns over all ticked shops with no second-store auto-add or 5% discount', () => {
    const plan = planWith([[ing('rice', 2500), ing('oats', 1000)]]);
    const storeA = premise(3178, 'AEON BIG SUBANG JAYA', [
      item(1583, RICE_BIG, '1kg', 50),
      item(1964, OATS, '1kg', 50),
    ]);
    const storeB = premise(5274, 'MYDIN USJ', [
      item(904, RICE_SMALL, '1kg', 42),
      item(1964, OATS, '1kg', 58),
    ]);
    const catalog = catalogOf([storeA, storeB]);
    // Both ticked: every ticked store renders; cheapest ticked wins per item.
    const both = pricedBy(plan, catalog, [5274, 3178], [storeA, storeB]);
    expect(both.stores.map(s => s.premiseCode)).toEqual([5274, 3178]);
    expect(both.grandTotal).toBeCloseTo(92, 2);
    expect(both.confirmedTotal).toBeCloseTo(92, 2);
    expect(both.estimatedTotal).toBeCloseTo(0, 2);
    // One ticked: no app-added second store and no legacy 5% pair rule.
    const one = pricedBy(plan, catalog, [5274], [storeA, storeB]);
    expect(one.stores.map(s => s.premiseCode)).toEqual([5274]);
    expect(one.grandTotal).toBeCloseTo(100, 2);
  });

  it('skips piece units with no gram override and reports them', () => {
    const plan = planWith([[ing('egg', 60), ing('oats', 100)]]);
    const catalogWithUnknownUnit = catalogOf([premise(3178, 'AEON BIG SUBANG JAYA', [
      item(1109, 'EGG GRED A', '1 pack', 5), // no gramsForUnit override for '1 pack'
      item(1964, OATS, '1kg', 10),
    ])]);
    const b = basketFor(plan, catalogWithUnknownUnit);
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
    const b = basketFor(plan, catalogWithPacks);
    expect(b.grandTotal).toBeCloseTo(b.stores.reduce((s, x) => s + x.subtotal, 0), 2);
    expect(b.grandTotal).toBeCloseTo(13.9, 2);
  });

  it('converts cooked rice grams to raw purchase grams before choosing a pack', () => {
    // 500 g cooked is 200 g raw: the 250 g pack covers it, the 1 kg pack is not needed.
    const plan = planWith([[ing('rice', 500)]]);
    const b = basketFor(plan, catalogOf([premise(1, 'NEARBY', [
      item(904, RICE_SMALL, '250 g', 3),
      item(1583, RICE_BIG, '1kg', 8),
    ])]));
    expect(b.stores[0].lines).toHaveLength(1);
    expect(b.stores[0].lines[0]).toMatchObject({ unit: '250 g', qty: 1, ingredient: 'rice' });
  });

  it('sums ingredient grams across days before aggregating packs', () => {
    // Two days of 250 g cooked rice (100 g raw each) need 200 g of raw grain.
    const plan = planWith([[ing('rice', 250)], [ing('rice', 250)]]);
    const b = basketFor(plan, catalogOf([premise(1, 'NEARBY', [
      item(904, RICE_SMALL, '250 g', 3),
      item(1583, RICE_BIG, '1kg', 8),
    ])]));
    expect(b.stores[0].lines[0]).toMatchObject({ unit: '250 g', qty: 1 });
  });

  it('combines packs with minimum surplus, preferring fewer packs', () => {
    // 1750 g cooked rice = 700 g raw; 500 g + 200 g covers exactly.
    const plan = planWith([[ing('rice', 1750)]]);
    const b = basketFor(plan, catalogOf([premise(1, 'NEARBY', [
      item(904, 'RICE 500G', '500 g', 5),
      item(992, 'RICE 200G', '200 g', 2.5),
    ])]));
    expect(b.stores[0].lines.map(l => [l.unit, l.qty])).toEqual([['500 g', 1], ['200 g', 1]]);
    expect(b.grandTotal).toBeCloseTo(7.5, 2);

    // Only 500 g packs: two are needed, leaving 300 g surplus.
    const onlyOneSize = basketFor(plan, catalogOf([premise(1, 'NEARBY', [
      item(904, 'RICE 500G', '500 g', 5),
    ])]));
    expect(onlyOneSize.stores[0].lines[0].qty).toBe(2);

    // 900 g raw: 500+400 and 300+300+300 both cover exactly; fewer packs wins.
    const preferFewer = basketFor(planWith([[ing('rice', 2250)]]), catalogOf([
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
    const one = basketFor(planWith([[ing('egg', 60)]]), catalogOf([
      premise(1, 'NEARBY', [
        item(1109, 'TELUR AYAM GRED A', '1 biji', 0.6), // 65 g
        item(1110, 'TELUR AYAM GRED B', '30 biji', 13), // 1950 g
      ]),
    ]));
    expect(one.stores[0].lines[0]).toMatchObject({ unit: '1 biji', qty: 1 });

    const tray = basketFor(planWith([[ing('egg', 1000)]]), catalogOf([
      premise(1, 'NEARBY', [item(1109, 'TELUR AYAM GRED A', '30 biji', 13)]),
    ]));
    expect(tray.stores[0].lines[0]).toMatchObject({ unit: '30 biji', qty: 1 });
  });

  it('prices volume-pack coconut milk using its gram overrides', () => {
    const plan = planWith([[ing('coconut milk', 300)]]);
    const b = basketFor(plan, catalogOf([premise(3178, 'AEON BIG SUBANG JAYA', [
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
    const b = basketFor(plan, catalogOf([premise(3178, 'AEON BIG SUBANG JAYA', [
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
      estimated: false,
      estimateSource: null,
    });
    expect(b.stores[0].subtotal).toBeCloseTo(13.9, 2);
    expect(b.sourceNote).toBe(note);
    expect(b.unpriced).toEqual([]);
  });

  it('reports ingredients with no priced alias and never invents a line for them', () => {
    const plan = planWith([[ing('tofu', 100), ing('oats', 100)]]);
    const b = basketFor(plan, catalogOf([premise(1, 'NEARBY', [
      item(1964, OATS, '1kg', 10),
    ])]));
    expect(b.unpriced).toEqual(['tofu']);
    expect(b.stores.flatMap(s => s.lines).map(l => l.ingredient)).toEqual(['oats']);
  });

  // --- Phase 4: selected-subset pool, no widening, estimate ladder, invariants ---

  it('selected: prices only the ticked subset and never widens (D-01)', () => {
    const plan = planWith([[ing('rice', 500)]]);
    const cheap = premise(1, 'CHEAP', [item(904, RICE_SMALL, '1kg', 5)]);
    const expensive = premise(2, 'EXPENSIVE', [item(1583, RICE_BIG, '1kg', 50)]);
    const catalog = catalogOf([cheap, expensive]);
    const b = pricedBy(plan, catalog, [1], [cheap, expensive]);
    expect(b.stores.map(s => s.premiseCode)).toEqual([1]);
    expect(b.stores.every(s => [1].includes(s.premiseCode))).toBe(true);
    expect(b.grandTotal).toBeCloseTo(5, 2);
    // Unknown and duplicate codes are skipped/collapsed in selection order.
    expect(pricedBy(plan, catalog, [999, 1, 1], [cheap, expensive])
      .stores.map(s => s.premiseCode)).toEqual([1]);
    // Empty selection is NOT default-all (D-01/D-05).
    expect(pricedBy(plan, catalog, [], [cheap, expensive])).toEqual({
      stores: [], grandTotal: 0, unpriced: [], confirmedTotal: 0,
      estimatedTotal: 0, sourceNote: catalog.note,
    });
  });

  it('widen: a districtCatalog-widened premises list never feeds the pool (D-01)', () => {
    const plan = planWith([[ing('rice', 500)]]);
    const chosen = premise(1, 'CHOSEN', [item(904, RICE_SMALL, '1kg', 7)]);
    const widened = premise(2, 'WIDENED BY CATALOG', [item(1583, RICE_BIG, '1kg', 1)]);
    const catalog = catalogOf([chosen, widened]); // catalog.premises contains the cheap outsider
    const b = pricedBy(plan, catalog, [1], [chosen]); // areaShops has only the ticked shop
    expect(b.stores.map(s => s.premiseCode)).toEqual([1]);
    expect(b.grandTotal).toBeCloseTo(7, 2); // not the widened RM 1 price
  });

  it('estimate: an unticked area shop yields a labelled area average, counted once', () => {
    const plan = planWith([[ing('rice', 500), ing('oats', 500)]]);
    const ticked = premise(3178, 'TICKED', [item(904, RICE_SMALL, '500 g', 7)]);
    const areaA = premise(5274, 'AREA A', [item(1964, OATS, '500 g', 10)]);
    const areaB = premise(6001, 'AREA B', [item(1964, OATS, '500 g', 12)]);
    const catalog = catalogOf([ticked, areaA, areaB]);
    const b = pricedBy(plan, catalog, [3178], [ticked, areaA, areaB]);
    const oats = b.stores.flatMap(s => s.lines).filter(l => l.ingredient === 'oats');
    expect(oats).toHaveLength(1); // X counted once, not per lacking shop
    expect(oats[0]).toMatchObject({
      estimated: true, estimateSource: 'area', unit: '500 g', item: OATS,
      itemCode: 1964, unitPrice: 11, lineTotal: 11,
    });
    expect(b.stores).toHaveLength(1); // estimate hosted on one ticked store, no new section
    expect(b.stores[0].premiseCode).toBe(3178);
    expect(b.stores[0].asOf).toBe('2026-11-25'); // real host date, never fabricated
    expect(b.unpriced).toEqual([]); // stocked by an unticked area shop => estimated, not unpriced
    expect(b.confirmedTotal).toBeCloseTo(7, 2);
    expect(b.estimatedTotal).toBeCloseTo(11, 2);
    expect(b.grandTotal).toBeCloseTo(18, 2);
  });

  it('estimated: a strict ticked subset yields a D-02 selected-source estimate, counted once', () => {
    const plan = planWith([[ing('rice', 500)]]);
    const lacking = premise(1, 'LACKS RICE', [item(1964, OATS, '1kg', 9)]);
    const stocking = premise(2, 'STOCKS RICE', [item(904, RICE_SMALL, '500 g', 6)]);
    const catalog = catalogOf([lacking, stocking]);
    const b = pricedBy(plan, catalog, [1, 2], [lacking, stocking]);
    const rice = b.stores.flatMap(s => s.lines).filter(l => l.ingredient === 'rice');
    expect(rice).toHaveLength(1); // counted once, never once per lacking shop
    expect(rice[0]).toMatchObject({
      estimated: true, estimateSource: 'selected', unit: '500 g', item: RICE_SMALL,
      itemCode: 904, unitPrice: 6, lineTotal: 6,
    });
    // One deterministic ticked host; no new store section and no fabricated date.
    expect(b.stores).toHaveLength(2);
    expect(b.stores[0].premiseCode).toBe(1);
    expect(b.stores[0].asOf).toBe('2026-11-25');
    expect(b.stores[1].lines).toHaveLength(0);
    expect(b.unpriced).toEqual([]);
    expect(b.confirmedTotal).toBeCloseTo(0, 2);
    expect(b.estimatedTotal).toBeCloseTo(6, 2);
    expect(b.grandTotal).toBeCloseTo(6, 2);
  });

  it('estimated: a D-02 average is taken per identical real pack across selected stockers', () => {
    const plan = planWith([[ing('rice', 500)]]);
    const lacking = premise(1, 'LACKS RICE', [item(1964, OATS, '1kg', 9)]);
    const stockerA = premise(2, 'STOCKER A', [item(904, RICE_SMALL, '500 g', 6)]);
    const stockerB = premise(3, 'STOCKER B', [item(904, RICE_SMALL, '500 g', 8)]);
    const catalog = catalogOf([lacking, stockerA, stockerB]);
    const b = pricedBy(plan, catalog, [1, 2, 3], [lacking, stockerA, stockerB]);
    const rice = b.stores.flatMap(s => s.lines).filter(l => l.ingredient === 'rice');
    expect(rice).toHaveLength(1);
    expect(rice[0]).toMatchObject({
      estimated: true, estimateSource: 'selected', itemCode: 904, unit: '500 g',
      unitPrice: 7, lineTotal: 7, // round2 mean of the two identical real packs
    });
    expect(b.estimatedTotal).toBeCloseTo(7, 2);
    expect(b.grandTotal).toBeCloseTo(7, 2);
  });

  it('confirmed: when every ticked shop stocks it, the cheapest stocker hosts a confirmed line', () => {
    const plan = planWith([[ing('rice', 500)]]);
    const pricey = premise(1, 'PRICEY', [item(904, RICE_SMALL, '500 g', 9)]);
    const cheap = premise(2, 'CHEAP', [item(904, RICE_SMALL, '500 g', 5)]);
    const catalog = catalogOf([pricey, cheap]);
    const b = pricedBy(plan, catalog, [1, 2], [pricey, cheap]);
    const rice = b.stores.flatMap(s => s.lines).filter(l => l.ingredient === 'rice');
    expect(rice).toHaveLength(1);
    expect(rice[0]).toMatchObject({ estimated: false, estimateSource: null, unitPrice: 5 });
    expect(b.stores.find(s => s.premiseCode === 2)!.lines).toHaveLength(1);
    expect(b.stores.find(s => s.premiseCode === 1)!.lines).toHaveLength(0);
    expect(b.confirmedTotal).toBeCloseTo(5, 2);
    expect(b.estimatedTotal).toBeCloseTo(0, 2);
  });

  it('sums: subtotals, grand total, confirmed and estimated all round exactly', () => {
    const plan = planWith([[ing('rice', 500), ing('oats', 500), ing('tofu', 100)]]);
    const ticked = premise(3178, 'TICKED', [item(904, RICE_SMALL, '500 g', 7.33)]);
    const area = premise(5274, 'AREA', [item(1964, OATS, '500 g', 11.11)]);
    const catalog = catalogOf([ticked, area]);
    const b = pricedBy(plan, catalog, [3178], [ticked, area]);
    const round = (v: number) => Math.round((v + Number.EPSILON) * 100) / 100;
    expect(b.grandTotal).toBe(round(b.stores.reduce((s, x) => s + x.subtotal, 0)));
    for (const store of b.stores) {
      expect(store.subtotal).toBe(round(store.lines.reduce((s, l) => s + l.lineTotal, 0)));
      for (const line of store.lines) {
        expect(Number.isFinite(line.lineTotal)).toBe(true);
        expect(line.lineTotal).toBeGreaterThanOrEqual(0);
        expect(line.lineTotal).toBe(round(line.lineTotal));
      }
    }
    expect(b.confirmedTotal).toBe(round(b.stores.flatMap(s => s.lines)
      .filter(l => !l.estimated).reduce((s, l) => s + l.lineTotal, 0)));
    expect(b.estimatedTotal).toBe(round(b.stores.flatMap(s => s.lines)
      .filter(l => l.estimated).reduce((s, l) => s + l.lineTotal, 0)));
    expect(b.grandTotal).toBe(round(b.confirmedTotal! + b.estimatedTotal!));
    expect(b.unpriced).toEqual(['tofu']); // no usable pack anywhere => excluded from total
  });

  it('renders every ticked store, including one with no assigned lines (RM 0.00)', () => {
    const plan = planWith([[ing('rice', 500)]]);
    const seller = premise(1, 'SELLER', [item(904, RICE_SMALL, '1kg', 10)]);
    const empty = premise(2, 'EMPTY SHOP', [item(1964, OATS, '1kg', 9)]);
    const catalog = catalogOf([seller, empty]);
    const b = pricedBy(plan, catalog, [1, 2], [seller, empty]);
    expect(b.stores.map(s => s.premiseCode)).toEqual([1, 2]);
    expect(b.stores[1].lines).toEqual([]);
    expect(b.stores[1].subtotal).toBe(0);
  });

  it('returns an empty basket for an empty meal plan with no total', () => {
    const catalog = catalogOf([premise(1, 'NEARBY', [item(1964, OATS, '1kg', 10)])]);
    expect(basketFor(planWith([]), catalog)).toEqual({
      stores: [], grandTotal: 0, unpriced: [], confirmedTotal: 0,
      estimatedTotal: 0, sourceNote: catalog.note,
    });
  });

  it('propagates a purchaseGrams failure for the App to catch', () => {
    const plan = planWith([[ing('not-in-the-nutrition-table', 100)]]);
    expect(() => basketFor(plan, catalogOf([])))
      .toThrow(/No nutrition entry for ingredient/);
  });

  it('is pure and idempotent across repeated and parallel-looking invocations', () => {
    const plan = planWith([[ing('rice', 500), ing('oats', 500)]]);
    const ticked = premise(1, 'TICKED', [item(904, RICE_SMALL, '500 g', 7)]);
    const area = premise(2, 'AREA', [item(1964, OATS, '500 g', 9)]);
    const catalog = catalogOf([ticked, area]);
    const before = JSON.stringify({ plan, premises: catalog.premises });
    const a = pricedBy(plan, catalog, [1], [ticked, area]);
    const b = pricedBy(plan, catalog, [1], [ticked, area]);
    expect(a).toEqual(b);
    expect(JSON.stringify({ plan, premises: catalog.premises })).toBe(before);
    for (let i = 0; i < 5; i++) {
      expect(pricedBy(plan, catalog, [1], [ticked, area])).toEqual(a);
    }
  });

  it('leaves plan, catalog, selectedCodes and areaShops byte-for-byte unchanged', () => {
    const plan = planWith([[ing('rice', 500), ing('oats', 500)]]);
    const ticked = premise(1, 'TICKED', [item(904, RICE_SMALL, '500 g', 7)]);
    const area = premise(2, 'AREA', [item(1964, OATS, '500 g', 9)]);
    const catalog = catalogOf([ticked, area]);
    const selectedCodes = [1, 1, 999];
    const areaShops = [ticked, area];
    const before = JSON.stringify({ plan, catalog, selectedCodes, areaShops });
    // Frozen inputs prove the builder only reads; it must copy, never sort in place.
    Object.freeze(selectedCodes);
    Object.freeze(areaShops);
    Object.freeze(catalog.premises);
    const first = buildBasket(plan, catalog, selectedCodes, areaShops);
    const second = buildBasket(plan, catalog, selectedCodes, areaShops);
    expect(first).toEqual(second);
    expect(first.stores.map(store => store.premiseCode)).toEqual([1]);
    expect(JSON.stringify({ plan, catalog, selectedCodes, areaShops })).toBe(before);
  });
});
