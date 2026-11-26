import { describe, it, expect } from 'vitest';
import { gramsForUnit, ingredientKcal, purchaseGrams, recipeKcal } from '../src/lib/nutrition';
import { ALIAS_GRAMS_PER_UNIT, ITEM_ALIASES } from '../src/data/item-aliases';
import { nutrition } from '../src/data/nutrition';
import { RECIPES } from '../src/data/recipes';
import type { MealSlot, ProteinFamily } from '../src/lib/types';

// The 132 item codes present in src/data/generated/prices.json (also listed in
// .superpowers/sdd/meal-planner-implementation-plan/available-items.txt).
const AVAILABLE_CODES = new Set([
  1, 2, 9, 10, 11, 16, 18, 19, 20, 21, 22, 24, 25, 26, 27, 38, 39, 43, 47, 55,
  92, 93, 94, 96, 97, 98, 101, 102, 103, 104, 105, 109, 114, 129, 131, 132, 191,
  193, 224, 246, 254, 260, 263, 266, 267, 716, 849, 850, 861, 904, 918, 992,
  1086, 1087, 1088, 1089, 1090, 1091, 1093, 1094, 1095, 1100, 1101, 1109, 1110,
  1111, 1131, 1132, 1142, 1151, 1367, 1369, 1391, 1396, 1412, 1440, 1441, 1442,
  1443, 1444, 1445, 1458, 1475, 1476, 1479, 1481, 1482, 1483, 1491, 1492, 1554,
  1555, 1556, 1559, 1582, 1583, 1584, 1585, 1588, 1589, 1590, 1595, 1596, 1597,
  1598, 1600, 1601, 1602, 1610, 1611, 1612, 1825, 1826, 1832, 1919, 1929, 1931,
  1937, 1938, 1939, 1940, 1941, 1942, 1955, 1960, 1964, 2003, 2020, 2045, 2068,
  2087, 2107,
]);

describe('nutrition data', () => {
  it('computes kcal from grams per 100g', () => {
    expect(ingredientKcal('chicken breast', 200)).toBe(240); // 120 kcal/100g
  });
  it('derives recipe kcal from its ingredients', () => {
    const r = RECIPES.find(r => r.id === 'nasi-lemak-ayam')!;
    expect(r.kcalPerServing).toBe(recipeKcal(r));
    expect(r.kcalPerServing).toBeGreaterThan(0);
  });
  it('maps a canonical ingredient to several item codes for pack sizes', () => {
    expect(ITEM_ALIASES['rice'].length).toBeGreaterThan(1);
  });
  it('converts cooked rice grams to raw purchase grams and leaves other ingredients unchanged', () => {
    expect(purchaseGrams('rice', 200)).toBe(80);
    expect(purchaseGrams('chicken breast', 200)).toBe(200);
  });
  it('uses only catalogue-available ingredients', () => {
    const names = RECIPES.flatMap(r => r.ingredients.map(i => i.name));
    expect(names).not.toContain('apple');
    expect(names).not.toContain('brown rice');
    expect(names).not.toContain('olive oil');
    expect(names).not.toContain('tofu');
    expect(names).not.toContain('tempeh');
  });
});

describe('nutrition and alias integrity', () => {
  it('pins every alias code to a priced item in the generated snapshot', () => {
    const codes = Object.values(ITEM_ALIASES).flat();
    expect(codes.length).toBeGreaterThan(0);
    expect(codes.every(code => AVAILABLE_CODES.has(code))).toBe(true);
  });

  it('covers every recipe ingredient with both nutrition and an alias', () => {
    for (const r of RECIPES) {
      for (const i of r.ingredients) {
        expect(nutrition[i.name], `${r.id}: ${i.name}`).toBeDefined();
        expect(ITEM_ALIASES[i.name], `${r.id}: ${i.name}`).toBeDefined();
        expect(ITEM_ALIASES[i.name].length, `${r.id}: ${i.name}`).toBeGreaterThan(0);
        expect(i.grams).toBeGreaterThan(0);
      }
    }
  });

  it('provides kcal per serving for every template and covers all slots and protein families', () => {
    expect(RECIPES.length).toBeGreaterThanOrEqual(24);
    expect(RECIPES.length).toBeLessThanOrEqual(30);
    expect(new Set(RECIPES.map(r => r.id)).size).toBe(RECIPES.length);
    for (const r of RECIPES) {
      expect(r.kcalPerServing).toBe(recipeKcal(r));
      expect(r.note.length).toBeGreaterThan(0);
      expect(r.tags.length).toBeGreaterThan(0);
      expect(r.slots.length).toBeGreaterThan(0);
    }
    const slots = new Set<MealSlot>(RECIPES.flatMap(r => r.slots));
    expect([...slots].sort()).toEqual(['breakfast', 'dinner', 'lunch', 'supper']);
    const families = new Set<ProteinFamily>(RECIPES.map(r => r.proteinFamily));
    expect([...families].sort()).toEqual([
      'chicken', 'egg', 'fish', 'legume', 'redMeat', 'seafood',
    ]);
    for (const family of families) {
      const mains = RECIPES.filter(r => r.proteinFamily === family &&
        r.slots.some(s => s === 'lunch' || s === 'dinner'));
      expect(mains.length, String(family)).toBeGreaterThanOrEqual(2);
    }
  });

  it('resolves gram overrides for piece units and rejects unknown units', () => {
    expect(gramsForUnit('egg', '1 biji')).toBe(65);
    expect(gramsForUnit('egg', '30 biji')).toBe(1950);
    expect(gramsForUnit('sardine canned', '1 tin')).toBe(240);
    expect(gramsForUnit('egg', '1kg')).toBeNull();
    expect(gramsForUnit('unknown ingredient', '1 biji')).toBeNull();
    expect(ALIAS_GRAMS_PER_UNIT['egg']).toBeDefined();
  });

  it('records a source note on every nutrition entry', () => {
    expect(Object.keys(nutrition).length).toBeGreaterThanOrEqual(50);
    for (const [name, entry] of Object.entries(nutrition)) {
      expect(entry.source, name).toBeTruthy();
      expect(entry.kcalPer100g, name).toBeGreaterThanOrEqual(0);
    }
  });
});
