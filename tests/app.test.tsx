// End-to-end persistence flow: onboarding -> move cheat day -> reload -> body-stat save.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../src/App';
import { titleCaseLabel } from '../src/lib/display';
import { shopsForArea } from '../src/lib/shops';
import { STORAGE_KEY } from '../src/lib/storage';
import type { AppState } from '../src/lib/storage';
import type { SelectedArea, Weekday } from '../src/lib/types';

/** The deterministic default area the fresh Onboarding host uses before any search. */
const DEFAULT_AREA: SelectedArea = {
  kind: 'district',
  key: 'Johor|Batu Pahat',
  label: 'Batu Pahat',
  state: 'Johor',
  district: 'Batu Pahat',
};

/** G-04-6 / amend-area-only: choose the default district through the real picker. */
async function chooseDefaultArea(user: ReturnType<typeof userEvent.setup>): Promise<void> {
  await user.type(screen.getByLabelText(/search area by postcode or town/i), 'Batu Pahat');
  await user.click(screen.getByRole('option', { name: /Batu Pahat.*Johor.*District area/ }));
}

afterEach(() => {
  cleanup();
  localStorage.clear();
});

function savedState(): AppState {
  const raw = localStorage.getItem(STORAGE_KEY);
  expect(raw).not.toBeNull();
  return JSON.parse(raw as string) as AppState;
}

function weekRegion() {
  return within(screen.getByRole('region', { name: 'Week plan' }));
}

/** The confirmed cheat day is Wednesday; assert its table row, not a card. */
function wednesdayCheatRow(week: ReturnType<typeof weekRegion>): HTMLElement {
  const row = week.getByRole('rowheader', { name: /Wednesday/i }).closest('tr')!;
  expect(row).toHaveAttribute('data-cheat', 'true');
  expect(row).toHaveTextContent('Wednesday');
  return row;
}

