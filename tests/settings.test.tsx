// Settings validation, confirmation flow and body-stat save behaviour.
// @ts-expect-error - @types/node is intentionally absent; fs is available at runtime.
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../src/App';
import { Settings } from '../src/components/Settings';
import { RECIPES } from '../src/data/recipes';
import { priceData } from '../src/lib/price-data';
import { buildBasket } from '../src/lib/basket';
import { districtCatalog } from '../src/lib/catalog';
import { generateWeekPlan } from '../src/lib/plan';
import { shopsForArea } from '../src/lib/shops';
import { calculateBudget } from '../src/lib/profile';
import { STORAGE_KEY } from '../src/lib/storage';
import type { AppState } from '../src/lib/storage';
import type { DistrictCatalog, Profile } from '../src/lib/types';

const profile: Profile = {
  sex: 'male', age: 30, weightKg: 80, heightCm: 175,
  activity: 'moderate', cheatDay: 'sunday', state: 'Selangor', district: 'Petaling',
  area: { kind: 'district', key: 'Selangor|Petaling', label: 'Petaling', state: 'Selangor', district: 'Petaling' },
};
const data = priceData;
const catalog: DistrictCatalog = districtCatalog(data, profile.state, profile.district);

/** Types a postcode and clicks its exact-match option, as the picker requires. */
async function choosePostcode(user: ReturnType<typeof userEvent.setup>, code: string): Promise<void> {
  await user.type(screen.getByLabelText(/search area by postcode or town/i), code);
  await user.click(screen.getByRole('option', { name: new RegExp(`${code}.*Selangor.*Petaling`) }));
}

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('Settings dialog and validation', () => {
  it('uses the shared picker in place of state and district selects', () => {
    render(
      <Settings
        profile={profile} catalog={catalog} onChange={vi.fn()}
        selectedCodes={[]} onSelectionChange={vi.fn()}
      />,
    );
    expect(screen.getByLabelText(/search area by postcode or town/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/^state$/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/^district$/i)).not.toBeInTheDocument();
  });

  it('alerts on invalid input and does not call onChange', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <Settings
        profile={profile} catalog={catalog} onChange={onChange}
        selectedCodes={[]} onSelectionChange={vi.fn()}
      />,
    );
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
    render(
      <Settings
        profile={profile} catalog={catalog} onChange={onChange}
        selectedCodes={[]} onSelectionChange={vi.fn()}
      />,
    );
    await user.selectOptions(screen.getByLabelText(/flexible day/i), 'tuesday');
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
    render(
      <Settings
        profile={profile} catalog={catalog} onChange={onChange}
        selectedCodes={[]} onSelectionChange={vi.fn()}
      />,
    );

    // 47500 resolves to the same Selangor / Petaling location as the fixture,
    // so only the area key changes — the gate must still open the dialog.
    await choosePostcode(user, '47500');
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
    render(
      <Settings
        profile={profile} catalog={catalog} onChange={onChange}
        selectedCodes={[]} onSelectionChange={vi.fn()}
      />,
    );
    await user.selectOptions(screen.getByLabelText(/flexible day/i), 'tuesday');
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
    render(
      <Settings
        profile={profile} catalog={catalog} onChange={onChange}
        selectedCodes={[]} onSelectionChange={vi.fn()}
      />,
    );
    await user.selectOptions(screen.getByLabelText(/flexible day/i), 'friday');
    await user.click(screen.getByRole('button', { name: /save settings/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /cancel/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByLabelText(/flexible day/i)).toHaveValue('friday'); // draft remains editable
  });

  it('saves a body-stat-only edit immediately without a dialog', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <Settings
        profile={profile} catalog={catalog} onChange={onChange}
        selectedCodes={[]} onSelectionChange={vi.fn()}
      />,
    );
    await user.clear(screen.getByLabelText(/height/i));
    await user.type(screen.getByLabelText(/height/i), '176');
    await user.click(screen.getByRole('button', { name: /save settings/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ heightCm: 176 }));
  });
});

describe('Settings body-stat save through App', () => {
  beforeEach(() => localStorage.clear());

  it('preserves the original legacy log until a profile edit is confirmed', async () => {
    const budget = calculateBudget(profile);
    const plan = generateWeekPlan(profile, budget, catalog, RECIPES);
    const logged = { ...plan, cheatLogKcal: 900, weeklyActualKcal: plan.weeklyActualKcal + 900 };
    const state: AppState = {
      version: 2, profile, budget, plan: logged,
      // Persisted basket is schema-compat only and never rendered; mirror
      // handleSettingsChange, which never reads selectedCodes in the submit.
      basket: buildBasket(logged, catalog, [], shopsForArea(profile.area)),
      cheatLog: {
        monday: 0, tuesday: 0, wednesday: 0, thursday: 0,
        friday: 0, saturday: 0, sunday: 900,
      },
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));

    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Health profile' }));
    await user.clear(screen.getByLabelText(/weight/i));
    await user.type(screen.getByLabelText(/weight/i), '78');
    await user.click(screen.getByRole('button', { name: 'Save profile' }));

    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) as string) as AppState;
    expect(saved.profile.cheatDay).toBe('sunday');
    expect(saved.profile.weightKg).toBe(profile.weightKg);
    expect(saved.cheatLog.sunday).toBe(900);
    await user.click(screen.getByRole('button', { name: 'Replace week' }));
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).profile.weightKg).toBe(78);
    expect(screen.queryByLabelText('Flexible day calories')).toBeNull();
  });
});

