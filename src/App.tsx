import { useState } from 'react';
import Dashboard from './components/Dashboard';
import Onboarding from './components/Onboarding';
import Settings from './components/Settings';
import ShoppingList from './components/ShoppingList';
import WeekPlanView from './components/WeekPlan';
import { RECIPES } from './data/recipes';
import prices from './data/generated/prices.json';
import { buildBasket } from './lib/basket';
import { districtCatalog } from './lib/catalog';
import { generateWeekPlan } from './lib/plan';
import { calculateBudget } from './lib/profile';
import { loadState, saveState } from './lib/storage';
import type { AppState } from './lib/storage';
import type { PriceData, Profile, WeekPlan, Weekday } from './lib/types';

const data = prices as PriceData;
const EMPTY_CHEAT_LOG: Record<Weekday, number> = {
  monday: 0, tuesday: 0, wednesday: 0, thursday: 0,
  friday: 0, saturday: 0, sunday: 0,
};

export default function App() {
  const [state, setState] = useState<AppState | null>(() => loadState());
  // Settings regenerates the whole week; bumping this (with the cheat day in
  // the key) remounts WeekPlanView so its locally seeded log cannot go stale.
  const [planVersion, setPlanVersion] = useState(0);
  const [saveError, setSaveError] = useState<string | null>(null);
  // Ephemeral store selection: React state only, never part of the saved AppState (D-04).
  const [selectedCodes, setSelectedCodes] = useState<number[]>([]);

  const persist = (next: AppState): void => {
    // Keep the in-memory plan usable even when the browser refuses to store it.
    setState(next);
    try {
      saveState(next);
      setSaveError(null);
    } catch (cause) {
      setSaveError(cause instanceof Error ? cause.message : String(cause));
    }
  };

  const start = (profile: Profile): void => {
    const budget = calculateBudget(profile);
    const catalog = districtCatalog(data, profile.state, profile.district);
    const plan = generateWeekPlan(profile, budget, catalog, RECIPES);
    const basket = buildBasket(plan, catalog);
    persist({
      version: 2, profile, budget, plan, basket,
      cheatLog: { ...EMPTY_CHEAT_LOG },
    });
  };

  const handlePlanChange = (plan: WeekPlan, cheatLog: Record<Weekday, number>): void => {
    if (!state) return;
    const catalog = districtCatalog(data, state.profile.state, state.profile.district);
    const basket = buildBasket(plan, catalog);
    const movedDay = plan.days.find(day => day.isCheat)?.day;
    const cheatDayChanged = movedDay !== undefined && movedDay !== state.profile.cheatDay;
    const profile = cheatDayChanged
      ? { ...state.profile, cheatDay: movedDay as Weekday }
      : state.profile;
    // Only a real cheat-day move remounts WeekPlanView; logging must not reset
    // its locally held kcal input on every keystroke.
    if (cheatDayChanged) setPlanVersion(version => version + 1);
    persist({ ...state, profile, plan, basket, cheatLog });
  };

  const handleSettingsChange = (profile: Profile): void => {
    if (!state) return;
    const budget = calculateBudget(profile);
    const catalog = districtCatalog(data, profile.state, profile.district);
    const plan = generateWeekPlan(profile, budget, catalog, RECIPES);
    const basket = buildBasket(plan, catalog);
    // The dialog promises a log reset only for cheat-day/location changes.
    const regenerates =
      profile.cheatDay !== state.profile.cheatDay ||
      profile.area.key !== state.profile.area.key ||
      profile.state !== state.profile.state ||
      profile.district !== state.profile.district;
    if (regenerates) setPlanVersion(version => version + 1);
    persist({
      version: 2, profile, budget, plan, basket,
      cheatLog: regenerates ? { ...EMPTY_CHEAT_LOG } : state.cheatLog,
    });
  };

  if (!state) {
    return (
      <Onboarding
        onComplete={start}
        selectedCodes={selectedCodes}
        onSelectionChange={setSelectedCodes}
      />
    );
  }

  const catalog = districtCatalog(data, state.profile.state, state.profile.district);
  return (
    <>
      {saveError !== null && <p className="storage-error" role="alert">{saveError}</p>}
      <Dashboard budget={state.budget} plan={state.plan} />
      <WeekPlanView
        key={`${state.profile.cheatDay}-${planVersion}`}
        plan={state.plan}
        profile={state.profile}
        budget={state.budget}
        catalog={catalog}
        onChange={handlePlanChange}
      />
      <ShoppingList basket={state.basket} />
      <Settings
        profile={state.profile}
        catalog={catalog}
        onChange={handleSettingsChange}
        selectedCodes={selectedCodes}
        onSelectionChange={setSelectedCodes}
      />
    </>
  );
}
