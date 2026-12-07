// Data-wide invariant: every district must yield a priced, four-meal week, or
// an explicit "no price data" explanation. Thin districts must not silently
// fall through to zero-kcal meals and an RM 0 basket.
import { describe, expect, it } from 'vitest';
import { priceData } from '../src/lib/price-data';
import { RECIPES } from '../src/data/recipes';
import { buildBasket } from '../src/lib/basket';
import { districtCatalog, recipeSlotCoverage } from '../src/lib/catalog';
import { generateWeekPlan } from '../src/lib/plan';
import { calculateBudget } from '../src/lib/profile';
import { shopsForArea } from '../src/lib/shops';
import type { Profile, SelectedArea } from '../src/lib/types';

const data = priceData;
const profile: Profile = {
  sex: 'male', age: 30, weightKg: 80, heightCm: 175,
  activity: 'moderate', cheatDay: 'sunday', state: 'Selangor', district: 'Petaling',
  area: { kind: 'district', key: 'Selangor|Petaling', label: 'Petaling', state: 'Selangor', district: 'Petaling' },
};
const budget = calculateBudget(profile);

describe('all districts', () => {
  it('never produces an unexplained zero-meal week (165 districts)', () => {
    let districts = 0;
    const unexplained: string[] = [];
    for (const [state, byDistrict] of Object.entries(data.states)) {
      for (const district of Object.keys(byDistrict)) {
        districts += 1;
        const catalog = districtCatalog(data, state, district);
        const coverage = recipeSlotCoverage(catalog);
        const noData = /no price data/i.test(catalog.note);
        if (!coverage.complete && !noData) {
          unexplained.push(`${state} / ${district}: ${catalog.note}`);
        }
        if (noData) expect(catalog.premises).toHaveLength(0);
      }
    }
    expect(districts).toBe(165);
    expect(unexplained).toEqual([]);
  });

  it('generates four priced meals a day and a non-empty basket in every district', { timeout: 30000 }, () => {
    for (const [state, byDistrict] of Object.entries(data.states)) {
      for (const district of Object.keys(byDistrict)) {
        const catalog = districtCatalog(data, state, district);
        const plan = generateWeekPlan(profile, budget, catalog, RECIPES);
        for (const day of plan.days.filter(candidate => !candidate.isCheat)) {
          expect(day.meals, `${state}/${district}/${day.day}`).toHaveLength(4);
          expect(day.meals.every(meal => meal.kcal > 0 && meal.ingredients.length > 0),
            `${state}/${district}/${day.day}`).toBe(true);
          expect(day.totalKcal, `${state}/${district}/${day.day}`).toBeGreaterThan(0);
        }
        const area: SelectedArea = {
          kind: 'district', key: `${state}|${district}`, label: district, state, district,
        };
        const areaShops = shopsForArea(area);
        // Tick every shop in this district: a non-empty selected pool is what
        // keeps thin districts from silently falling through to an RM 0 basket.
        const selectedCodes = areaShops.map(shop => shop.premiseCode);
        const basket = buildBasket(plan, catalog, selectedCodes, areaShops);
        expect(basket.grandTotal, `${state}/${district}`).toBeGreaterThan(0);
        expect(basket.sourceNote, `${state}/${district}`).toBe(catalog.note);
        // Arithmetic + selected-only invariants hold across all 165 districts.
        const round = (v: number) => Math.round((v + Number.EPSILON) * 100) / 100;
        expect(basket.grandTotal, `${state}/${district} sum of subtotals`)
          .toBe(round(basket.stores.reduce((sum, store) => sum + store.subtotal, 0)));
        expect(basket.grandTotal, `${state}/${district} confirmed + estimated`)
          .toBe(round(basket.confirmedTotal! + basket.estimatedTotal!));
        expect(Number.isFinite(basket.grandTotal)).toBe(true);
        expect(basket.grandTotal).toBeGreaterThanOrEqual(0);
        expect(basket.stores.map(store => store.premiseCode), `${state}/${district} selected only`)
          .toEqual(selectedCodes);
        expect(basket.unpriced).toEqual([...new Set(basket.unpriced)].sort());
      }
    }
  });
});
