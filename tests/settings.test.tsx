// Settings validation, confirmation flow and body-stat save behaviour.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../src/App';
import { Settings } from '../src/components/Settings';
import { RECIPES } from '../src/data/recipes';
import prices from '../src/data/generated/prices.json';
import { buildBasket } from '../src/lib/basket';
import { districtCatalog } from '../src/lib/catalog';
import { generateWeekPlan } from '../src/lib/plan';
import { calculateBudget } from '../src/lib/profile';
import { STORAGE_KEY } from '../src/lib/storage';
import type { AppState } from '../src/lib/storage';
import type { DistrictCatalog, PriceData, Profile } from '../src/lib/types';

const profile: Profile = {
  sex: 'male', age: 30, weightKg: 80, heightCm: 175,
  activity: 'moderate', cheatDay: 'sunday', state: 'Selangor', district: 'Petaling',
  area: { kind: 'district', key: 'Selangor|Petaling', label: 'Petaling', state: 'Selangor', district: 'Petaling' },
};
const catalog: DistrictCatalog = districtCatalog(
  prices as PriceData, profile.state, profile.district,
);

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('Settings dialog and validation', () => {
  it('uses the shared picker in place of state and district selects', () => {
    render(<Settings profile={profile} catalog={catalog} onChange={vi.fn()} />);
    expect(screen.getByLabelText(/search area by postcode or town/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/^state$/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/^district$/i)).not.toBeInTheDocument();
  });

  it('alerts on invalid input and does not call onChange', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Settings profile={profile} catalog={catalog} onChange={onChange} />);
    await user.clear(screen.getByLabelText(/age/i));
    await user.click(screen.getByRole('button', { name: /save settings/i }));
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
    // Correcting the field clears the stale error.
    await user.type(screen.getByLabelText(/age/i), '31');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('applies a cheat-day change only after confirmation', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Settings profile={profile} catalog={catalog} onChange={onChange} />);
    await user.selectOptions(screen.getByLabelText(/cheat day/i), 'tuesday');
    await user.click(screen.getByRole('button', { name: /save settings/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: /regenerate plan/i }));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ cheatDay: 'tuesday' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('requires confirmation for an area-only change and saves its derived location', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Settings profile={profile} catalog={catalog} onChange={onChange} />);

    // 47500 resolves to the same Selangor / Petaling location as the fixture,
    // so only the area key changes — the gate must still open the dialog.
    await user.type(screen.getByLabelText(/search area by postcode or town/i), '47500');
    await user.click(screen.getByRole('option', { name: /47500.*Selangor.*Petaling/i }));
    await user.click(screen.getByRole('button', { name: /save settings/i }));

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: /regenerate plan/i }));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({
      state: 'Selangor',
      district: 'Petaling',
      area: expect.objectContaining({
        kind: 'postcode', key: '47500', state: 'Selangor', district: 'Petaling',
      }),
    }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('cancels a pending regeneration on Escape and restores focus', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Settings profile={profile} catalog={catalog} onChange={onChange} />);
    await user.selectOptions(screen.getByLabelText(/cheat day/i), 'tuesday');
    const save = screen.getByRole('button', { name: /save settings/i });
    await user.click(save);
    expect(screen.getByRole('dialog')).toContainElement(document.activeElement as HTMLElement);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
    expect(save).toHaveFocus();
  });

  it('discards a pending regeneration when cancelled', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Settings profile={profile} catalog={catalog} onChange={onChange} />);
    await user.selectOptions(screen.getByLabelText(/cheat day/i), 'friday');
    await user.click(screen.getByRole('button', { name: /save settings/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /cancel/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByLabelText(/cheat day/i)).toHaveValue('friday'); // draft remains editable
  });

  it('saves a body-stat-only edit immediately without a dialog', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Settings profile={profile} catalog={catalog} onChange={onChange} />);
    await user.clear(screen.getByLabelText(/height/i));
    await user.type(screen.getByLabelText(/height/i), '176');
    await user.click(screen.getByRole('button', { name: /save settings/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ heightCm: 176 }));
  });
});

describe('Settings body-stat save through App', () => {
  beforeEach(() => localStorage.clear());

  it('preserves the logged cheat kcal when only a body stat changes', async () => {
    const budget = calculateBudget(profile);
    const plan = generateWeekPlan(profile, budget, catalog, RECIPES);
    const logged = { ...plan, cheatLogKcal: 900, weeklyActualKcal: plan.weeklyActualKcal + 900 };
    const state: AppState = {
      version: 2, profile, budget, plan: logged,
      basket: buildBasket(logged, catalog),
      cheatLog: {
        monday: 0, tuesday: 0, wednesday: 0, thursday: 0,
        friday: 0, saturday: 0, sunday: 900,
      },
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));

    const user = userEvent.setup();
    render(<App />);
    const settings = within(screen.getByRole('region', { name: 'Settings' }));
    await user.clear(settings.getByLabelText(/weight/i));
    await user.type(settings.getByLabelText(/weight/i), '78');
    await user.click(settings.getByRole('button', { name: /save settings/i }));

    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) as string) as AppState;
    expect(saved.profile.cheatDay).toBe('sunday');
    expect(saved.profile.weightKg).toBe(78);
    expect(saved.cheatLog.sunday).toBe(900);
    const week = within(screen.getByRole('region', { name: 'Week plan' }));
    expect(week.getByLabelText(/cheat kcal/i)).toHaveValue(900);
  });
});
