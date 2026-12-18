// tests/weekplan.test.tsx
// @ts-expect-error - @types/node is intentionally absent; fs is available at runtime.
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { WeekPlanView } from '../src/components/WeekPlan';
import { RECIPES } from '../src/data/recipes';
import { districtCatalog } from '../src/lib/catalog';
import { generateWeekPlan } from '../src/lib/plan';
import { priceData } from '../src/lib/price-data';
import { calculateBudget } from '../src/lib/profile';
import type {
  Budget, DistrictCatalog, Profile, WeekPlan, Weekday,
} from '../src/lib/types';

afterEach(cleanup);

const profile: Profile = {
  sex: 'male', age: 30, weightKg: 80, heightCm: 175,
  activity: 'moderate', cheatDay: 'sunday', state: 'Selangor', district: 'Petaling',
  area: { kind: 'district', key: 'Selangor|Petaling', label: 'Petaling', state: 'Selangor', district: 'Petaling' },
};
const budget: Budget = calculateBudget(profile);
const catalog: DistrictCatalog = districtCatalog(
  priceData, profile.state, profile.district,
);
const plan: WeekPlan = generateWeekPlan(profile, budget, catalog, RECIPES);
const WEEKDAYS: Weekday[] = [
  'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday',
];
const title = (day: string): string => day.charAt(0).toUpperCase() + day.slice(1);

