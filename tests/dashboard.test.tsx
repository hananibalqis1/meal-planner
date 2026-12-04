// tests/dashboard.test.tsx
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
  it('shows the headline metrics and a deficit status ring', () => {
    render(<Dashboard budget={budget} plan={plan} />);
    expect(screen.getByRole('region', { name: /^BMI$/ })).toHaveTextContent('26.1');
    expect(screen.getByRole('region', { name: /target BMI/i })).toHaveTextContent('22');
    expect(screen.getByRole('region', { name: /^TDEE$/i })).toHaveTextContent('2711');
    expect(screen.getByRole('region', { name: /weekly budget/i })).toHaveTextContent('15179');
    expect(screen.getByRole('region', { name: /today's plan/i })).toHaveTextContent('2078');
    expect(screen.getByRole('region', { name: /cheat limit/i })).toHaveTextContent('2711');
    expect(screen.getByRole('region', { name: /weeks to goal/i })).toHaveTextContent('28');
    expect(screen.getByText(/budget check/i)).toBeInTheDocument();
    expect(screen.getByRole('region', { name: /budget check/i })).toHaveTextContent(/below target/i);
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

  it('uses plain words for an on-track plan in both status displays', () => {
    render(<Dashboard budget={budget} plan={{ ...plan, status: 'met' }} />);
    expect(screen.getByRole('region', { name: /today's plan/i })).toHaveTextContent(/on track/i);
    expect(screen.getByRole('region', { name: /budget check/i })).toHaveTextContent(/on track/i);
  });

  it('explains that over on a maintenance plan means over the deficit budget', () => {
    const maintenance: Budget = { ...budget, maintenance: true };
    render(<Dashboard budget={maintenance} plan={{ ...plan, status: 'over' }} />);
    expect(screen.getByRole('region', { name: /budget check/i })).toHaveTextContent(/above target/i);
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
