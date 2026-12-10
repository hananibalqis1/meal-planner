// tests/shopping-usability.test.tsx — step order and search visibility on the
// live ShoppingScreen, using the real AreaPicker and StoreChooser.
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ShoppingScreen from '../src/components/ShoppingScreen';
import { ITEM_ALIASES } from '../src/data/item-aliases';
import type { PremisePrice, WeekPlan } from '../src/lib/types';

const shops: PremisePrice[] = [
  {
    premiseCode: 1,
    premise: 'MYDIN USJ',
    address: 'Jalan USJ, Subang Jaya',
    premiseType: 'Hypermarket',
    asOf: '2026-11-29',
    items: [{ itemCode: ITEM_ALIASES.oats[0], item: 'OATS', unit: '250 G', price: 3 }],
  },
  {
    premiseCode: 2,
    premise: 'GIANT SUBANG',
    address: 'Jalan Kemajuan, Subang Jaya',
    premiseType: 'Hypermarket',
    asOf: '2026-11-29',
    items: [{ itemCode: ITEM_ALIASES.oats[0], item: 'OATS', unit: '250 G', price: 3.5 }],
  },
];

vi.mock('../src/lib/shops', () => ({ shopsForArea: () => shops }));

const plan: WeekPlan = {
  days: [{
    day: 'monday',
    isCheat: false,
    targetKcal: 2200,
    totalKcal: 0,
    meals: [{
      slot: 'lunch',
      recipeId: 'test',
      name: 'Test meal',
      kcal: 0,
      ingredients: [{ name: 'oats', grams: 100 }],
    }],
  }],
  budget: {
    bmr: 1500, tdee: 2200, bmi: 25, targetWeightKg: 70, weeklyBudget: 14000,
    cheatLimit: 2200, plannedDayTarget: 2200, weeksToGoal: 10, floor: 1800,
    warning: null, maintenance: false,
  },
  cheatLogKcal: 0,
  weeklyActualKcal: 0,
  status: 'met',
  targetMiss: null,
  warnings: [],
};

const shopping = {
  area: {
    kind: 'district' as const,
    key: 'Selangor|Petaling',
    label: 'Petaling',
    state: 'Selangor',
    district: 'Petaling',
  },
  selectedCodes: [1],
};

afterEach(() => cleanup());

it('orders the page as ingredients, then area and shops, then prices', () => {
  render(<ShoppingScreen plan={plan} shopping={shopping} onChange={vi.fn()} />);

  const ingredients = screen.getByRole('heading', { name: 'Ingredients for this week' });
  const search = screen.getByLabelText('Search area by postcode or town');
  const prices = screen.getByRole('heading', { name: 'Prices at your shops' });

  expect(ingredients.textContent, 'step 1 is visibly numbered').toContain('1 ·');
  expect(prices.textContent, 'step 3 is visibly numbered').toContain('3 ·');
  expect(
    ingredients.compareDocumentPosition(search) & Node.DOCUMENT_POSITION_FOLLOWING,
    'search follows ingredients',
  ).toBeTruthy();
  expect(
    search.compareDocumentPosition(prices) & Node.DOCUMENT_POSITION_FOLLOWING,
    'prices follow search',
  ).toBeTruthy();
  expect(
    prices.compareDocumentPosition(screen.getByRole('tab', { name: 'One trip' }))
      & Node.DOCUMENT_POSITION_FOLLOWING,
    'basket tabs sit inside the prices step',
  ).toBeTruthy();
});

it('nests subordinate headings under their step headings', () => {
  render(<ShoppingScreen plan={plan} shopping={shopping} onChange={vi.fn()} />);
  expect(
    screen.getByRole('heading', { name: 'Shops in your area' }),
    'shop list heading sits under the step 2 heading',
  ).toHaveProperty('tagName', 'H3');
  expect(
    screen.getByRole('heading', { name: /mydin/i }),
    'shop basket names sit under the basket panel heading',
  ).toHaveProperty('tagName', 'H4');
});

it('shows the price date and attribution exactly once on the whole page', () => {
  render(<ShoppingScreen plan={plan} shopping={shopping} onChange={vi.fn()} />);
  expect(screen.getAllByText(/Prices as of/)).toHaveLength(1);
  expect(screen.getAllByText(/CC BY 4\.0/)).toHaveLength(1);
});

it('hides the saved area shops while typing a new search, and brings them back on clear', async () => {
  const user = userEvent.setup();
  render(<ShoppingScreen plan={plan} shopping={shopping} onChange={vi.fn()} />);

  expect(screen.getAllByRole('checkbox')).toHaveLength(2);
  const search = screen.getByLabelText('Search area by postcode or town');
  await user.type(search, '01000');
  expect(screen.queryAllByRole('checkbox'), 'old-area shops hid while typing').toHaveLength(0);
  expect(screen.queryByText('Shops in your area')).not.toBeInTheDocument();

  await user.clear(search);
  expect(screen.getAllByRole('checkbox'), 'saved shops return after clearing').toHaveLength(2);
});

it('clears the shop selection when a new area is picked from the search', async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();
  render(<ShoppingScreen plan={plan} shopping={shopping} onChange={onChange} />);

  await user.type(
    screen.getByLabelText('Search area by postcode or town'),
    '01000',
  );
  await user.click(screen.getByRole('option', { name: /01000.*Perlis.*Kangar/i }));
  expect(onChange).toHaveBeenCalledWith(expect.objectContaining({
    area: expect.objectContaining({ key: '01000' }),
    selectedCodes: [],
  }));
  expect(
    screen.getByLabelText('Search area by postcode or town'),
    'search box is cleared after picking',
  ).toHaveValue('');
});
