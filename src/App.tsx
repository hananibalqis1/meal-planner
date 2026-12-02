import { useMemo, useState } from 'react';
import Dashboard from './components/Dashboard';
import Onboarding from './components/Onboarding';
import Settings from './components/Settings';
import ShoppingList from './components/ShoppingList';
import WeekPlanView from './components/WeekPlan';
import { RECIPES } from './data/recipes';
import { buildBasket, safeBasket } from './lib/basket';
import { districtCatalog } from './lib/catalog';
import { generateWeekPlan } from './lib/plan';
import { priceData } from './lib/price-data';
import { calculateBudget } from './lib/profile';
import { shopsForArea, shopsForCodes } from './lib/shops';
import { loadState, saveState, STATE_VERSION } from './lib/storage';
import type { AppState } from './lib/storage';
import type { Basket, Profile, WeekPlan, Weekday } from './lib/types';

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

  // All hooks run unconditionally. The rendered basket is derived at render
  // time, so a selection change recomputes ONLY the basket and never reads a
  // stale `selectedCodes` from a submit handler (D-07, research Pitfall 2).
  const areaShops = useMemo(
    () => (state ? shopsForArea(state.profile.area) : []),
    [state?.profile.area],
  );
  const catalog = useMemo(
    () => districtCatalog(priceData, state?.profile.state ?? '', state?.profile.district ?? ''),
    [state?.profile.state, state?.profile.district],
  );
  const selectedShops = useMemo(
    () => shopsForCodes(selectedCodes)
      .filter(shop => areaShops.some(a => a.premiseCode === shop.premiseCode)),
    [selectedCodes, areaShops],
  );
  const basket = useMemo<Basket | null>(() => {
    if (!state) return null;
    try {
      return buildBasket(state.plan, catalog, selectedCodes, areaShops);
    } catch {
      return null; // -> ShoppingList role="alert"; never raw exception text
    }
  }, [state?.plan, catalog, selectedCodes, areaShops]);
  const planEmpty = !state ||
    !state.plan.days.some(day => day.meals.some(meal => meal.ingredients.length > 0));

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
    const localCatalog = districtCatalog(priceData, profile.state, profile.district);
    const plan = generateWeekPlan(profile, budget, localCatalog, RECIPES);
    // Persisted basket is schema-compat only; the rendered basket is derived above.
    const persisted = safeBasket(plan, localCatalog, selectedCodes, shopsForArea(profile.area));
    persist({
      version: STATE_VERSION, profile, budget, plan, basket: persisted,
      cheatLog: { ...EMPTY_CHEAT_LOG },
    });
  };

  const handlePlanChange = (plan: WeekPlan, cheatLog: Record<Weekday, number>): void => {
    if (!state) return;
    const localCatalog = districtCatalog(priceData, state.profile.state, state.profile.district);
    const persisted = safeBasket(
      plan, localCatalog, selectedCodes, shopsForArea(state.profile.area),
    );
    const movedDay = plan.days.find(day => day.isCheat)?.day;
    const cheatDayChanged = movedDay !== undefined && movedDay !== state.profile.cheatDay;
    const profile = cheatDayChanged
      ? { ...state.profile, cheatDay: movedDay as Weekday }
      : state.profile;
    // Only a real cheat-day move remounts WeekPlanView; logging must not reset
    // its locally held kcal input on every keystroke.
    if (cheatDayChanged) setPlanVersion(version => version + 1);
    persist({ ...state, profile, plan, basket: persisted, cheatLog });
  };

  const handleSettingsChange = (profile: Profile): void => {
    if (!state) return;
    const budget = calculateBudget(profile);
    const localCatalog = districtCatalog(priceData, profile.state, profile.district);
    const plan = generateWeekPlan(profile, budget, localCatalog, RECIPES);
    // Settings.selectArea calls onSelectionChange([]) then onChange in one
    // submit: reading `selectedCodes` here would be stale. The persisted value
    // is unused for rendering, so an empty-ticked schema-compat basket is safe.
    const persisted = safeBasket(plan, localCatalog, [], shopsForArea(profile.area));
    // The dialog promises a log reset only for cheat-day/location changes.
    const regenerates =
      profile.cheatDay !== state.profile.cheatDay ||
      profile.area.key !== state.profile.area.key ||
      profile.state !== state.profile.state ||
      profile.district !== state.profile.district;
    if (regenerates) setPlanVersion(version => version + 1);
    persist({
      version: STATE_VERSION, profile, budget, plan, basket: persisted,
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
      <ShoppingList
        basket={basket}
        hasArea={!!state.profile.area}
        areaShopCount={areaShops.length}
        selectedCount={selectedShops.length}
        planEmpty={planEmpty}
      />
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
