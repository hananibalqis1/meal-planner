import { describe, expect, it } from 'vitest';
import {
  aggregateIngredients,
  aggregateWeekIngredients,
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