describe('Settings shop chooser', () => {
  it('renders the chooser inline after the picker with a clear empty selection status', async () => {
    const user = userEvent.setup();
    render(
      <Settings
        profile={profile} catalog={catalog} onChange={vi.fn()}
        selectedCodes={[]} onSelectionChange={vi.fn()}
      />,
    );
    expect(screen.queryByRole('heading', { name: 'Shops in your area' }), 'hidden before entry')
      .not.toBeInTheDocument();
    await choosePostcode(user, '47500');
    const chooser = document.querySelector('.store-chooser');
    const picker = screen.getByLabelText(/search area by postcode or town/i);
    expect(chooser).not.toBeNull();
    expect(picker.compareDocumentPosition(chooser!) & Node.DOCUMENT_POSITION_FOLLOWING)
      .toBeTruthy();
    expect(within(document.querySelector('.store-chooser')!).getByRole('status'))
      .toHaveTextContent('No shops selected');
  });

  it('selects shops without putting them in the draft Profile passed to onChange', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const onSelectionChange = vi.fn();
    const { rerender } = render(
      <Settings
        profile={profile} catalog={catalog} onChange={onChange}
        selectedCodes={[]} onSelectionChange={onSelectionChange}
      />,
    );
    await choosePostcode(user, '47500');
    // Derive the code from the rendered row: the chosen postcode area can
    // resolve to a different first premise than the original district profile.
    const firstBox = screen.getAllByRole('checkbox')[0];
    const shopCode = Number(firstBox.getAttribute('id')?.replace(/^store-/, ''));
    await user.click(firstBox);
    expect(onSelectionChange).toHaveBeenCalledWith([shopCode]);

    // The host echoes the controlled selection back; the draft Profile stays clean.
    rerender(
      <Settings
        profile={profile} catalog={catalog} onChange={onChange}
        selectedCodes={[shopCode]} onSelectionChange={onSelectionChange}
      />,
    );
    expect(within(document.querySelector('.store-chooser')!).getByRole('status'))
      .toHaveTextContent('1 shop selected');

    await user.click(screen.getByRole('button', { name: /save settings/i }));
    // Entering an area changes its key, so this save goes through the existing
    // regeneration confirmation; the Profile shape asserted below is unchanged.
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /regenerate plan/i }));
    expect(onChange).toHaveBeenCalledTimes(1);
    const saved = onChange.mock.calls[0][0] as Profile;
    expect(Object.keys(saved).sort()).toEqual(Object.keys(profile).sort());
    expect(saved).not.toHaveProperty('selectedCodes');
    expect(saved).not.toHaveProperty('shops');
  });

  it('clears the draft selection when the area changes', async () => {
    const user = userEvent.setup();
    const onSelectionChange = vi.fn();
    render(
      <Settings
        profile={profile} catalog={catalog} onChange={vi.fn()}
        selectedCodes={[]} onSelectionChange={onSelectionChange}
      />,
    );
    await choosePostcode(user, '47500');
    expect(onSelectionChange).toHaveBeenCalledWith([]);
  });

  it('keeps provenance intact and saves no selection key after a confirmed save', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <Settings
        profile={profile} catalog={catalog} onChange={onChange}
        selectedCodes={[]} onSelectionChange={vi.fn()}
      />,
    );
    await choosePostcode(user, '47500');
    await user.click(screen.getByRole('button', { name: /save settings/i }));
    await user.click(screen.getByRole('button', { name: /regenerate plan/i }));

    const provenance = screen.getByRole('region', { name: 'Price provenance' });
    expect(provenance).toHaveTextContent(catalog.note);
    expect(provenance).toHaveTextContent(data.meta.license);
    const saved = onChange.mock.calls[0][0] as Profile;
    expect(saved).not.toHaveProperty('selectedCodes');
    expect(saved).not.toHaveProperty('shops');
  });

  it('keeps the exact provenance prefix and full license text in Settings', () => {
    render(
      <Settings
        profile={profile} catalog={catalog} onChange={vi.fn()}
        selectedCodes={[]} onSelectionChange={vi.fn()}
      />,
    );
    const provenance = screen.getByRole('region', { name: 'Price provenance' });
    expect(provenance).toHaveTextContent(/Prices as of/);
    expect(provenance).toHaveTextContent(data.meta.license);
  });

  it('groups settings fields and keeps the hidden chooser between area and plan', () => {
    render(
      <Settings
        profile={profile} catalog={catalog} onChange={vi.fn()}
        selectedCodes={[]} onSelectionChange={vi.fn()}
      />,
    );
    const body = screen.getByText('1 · YOUR BODY');
    const area = screen.getByText('2 · YOUR GROCERY AREA');
    const plan = screen.getByText('3 · YOUR PLAN');
    expect(body.compareDocumentPosition(area) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(area.compareDocumentPosition(plan) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const search = screen.getByLabelText(/search area by postcode or town/i);
    expect(area.compareDocumentPosition(search) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(search.compareDocumentPosition(plan) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.queryByText('Shops in your area')).not.toBeInTheDocument();
  });

  it('spans group titles across both columns on wide screens', () => {
    const css = readFileSync('src/styles.css', 'utf8');
    expect(css).toMatch(/\.settings-form > \.form-group-title \{\s*grid-column:\s*1 \/ -1;\s*\}/);
  });
});
