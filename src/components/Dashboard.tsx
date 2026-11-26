import type { Budget, WeekPlan, WeekPlanStatus } from '../lib/types';

/** BMI 22 is the planner's target, per the Malaysian RNI reference weight. */
const TARGET_BMI = 22;

const STATUS_LABEL: Record<WeekPlanStatus, string> = {
  met: 'Met',
  over: 'Over',
  under: 'Under',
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
      <div className="cards">
        <Metric label="BMI" value={budget.bmi.toFixed(1)} />
        <Metric label="Target BMI" value={TARGET_BMI} />
        <Metric label="TDEE" value={budget.tdee} unit="kcal" />
        <Metric label="Weekly budget" value={budget.weeklyBudget} unit="kcal" />
        <Metric label="Six-day target" value={budget.plannedDayTarget} unit="kcal" />
        <Metric label="Cheat limit" value={budget.cheatLimit} unit="kcal" />
        <Metric label="Weeks to goal" value={budget.weeksToGoal} unit="weeks" />
        <section className="card" aria-label="Deficit status">
          <h2>Deficit status</h2>
          <p className={`status-ring status-${plan.status}`} data-status={plan.status}>
            {STATUS_LABEL[plan.status]}
          </p>
        </section>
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