describe('App state persistence', () => {
  it('keeps a moved cheat day and its log through reload and a later body-stat save', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);
    await chooseDefaultArea(user);
    await user.click(screen.getByRole('button', { name: 'Start my plan' }));

    let week = weekRegion();
    await user.selectOptions(week.getByLabelText(/cheat day/i), 'wednesday');
    await user.click(week.getByRole('button', { name: /move and reset log/i }));
    week = weekRegion(); // the cheat-day change intentionally remounts the view
    wednesdayCheatRow(week);

    await user.type(week.getByLabelText(/cheat kcal/i), '2500');
    expect(savedState().profile.cheatDay).toBe('wednesday');
    expect(savedState().cheatLog.wednesday).toBe(2500);

    // Simulate a browser reload: the persisted state is the only source of truth.
    unmount();
    render(<App />);
    week = weekRegion();
    expect(week.getByLabelText(/cheat day/i)).toHaveValue('wednesday');
    wednesdayCheatRow(week);
    expect(week.getByLabelText(/cheat kcal/i)).toHaveValue(2500);

    // A body-stat-only edit must not move the cheat day back or wipe the log.
    const settings = within(screen.getByRole('region', { name: 'Settings' }));
    await user.clear(settings.getByLabelText(/weight/i));
    await user.type(settings.getByLabelText(/weight/i), '79');
    await user.click(settings.getByRole('button', { name: /save settings/i }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    const state = savedState();
    expect(state.profile.cheatDay).toBe('wednesday');
    expect(state.profile.weightKg).toBe(79);
    expect(state.cheatLog.wednesday).toBe(2500);
    expect(state.plan.days.find(day => day.isCheat)?.day).toBe('wednesday' as Weekday);
    week = weekRegion();
    wednesdayCheatRow(week);
    expect(week.getByLabelText(/cheat kcal/i)).toHaveValue(2500);
  });

  it('saves a leading-zero postcode selection through the existing onboarding submit', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByLabelText(/search area by postcode or town/i), '01000');
    const row = screen.getByRole('option', { name: /01000.*Perlis.*Kangar/i });
    await user.click(row);

    // Selection only changes the draft; the submit below is the sole save trigger.
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();

    await user.click(screen.getByRole('button', { name: /start my plan/i }));
    const state = savedState();
    expect(state.version).toBe(2);
    const { profile } = state;
    expect(profile.area.kind).toBe('postcode');
    expect(profile.area.key).toBe('01000');
    expect(profile.state).toBe('Perlis');
    expect(profile.district).toBe('Kangar');
  });

  it('persists the deterministic default area on a fresh Start my plan', async () => {
    const user = userEvent.setup();
    render(<App />);

    // G-04-6 / amend-area-only: the app default is a preview fallback, not a submit.
    expect(screen.getByRole('button', { name: 'Choose your area' })).toBeDisabled();
    await chooseDefaultArea(user);
    expect(screen.getByRole('button', { name: 'Start my plan' })).toBeEnabled();

    // A ticked shop is permitted but stays pricing-only, never a generation gate.
    const shop = shopsForArea(DEFAULT_AREA)[0];
    const name = `Select ${titleCaseLabel(shop.premise)} — ${titleCaseLabel(shop.address)}`;
    await user.click(screen.getByRole('checkbox', { name }));
    await user.click(screen.getByRole('button', { name: 'Start my plan' }));

    const state = savedState();
    expect(state.version).toBe(2);
    expect(state.profile.area).not.toBeNull();
    expect(state.profile.area.key).toBe('Johor|Batu Pahat');
    expect(state.profile.area.state.length).toBeGreaterThan(0);
    expect(state.profile.area.district.length).toBeGreaterThan(0);
    expect(state.profile.state).toBe('Johor');
    expect(state.profile.district).toBe('Batu Pahat');
  });

  it('restores the chosen area, state and district from the persisted payload after reload', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);

    await user.type(screen.getByLabelText(/search area by postcode or town/i), '01000');
    await user.click(screen.getByRole('option', { name: /01000.*Perlis.*Kangar/i }));
    await user.click(screen.getByRole('button', { name: /start my plan/i }));

    const saved = savedState();
    expect(saved.profile.area.key).toBe('01000');
    expect(saved.profile.state).toBe('Perlis');
    expect(saved.profile.district).toBe('Kangar');

    // Simulate a reload: the persisted payload is the only source of truth.
    unmount();
    render(<App />);

    const settings = within(screen.getByRole('region', { name: 'Settings' }));
    await user.type(settings.getByLabelText(/search area by postcode or town/i), '01000');
    expect(settings.getByRole('option', { name: /01000.*Perlis.*Kangar/i }))
      .toHaveAttribute('aria-selected', 'true');
    const reloaded = savedState();
    expect(reloaded.profile.area.key).toBe('01000');
    expect(reloaded.profile.state).toBe('Perlis');
    expect(reloaded.profile.district).toBe('Kangar');

    // A body-stat-only save keeps the restored area and derived location intact.
    await user.clear(settings.getByLabelText(/weight/i));
    await user.type(settings.getByLabelText(/weight/i), '81');
    await user.click(settings.getByRole('button', { name: /save settings/i }));
    const afterSave = savedState();
    expect(afterSave.profile.area.key).toBe('01000');
    expect(afterSave.profile.state).toBe('Perlis');
    expect(afterSave.profile.district).toBe('Kangar');
    expect(afterSave.profile.weightKg).toBe(81);
  });

  it('surfaces an actionable warning when the browser refuses to persist', async () => {
    const user = userEvent.setup();
    const spy = vi.spyOn(Storage.prototype, 'setItem')
      .mockImplementationOnce(() => { throw new DOMException('full', 'QuotaExceededError'); });
    try {
      render(<App />);
      await chooseDefaultArea(user);
      await user.click(screen.getByRole('button', { name: 'Start my plan' }));
      expect(screen.getByRole('alert')).toHaveTextContent(/could not save/i);
      expect(screen.getByRole('alert')).toHaveTextContent(/storage is full/i);
      expect(screen.getByRole('region', { name: 'Week plan' })).toBeInTheDocument();
    } finally {
      spy.mockRestore();
    }
  });
});

