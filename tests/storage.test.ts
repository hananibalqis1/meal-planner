// tests/storage.test.ts
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loadState, saveState } from '../src/lib/storage';
import type { AppState } from '../src/lib/storage';
import type { Basket, Budget, Profile, WeekPlan, Weekday } from '../src/lib/types';

const profile: Profile = {
  sex: 'male', age: 30, weightKg: 80, heightCm: 175,
  activity: 'moderate', cheatDay: 'sunday', state: 'Selangor', district: 'Petaling',
  area: { kind: 'district', key: 'Selangor|Petaling', label: 'Petaling', state: 'Selangor', district: 'Petaling' },
};

// Hand-written fixtures: nothing here is produced by the code under test.
const budget: Budget = {
  bmr: 1749, tdee: 2711, bmi: 26.1, targetWeightKg: 67.4,
  weeklyBudget: 15179, cheatLimit: 2711, plannedDayTarget: 2078,
  weeksToGoal: 28, floor: 1749, warning: null, maintenance: false,
};

const plan: WeekPlan = {
  days: [{
    day: 'monday', isCheat: false, targetKcal: 2078, totalKcal: 300,
    meals: [{
      slot: 'breakfast', recipeId: 'oats', name: 'Oats', kcal: 300,
      ingredients: [{ name: 'oats', grams: 40 }],
    }],
  }],
  budget,
  cheatLogKcal: 0,
  weeklyActualKcal: 300,
  status: 'under',
  targetMiss: null,
  warnings: [],
};

const basket: Basket = {
  stores: [{
    premiseCode: 1, premise: 'Test Store', address: '1 Jalan Test',
    premiseType: 'Hypermarket', asOf: '2026-11-25',
    lines: [{
      itemCode: 1, item: 'OATS', unit: '1kg', qty: 1,
      unitPrice: 10, lineTotal: 10, ingredient: 'oats',
    }],
    subtotal: 10,
  }],
  grandTotal: 10,
  unpriced: [],
  sourceNote: 'Test prices',
};

describe('versioned localStorage state', () => {
  beforeEach(() => localStorage.clear());

  it('round-trips state and ignores an old version', () => {
    const state: AppState = {
      version: 2, profile, budget, plan, basket,
      cheatLog: {} as Record<Weekday, number>,
    };
    saveState(state);
    expect(loadState()).toEqual(state);
    localStorage.setItem('meal-planner', JSON.stringify({ version: 0, profile }));
    expect(loadState()).toBeNull();
  });

  it('returns null when nothing has been saved', () => {
    expect(loadState()).toBeNull();
  });

  it('returns null when the stored JSON is corrupt', () => {
    localStorage.setItem('meal-planner', '{not valid json');
    expect(loadState()).toBeNull();
  });

  it('returns null for an incompatible future version', () => {
    localStorage.setItem('meal-planner', JSON.stringify({ version: 3, profile }));
    expect(loadState()).toBeNull();
  });

  it('returns null for a version-1 payload missing required state', () => {
    localStorage.setItem('meal-planner', JSON.stringify({ version: 1, profile }));
    expect(loadState()).toBeNull();
  });

  it('returns null for a structurally corrupt version-1 payload', () => {
    localStorage.setItem('meal-planner', JSON.stringify({
      version: 1, profile: {}, budget: {}, plan: {}, basket: {}, cheatLog: {},
    }));
    expect(loadState()).toBeNull();
  });

  it.each<[string, unknown]>([
    ['profile.sex', { version: 1, profile: { ...profile, sex: 'other' }, budget, plan, basket, cheatLog: {} }],
    ['profile.activity', { version: 1, profile: { ...profile, activity: 'superhuman' }, budget, plan, basket, cheatLog: {} }],
    ['profile.cheatDay', { version: 1, profile: { ...profile, cheatDay: 'funday' }, budget, plan, basket, cheatLog: {} }],
    ['profile.state', { version: 1, profile: { ...profile, state: 42 }, budget, plan, basket, cheatLog: {} }],
    ['profile.district', { version: 1, profile: { ...profile, district: '' }, budget, plan, basket, cheatLog: {} }],
    ['profile.age', { version: 1, profile: { ...profile, age: '30' }, budget, plan, basket, cheatLog: {} }],
    ['budget.bmi', { version: 1, profile, budget: { ...budget, bmi: '26.1' }, plan, basket, cheatLog: {} }],
    ['plan.warnings', { version: 1, profile, budget, plan: { ...plan, warnings: null }, basket, cheatLog: {} }],
    ['plan.days', { version: 1, profile, budget, plan: { ...plan, days: {} }, basket, cheatLog: {} }],
    ['plan.budget', { version: 1, profile, budget, plan: { ...plan, budget: {} }, basket, cheatLog: {} }],
    ['basket.stores', { version: 1, profile, budget, plan, basket: { ...basket, stores: {} }, cheatLog: {} }],
    ['basket.grandTotal', { version: 1, profile, budget, plan, basket: { ...basket, grandTotal: '10' }, cheatLog: {} }],
    ['basket.unpriced', { version: 1, profile, budget, plan, basket: { ...basket, unpriced: {} }, cheatLog: {} }],
    ['cheatLog', { version: 1, profile, budget, plan, basket, cheatLog: [] }],
  ])('returns null when %s has the wrong type', (_field, payload) => {
    localStorage.setItem('meal-planner', JSON.stringify(payload));
    expect(loadState()).toBeNull();
  });

  it('throws an actionable error when localStorage rejects a write', () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem')
      .mockImplementationOnce(() => { throw new DOMException('full', 'QuotaExceededError'); });
    const state: AppState = {
      version: 2, profile, budget, plan, basket,
      cheatLog: {} as Record<Weekday, number>,
    };
    try {
      expect(() => saveState(state)).toThrow(/could not save.*storage is full/i);
    } finally {
      spy.mockRestore();
    }
  });
});
