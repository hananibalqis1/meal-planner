import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../src/App';
import { formatIngredientMeasure } from '../src/lib/measurements';
import { loadPlannerState, STORAGE_KEY } from '../src/lib/storage';

afterEach(() => { cleanup(); localStorage.clear(); vi.restoreAllMocks(); });
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
function start() { render(<App />); click('Create my weekly plan'); }

it('focuses Cancel first and restores focus when week replacement is cancelled', async () => {
  const user = userEvent.setup();
  render(<App />);
  click('Create my weekly plan');
  const trigger = screen.getByRole('button', { name: 'Generate a new week' });
  await user.click(trigger);
  const cancel = screen.getByRole('button', { name: 'Cancel' });
  expect(cancel).toHaveFocus();
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('alertdialog')).toBeNull();
  expect(trigger).toHaveFocus();
});

it('marks only the visible screen as current in primary navigation', () => {
  start();
  expect(screen.queryByRole('button', { name: 'Meal plan' })).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Health profile' }))
    .not.toHaveAttribute('aria-current');
  expect(screen.queryByRole('button', { name: /Shopping list/ })).not.toBeInTheDocument();
});

it('returns from Shopping to the meal plan and changes the CTA after first use', () => {
  start();
  click('Build shopping list');
  expect(screen.getByRole('button', { name: 'Back to meal planner' })).toBeInTheDocument();
  click('Back to meal planner');
  expect(screen.getByRole('heading', { name: /Plan your week/i })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'View shopping list' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Build shopping list' })).not.toBeInTheDocument();
});

it('opens on the meal matrix, persists a new variation only on confirmation', () => {
  start();
  expect(screen.getByRole('heading', { name: /plan your week/i })).toBeInTheDocument();
  expect(screen.getByText('Weekly calorie target')).toBeInTheDocument();
  expect(screen.getByText(/six planned days and one flexible day/i)).toBeInTheDocument();
  const previous = loadPlannerState()!;
  expect(previous.shopping.area).toBeNull();
  const matrix = within(screen.getByRole('table', { name: 'Weekly meal plan' }));
  expect(matrix.getAllByRole('columnheader')).toHaveLength(6);
  expect(matrix.getByRole('columnheader', { name: 'Breakfast' })).toBeTruthy();
  expect(matrix.getByRole('rowheader', { name: 'Monday' })).toBeTruthy();
  const monday = matrix.getByRole('rowheader', { name: 'Monday' }).closest('tr')!;
  const dailyKcal = within(monday).getAllByRole('cell').at(-1)!;
  expect(dailyKcal.textContent).toMatch(/^\d[\d,]*$/);
  expect(dailyKcal).not.toHaveTextContent('kcal');
  click('Generate a new week'); click('Cancel');
  expect(loadPlannerState()).toEqual(previous);
  click('Generate a new week'); click('Replace week');
  expect(loadPlannerState()!.plan.days).not.toEqual(previous.plan.days);
  cleanup(); render(<App />);
  expect(screen.getByRole('button', { name: 'Build shopping list' })).toBeTruthy();
});

it('leaves the balanced cheat-day column empty', () => {
  start();
  const table = screen.getByRole('table', { name: 'Weekly meal plan' });
  const cheatRow = within(table).getByRole('rowheader', { name: /Sunday/ }).closest('tr')!;
  expect(cheatRow).toHaveAttribute('data-cheat', 'true');
  expect(cheatRow).toHaveTextContent('Flexible day');
  expect(cheatRow).toHaveTextContent('More room for real life');
  expect(cheatRow).not.toHaveTextContent('no meals planned');
  expect(screen.getAllByText('Supper optional if you’re full.').length).toBeGreaterThan(0);
  expect(screen.queryByText(/You may not need supper today/i)).toBeNull();
});

it('opens a meal ingredient panel with amounts and calories', async () => {
  const user = userEvent.setup();
  start();
  const meal = loadPlannerState()!.plan.days[0].meals[0];
  const trigger = screen.getAllByRole('button', { name: 'View ingredients' })[0];
  expect(trigger).toHaveClass('hover:underline');
  expect(trigger).not.toHaveClass('hover:bg-secondary');

  await user.click(trigger);

  const sentenceCase = (value: string) => value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
  const panel = screen.getByRole('dialog', { name: sentenceCase(meal.name) });
  expect(panel).toHaveTextContent('Total calories');
  expect(panel).toHaveTextContent('Ingredients');
  expect(panel).toHaveTextContent(`${meal.kcal} kcal`);
  expect(panel).toHaveTextContent(sentenceCase(meal.ingredients[0].name));
  expect(panel).toHaveTextContent(formatIngredientMeasure(
    meal.ingredients[0].name, meal.ingredients[0].grams,
  ));
  expect(panel).not.toHaveTextContent(`${meal.ingredients[0].grams} g`);
  expect(screen.getByRole('button', { name: 'Close ingredients' })).toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: 'Close ingredients' }));
  expect(screen.queryByRole('dialog', { name: sentenceCase(meal.name) })).toBeNull();

  await user.click(trigger);
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('dialog', { name: sentenceCase(meal.name) })).toBeNull();
  expect(trigger).toHaveFocus();
});

