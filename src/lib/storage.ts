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
  return typeof value === 'object' && value !== null;
}

export function saveState(state: AppState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

/** Missing, corrupt or incompatible data is treated as a fresh start. */
export function loadState(): AppState | null {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw === null) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isRecord(parsed) || parsed.version !== STATE_VERSION) return null;
  for (const key of ['profile', 'budget', 'plan', 'basket', 'cheatLog']) {
    if (!isRecord(parsed[key])) return null;
  }
  return parsed as unknown as AppState;
}