describe('App shop-selection ephemerality', () => {
  /** Derive the accessible name from the resolved default-area shop, never a hardcoded name. */
  function firstShopCheckboxName(): string {
    const shop = shopsForArea(DEFAULT_AREA)[0];
    return `Select ${titleCaseLabel(shop.premise)} — ${titleCaseLabel(shop.address)}`;
  }

  /** Reveal the chooser by explicitly entering the deterministic district row. */
  async function enterDefaultArea(user: ReturnType<typeof userEvent.setup>): Promise<void> {
    await user.type(screen.getByLabelText(/search area by postcode or town/i), 'Batu Pahat');
    await user.click(screen.getByRole('option', { name: /Batu Pahat.*Johor.*District area/ }));
    expect(screen.getByRole('heading', { name: 'Shops in your area' })).toBeInTheDocument();
  }

  it('writes nothing to storage when a shop is selected before submit', async () => {
    const user = userEvent.setup();
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    try {
      render(<App />);
      await enterDefaultArea(user);
      const name = firstShopCheckboxName();
      await user.click(screen.getByRole('checkbox', { name }));
      expect(screen.getByText('1 selected')).toBeInTheDocument();

      expect(setItem, 'selection must not write to localStorage').not.toHaveBeenCalled();
      expect(localStorage.getItem(STORAGE_KEY), 'storage stays empty until submit').toBeNull();

      await user.click(screen.getByRole('button', { name: /start my plan/i }));
      expect(setItem, 'the existing submit is the sole writer').toHaveBeenCalledTimes(1);
      expect(savedState().version).toBe(2);
    } finally {
      setItem.mockRestore();
    }
  });

  it('persists the exact version-2 shape with no selection field at any level', async () => {
    const user = userEvent.setup();
    render(<App />);
    await enterDefaultArea(user);
    const name = firstShopCheckboxName();
    await user.click(screen.getByRole('checkbox', { name }));
    await user.click(screen.getByRole('button', { name: /start my plan/i }));

    const state = savedState();
    expect(state.version, 'STATE_VERSION stays 2').toBe(2);
    expect(Object.keys(state).sort(), 'exact AppState key set').toEqual([
      'basket', 'budget', 'cheatLog', 'plan', 'profile', 'version',
    ]);
    expect(Object.keys(state.profile).sort(), 'exact Profile key set').toEqual([
      'activity', 'age', 'area', 'cheatDay', 'district', 'heightCm',
      'sex', 'state', 'weightKg',
    ]);
    expect(JSON.stringify(state), 'no selection key anywhere in the payload')
      .not.toMatch(/selectedCodes|"shops"/);
    expect(state.profile).not.toHaveProperty('selectedCodes');
    expect(state.profile).not.toHaveProperty('shops');
    expect(state.profile.area.key, 'the chosen default area is still persisted').toBe(DEFAULT_AREA.key);

    // The remaining shapes are otherwise unchanged by the selection.
    expect(state.budget).toHaveProperty('weeklyBudget');
    expect(state.budget).toHaveProperty('bmi');
    expect(state.plan.days).toHaveLength(7);
    expect(state.basket).toHaveProperty('stores');
    expect(state.basket).toHaveProperty('unpriced');
    expect(state.cheatLog).toHaveProperty('sunday');
  });

  it('restores no checked shop after a simulated reload without submit', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);
    await enterDefaultArea(user);
    const name = firstShopCheckboxName();
    await user.click(screen.getByRole('checkbox', { name }));
    expect(screen.getByRole('checkbox', { name })).toBeChecked();

    // No submit, so the persisted payload is still absent across a reload.
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    unmount();
    render(<App />);
    await enterDefaultArea(user);

    expect(screen.getByRole('checkbox', { name }), 'selection was React-state only')
      .not.toBeChecked();
    expect(screen.getByText('0 selected')).toBeInTheDocument();
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });
});

