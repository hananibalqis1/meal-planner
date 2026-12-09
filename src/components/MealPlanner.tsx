import { useState } from 'react';
import type { MealSlot, PlannedDay, PlannedMeal, WeekPlan } from '../lib/types';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import IngredientPanel from './IngredientPanel';

const slots: MealSlot[] = ['breakfast', 'lunch', 'dinner', 'supper'];
const titleCaseLabel = (word: string) => word[0].toUpperCase() + word.slice(1);

function Meal({
  day,
  slot,
  onViewIngredients,
}: {
  day: PlannedDay;
  slot: MealSlot;
  onViewIngredients: (meal: PlannedMeal, trigger: HTMLButtonElement) => void;
}) {
  const meal = day.meals.find(m => m.slot === slot);
  return meal ? <>
    <span>{meal.name}</span>
    <small className="text-muted-foreground">{meal.kcal} kcal</small>
    <Button type="button" variant="ghost" size="sm"
      className="mt-1 h-auto px-0 text-left text-xs text-primary"
      onClick={event => onViewIngredients(meal, event.currentTarget)}>
      View ingredients
    </Button>
  </> : <>—</>;
}

export default function MealPlanner({ plan, legacy, onLog }: {
  plan: WeekPlan; legacy: boolean; onLog: (kcal: number) => void;
}) {
  const [selected, setSelected] = useState<{ meal: PlannedMeal; trigger: HTMLButtonElement } | null>(null);
  const { budget, days } = plan;
  const actual = (day: PlannedDay) => legacy && day.isCheat ? plan.cheatLogKcal : day.totalKcal;
  const viewIngredients = (meal: PlannedMeal, trigger: HTMLButtonElement) => setSelected({ meal, trigger });
  const closeIngredients = () => setSelected(null);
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
      <TableHeader><TableRow><TableHead scope="col">Day</TableHead>{slots.map(slot => (
        <TableHead key={slot} scope="col">{titleCaseLabel(slot)}</TableHead>
      ))}<TableHead scope="col">Daily kcal</TableHead></TableRow></TableHeader>
      <TableBody>{days.map(day => <TableRow key={day.day} data-cheat={day.isCheat || undefined}>
        <TableHead scope="row">
          {titleCaseLabel(day.day)}
          {day.isCheat && <Badge variant="warning" className="ml-1" title={explanation}>Cheat day</Badge>}
        </TableHead>
        {day.isCheat
          ? <TableCell colSpan={5} data-cheat="true">Cheat day · no meals planned</TableCell>
           : <>{slots.map(slot => <TableCell key={slot}><Meal day={day} slot={slot} onViewIngredients={viewIngredients}/></TableCell>)}
            <TableCell>{actual(day)}</TableCell></>}
      </TableRow>)}</TableBody>
    </Table></div>
    <div className="meal-days grid gap-4">{days.map(d => <Card key={d.day} data-cheat={d.isCheat || undefined} className="p-4">
      <h2 className="font-semibold">{titleCaseLabel(d.day)} {d.isCheat && <Badge variant="warning">Cheat day</Badge>}</h2>
      {slots.map(slot => <p key={slot}><strong>{titleCaseLabel(slot)}</strong><br/>
        <Meal day={d} slot={slot} onViewIngredients={viewIngredients}/></p>)}
      <b>Daily total: {actual(d)} kcal</b>
    </Card>)}</div>
    {legacy && <div className="space-y-2"><Label htmlFor="legacy-cheat-log">Cheat kcal</Label>
      <Input id="legacy-cheat-log" type="number" min="0" value={plan.cheatLogKcal || ''}
        onChange={e => onLog(Math.max(0, Number(e.target.value) || 0))}/></div>}
    {[budget.warning, plan.targetMiss, ...plan.warnings].filter(Boolean).map(note => <p key={note} role="status">{note}</p>)}
    {selected && <IngredientPanel meal={selected.meal} trigger={selected.trigger} onClose={closeIngredients}/>}
   </section>;
}
