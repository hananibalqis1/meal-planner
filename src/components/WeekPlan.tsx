import { useEffect, useState } from 'react';
import { RECIPES } from '../data/recipes';
import { generateWeekPlan } from '../lib/plan';
import type {
  Budget, DistrictCatalog, Profile, WeekPlan, WeekPlanStatus, Weekday,
} from '../lib/types';

const WEEKDAYS: Weekday[] = [
  'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday',
];
const STATUS_LABEL: Record<WeekPlanStatus, string> = {
  met: 'Met',
  over: 'Over',
  under: 'Under',
};
const CHEAT_STYLE = {
  backgroundColor: '#fff8e1',
  border: '2px solid #1b5e20',
};

function titleCase(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

/** Same 1% tolerance as the planner, applied to planned kcal + the cheat log. */
function weeklyStatus(actual: number, weeklyBudget: number): WeekPlanStatus {
  const delta = weeklyBudget > 0 ? (actual - weeklyBudget) / weeklyBudget : 0;
  return Math.abs(delta) <= 0.01 ? 'met' : delta > 0 ? 'over' : 'under';
}

export interface WeekPlanViewProps {
  plan: WeekPlan;
  profile: Profile;
  budget: Budget;
  catalog: DistrictCatalog;
  onChange: (plan: WeekPlan, cheatLog: Record<Weekday, number>) => void;
}

/**
 * Seven meal cards in week order. The cheat card collects an unverified kcal
 * log (with quick buckets) that is added to the planned days for the weekly
 * roll-up; logging above the cheat limit is reported, never rejected. Moving
 * the cheat day needs confirmation because it regenerates the whole week.
 */
export function WeekPlanView({ plan, profile, budget, catalog, onChange }: WeekPlanViewProps) {
  const [viewPlan, setViewPlan] = useState<WeekPlan>(plan);
  const [cheatDay, setCheatDay] = useState<Weekday>(
    () => plan.days.find(day => day.isCheat)?.day ?? profile.cheatDay,
  );
  const [cheatLog, setCheatLog] = useState<Record<Weekday, number>>(() => {
    const log = Object.fromEntries(WEEKDAYS.map(day => [day, 0])) as Record<Weekday, number>;
    log[plan.days.find(day => day.isCheat)?.day ?? profile.cheatDay] = plan.cheatLogKcal;
    return log;
  });
  const [kcalInput, setKcalInput] = useState(
    () => plan.cheatLogKcal > 0 ? String(plan.cheatLogKcal) : '',
  );
  const [pendingDay, setPendingDay] = useState<Weekday | null>(null);

  useEffect(() => setViewPlan(plan), [plan]);

  const plannedKcal = viewPlan.days
    .filter(day => !day.isCheat)
    .reduce((sum, day) => sum + day.totalKcal, 0);
  const loggedKcal = cheatLog[cheatDay] ?? 0;
  const weeklyActual = plannedKcal + loggedKcal;
  const status = weeklyStatus(weeklyActual, budget.weeklyBudget);
  const overBy = Math.round(loggedKcal - budget.cheatLimit);

  const logCheat = (raw: string): void => {
    setKcalInput(raw);
    const parsed = Number(raw);
    const kcal = raw.trim() === '' || !Number.isFinite(parsed) || parsed < 0 ? 0 : parsed;
    const nextLog: Record<Weekday, number> = { ...cheatLog, [cheatDay]: kcal };
    const nextActual = plannedKcal + kcal;
    const nextPlan: WeekPlan = {
      ...viewPlan,
      cheatLogKcal: kcal,
      weeklyActualKcal: nextActual,
      status: weeklyStatus(nextActual, budget.weeklyBudget),
    };
    setCheatLog(nextLog);
    setViewPlan(nextPlan);
    onChange(nextPlan, nextLog);
  };

  const confirmMove = (): void => {
    if (pendingDay === null) return;
    const movedPlan = generateWeekPlan(
      { ...profile, cheatDay: pendingDay }, budget, catalog, RECIPES,
    );
    const nextLog: Record<Weekday, number> = { ...cheatLog };
    nextLog[cheatDay] = 0; // the old cheat day no longer has a log
    nextLog[pendingDay] = 0; // and the new day starts clean
    const nextPlan: WeekPlan = { ...movedPlan, cheatLogKcal: 0 };

    setCheatDay(pendingDay);
    setPendingDay(null);
    setCheatLog(nextLog);
    setKcalInput('');
    setViewPlan(nextPlan);
    onChange(nextPlan, nextLog);
  };

  const warnings = [viewPlan.targetMiss, ...(viewPlan.warnings ?? [])]
    .filter((message): message is string => typeof message === 'string' && message.length > 0);
  const buckets = [
    { label: 'Light', kcal: Math.round(budget.cheatLimit / 2) },
    { label: 'At limit', kcal: budget.cheatLimit },
    { label: 'Generous', kcal: budget.cheatLimit + 500 },
  ];

  return (
    <section className="week-plan" aria-label="Week plan">
      <h1>Your week</h1>

      <div className="field">
        <label htmlFor="cheat-day-select">Cheat day</label>
        <select
          id="cheat-day-select"
          value={pendingDay ?? cheatDay}
          onChange={event => setPendingDay(event.target.value as Weekday)}
        >
          {WEEKDAYS.map(day => (
            <option key={day} value={day} aria-label={titleCase(day)}>
              {day.slice(0, 3).toUpperCase()}
            </option>
          ))}
        </select>
      </div>

      <div className="day-cards">
        {WEEKDAYS.map(day => {
          const planned = viewPlan.days.find(item => item.day === day);
          if (!planned) return null;
          const isCheat = planned.isCheat;
          return (
            <article
              key={day}
              className={`day-card${isCheat ? ' cheat-card' : ''}`}
              aria-label={isCheat ? 'Cheat card' : undefined}
              data-day={day}
              data-cheat={isCheat || undefined}
              style={isCheat ? CHEAT_STYLE : undefined}
            >
              <h3>{titleCase(day)}</h3>
              {isCheat ? (
                <>
                  <p className="cheat-badge">Cheat day · no meals planned</p>
                  <div className="cheat-log">
                    <label htmlFor="cheat-kcal">Cheat kcal</label>
                    <input
                      id="cheat-kcal"
                      type="number"
                      inputMode="numeric"
                      value={kcalInput}
                      onChange={event => logCheat(event.target.value)}
                    />
                    <div className="cheat-buckets">
                      {buckets.map(bucket => (
                        <button
                          key={bucket.label}
                          type="button"
                          aria-label={`Log ${bucket.kcal} kcal (${bucket.label})`}
                          onClick={() => logCheat(String(bucket.kcal))}
                        >
                          {bucket.label} · {bucket.kcal} kcal
                        </button>
                      ))}
                    </div>
                    {overBy > 0 && (
                      <p className="cheat-over" role="status">
                        Over by {overBy} kcal — logged without blocking.
                      </p>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <p className="day-kcal">
                    {planned.totalKcal} kcal of {planned.targetKcal} kcal target
                  </p>
                  <ul className="meals">
                    {planned.meals.map(meal => (
                      <li key={`${meal.slot}-${meal.recipeId}`}>
                        {titleCase(meal.slot)}: {meal.name} — {meal.kcal} kcal
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </article>
          );
        })}
      </div>

      <section className="card weekly-rollup" aria-label="Weekly roll-up">
        <h2>Weekly roll-up</h2>
        <p>
          Planned {Math.round(plannedKcal)} kcal + logged cheat {Math.round(loggedKcal)} kcal
          = {Math.round(weeklyActual)} kcal of {budget.weeklyBudget} kcal weekly budget
        </p>
        <p className={`status-ring status-${status}`} data-status={status}>
          {STATUS_LABEL[status]}
        </p>
        {budget.maintenance && status === 'over' && (
          <p className="maintenance-note">
            Over the deficit budget, not a failure — this is a maintenance plan at TDEE.
          </p>
        )}
      </section>

      {warnings.length > 0 && (
        <div className="warnings" role="status">
          <h2>Planning notes</h2>
          <ul>
            {warnings.map((message, index) => <li key={`${index}-${message}`}>{message}</li>)}
          </ul>
        </div>
      )}

      {pendingDay !== null && (
        <div className="confirm-backdrop">
          <div role="dialog" aria-modal="true" aria-labelledby="move-cheat-title"
            aria-describedby="move-cheat-desc">
            <h2 id="move-cheat-title">Move cheat day?</h2>
            <p id="move-cheat-desc">
              Moving the cheat day to {titleCase(pendingDay)} regenerates the week and
              resets the logged cheat kcal to zero.
            </p>
            <button type="button" onClick={() => setPendingDay(null)}>Cancel</button>
            <button type="button" onClick={confirmMove}>Move and reset log</button>
          </div>
        </div>
      )}
    </section>
  );
}

export default WeekPlanView;
