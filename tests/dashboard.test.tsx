// tests/dashboard.test.tsx
// @ts-expect-error - @types/node is intentionally absent; fs is available at runtime.
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { Dashboard } from '../src/components/Dashboard';
import type { Budget, WeekPlan } from '../src/lib/types';

afterEach(cleanup);

const budget: Budget = {
  bmr: 1749, tdee: 2711, bmi: 26.1, targetWeightKg: 67.4,
  weeklyBudget: 15179, cheatLimit: 2711, plannedDayTarget: 2078,
  weeksToGoal: 28, floor: 1749, warning: null, maintenance: false,
};

const plan: WeekPlan = {
  days: [], budget, cheatLogKcal: 0, weeklyActualKcal: 12468,
  status: 'under', targetMiss: null, warnings: [],
};

describe('Dashboard', () => {
  it('shows four useful cards with context and no redundant metrics', () => {
    render(<Dashboard budget={budget} plan={plan} />);
    expect(screen.getByText('Your daily plan')).toBeInTheDocument();
    expect(screen.getByText('At a glance')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: /today's plan/i })).toHaveTextContent('2078');
    expect(screen.getByRole('region', { name: /today's plan/i })).toHaveTextContent(/below target/i);
    expect(screen.getByRole('region', { name: /weekly budget/i })).toHaveTextContent('15179');
    expect(screen.getByRole('region', { name: /^BMI$/i })).toHaveTextContent('26.1');
    expect(screen.getByRole('region', { name: /cheat limit/i })).toHaveTextContent('2711');
    expect(screen.queryByRole('region', { name: /target BMI/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: /^TDEE$/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: /weeks to goal/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/budget check/i)).not.toBeInTheDocument();
  });

  it('aligns the four cards with a full-width hero on wide screens', () => {
    const css = readFileSync('src/styles.css', 'utf8');
    const wide = css.slice(css.indexOf('@media (min-width: 40rem)'));
    expect(wide).toMatch(/\.cards \{\s*grid-template-columns:\s*repeat\(2, minmax\(0, 1fr\)\)/);
    expect(css).toMatch(/\.hero-plan \{\s*grid-column:\s*1 \/ -1;/);
  });

  it('surfaces the budget warning, target miss and plan warnings', () => {
    const warned: Budget = { ...budget, warning: 'Safety floor breached' };
    const missed: WeekPlan = {
      ...plan,
      targetMiss: 'Daily target not met on 2 days',
      warnings: ['Protein rotation relaxed', 'Supper cap relaxed'],
    };
    render(<Dashboard budget={warned} plan={missed} />);
    expect(screen.getByText('Safety floor breached')).toBeInTheDocument();
    expect(screen.getByText('Daily target not met on 2 days')).toBeInTheDocument();
    expect(screen.getByText('Protein rotation relaxed')).toBeInTheDocument();
    expect(screen.getByText('Supper cap relaxed')).toBeInTheDocument();
  });

  it('uses plain words for an on-track plan in the hero', () => {
    render(<Dashboard budget={budget} plan={{ ...plan, status: 'met' }} />);
    expect(screen.getByRole('region', { name: /today's plan/i })).toHaveTextContent(/on track/i);
  });

  it('explains that over on a maintenance plan means over the deficit budget', () => {
    const maintenance: Budget = { ...budget, maintenance: true };
    render(<Dashboard budget={maintenance} plan={{ ...plan, status: 'over' }} />);
    expect(screen.getByRole('region', { name: /today's plan/i })).toHaveTextContent(/above target/i);
    expect(screen.getByText(/over the deficit budget, not a failure/i)).toBeInTheDocument();
  });

  it('renders a legacy plan without a warnings array', () => {
    const legacy = { ...plan, warnings: undefined } as unknown as WeekPlan;
    expect(() => render(<Dashboard budget={budget} plan={legacy} />)).not.toThrow();
    expect(screen.getByRole('region', { name: /^BMI$/ })).toHaveTextContent('26.1');
    expect(screen.getByRole('region', { name: /today's plan/i })).toHaveTextContent('2078');
    expect(screen.queryByText(/things to know/i)).not.toBeInTheDocument();
  });
});
