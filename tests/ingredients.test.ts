import { describe, expect, it } from 'vitest';
import {
  aggregateIngredients,
  aggregateWeekIngredients,
  weeklyBuyItems,
} from '../src/lib/ingredients';
import type { WeekPlan } from '../src/lib/types';

const meal = (ingredients: Array<{ name: string; quantity: number; unit: string }>) => ({
  ingredients,
});

describe('ingredient aggregation', () => {
  it('deduplicates ingredient names and converts compatible weight units', () => {
    expect(aggregateIngredients([
      meal([{ name: 'eggs', quantity: 2, unit: 'egg' }]),
      meal([{ name: 'Eggs', quantity: 3, unit: 'egg' }]),
      meal([{ name: 'rice', quantity: 500, unit: 'g' }]),
      meal([{ name: 'rice', quantity: 1, unit: 'kg' }]),
    ])).toEqual([
      {
        name: 'Eggs',
        quantity: 5,
        unit: 'egg',
        unitConflict: false,
        incompatibleUnits: [],
      },
      {
        name: 'Rice',
        quantity: 1.5,
        unit: 'kg',
        unitConflict: false,
        incompatibleUnits: [],
      },
    ]);
  });

  it('keeps incompatible units separate and flags both lines', () => {
    expect(aggregateIngredients([
      meal([{ name: 'rice', quantity: 500, unit: 'g' }]),
      meal([{ name: 'rice', quantity: 2, unit: 'cup' }]),
    ])).toEqual([
      {
        name: 'Rice',
        quantity: 500,
        unit: 'g',
        unitConflict: true,
        incompatibleUnits: ['cup'],
      },
      {
        name: 'Rice',
        quantity: 2,
        unit: 'cup',
        unitConflict: true,
        incompatibleUnits: ['g'],
      },
    ]);
  });

  it('aggregates every meal in the current plan and no other plan data', () => {
    const plan = {
      days: [
        { meals: [{ ingredients: [{ name: 'oats', grams: 40 }] }] },
        { meals: [{ ingredients: [{ name: 'oats', grams: 60 }] }] },
      ],
    } as Pick<WeekPlan, 'days'>;

    expect(aggregateWeekIngredients(plan)).toEqual([
      {
        name: 'Oats',
        quantity: 100,
        unit: 'g',
        unitConflict: false,
        incompatibleUnits: [],
      },
    ]);
  });
});

describe('weeklyBuyItems', () => {
  const week = (entries: Array<[string, number]>) => ({
    days: [{
      meals: entries.map(([name, grams]) => ({ ingredients: [{ name, grams }] })),
    }],
  }) as Pick<WeekPlan, 'days'>;

  it('shows counted pieces rounded up for banana, egg, and pineapple', () => {
    expect(weeklyBuyItems(week([
      ['banana', 100], ['banana', 100],
      ['egg', 65], ['egg', 10],
      ['pineapple', 100],
    ]))).toEqual([
      { name: 'Banana', amount: '2 pcs' },
      { name: 'Egg', amount: '2 pcs' },
      { name: 'Pineapple', amount: '1 pc' },
    ]);
  });

  it('shows tins rounded up and litres/millilitres for milk and coconut milk', () => {
    expect(weeklyBuyItems(week([
      ['sardine canned', 300],
      ['milk', 1500],
      ['coconut milk', 500],
    ]))).toEqual([
      { name: 'Coconut milk', amount: '500 ml' },
      { name: 'Milk', amount: '1.5 L' },
      { name: 'Sardine canned', amount: '2 tins' },
    ]);
  });

  it('converts cooked rice to purchase grams and shows kg/g for weighed items', () => {
    expect(weeklyBuyItems(week([
      ['rice', 2500],
      ['chicken breast', 600],
      ['sugar', 100],
    ]))).toEqual([
      { name: 'Chicken breast', amount: '600 g' },
      { name: 'Rice', amount: '1 kg' },
      { name: 'Sugar', amount: '100 g' },
    ]);
  });

  it('sorts A-Z and leaves unknown ingredients with no amount', () => {
    expect(weeklyBuyItems(week([
      ['sugar', 100],
      ['fish sauce', 50],
      ['oats', 80],
    ]))).toEqual([
      { name: 'Fish sauce', amount: null },
      { name: 'Oats', amount: '80 g' },
      { name: 'Sugar', amount: '100 g' },
    ]);
  });

  it('returns name-only for prototype-named unknown ingredients instead of throwing', () => {
    expect(weeklyBuyItems(week([
      ['constructor', 50],
      ['__proto__', 50],
    ]))).toEqual([
      { name: '__proto__', amount: null },
      { name: 'Constructor', amount: null },
    ]);
  });

  it('shows counted vegetables in pieces', () => {
    expect(weeklyBuyItems(week([
      ['tomato', 130],
      ['carrot', 60],
    ]))).toEqual([
      { name: 'Carrot', amount: '1 pc' },
      { name: 'Tomato', amount: '2 pcs' },
    ]);
  });
});
