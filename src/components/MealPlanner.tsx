import { useState } from 'react';
import type { MealSlot, PlannedDay, PlannedMeal, WeekPlan } from '../lib/types';
import { FLEXIBLE_DAY_COPY, FLEXIBLE_DAY_LABEL } from '../lib/ui-copy';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import IngredientPanel from './IngredientPanel';

const SLOTS: MealSlot[] = ['breakfast', 'lunch', 'dinner', 'supper'];
const titleCaseLabel = (word: string): string => word[0].toUpperCase() + word.slice(1);
const FLEXIBLE_DAY_GUIDANCE = 'More room for real life, while the other six days follow your meal plan.';

function Meal({
  day,
  slot,
  supperOptional = false,
  onViewIngredients,
}: {
  day: PlannedDay;
  slot: MealSlot;
  supperOptional?: boolean;
  onViewIngredients: (meal: PlannedMeal, trigger: HTMLButtonElement) => void;
}) {
  const meal = day.meals.find(item => item.slot === slot);
  const noSupper = meal?.recipeId === 'no-supper';

  if (!meal) return <>—</>;

  return <>
    <span className="meal-name">{noSupper ? 'No supper planned — plain water' : meal.name}</span>
    <small className="meal-kcal">{meal.kcal} kcal</small>
    {!noSupper && <Button
      type="button"
      variant="tertiary"
      size="sm"
              className="meal-ingredients mt-1 h-auto px-0 text-left text-sm"
      onClick={event => onViewIngredients(meal, event.currentTarget)}
    >
      View ingredients
    </Button>}
    {slot === 'supper' && supperOptional && !noSupper &&
      <small className="meal-note">Supper optional if you’re full.</small>}
  </>;
}

