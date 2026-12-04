import type { Budget, WeekPlan, WeekPlanStatus } from '../lib/types';

/** Plain-language status word for the dashboard hero. */
export const STATUS_WORD: Record<WeekPlanStatus, string> = {
  met: 'On track',
  over: 'Above target',
  under: 'Below target',
};

function Metric({ label, value, unit }: { label: string; value: number | string; unit?: string }) {
  return (
    <section className="card" aria-label={label}>
      <h2>{label}</h2>
      <p className="metric-value">{value}{unit ? ` ${unit}` : ''}</p>
    </section>
  );
}

export interface DashboardProps {
  budget: Budget;
  plan: WeekPlan;
}

/** Headline numbers, the deficit ring, and every safety/planning caveat. */
export function Dashboard({ budget, plan }: DashboardProps) {
  const warnings = [budget.warning, plan.targetMiss, ...(plan.warnings ?? [])]
    .filter((message): message is string => typeof message === 'string' && message.length > 0);

  return (
    <section className="dashboard" aria-label="Dashboard">
      <p className="section-label">Your daily plan</p>
      <section className="card hero-plan" aria-label="Today's plan">
        <p className="hero-plan__eyebrow">Today's plan</p>
        <p className="hero-plan__value">{budget.plannedDayTarget} kcal</p>
        <p className={`status-ring status-${plan.status}`} data-status={plan.status}>
          {STATUS_WORD[plan.status]}
        </p>
      </section>
      <p className="section-label">At a glance</p>
      <div className="cards">
        <Metric label="Weekly budget" value={budget.weeklyBudget} unit="kcal" />
        <Metric label="BMI" value={budget.bmi.toFixed(1)} />
        <Metric label="Cheat limit" value={budget.cheatLimit} unit="kcal" />
      </div>

      {budget.maintenance && plan.status === 'over' && (
        <p className="maintenance-note">
          Over the deficit budget, not a failure — this is a maintenance plan at TDEE.
        </p>
      )}

      {warnings.length > 0 && (
        <div className="warnings" role="status">
          <h2>Things to know</h2>
          <ul>
            {warnings.map((message, index) => <li key={`${index}-${message}`}>{message}</li>)}
          </ul>
        </div>
      )}
    </section>
  );
}

export default Dashboard;
