import type { Basket, Budget, Profile, WeekPlan, Weekday } from './types';

export const STORAGE_KEY = 'meal-planner';
export const STATE_VERSION = 1;

/** Everything needed to restore the app offline, pinned to a schema version. */
export interface AppState {
  version: 1;
  profile: Profile;
  budget: Budget;
  plan: WeekPlan;
  basket: Basket;
  cheatLog: Record<Weekday, number>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasNumbers(value: unknown, keys: readonly string[]): boolean {
  if (!isRecord(value)) return false;
  return keys.every(key => {
    const item = value[key];
    return typeof item === 'number' && Number.isFinite(item);
  });
}

function isNullableString(value: unknown): boolean {
  return value === null || typeof value === 'string';
}

function isProfile(value: unknown): value is Profile {
  return hasNumbers(value, ['age', 'weightKg', 'heightCm']);
}

function isBudget(value: unknown): value is Budget {
  return hasNumbers(value, [
    'bmr', 'tdee', 'bmi', 'targetWeightKg', 'weeklyBudget',
    'cheatLimit', 'plannedDayTarget', 'weeksToGoal', 'floor',
  ]) && isRecord(value) &&
    typeof value.maintenance === 'boolean' &&
    isNullableString(value.warning);
}

function isWeekPlan(value: unknown): value is WeekPlan {
  return isRecord(value) &&
    Array.isArray(value.days) &&
    Array.isArray(value.warnings) &&
    hasNumbers(value, ['cheatLogKcal', 'weeklyActualKcal']) &&
    isBudget(value.budget) &&
    typeof value.status === 'string' &&
    isNullableString(value.targetMiss);
}

function isBasket(value: unknown): value is Basket {
  return isRecord(value) &&
    Array.isArray(value.stores) &&
    Array.isArray(value.unpriced) &&
    typeof value.grandTotal === 'number' &&
    Number.isFinite(value.grandTotal) &&
    typeof value.sourceNote === 'string';
}

function isCheatLog(value: unknown): value is Record<Weekday, number> {
  return isRecord(value) &&
    Object.values(value).every(kcal => typeof kcal === 'number' && Number.isFinite(kcal));
}

/** Guards the whole versioned shape so a parseable-but-broken payload is discarded. */
function isAppState(value: unknown): value is AppState {
  return isRecord(value) &&
    value.version === STATE_VERSION &&
    isProfile(value.profile) &&
    isBudget(value.budget) &&
    isWeekPlan(value.plan) &&
    isBasket(value.basket) &&
    isCheatLog(value.cheatLog);
}

export function saveState(state: AppState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

/** Missing, corrupt, incompatible or structurally invalid data is a fresh start. */
export function loadState(): AppState | null {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw === null) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  return isAppState(parsed) ? parsed : null;
}