describe('App basket recomputation (D-07 / BASKET-01 / BASKET-02)', () => {
  /** Start with a persisted plan and an already-revealed inline chooser. */
  async function startWithChooser(
    user: ReturnType<typeof userEvent.setup>,
  ): Promise<ReturnType<typeof within>> {
    render(<App />);
    await chooseDefaultArea(user);
    await user.click(screen.getByRole('button', { name: 'Start my plan' }));
    // Settings starts with the chooser hidden; entering the area reveals it without saving.
    await user.type(screen.getByLabelText(/search area by postcode or town/i), 'Batu Pahat');
    await user.click(screen.getByRole('option', { name: /Batu Pahat.*Johor.*District area/ }));
    expect(screen.getByRole('heading', { name: 'Shops in your area' })).toBeInTheDocument();
    return within(screen.getByRole('region', { name: 'Settings' }));
  }

  function shoppingRegion(): ReturnType<typeof within> {
    return within(screen.getByRole('region', { name: 'Shopping list' }));
  }

  /** Read the numeric part of a rendered money line such as "Subtotal: RM 12.30". */
  function moneyOf(text: string): number {
    return Number(text.replace(/[^\d.]/g, ''));
  }

  it('gates Start my plan without an area and documents G-04-6 reachable empty states', async () => {
    const user = userEvent.setup();
    render(<App />);

    // The app's deterministic default never submits: the existing CTA is disabled
    // and shows the user's requested "Choose your area" copy until a real choice.
    const gated = screen.getByRole('button', { name: 'Choose your area' });
    expect(gated).toBeDisabled();
    await user.click(gated);
    expect(localStorage.getItem(STORAGE_KEY), 'gated submit writes nothing').toBeNull();
    expect(screen.queryByRole('region', { name: 'Week plan' })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Choose a grocery area first' })).toBeInTheDocument();
    expect(screen.getByText('Pick an area above, then start your plan.')).toBeInTheDocument();

    // An explicit area unlocks submit; with zero shops ticked the week plan still
    // generates because shop selection is pricing-only (never a generation gate).
    await chooseDefaultArea(user);
    expect(screen.getByRole('button', { name: 'Start my plan' })).toBeEnabled();
    await user.click(screen.getByRole('button', { name: 'Start my plan' }));
    expect(screen.getByRole('region', { name: 'Week plan' })).toBeInTheDocument();

    // Real App flow, not forced ShoppingList props: only "No shops selected" is
    // reachable under amend-area-only. The other three states stay defensive-only:
    // every area has priced premises, generateWeekPlan always yields days, and the
    // chosen area is always present once the gate passes.
    const list = shoppingRegion();
    expect(list.getByRole('heading', { name: 'No shops selected' })).toBeInTheDocument();
    expect(list.queryByText(/^Grand total:/)).not.toBeInTheDocument();
    expect(list.queryByRole('heading', { name: 'No shops found in this area' }))
      .not.toBeInTheDocument();
    expect(list.queryByRole('heading', { name: 'Your meal plan is empty' }))
      .not.toBeInTheDocument();
    expect(list.queryByRole('heading', { name: 'Choose a grocery area first' }))
      .not.toBeInTheDocument();
  });

  it('one ticked shop prices the basket end to end', async () => {
    const user = userEvent.setup();
    const settings = await startWithChooser(user);
    const shops = shopsForArea(DEFAULT_AREA);
    const ticked = shops[0];

    // Tick exactly one shop through the existing controlled checkbox workflow.
    await user.click(settings.getAllByRole('checkbox')[0]);
    expect(screen.getByText('1 selected')).toBeInTheDocument();

    const list = shoppingRegion();
    const articles = list.getAllByRole('article');
    expect(articles).toHaveLength(1);
    expect(articles[0]).toHaveAccessibleName(`${titleCaseLabel(ticked.premise)} basket`);

    // The one store section carries the subtotal and the single summary equals it.
    const subtotal = moneyOf(within(articles[0]).getByText(/^Subtotal:/).textContent ?? '');
    const grandTotal = moneyOf(list.getByText(/^Grand total:/).textContent ?? '');
    expect(grandTotal).toBeGreaterThan(0);
    expect(grandTotal).toBeCloseTo(subtotal, 2);

    // No unticked premise is rendered (D-01: no silent widening).
    for (const unticked of shops.slice(1)) {
      expect(list.queryByRole('article', {
        name: `${titleCaseLabel(unticked.premise)} basket`,
      })).not.toBeInTheDocument();
    }
  });

  it('selection recomputes only the basket: no setItem, no dialog, no plan/cheat change', async () => {
    const user = userEvent.setup();
    const settings = await startWithChooser(user);
    const before = savedState();
    // No total is rendered until a shop is ticked (D-01/D-05).
    expect(shoppingRegion().queryByText(/^Grand total:/)).not.toBeInTheDocument();
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    try {
      await user.click(settings.getAllByRole('checkbox')[0]);
      expect(setItem, 'shop-only change writes nothing').not.toHaveBeenCalled();
      expect(screen.getByText('1 selected')).toBeInTheDocument();
      expect(screen.queryByRole('dialog'), 'no Settings dialog for a shop-only change')
        .not.toBeInTheDocument();

      const after = savedState();
      // Exact version-2 key set: the ephemeral selection never crosses the boundary.
      expect(Object.keys(after).sort(), 'exact AppState key set').toEqual([
        'basket', 'budget', 'cheatLog', 'plan', 'profile', 'version',
      ]);
      expect(Object.keys(after.profile).sort(), 'exact Profile key set').toEqual([
        'activity', 'age', 'area', 'cheatDay', 'district', 'heightCm',
        'sex', 'state', 'weightKg',
      ]);
      expect(JSON.stringify(after), 'no selection key anywhere in the payload')
        .not.toMatch(/selectedCodes|"shops"/);
      expect(after.profile).not.toHaveProperty('selectedCodes');
      expect(after.profile).not.toHaveProperty('shops');

      // Everything except the rendered basket stays byte-for-byte equal.
      expect(after.plan).toEqual(before.plan);
      expect(after.profile).toEqual(before.profile);
      expect(after.profile.cheatDay).toBe(before.profile.cheatDay);
      expect(after.budget).toEqual(before.budget);
      expect(after.cheatLog).toEqual(before.cheatLog);
      expect(after.version).toBe(2);

      // The rendered total changed: absent before the toggle, present and > 0 after.
      expect(shoppingRegion().queryByRole('heading', { name: 'No shops selected' }))
        .not.toBeInTheDocument();
      expect(moneyOf(shoppingRegion().getByText(/^Grand total:/).textContent ?? ''))
        .toBeGreaterThan(0);
      expect(shoppingRegion().getByRole('article')).toBeInTheDocument();
    } finally {
      setItem.mockRestore();
    }
  });

  it('renders the derived basket, never the persisted schema-compat basket', async () => {
    const user = userEvent.setup();
    const settings = await startWithChooser(user);
    expect(shoppingRegion().getByRole('heading', { name: 'No shops selected' }))
      .toBeInTheDocument();
    expect(shoppingRegion().queryByText(/^Grand total:/)).not.toBeInTheDocument();
    expect(savedState().basket, 'persisted basket still exists for schema compat')
      .toHaveProperty('stores');

    const shop = shopsForArea(DEFAULT_AREA)[0];
    await user.click(settings.getAllByRole('checkbox')[0]);
    expect(shoppingRegion().queryByRole('heading', { name: 'No shops selected' }))
      .not.toBeInTheDocument();
    expect(shoppingRegion().getByText(/^Grand total:/)).toBeInTheDocument();
    expect(shoppingRegion().getByRole('article', {
      name: `${titleCaseLabel(shop.premise)} basket`,
    })).toBeInTheDocument();
    const unselected = shopsForArea(DEFAULT_AREA)[1];
    if (unselected) {
      expect(shoppingRegion().queryByRole('article', {
        name: `${titleCaseLabel(unselected.premise)} basket`,
      })).not.toBeInTheDocument();
    }
  });

  it('shows no total when the selection is cleared again (no silent add)', async () => {
    const user = userEvent.setup();
    const settings = await startWithChooser(user);
    const box = settings.getAllByRole('checkbox')[0];
    await user.click(box);
    expect(shoppingRegion().getByText(/^Grand total:/)).toBeInTheDocument();
    await user.click(box);
    expect(shoppingRegion().getByRole('heading', { name: 'No shops selected' }))
      .toBeInTheDocument();
    expect(shoppingRegion().queryByText(/^Grand total:/)).not.toBeInTheDocument();
  });

  it('regeneration keeps meal plan, cheat day and logged kcal while totals recompute', async () => {
    const user = userEvent.setup();
    render(<App />);
    await chooseDefaultArea(user);
    await user.click(screen.getByRole('button', { name: 'Start my plan' }));

    // A real cheat-day move regenerates the week (planVersion bump -> remount)
    // and starts a fresh log.
    let week = weekRegion();
    await user.selectOptions(week.getByLabelText(/cheat day/i), 'wednesday');
    await user.click(week.getByRole('button', { name: /move and reset log/i }));
    week = weekRegion();
    wednesdayCheatRow(week);

    // Kcal logging calls onChange on each keystroke but must neither remount the
    // view nor mutate plan.days: the full value survives all four keystrokes.
    const afterMove = savedState();
    await user.type(week.getByLabelText(/cheat kcal/i), '2500');
    expect(weekRegion().getByLabelText(/cheat kcal/i)).toHaveValue(2500);
    expect(savedState().plan.days).toEqual(afterMove.plan.days);
    expect(savedState().cheatLog.wednesday).toBe(2500);

    const before = savedState();
    // A shop-only change recomputes only the derived basket; meals/cheat intact.
    await user.type(screen.getByLabelText(/search area by postcode or town/i), 'Batu Pahat');
    await user.click(screen.getByRole('option', { name: /Batu Pahat.*Johor.*District area/ }));
    const settings = within(screen.getByRole('region', { name: 'Settings' }));
    await user.click(settings.getAllByRole('checkbox')[0]);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(savedState().plan).toEqual(before.plan);
    expect(savedState().cheatLog).toEqual(before.cheatLog);
    expect(savedState().profile.cheatDay).toBe('wednesday');
    const renderedBeforeSave = shoppingRegion().getByText(/^Grand total:/).textContent ?? '';
    expect(moneyOf(renderedBeforeSave)).toBeGreaterThan(0);

    // A body-stat-only save is non-regenerating: it preserves the log and cheat
    // day while the derived basket recomputes from the newly generated plan.
    await user.clear(settings.getByLabelText(/weight/i));
    await user.type(settings.getByLabelText(/weight/i), '79');
    await user.click(settings.getByRole('button', { name: /save settings/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    const after = savedState();
    expect(after.profile.cheatDay).toBe('wednesday');
    expect(after.profile.weightKg).toBe(79);
    expect(after.cheatLog.wednesday).toBe(2500);
    expect(after.plan.days.find(day => day.isCheat)?.day).toBe('wednesday');
    // The rendered total still reflects the current plan, not a stale basket.
    expect(moneyOf(shoppingRegion().getByText(/^Grand total:/).textContent ?? ''))
      .toBeGreaterThan(0);
    expect(shoppingRegion().getByRole('article')).toBeInTheDocument();
    expect(renderedBeforeSave).toMatch(/^Grand total: RM/);
  });

  it('an area change clears the stale shop selection (D-08)', async () => {
    const user = userEvent.setup();
    const settings = await startWithChooser(user);
    const oldShop = shopsForArea(DEFAULT_AREA)[0];
    await user.click(settings.getAllByRole('checkbox')[0]);
    expect(screen.getByText('1 selected')).toBeInTheDocument();
    expect(shoppingRegion().getByRole('article', {
      name: `${titleCaseLabel(oldShop.premise)} basket`,
    })).toBeInTheDocument();

    await user.clear(settings.getByLabelText(/search area by postcode or town/i));
    await user.type(settings.getByLabelText(/search area by postcode or town/i), '47500');
    await user.click(screen.getByRole('option', { name: /47500.*Selangor.*Petaling/ }));
    expect(screen.getByText('0 selected')).toBeInTheDocument();
    expect(shoppingRegion().getByRole('heading', { name: 'No shops selected' }))
      .toBeInTheDocument();
    // No stale old-area store section survives the cleared selection (D-08).
    expect(shoppingRegion().queryByRole('article', {
      name: `${titleCaseLabel(oldShop.premise)} basket`,
    })).not.toBeInTheDocument();
    expect(shoppingRegion().queryAllByRole('article')).toHaveLength(0);
  });

  it('rapid selection toggles never persist (probed concurrency)', async () => {
    const user = userEvent.setup();
    const settings = await startWithChooser(user);
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    try {
      const box = settings.getAllByRole('checkbox')[0];
      await user.click(box);
      await user.click(box);
      await user.click(box);
      expect(setItem).not.toHaveBeenCalled();
      expect(screen.getByText('1 selected')).toBeInTheDocument();
      expect(shoppingRegion().getByText(/^Grand total:/)).toBeInTheDocument();
    } finally {
      setItem.mockRestore();
    }
  });
});