describe('WeekPlanView', () => {
  it('renders seven Monday-to-Sunday rows with a distinct cheat row', () => {
    render(<WeekPlanView plan={plan} profile={profile} budget={budget} catalog={catalog} onChange={vi.fn()} />);
    const table = screen.getByRole('table', { name: 'Weekly meal plan' });
    const rows = within(table).getAllByRole('row')
      .filter(row => row.querySelector('th[scope="row"]'));
    expect(rows).toHaveLength(7);
    expect(rows.map(row => within(row).getByRole('rowheader').textContent))
      .toEqual(WEEKDAYS.map(title));
    const cheatRow = screen.getByRole('rowheader', { name: /Sunday/i }).closest('tr')!;
    expect(cheatRow).toHaveAttribute('data-cheat', 'true');
    expect(cheatRow.querySelector('td')).toHaveAttribute('data-label', 'Flexible day');
    expect(within(cheatRow).getByLabelText(/flexible day calories/i)).toBeInTheDocument();
  });

  it('explains the zero-kcal no-supper choice in the meal table', () => {
    const day = plan.days.find(item => !item.isCheat)!;
    const noSupperPlan: WeekPlan = {
      ...plan,
      days: plan.days.map(item => item.day === day.day
        ? {
          ...item,
          meals: item.meals.map(meal => meal.slot === 'supper'
            ? { ...meal, recipeId: 'no-supper', name: 'No supper planned', kcal: 0 }
            : meal),
        }
        : item),
    };
    render(
      <WeekPlanView plan={noSupperPlan} profile={profile} budget={budget}
        catalog={catalog} onChange={vi.fn()} />,
    );
    expect(screen.getByText('No supper planned — plain water')).toBeInTheDocument();
  });

  it('aligns all four meal slots in scannable columns', () => {
    render(<WeekPlanView plan={plan} profile={profile} budget={budget} catalog={catalog} onChange={vi.fn()} />);
    const table = screen.getByRole('table', { name: 'Weekly meal plan' });
    const headerRow = within(table).getAllByRole('row')[0];
    const headers = within(headerRow).getAllByRole('columnheader');
    expect(headers.map(cell => cell.textContent))
      .toEqual(['Day', 'Breakfast (8-10am)', 'Lunch (12-2pm)', 'Dinner (7-9pm)', 'Supper (light)', 'Daily kcal']);
    expect(headers[0]).toHaveTextContent('Day');
    expect(headers[0]).toHaveAttribute('scope', 'col');
    const rows = within(table).getAllByRole('row')
      .filter(row => row.querySelector('th[scope="row"]'));
    for (const row of rows.filter(item => item.getAttribute('data-cheat') !== 'true')) {
      expect(within(row).getAllByRole('rowheader')).toHaveLength(1);
      expect(within(row).getAllByRole('cell')).toHaveLength(5);
      expect(within(row).getAllByRole('cell').map(cell => cell.dataset.label))
        .toEqual(['Breakfast (8-10am)', 'Lunch (12-2pm)', 'Dinner (7-9pm)', 'Supper (light)', 'Daily kcal']);
    }
    const slots = ['breakfast', 'lunch', 'dinner', 'supper'];
    const day = plan.days.find(item => !item.isCheat && item.meals.length > 0)!;
    const row = rows.find(item => within(item).getByRole('rowheader').textContent === title(day.day))!;
    const meal = day.meals[0];
    expect(within(row).getAllByRole('cell')[slots.indexOf(meal.slot)])
      .toHaveTextContent(meal.name);
    const cells = within(row).getAllByRole('cell');
    expect(cells[4].textContent).toBe(String(day.totalKcal));
  });

  it('marks only the clicked cheat bucket selected and clears it for a custom value', async () => {
    const user = userEvent.setup();
    render(<WeekPlanView plan={plan} profile={profile} budget={budget} catalog={catalog} onChange={vi.fn()} />);
    const light = screen.getByRole('button', { name: `Log ${Math.round(budget.cheatLimit / 2)} kcal (Light)` });
    const atLimit = screen.getByRole('button', { name: `Log ${budget.cheatLimit} kcal (At limit)` });
    const generous = screen.getByRole('button', { name: `Log ${budget.cheatLimit + 500} kcal (Generous)` });
    const buckets = [light, atLimit, generous];
    expect(buckets.map(button => button.getAttribute('aria-pressed')))
      .toEqual(['false', 'false', 'false']);
    await user.click(atLimit);
    expect(atLimit).toHaveAttribute('aria-pressed', 'true');
    expect(atLimit.getAttribute('class') ?? '', 'no dead pressed class on the bucket')
      .not.toContain('cheat-bucket--selected');
    expect(light).toHaveAttribute('aria-pressed', 'false');
    expect(generous).toHaveAttribute('aria-pressed', 'false');
    await user.clear(screen.getByLabelText(/flexible day calories/i));
    await user.type(screen.getByLabelText(/flexible day calories/i), '999');
    expect(buckets.map(button => button.getAttribute('aria-pressed')))
      .toEqual(['false', 'false', 'false']);
  });

  it('moves the cheat day after confirmation and resets the log', async () => {
    const user = userEvent.setup();
    const fn = vi.fn();
    render(<WeekPlanView plan={plan} profile={profile} budget={budget} catalog={catalog} onChange={fn} />);
    await user.click(screen.getByLabelText('Flexible day'));
    await user.selectOptions(screen.getByLabelText('Flexible day'), 'wednesday');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /move and reset log/i }));
    expect(fn).toHaveBeenCalled();
    expect(screen.getByText(/Wednesday/i)).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Flexible day')).toHaveValue('wednesday');
    const [movedPlan, movedLog] = fn.mock.calls[0] as [WeekPlan, Record<Weekday, number>];
    expect(movedPlan.days.find(day => day.isCheat)?.day).toBe('wednesday');
    expect(movedPlan.cheatLogKcal).toBe(0);
    expect(movedLog.wednesday).toBe(0);
  });

  it('keeps the current cheat day when the move is cancelled', async () => {
    const user = userEvent.setup();
    const fn = vi.fn();
    render(<WeekPlanView plan={plan} profile={profile} budget={budget} catalog={catalog} onChange={fn} />);
    await user.selectOptions(screen.getByLabelText('Flexible day'), 'wednesday');
    await user.click(screen.getByRole('button', { name: /cancel/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Flexible day')).toHaveValue('sunday');
    expect(fn).not.toHaveBeenCalled();
  });

  it('cancels on Escape and keeps focus inside the confirmation dialog', async () => {
    const user = userEvent.setup();
    const fn = vi.fn();
    render(<WeekPlanView plan={plan} profile={profile} budget={budget} catalog={catalog} onChange={fn} />);
    const select = screen.getByLabelText('Flexible day');
    await user.selectOptions(select, 'wednesday');
    const dialog = screen.getByRole('dialog');
    expect(dialog).toContainElement(document.activeElement as HTMLElement);
    await user.tab();
    expect(screen.getByRole('button', { name: /move and reset log/i })).toHaveFocus();
    await user.tab(); // wraps back to the first control
    expect(screen.getByRole('button', { name: /cancel/i })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(fn).not.toHaveBeenCalled();
    expect(select).toHaveFocus();
  });

  it('logs cheat kcal loosely and flags an overage without blocking', async () => {
    const user = userEvent.setup();
    const fn = vi.fn();
    render(<WeekPlanView plan={plan} profile={profile} budget={budget} catalog={catalog} onChange={fn} />);
    await user.type(screen.getByLabelText(/flexible day calories/i), '3200');
    expect(screen.getByText(/over by/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/flexible day calories/i)).toHaveValue(3200);
    expect(screen.getByText(/logged without blocking/i)).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    const [loggedPlan, loggedLog] = fn.mock.calls.at(-1) as [WeekPlan, Record<Weekday, number>];
    expect(loggedPlan.cheatLogKcal).toBe(3200);
    expect(loggedLog.sunday).toBe(3200);
  });

  it('rolls planned days plus logged cheat kcal into the weekly status', async () => {
    const user = userEvent.setup();
    render(<WeekPlanView plan={plan} profile={profile} budget={budget} catalog={catalog} onChange={vi.fn()} />);
    const planned = plan.days.filter(day => !day.isCheat)
      .reduce((sum, day) => sum + day.totalKcal, 0);
    const rollup = screen.getByRole('region', { name: /weekly roll-up/i });
    const statusPill = rollup.querySelector('[data-status]')!;
    const overage = budget.weeklyBudget - planned + Math.ceil(budget.weeklyBudget * 0.02);
    expect(rollup).toHaveTextContent(String(Math.round(planned)));
    expect(rollup).toHaveTextContent(String(budget.weeklyBudget));
    expect(statusPill).toHaveTextContent(/under/i);
    await user.type(screen.getByLabelText(/flexible day calories/i), String(overage));
    expect(rollup).toHaveTextContent(String(Math.round(planned) + overage));
    expect(statusPill).toHaveTextContent(/over/i);
    expect(rollup).toHaveTextContent(/how this week compares with your weekly budget/i);
    expect(rollup).toHaveTextContent(/over = more than 1% above budget/i);
  });

  it('clears a logged cheat kcal when the cheat day moves', async () => {
    const user = userEvent.setup();
    const fn = vi.fn();
    render(<WeekPlanView plan={plan} profile={profile} budget={budget} catalog={catalog} onChange={fn} />);
    await user.type(screen.getByLabelText(/flexible day calories/i), '3200');
    await user.selectOptions(screen.getByLabelText('Flexible day'), 'wednesday');
    await user.click(screen.getByRole('button', { name: /move and reset log/i }));
    const [, log] = fn.mock.calls.at(-1) as [WeekPlan, Record<Weekday, number>];
    expect(log.sunday).toBe(0);
    expect(log.wednesday).toBe(0);
    expect((screen.getByLabelText(/flexible day calories/i) as HTMLInputElement).value).toBe('');
  });

  it('shows plan warnings and explains a maintenance overage', () => {
    const maintenance: Budget = { ...budget, maintenance: true, weeklyBudget: 9000 };
    const warned: WeekPlan = {
      ...plan,
      status: 'over',
      warnings: ['Protein rotation relaxed', 'Supper cap relaxed'],
    };
    render(<WeekPlanView plan={warned} profile={profile} budget={maintenance} catalog={catalog} onChange={vi.fn()} />);
    expect(screen.getByText('Protein rotation relaxed')).toBeInTheDocument();
    expect(screen.getByText('Supper cap relaxed')).toBeInTheDocument();
    expect(screen.getByText(/over the deficit budget, not a failure/i)).toBeInTheDocument();
  });

  it('styles the cheat row from CSS without an inline override', () => {
    const css = readFileSync('src/styles.css', 'utf8');
    expect(css).toMatch(/\.week-table \.cheat-row \{[^}]*border-top: 2px solid #1b5e20/);
    expect(css).toMatch(/\.week-table \.cheat-row \{[^}]*border-bottom: 2px solid #1b5e20/);

    render(<WeekPlanView plan={plan} profile={profile} budget={budget} catalog={catalog} onChange={vi.fn()} />);
    const table = screen.getByRole('table', { name: 'Weekly meal plan' });
    const row = table.querySelector('[data-cheat]');
    expect(row).not.toBeNull();
    expect(row!.getAttribute('style')).toBeNull();
  });
});