export default function MealPlanner({ plan, legacy, onLog }: {
  plan: WeekPlan;
  legacy: boolean;
  onLog: (kcal: number) => void;
}) {
  const [selected, setSelected] = useState<{
    meal: PlannedMeal;
    trigger: HTMLButtonElement;
  } | null>(null);
  const { budget, days } = plan;
  const actual = (day: PlannedDay): number => legacy && day.isCheat
    ? plan.cheatLogKcal
    : day.totalKcal;
  const viewIngredients = (meal: PlannedMeal, trigger: HTMLButtonElement): void =>
    setSelected({ meal, trigger });
  const closeIngredients = (): void => setSelected(null);
  const optionalSupperDay = days
    .filter(day => !day.isCheat)
    .map(day => ({
      day: day.day,
      mainKcal: day.meals
        .filter(meal => meal.slot !== 'supper')
        .reduce((sum, meal) => sum + meal.kcal, 0),
      target: day.targetKcal,
    }))
    .sort((a, b) => b.mainKcal / b.target - a.mainKcal / a.target)[0]?.day;
  const explanation = legacy
    ? 'This saved week uses your original calorie budget and manual flexible-day log.'
    : `${FLEXIBLE_DAY_COPY} The flexible day has a ${budget.cheatLimit} kcal target, 50% above TDEE.`;
  const warnings = [budget.warning, plan.targetMiss, ...plan.warnings].filter(Boolean);

  return <section aria-label="Week plan" className="meal-planner">
    <header className="page-intro meal-planner__intro">
      <p className="page-intro__kicker">Your weekly plan</p>
      <h1>Plan your week</h1>
      <p className="page-intro__summary">
        Six planned days and one flexible day, with portions shaped around your weekly calorie target.
      </p>
    </header>

    <Card className="weekly-target-card">
      <p className="page-kicker">Weekly calorie target</p>
      <div className="weekly-target-card__figures">
        <strong>{plan.weeklyActualKcal.toLocaleString()} kcal</strong>
        <span>planned of {budget.weeklyBudget.toLocaleString()} kcal</span>
      </div>
      {!legacy && <p className="help-text">
        Regular days average {budget.plannedDayTarget.toLocaleString()} kcal. Your total comes from the meal portions below.
      </p>}
    </Card>

    <div className="day-overview" aria-label="Week overview">
      <div>
        <p className="page-kicker">Seven-day overview</p>
        <h2>Scan your meals by day</h2>
      </div>
      <p className="help-text">Daily calories are shown beside each day so you can compare portions at a glance.</p>
    </div>

    <div className="meal-matrix">
      <Table aria-label="Weekly meal plan">
        <TableHeader>
          <TableRow>
            <TableHead scope="col">Day</TableHead>
            {SLOTS.map(slot => <TableHead key={slot} scope="col">{titleCaseLabel(slot)}</TableHead>)}
            <TableHead scope="col">Daily kcal</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {days.map(day => <TableRow key={day.day} data-cheat={day.isCheat || undefined}>
            <TableHead scope="row">
              {titleCaseLabel(day.day)}
              {day.isCheat && <Badge variant="warning" className="ml-1">{FLEXIBLE_DAY_LABEL}</Badge>}
            </TableHead>
            {day.isCheat
              ? <TableCell colSpan={5} data-cheat="true" data-label={FLEXIBLE_DAY_LABEL}>
                {FLEXIBLE_DAY_GUIDANCE}
              </TableCell>
              : <>{SLOTS.map(slot => <TableCell
                key={slot}
                data-label={titleCaseLabel(slot)}
              >
                <Meal
                  day={day}
                  slot={slot}
                  supperOptional={slot === 'supper' && day.day === optionalSupperDay}
                  onViewIngredients={viewIngredients}
                />
              </TableCell>)}
                <TableCell data-label="Daily kcal">{actual(day).toLocaleString()} kcal</TableCell>
              </>}
          </TableRow>)}
        </TableBody>
      </Table>
    </div>

    <div className="meal-days" aria-label="Daily meal cards">
      {days.map(day => <Card key={day.day} data-cheat={day.isCheat || undefined} className="meal-day-card">
        <div className="meal-day-card__header">
          <h2>{titleCaseLabel(day.day)}</h2>
          {day.isCheat && <Badge variant="warning">{FLEXIBLE_DAY_LABEL}</Badge>}
          <strong>{actual(day).toLocaleString()} kcal</strong>
        </div>
        {day.isCheat
          ? <p>{FLEXIBLE_DAY_GUIDANCE}</p>
          : <div className="meal-day-card__meals">{SLOTS.map(slot =>
            <div key={slot} className="meal-card-row">
              <span className="meal-slot">{titleCaseLabel(slot)}</span>
              <Meal
                day={day}
                slot={slot}
                supperOptional={slot === 'supper' && day.day === optionalSupperDay}
                onViewIngredients={viewIngredients}
              />
            </div>,
          )}</div>}
      </Card>)}
    </div>

    <details className="supporting-details">
      <summary>How the flexible day and calorie target work</summary>
      <p>{explanation}</p>
      <p className="help-text">BMI {budget.bmi} and TDEE {budget.tdee.toLocaleString()} kcal/day support the calculation but are not the plan itself.</p>
    </details>

    {legacy && <div className="flexible-day-log">
      <Label htmlFor="legacy-cheat-log">Flexible day calories</Label>
      <p className="help-text">This is the detailed log for your flexible day.</p>
      <Input
        id="legacy-cheat-log"
        type="number"
        min="0"
        value={plan.cheatLogKcal || ''}
        onChange={event => onLog(Math.max(0, Number(event.target.value) || 0))}
      />
    </div>}

    {warnings.map(note => <p key={note} className="planner-warning" role="status">
      <span>{note}</span>{' '}
      <span>You can adjust the portions or review the flexible-day log above.</span>
    </p>)}

    {selected && <IngredientPanel
      meal={selected.meal}
      trigger={selected.trigger}
      onClose={closeIngredients}
    />}
  </section>;
}
