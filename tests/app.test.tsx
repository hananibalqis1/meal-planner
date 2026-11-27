// End-to-end persistence flow: onboarding -> move cheat day -> reload -> body-stat save.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../src/App';
import { STORAGE_KEY } from '../src/lib/storage';
import type { AppState } from '../src/lib/storage';
import type { Weekday } from '../src/lib/types';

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

describe('App state persistence', () => {
  it('keeps a moved cheat day and its log through reload and a later body-stat save', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);
    await user.click(screen.getByRole('button', { name: /start my plan/i }));

    let week = weekRegion();
    await user.selectOptions(week.getByLabelText(/cheat day/i), 'wednesday');
    await user.click(week.getByRole('button', { name: /move and reset log/i }));
    week = weekRegion(); // the cheat-day change intentionally remounts the view
    expect(week.getByRole('article', { name: /cheat card/i })).toHaveTextContent('Wednesday');

    await user.type(week.getByLabelText(/cheat kcal/i), '2500');
    expect(savedState().profile.cheatDay).toBe('wednesday');
    expect(savedState().cheatLog.wednesday).toBe(2500);

    // Simulate a browser reload: the persisted state is the only source of truth.
    unmount();
    render(<App />);
    week = weekRegion();
    expect(week.getByLabelText(/cheat day/i)).toHaveValue('wednesday');
    expect(week.getByRole('article', { name: /cheat card/i })).toHaveTextContent('Wednesday');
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
    expect(week.getByRole('article', { name: /cheat card/i })).toHaveTextContent('Wednesday');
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
    await user.click(screen.getByRole('button', { name: /start my plan/i }));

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
      await user.click(screen.getByRole('button', { name: /start my plan/i }));
      expect(screen.getByRole('alert')).toHaveTextContent(/could not save/i);
      expect(screen.getByRole('alert')).toHaveTextContent(/storage is full/i);
      expect(screen.getByRole('region', { name: 'Week plan' })).toBeInTheDocument();
    } finally {
      spy.mockRestore();
    }
  });
});