it('moves area and stores into Shopping, persists selection and never changes the week', () => {
  start(); const original = loadPlannerState()!.plan;
  click('Build shopping list');
  expect(screen.getByRole('heading', { name: 'Ingredients for this week' })).toBeTruthy();
  fireEvent.change(screen.getByLabelText(/search area by postcode/i), { target: { value: 'Batu Pahat' } });
  fireEvent.click(screen.getByRole('option', { name: /Batu Pahat.*Johor.*District area/ }));
  fireEvent.click(screen.getAllByRole('checkbox')[0]);
  const prefs = loadPlannerState()!.shopping;
  expect(prefs.selectedCodes).toHaveLength(1);
  cleanup(); render(<App />); click('View shopping list');
  expect(screen.getAllByRole('checkbox')[0]).toBeChecked();
  fireEvent.change(screen.getByLabelText(/search area by postcode/i), { target: { value: '01000' } });
  fireEvent.click(screen.getAllByRole('option')[0]);
  expect(loadPlannerState()!.shopping.selectedCodes).toEqual([]);
  click('Back to meal planner'); expect(loadPlannerState()!.plan).toEqual(original);
  expect(screen.getByRole('button', { name: 'View shopping list' })).toBeInTheDocument();
});

it('presents weekly ingredients as a compact scan list without repeated status copy', () => {
  start();
  click('Build shopping list');

  const list = document.querySelector('.weekly-needs')!;
  expect(list.querySelectorAll('strong').length, 'ingredient names are regular weight').toBe(0);
  expect(list.querySelectorAll('.ingredient-quantity').length)
    .toBe(list.querySelectorAll('li').length);
  expect(list).not.toHaveTextContent('to buy');
  expect(screen.queryByText('Weekly totals'), 'no gram-totals note in Step 1').not.toBeInTheDocument();
  expect(list).not.toHaveTextContent('Purchase quantity unknown');
});

it('separates selected-store comparisons into single-shop and cheapest-item tabs', () => {
  start();
  click('Build shopping list');
  fireEvent.change(screen.getByLabelText(/search area by postcode/i), { target: { value: 'Batu Pahat' } });
  fireEvent.click(screen.getByRole('option', { name: /Batu Pahat.*Johor.*District area/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Select all shops' }));
  const selectedStoreCount = screen.getAllByRole('checkbox').length;

  expect(screen.getAllByRole('tab')).toHaveLength(2);
  expect(screen.getByRole('tab', { name: 'Single shop' })).toHaveAttribute('aria-selected', 'true');
  expect(screen.getByRole('tabpanel', { name: 'Single shop' })).toBeVisible();
  expect(screen.getByRole('tabpanel', { name: 'Single shop' }).querySelectorAll('.basket-store'))
    .toHaveLength(selectedStoreCount);

  const oneTripTab = screen.getByRole('tab', { name: 'Single shop' });
  oneTripTab.focus();
  fireEvent.keyDown(oneTripTab, { key: 'ArrowRight' });
  expect(screen.getByRole('tab', { name: 'Cheapest per item' })).toHaveAttribute('aria-selected', 'true');

  const splitPanel = screen.getByRole('tabpanel', { name: 'Cheapest per item' });
  expect(splitPanel).toBeVisible();

  fireEvent.click(screen.getByRole('tab', { name: 'Single shop' }));
  const oneTripPanel = screen.getByRole('tabpanel', { name: 'Single shop' });
  expect(screen.queryByRole('tabpanel', { name: 'Cheapest per item' })).toBeNull();
  expect(oneTripPanel).toBeVisible();
});

it('shows the original log until explicitly replacing a legacy week', () => {
  start(); const state = loadPlannerState()!;
  const area = { kind: 'district', state: 'Johor', district: 'Batu Pahat', key: 'Johor|Batu Pahat', label: 'Batu Pahat' };
  const days = state.plan.days.map(d => d.isCheat ? { ...d, totalKcal: 0, meals: [] } : d);
  const plan = { ...state.plan, days, cheatLogKcal: 250, weeklyActualKcal: days.reduce((s,d) => s+d.totalKcal,250) };
  const divergent = { ...plan, budget: { ...plan.budget, warning: 'Saved target below safety floor' },
    cheatLogKcal: 0, weeklyActualKcal: plan.weeklyActualKcal - 250 };
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 2, profile: { ...state.profile, area, state: area.state, district: area.district }, budget: divergent.budget, plan: divergent, cheatLog: { sunday: 250 }, basket: { stores: [], unpriced: [], grandTotal: 0, sourceNote: '' } }));
  cleanup(); render(<App />);
  expect(screen.getByLabelText('Flexible day calories')).toHaveValue(250);
  expect(screen.getByText('Saved target below safety floor')).toBeTruthy();
  click('Generate a new week'); click('Cancel');
  expect(loadPlannerState()!.plan.weeklyActualKcal).toBe(plan.weeklyActualKcal);
  fireEvent.change(screen.getByLabelText('Flexible day calories'), { target: { value: '300' } });
  cleanup(); render(<App />); expect(screen.getByLabelText('Flexible day calories')).toHaveValue(300);
  expect(loadPlannerState()!.plan.weeklyActualKcal).toBe(plan.weeklyActualKcal + 50);
  click('Generate a new week'); click('Cancel'); expect(loadPlannerState()!.model).toBe('legacy');
  click('Generate a new week'); click('Replace week'); expect(loadPlannerState()!.model).toBe('balanced');
});

it('reports a blocked save without discarding the in-memory week', () => {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw Error('blocked'); });
  start(); expect(screen.getByRole('alert')).toHaveTextContent(/could not save/i);
  expect(screen.getByRole('table', { name: 'Weekly meal plan' })).toBeTruthy();
});
