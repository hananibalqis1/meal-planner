// tests/storage.test.ts — versioned localStorage guard, v1->v2 area migration.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  loadState, loadPlannerState, saveState, STORAGE_KEY, STATE_VERSION,
} from '../src/lib/storage';
import type { AppState } from '../src/lib/storage';
import type { Basket, Budget, Profile, WeekPlan, Weekday } from '../src/lib/types';

const profile: Profile = {
  sex: 'male', age: 30, weightKg: 80, heightCm: 175,
  activity: 'moderate', cheatDay: 'sunday', state: 'Selangor', district: 'Petaling',
  area: {
    kind: 'district', key: 'Selangor|Petaling', label: 'Petaling',
    state: 'Selangor', district: 'Petaling',
  },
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

const cheatLog: Record<Weekday, number> = {
  monday: 0, tuesday: 0, wednesday: 250, thursday: 0,
  friday: 0, saturday: 0, sunday: 0,
};

describe('versioned localStorage state', () => {
  beforeEach(() => localStorage.clear());

  it('round-trips a version 2 state', () => {
    const state: AppState = {
      version: STATE_VERSION, profile, budget, plan, basket, cheatLog,
    };
    saveState(state);
    expect(loadState()).toEqual(state);
    const migrated = loadPlannerState()!;
    expect(migrated.model).toBe('legacy');
    expect(migrated.plan).toEqual(plan);
    expect(migrated.cheatLog).toEqual(cheatLog);
    expect(migrated.shopping).toEqual({ area: profile.area, selectedCodes: [], listCreated: true });
    saveState(migrated);
    expect(loadPlannerState()).toEqual(migrated);
  });

  it('returns null when nothing has been saved', () => {
    expect(loadState()).toBeNull();
  });

  it('rejects a broken nested meal before the planner or shopping view consumes it', () => {
    const brokenPlan = { ...plan, days: [{ ...plan.days[0], meals: [null] }] };
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 3, model: 'balanced', seed: 0,
      shopping: { area: null, selectedCodes: [] }, plan: brokenPlan, profile, cheatLog: {} }));
    expect(loadPlannerState()).toBeNull();
  });

  it('returns null when the stored JSON is corrupt', () => {
    localStorage.setItem(STORAGE_KEY, '{not valid json');
    expect(loadState()).toBeNull();
  });

  it('rejects an unknown future version', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 3, profile }));
    expect(loadState()).toBeNull();
  });

  it('migrates a legacy version 1 payload without losing data', () => {
    // Emulate a genuine v1 payload: no area field, with Perlis / Kangar context.
    const { area: _area, ...legacyProfile } = {
      ...profile, state: 'Perlis', district: 'Kangar',
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      version: 1, profile: legacyProfile, budget, plan, basket, cheatLog,
    }));

    const loaded = loadState();
    expect(loaded).not.toBeNull();
    expect(loaded?.version).toBe(2);
    expect(loaded?.plan).toEqual(plan);
    expect(loaded?.basket).toEqual(basket);
    expect(loaded?.cheatLog).toEqual(cheatLog);
    expect(loaded?.profile.state).toBe('Perlis');
    expect(loaded?.profile.district).toBe('Kangar');
    expect(loaded?.profile.area).toEqual({
      kind: 'district', key: 'Perlis|Kangar', label: 'Kangar',
      state: 'Perlis', district: 'Kangar',
    });
  });

  it('returns null for a version-1 payload missing required state', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, profile }));
    expect(loadState()).toBeNull();
  });

  it('returns null for a structurally corrupt version-1 payload', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      version: 1, profile: {}, budget: {}, plan: {}, basket: {}, cheatLog: {},
    }));
    expect(loadState()).toBeNull();
  });

  it.each<[string, unknown]>([
    ['profile.area.kind', { version: 2, profile: { ...profile, area: { ...profile.area, kind: 'city' } }, budget, plan, basket, cheatLog }],
    ['profile.area.key', { version: 2, profile: { ...profile, area: { ...profile.area, key: 42 } }, budget, plan, basket, cheatLog }],
    ['profile.area.label', { version: 2, profile: { ...profile, area: { ...profile.area, label: '' } }, budget, plan, basket, cheatLog }],
    ['profile.area', { version: 2, profile: { ...profile, area: null }, budget, plan, basket, cheatLog }],
    ['profile.sex', { version: 2, profile: { ...profile, sex: 'other' }, budget, plan, basket, cheatLog }],
    ['profile.activity', { version: 2, profile: { ...profile, activity: 'superhuman' }, budget, plan, basket, cheatLog }],
    ['profile.cheatDay', { version: 2, profile: { ...profile, cheatDay: 'funday' }, budget, plan, basket, cheatLog }],
    ['profile.state', { version: 2, profile: { ...profile, state: 42 }, budget, plan, basket, cheatLog }],
    ['profile.district', { version: 2, profile: { ...profile, district: '' }, budget, plan, basket, cheatLog }],
    ['profile.age', { version: 2, profile: { ...profile, age: '30' }, budget, plan, basket, cheatLog }],
    ['budget.bmi', { version: 2, profile, budget: { ...budget, bmi: '26.1' }, plan, basket, cheatLog }],
    ['plan.warnings', { version: 2, profile, budget, plan: { ...plan, warnings: null }, basket, cheatLog }],
    ['plan.days', { version: 2, profile, budget, plan: { ...plan, days: {} }, basket, cheatLog }],
    ['plan.budget', { version: 2, profile, budget, plan: { ...plan, budget: {} }, basket, cheatLog }],
    ['basket.stores', { version: 2, profile, budget, plan, basket: { ...basket, stores: {} }, cheatLog }],
    ['basket.grandTotal', { version: 2, profile, budget, plan, basket: { ...basket, grandTotal: '10' }, cheatLog }],
    ['basket.unpriced', { version: 2, profile, budget, plan, basket: { ...basket, unpriced: {} }, cheatLog }],
    ['cheatLog', { version: 2, profile, budget, plan, basket, cheatLog: [] }],
  ])('returns null when %s has the wrong type', (_field, payload) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    expect(loadState()).toBeNull();
  });

  it('throws an actionable error when localStorage rejects a write', () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem')
      .mockImplementationOnce(() => { throw new DOMException('full', 'QuotaExceededError'); });
    const state: AppState = {
      version: STATE_VERSION, profile, budget, plan, basket, cheatLog,
    };
    try {
      expect(() => saveState(state)).toThrow(/could not save.*storage is full/i);
    } finally {
      spy.mockRestore();
    }
  });
});
