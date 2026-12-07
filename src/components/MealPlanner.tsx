import type { MealSlot, PlannedDay, WeekPlan } from '../lib/types';
import { Badge } from './ui/badge';
import { Card } from './ui/card';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from './ui/table';

const slots: MealSlot[] = ['breakfast', 'lunch', 'dinner', 'supper'];
const titleCaseLabel = (word: string) => word[0].toUpperCase() + word.slice(1);

function Meal({ day, slot }: { day: PlannedDay; slot: MealSlot }) {
  const meal = day.meals.find(m => m.slot === slot);
  return meal ? <>{meal.name}<small className="text-muted-foreground">{meal.kcal} kcal</small></> : <>—</>;
}

export default function MealPlanner({ plan, legacy, onLog }: {
  plan: WeekPlan; legacy: boolean; onLog: (kcal: number) => void;
}) {
  const { budget, days } = plan;
  const actual = (day: PlannedDay) => legacy && day.isCheat ? plan.cheatLogKcal : day.totalKcal;
  const explanation = legacy ? 'This saved week uses your original calorie budget and manual cheat-day log.'
    : `Cheat day has a ${budget.cheatLimit} kcal target, 50% above TDEE. The other six days share the remaining calories.`;
  return <section aria-label="Week plan" className="space-y-4">
    <h1 className="text-2xl font-semibold">Meal planner</h1>
    <p className="text-muted-foreground">BMI {budget.bmi} · TDEE {budget.tdee} kcal/day</p>
    <Card className="p-4"><strong>Weekly total: {plan.weeklyActualKcal} kcal</strong> of {budget.weeklyBudget} kcal target
      {!legacy && <p className="text-sm text-muted-foreground">Regular-day target averages {budget.plannedDayTarget} kcal. Totals below come from the portions in each meal.</p>}
    </Card>
    <details className="text-sm"><summary>How cheat day works</summary><p>{explanation}</p></details>
    <div className="meal-matrix"><Table aria-label="Weekly meal plan">
      <TableHeader><TableRow><TableHead scope="col">Meal</TableHead>{days.map(d => <TableHead key={d.day} scope="col" data-cheat={d.isCheat || undefined}>
        {titleCaseLabel(d.day)}{d.isCheat && <Badge variant="warning" className="ml-1" title={explanation}>Cheat day</Badge>}</TableHead>)}</TableRow></TableHeader>
      <TableBody>{slots.map(slot => <TableRow key={slot}><TableHead scope="row">{titleCaseLabel(slot)}</TableHead>
        {days.map(d => <TableCell key={d.day} data-cheat={d.isCheat || undefined}><Meal day={d} slot={slot}/></TableCell>)}</TableRow>)}</TableBody>
      <TableFooter><TableRow><TableHead scope="row">Daily kcal</TableHead>{days.map(d => <TableCell key={d.day} data-cheat={d.isCheat || undefined}>{actual(d)}</TableCell>)}</TableRow></TableFooter>
    </Table></div>
    <div className="meal-days grid gap-4">{days.map(d => <Card key={d.day} data-cheat={d.isCheat || undefined} className="p-4">
      <h2 className="font-semibold">{titleCaseLabel(d.day)} {d.isCheat && <Badge variant="warning">Cheat day</Badge>}</h2>
      {slots.map(slot => <p key={slot}><strong>{titleCaseLabel(slot)}</strong><br/><Meal day={d} slot={slot}/></p>)}
      <b>Daily total: {actual(d)} kcal</b>
    </Card>)}</div>
    {legacy && <div className="space-y-2"><Label htmlFor="legacy-cheat-log">Cheat kcal</Label>
      <Input id="legacy-cheat-log" type="number" min="0" value={plan.cheatLogKcal || ''}
        onChange={e => onLog(Math.max(0, Number(e.target.value) || 0))}/></div>}
    {[budget.warning, plan.targetMiss, ...plan.warnings].filter(Boolean).map(note => <p key={note} role="status">{note}</p>)}
  </section>;
}
