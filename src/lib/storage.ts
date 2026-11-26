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

const SEXES = ['male', 'female'] as const;
const ACTIVITIES = ['sedentary', 'light', 'moderate', 'active', 'veryActive'] as const;
const WEEKDAYS = [
  'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday',
] as const;

function isEnum<T extends string>(value: unknown, allowed: readonly T[]): boolean {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value);
}

function isInRange(value: unknown, min: number, max: number): boolean {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
}

function isProfile(value: unknown): value is Profile {
  return hasNumbers(value, ['age', 'weightKg', 'heightCm']) &&
    isRecord(value) &&
    isEnum(value.sex, SEXES) &&
    isEnum(value.activity, ACTIVITIES) &&
    isEnum(value.cheatDay, WEEKDAYS) &&
    typeof value.state === 'string' && value.state.trim().length > 0 &&
    typeof value.district === 'string' && value.district.trim().length > 0 &&
    isInRange(value.age, 18, 59) &&
    isInRange(value.weightKg, 30, 300) &&
    isInRange(value.heightCm, 100, 250);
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

/** Throws an actionable message so the UI can explain why persistence failed. */
export function saveState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (cause) {
    const reason = cause instanceof DOMException &&
      (cause.name === 'QuotaExceededError' || cause.code === 22)
      ? 'browser storage is full'
      : 'browser storage is blocked (check your privacy settings)';
    throw new Error(
      `Could not save your plan locally: ${reason}. Changes will be lost on reload.`,
      { cause },
    );
  }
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
