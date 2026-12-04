import type { MealSlot, PlannedDay, WeekPlan } from '../lib/types';

const slots: MealSlot[] = ['breakfast', 'lunch', 'dinner', 'supper'];
const titleCaseLabel = (word: string) => word[0].toUpperCase() + word.slice(1);

function Meal({ day, slot }: { day: PlannedDay; slot: MealSlot }) {
  const meal = day.meals.find(m => m.slot === slot);
  return meal ? <>{meal.name}<small>{meal.kcal} kcal</small></> : <>—</>;
}

export default function MealPlanner({ plan, legacy, onLog }: {
  plan: WeekPlan; legacy: boolean; onLog: (kcal: number) => void;
}) {
  const { budget, days } = plan;
  const actual = (day: PlannedDay) => legacy && day.isCheat ? plan.cheatLogKcal : day.totalKcal;
  const explanation = legacy ? 'This saved week uses your original calorie budget and manual cheat-day log.'
    : `Cheat day has a ${budget.cheatLimit} kcal target, 50% above TDEE. The other six days share the remaining calories.`;
  return <section aria-label="Week plan">
    <h1>Meal planner</h1>
    <p>BMI {budget.bmi} · TDEE {budget.tdee} kcal/day</p>
    <p><strong>Weekly total: {plan.weeklyActualKcal} kcal</strong> of {budget.weeklyBudget} kcal target</p>
    {!legacy && <p>Regular-day target averages {budget.plannedDayTarget} kcal. Totals below come from the portions in each meal.</p>}
    <details><summary>How cheat day works</summary><p>{explanation}</p></details>
    <table className="meal-matrix" aria-label="Weekly meal plan">
      <thead><tr><th scope="col">Meal</th>{days.map(d => <th key={d.day} scope="col" data-cheat={d.isCheat || undefined}>
        {titleCaseLabel(d.day)}{d.isCheat && <small title={explanation}>Cheat day</small>}</th>)}</tr></thead>
      <tbody>{slots.map(slot => <tr key={slot}><th scope="row">{titleCaseLabel(slot)}</th>
        {days.map(d => <td key={d.day} data-cheat={d.isCheat || undefined}><Meal day={d} slot={slot} /></td>)}</tr>)}</tbody>
      <tfoot><tr><th scope="row">Daily kcal</th>{days.map(d => <td key={d.day} data-cheat={d.isCheat || undefined}>{actual(d)}</td>)}</tr></tfoot>
    </table>
    <div className="meal-days">{days.map(d => <section key={d.day} className="card" data-cheat={d.isCheat || undefined}>
      <h2>{titleCaseLabel(d.day)} {d.isCheat && '· Cheat day'}</h2>
      {slots.map(slot => <p key={slot}><strong>{titleCaseLabel(slot)}</strong><br/><Meal day={d} slot={slot}/></p>)}
      <b>Daily total: {actual(d)} kcal</b>
    </section>)}</div>
    {legacy && <label>Cheat kcal <input type="number" min="0" value={plan.cheatLogKcal || ''}
      onChange={e => onLog(Math.max(0, Number(e.target.value) || 0))}/></label>}
    {[budget.warning, plan.targetMiss, ...plan.warnings].filter(Boolean).map(note => <p key={note} role="status">{note}</p>)}
  </section>;
}
