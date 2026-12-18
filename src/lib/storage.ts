import type { Basket, Budget, HealthProfile, Profile, SelectedArea, WeekPlan, Weekday } from './types';

export const STORAGE_KEY = 'meal-planner';
export const STATE_VERSION = 2;

export interface ShoppingPreferences {
  area: SelectedArea | null;
  selectedCodes: number[];
  /** True after the user has opened the shopping list from the meal plan. */
  listCreated?: boolean;
}

export interface PlannerState {
  version: 3;
  model: 'legacy' | 'balanced';
  seed: number;
  profile: HealthProfile;
  shopping: ShoppingPreferences;
  plan: WeekPlan;
  cheatLog: Partial<Record<Weekday, number>>;
}

/** Everything needed to restore the app offline, pinned to a schema version. */
export interface AppState {
  version: 2;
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
const AREA_KINDS = ['postcode', 'town', 'district'] as const;

function isEnum<T extends string>(value: unknown, allowed: readonly T[]): boolean {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value);
}

function isInRange(value: unknown, min: number, max: number): boolean {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
}

/**
 * The version-2 contract requires the whole selected area: a closed kind, a
 * non-empty key/label, and the state/district derived from the chosen index
 * record. A malformed or partial area is never trusted on load.
 */
function isSelectedArea(value: unknown): boolean {
  return isRecord(value) &&
    isEnum(value.kind, AREA_KINDS) &&
    typeof value.key === 'string' && value.key.trim().length > 0 &&
    typeof value.label === 'string' && value.label.trim().length > 0 &&
    typeof value.state === 'string' && value.state.trim().length > 0 &&
    typeof value.district === 'string' && value.district.trim().length > 0;
}

function isHealthProfile(value: unknown): value is HealthProfile {
  return hasNumbers(value, ['age', 'weightKg', 'heightCm']) &&
    isRecord(value) &&
    isEnum(value.sex, SEXES) &&
    isEnum(value.activity, ACTIVITIES) &&
    isEnum(value.cheatDay, WEEKDAYS) &&
    isInRange(value.age, 18, 59) &&
    isInRange(value.weightKg, 30, 300) &&
    isInRange(value.heightCm, 100, 250);
}

function isProfile(value: unknown): value is Profile {
  return isRecord(value) && isSelectedArea(value.area) &&
    typeof value.state === 'string' && !!value.state.trim() &&
    typeof value.district === 'string' && !!value.district.trim() && isHealthProfile(value);
}

function isBudget(value: unknown): value is Budget {
  return hasNumbers(value, [
    'bmr', 'tdee', 'bmi', 'targetWeightKg', 'weeklyBudget',
    'cheatLimit', 'plannedDayTarget', 'weeksToGoal', 'floor',
  ]) && isRecord(value) &&
    typeof value.maintenance === 'boolean' &&
    isNullableString(value.warning);
}

function isMeal(value: unknown): boolean {
  return isRecord(value) && isEnum(value.slot, ['breakfast', 'lunch', 'dinner', 'supper']) &&
    typeof value.name === 'string' && typeof value.recipeId === 'string' && hasNumbers(value, ['kcal']) &&
    Array.isArray(value.ingredients) && value.ingredients.every(i =>
      isRecord(i) && typeof i.name === 'string' && hasNumbers(i, ['grams']) && Number(i.grams) >= 0);
}

function isWeekPlan(value: unknown): value is WeekPlan {
  return isRecord(value) &&
    Array.isArray(value.days) && value.days.every(d =>
      isRecord(d) && isEnum(d.day, WEEKDAYS) && typeof d.isCheat === 'boolean' &&
      hasNumbers(d, ['totalKcal', 'targetKcal']) && Array.isArray(d.meals) && d.meals.every(isMeal)) &&
    Array.isArray(value.warnings) && value.warnings.every(w => typeof w === 'string') &&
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
export function saveState(state: AppState | PlannerState): void {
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

/**
 * Promote a version-1 payload by synthesizing the required area from its
 * already-valid state/district. Nothing is regenerated: the stored plan and
 * basket still describe the same location.
 */
function migrateLegacy(value: unknown): unknown {
  if (!isRecord(value) || value.version !== 1) return value;
  const profile = value.profile;
  if (!isRecord(profile)) return value;
  const state = profile.state;
  const district = profile.district;
  if (typeof state !== 'string' || state.trim().length === 0 ||
      typeof district !== 'string' || district.trim().length === 0) {
    return value;
  }
  return {
    ...value,
    version: STATE_VERSION,
    profile: {
      ...profile,
      area: {
        kind: 'district',
        key: `${state}|${district}`,
        label: district,
        state,
        district,
      },
    },
  };
}

/** Missing, corrupt, incompatible or structurally invalid data is a fresh start. */
function readSnapshot(): unknown {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
  } catch {
    return null;
  }
}

export function loadState(): AppState | null {
  const migrated = migrateLegacy(readSnapshot());
  return isAppState(migrated) ? migrated : null;
}

export function loadPlannerState(): PlannerState | null {
  const saved = migrateLegacy(readSnapshot());
  if (isAppState(saved)) {
    const { area, state: _state, district: _district, ...profile } = saved.profile;
    const cheat = saved.plan.days.find(day => day.isCheat);
    let plan = saved.plan;
    if (cheat && saved.cheatLog[cheat.day] !== undefined && saved.cheatLog[cheat.day] !== plan.cheatLogKcal) {
      const cheatLogKcal = saved.cheatLog[cheat.day];
      const weeklyActualKcal = plan.days.reduce((n, d) => n + (d.isCheat ? 0 : d.totalKcal), cheatLogKcal);
      const delta = weeklyActualKcal - plan.budget.weeklyBudget;
      plan = { ...plan, cheatLogKcal, weeklyActualKcal,
        status: Math.abs(delta) <= plan.budget.weeklyBudget * 0.01 ? 'met' : delta > 0 ? 'over' : 'under' };
    }
    return { version: 3, model: 'legacy', seed: 0, profile, plan,
      shopping: { area, selectedCodes: [], listCreated: area !== null }, cheatLog: saved.cheatLog };
  }
  if (!isRecord(saved) || saved.version !== 3 ||
      (saved.model !== 'legacy' && saved.model !== 'balanced') ||
      typeof saved.seed !== 'number' || !Number.isSafeInteger(saved.seed) || saved.seed < 0 ||
      !isHealthProfile(saved.profile) || !isWeekPlan(saved.plan) || !isCheatLog(saved.cheatLog)) return null;
  const prefs = saved.shopping;
  if (!isRecord(prefs) || (prefs.area !== null && !isSelectedArea(prefs.area)) ||
      !Array.isArray(prefs.selectedCodes) || !prefs.selectedCodes.every(Number.isSafeInteger) ||
      (prefs.listCreated !== undefined && typeof prefs.listCreated !== 'boolean')) return null;
  return {
    ...saved,
    shopping: {
      area: prefs.area,
      selectedCodes: prefs.selectedCodes,
      listCreated: prefs.listCreated === true || prefs.area !== null,
    },
  } as unknown as PlannerState;
}
