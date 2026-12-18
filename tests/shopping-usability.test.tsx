// tests/shopping-usability.test.tsx — step order and search visibility on the
// live ShoppingScreen, using the real AreaPicker and StoreChooser.
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ShoppingScreen from '../src/components/ShoppingScreen';
import { ITEM_ALIASES } from '../src/data/item-aliases';
import type { PremisePrice, WeekPlan } from '../src/lib/types';

const priced = (entries: Array<[string, string, number]>): PremisePrice['items'] =>
  entries.map(([ingredient, unit, price]) => ({
    itemCode: ITEM_ALIASES[ingredient][0],
    item: ingredient.toUpperCase(),
    unit,
    price,
  }));

const shops: PremisePrice[] = [
  {
    premiseCode: 1,
    premise: 'MYDIN USJ',
    address: 'Jalan USJ, Subang Jaya',
    premiseType: 'Hypermarket',
    asOf: '2026-11-29',
    items: priced([
      ['sugar', '500 G', 2], ['oats', '250 G', 3], ['rice', '5 KG', 25],
      ['chicken breast', '1 KG', 18], ['carrot', '250 G', 3],
    ]),
  },
  {
    premiseCode: 2,
    premise: 'GIANT SUBANG',
    address: 'Jalan Kemajuan, Subang Jaya',
    premiseType: 'Hypermarket',
    asOf: '2026-11-29',
    items: priced([
      ['sugar', '500 G', 2.5], ['oats', '250 G', 3.5], ['rice', '5 KG', 24],
      ['chicken breast', '1 KG', 19], ['carrot', '250 G', 2.5],
    ]),
  },
  {
    premiseCode: 3,
    premise: 'PASAR AWAM BATU PAHAT',
    address: 'PASAR AWAM BATU PAHAT,Jalan Ibrahim,83000 Batu Pahat',
    premiseType: 'Market',
    asOf: '2026-11-29',
    items: priced([
      ['oats', '250 G', 3.2], ['chicken breast', '1 KG', 17], ['carrot', '250 G', 3.4],
    ]),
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
      ingredients: [
        { name: 'sugar', grams: 100 },
        { name: 'oats', grams: 100 },
        { name: 'rice', grams: 250 },
        { name: 'chicken breast', grams: 100 },
        { name: 'carrot', grams: 100 },
      ],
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
  selectedCodes: [1, 2, 3],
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
    prices.compareDocumentPosition(screen.getByRole('tab', { name: 'Single shop' }))
      & Node.DOCUMENT_POSITION_FOLLOWING,
    'basket tabs sit inside the prices step',
  ).toBeTruthy();
});

it('groups area search and shops in one Step 2 panel', () => {
  render(<ShoppingScreen plan={plan} shopping={shopping} onChange={vi.fn()} />);

  const panel = document.querySelector('.shopping-preferences__panel')!;
  const title = screen.getByRole('heading', { name: 'Choose your grocery area' });
  const search = screen.getByLabelText('Search area by postcode or town');
  const selectedArea = screen.getByText(/Selected area:/);
  const subheading = screen.getByRole('heading', { name: 'Shops in this area' });
  const firstShop = screen.getAllByRole('checkbox')[0];

  expect(panel.contains(title), 'step title sits outside the panel, like other steps').toBe(false);
  expect(
    title.compareDocumentPosition(panel) & Node.DOCUMENT_POSITION_FOLLOWING,
    'title comes before the panel',
  ).toBeTruthy();
  expect(panel.contains(search), 'search sits inside the Step 2 panel').toBe(true);
  expect(panel.contains(subheading), 'shop subheading sits inside the same panel').toBe(true);
  expect(subheading).toHaveProperty('tagName', 'H3');
  expect(
    search.compareDocumentPosition(selectedArea) & Node.DOCUMENT_POSITION_FOLLOWING,
    'selected area follows the search',
  ).toBeTruthy();
  expect(
    selectedArea.compareDocumentPosition(subheading) & Node.DOCUMENT_POSITION_FOLLOWING,
    'shop subheading follows the selected area',
  ).toBeTruthy();
  expect(
    subheading.compareDocumentPosition(firstShop) & Node.DOCUMENT_POSITION_FOLLOWING,
    'shop list follows the subheading, still inside Step 2',
  ).toBeTruthy();
});

it('does not repeat price-source guidance inside the comparison tabs', () => {
  render(<ShoppingScreen plan={plan} shopping={shopping} onChange={vi.fn()} />);

  expect(screen.queryByText(/Prices are from your selected shops unless marked estimated\./))
    .not.toBeInTheDocument();
  expect(screen.queryByText('Confirmed shop price.')).not.toBeInTheDocument();
});

it('nests subordinate headings under their step headings', () => {
  render(<ShoppingScreen plan={plan} shopping={shopping} onChange={vi.fn()} />);
  expect(screen.queryByText('Choose your area to see nearby shops and prices.'))
    .not.toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'Shops in your area' }))
    .not.toBeInTheDocument();
  expect(
    screen.getByRole('heading', { name: /mydin/i }),
    'shop basket names remain the smallest visible headings in the comparison',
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

  expect(screen.getAllByRole('checkbox')).toHaveLength(3);
  const search = screen.getByLabelText('Search area by postcode or town');
  await user.type(search, '01000');
  expect(screen.queryAllByRole('checkbox'), 'old-area shops hid while typing').toHaveLength(0);
  expect(screen.queryByText('Shops in your area')).not.toBeInTheDocument();

  await user.clear(search);
  expect(screen.getAllByRole('checkbox'), 'saved shops return after clearing').toHaveLength(3);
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

it('uses outcome-focused tab names without duplicate helper headings', async () => {
  const user = userEvent.setup();
  render(<ShoppingScreen plan={plan} shopping={shopping} onChange={vi.fn()} />);

  expect(screen.getByRole('tab', { name: 'Single shop' })).toBeInTheDocument();
  expect(screen.getByRole('tab', { name: 'Cheapest per item' })).toBeInTheDocument();
  expect(screen.queryByText(/Buy all items at one shop/)).not.toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'Prices at each shop' })).not.toBeInTheDocument();

  await user.click(screen.getByRole('tab', { name: 'Cheapest per item' }));
  expect(screen.queryByText("Buy each item where it's cheapest. See the total for everything."))
    .not.toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'Cheapest shop for each item' })).not.toBeInTheDocument();
});

it('shows a clean summary in cheapest-complete order with the incomplete shop last', () => {
  render(<ShoppingScreen plan={plan} shopping={shopping} onChange={vi.fn()} />);

  const rows = document.querySelectorAll('.basket-summary__row');
  expect(rows).toHaveLength(3);
  expect(rows[0]).toHaveTextContent('Mydin Usj');
  expect(rows[0]).toHaveTextContent('RM 51.00');
  expect(rows[0]).toHaveTextContent('Cheapest complete shop');
  expect(rows[1]).toHaveTextContent('Giant Subang');
  expect(rows[1]).toHaveTextContent('RM 51.50');
  expect(rows[2]).toHaveTextContent('Pasar Awam Batu Pahat');
  expect(rows[2]).toHaveTextContent('RM 23.60');
  expect(rows[2]).toHaveTextContent('Missing 2 items');
  expect(screen.queryByText('Pasar Awam Batu Pahat covers 3 of 5 items only.')).not.toBeInTheDocument();
  expect(document.querySelector('.basket-summary__row--cheapest')).toBe(rows[0]);
});

it('sorts card items A-Z, removes repeated card metadata, and strips a repeated shop name from the address', () => {
  render(<ShoppingScreen plan={plan} shopping={shopping} onChange={vi.fn()} />);

  const cards = document.querySelectorAll('.basket-store');
  expect(cards).toHaveLength(3);
  const first = cards[0];
  expect(first.querySelector('.basket-store-total')).toBeNull();
  expect(first.querySelector('.basket-completeness')).toBeNull();
  const names = [...first.querySelectorAll('.basket-item-name')]
    .map(el => el.childNodes[0]?.textContent?.trim().toLowerCase());
  expect(names).toEqual(['carrot', 'chicken breast', 'oats', 'rice', 'sugar']);

  const third = cards[2];
  expect(third.querySelector('.basket-completeness')).toBeNull();
  expect(third.querySelector('.basket-store-meta')).toHaveTextContent('Jalan Ibrahim');
  expect(third.querySelector('.basket-store-meta')).not.toHaveTextContent('Pasar Awam Batu Pahat');
  expect(document.querySelectorAll('.basket-subtotal')).toHaveLength(0);
  expect(document.querySelectorAll('.basket-store-badge')).toHaveLength(0);
});

it('shows the short savings line for the save, no-save, and no-complete-shop cases', async () => {
  const user = userEvent.setup();
  const { unmount } = render(<ShoppingScreen plan={plan} shopping={shopping} onChange={vi.fn()} />);
  expect(screen.getByText('You save RM 2.50 by buying from 3 shops.')).toBeInTheDocument();
  unmount();

  render(<ShoppingScreen plan={plan} shopping={{ ...shopping, selectedCodes: [1] }} onChange={vi.fn()} />);
  expect(screen.getByText('Buying from more than one shop saves nothing.')).toBeInTheDocument();
  cleanup();

  render(<ShoppingScreen plan={plan} shopping={{ ...shopping, selectedCodes: [3] }} onChange={vi.fn()} />);
  expect(screen.getByText('No shop covers your full list.')).toBeInTheDocument();
  expect(screen.getByRole('tab', { name: 'Single shop' })).toBeInTheDocument();
  await user.click(screen.getByRole('tab', { name: 'Cheapest per item' }));
  expect(screen.getByText('No shop covers your full list.')).toBeInTheDocument();
});

it('lists globally unpriced items once at the bottom with quantity-unknown marked', () => {
  const planWithUnknowns: WeekPlan = {
    ...plan,
    days: [{
      ...plan.days[0],
      meals: [{
        ...plan.days[0].meals[0],
        ingredients: [
          { name: 'oats', grams: 100 },
          { name: 'tofu', grams: 100 },
          { name: 'fish sauce', grams: 50 },
        ],
      }],
    }],
  };
  // Two selected shops: items missing everywhere belong in the bottom note.
  render(<ShoppingScreen plan={planWithUnknowns} shopping={{ ...shopping, selectedCodes: [1, 2] }} onChange={vi.fn()} />);

  const lead = document.querySelector('.basket-unpriced');
  expect(lead).toHaveTextContent('No price at selected shops.');
  expect(lead).toHaveTextContent('Tofu');
  expect(lead).toHaveTextContent('Fish sauce (quantity unknown)');
  expect(screen.queryByText('Nearby prices (not in totals)')).not.toBeInTheDocument();
  expect(screen.queryByText('None found nearby.')).not.toBeInTheDocument();
  expect(document.querySelector('.basket-unmapped')).toBeNull();
});

it('shows Step 1 amounts as buy quantities in shopper units, A-Z, with no gram notes', () => {
  render(<ShoppingScreen plan={plan} shopping={shopping} onChange={vi.fn()} />);

  const section = screen.getByRole('heading', { name: 'Ingredients for this week' }).closest('section')!;
  expect(section).not.toHaveTextContent('Weekly totals');
  expect(section).not.toHaveTextContent('Purchase quantity unknown');
  const rows = [...section.querySelectorAll('.weekly-needs li')]
    .map(li => li.textContent?.replace(/\s+/g, ' ').trim());
  expect(rows).toEqual([
    'Carrot2 pcs',
    'Chicken breast100 g',
    'Oats100 g',
    'Rice100 g',
    'Sugar100 g',
  ]);
});

it('shows an unknown ingredient by name only in Step 1', () => {
  const planWithUnknown: WeekPlan = {
    ...plan,
    days: [{
      ...plan.days[0],
      meals: [{
        ...plan.days[0].meals[0],
        ingredients: [
          { name: 'oats', grams: 100 },
          { name: 'fish sauce', grams: 50 },
        ],
      }],
    }],
  };
  render(<ShoppingScreen plan={planWithUnknown} shopping={{ ...shopping, selectedCodes: [1] }} onChange={vi.fn()} />);

  const section = screen.getByRole('heading', { name: 'Ingredients for this week' }).closest('section')!;
  const rows = [...section.querySelectorAll('.weekly-needs li')]
    .map(li => li.textContent?.replace(/\s+/g, ' ').trim());
  expect(rows).toEqual(['Fish sauce', 'Oats100 g']);
  expect(section).not.toHaveTextContent('Purchase quantity unknown');
});

it('copies a detailed grocery document rather than rendered page guidance', async () => {
  const user = userEvent.setup();
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  render(<ShoppingScreen plan={plan} shopping={shopping} onChange={vi.fn()} />);

  const copyButton = screen.getByRole('button', { name: 'Copy grocery list' });
  const footer = document.querySelector('.price-reference');
  expect(footer).not.toBeNull();
  expect(
    copyButton.compareDocumentPosition(footer!) & Node.DOCUMENT_POSITION_FOLLOWING,
    'reference footer renders after the action buttons',
  ).toBeTruthy();
  expect(footer).toHaveTextContent('Prices as of 29 Nov 2026');
  expect(footer).toHaveTextContent(/CC BY 4\.0/);
  expect(footer?.querySelector('.source-urls')).toBeNull();
  expect(footer?.querySelectorAll('a')).toHaveLength(0);

  await user.click(copyButton);
  expect(writeText).toHaveBeenCalledTimes(1);
  const copied = String(writeText.mock.calls[0][0]) as string;
  expect(copied).toContain('Healthy Meal Planner — Grocery list');
  expect(copied).toContain('Weekly ingredients');
  expect(copied).toContain('Prices by shop');
  expect(copied).toContain('Mydin Usj');
  expect(copied).toContain('- Rice — 1 × 5 kg — RM 25.00');
  expect(copied).toContain('Subtotal: RM 51.00');
  expect(copied).toMatch(/total/i);
  expect(copied).toContain('Prices as of 29 Nov 2026');
  expect(copied).toContain('CC BY');
  expect(copied).not.toContain('Compare one shop with a split basket');
  expect(copied).not.toContain('Nearby estimates');
  expect(copied).not.toContain('Search your grocery area');
  expect(screen.getByText('Shopping list copied.')).toBeInTheDocument();
});

it('keeps missing ingredients explicit in copied grocery content', async () => {
  const user = userEvent.setup();
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  const planWithUnknown: WeekPlan = {
    ...plan,
    days: [{
      ...plan.days[0],
      meals: [{
        ...plan.days[0].meals[0],
        ingredients: [
          { name: 'oats', grams: 100 },
          { name: 'fish sauce', grams: 50 },
        ],
      }],
    }],
  };
  render(
    <ShoppingScreen
      plan={planWithUnknown}
      shopping={{ ...shopping, selectedCodes: [3] }}
      onChange={vi.fn()}
    />,
  );

  await user.click(screen.getByRole('button', { name: 'Copy grocery list' }));

  const copied = String(writeText.mock.calls[0][0]) as string;
  expect(copied).toContain('Items not fully priced at selected shops');
  expect(copied).toContain('- Fish sauce');
});

it('shows grocery actions only with priced results and labels them by their output', () => {
  render(<ShoppingScreen plan={plan} shopping={shopping} onChange={vi.fn()} />);

  const prices = screen.getByRole('heading', { name: 'Prices at your shops' }).closest('section')!;
  expect(within(prices).getByRole('button', { name: 'Copy grocery list' })).toBeInTheDocument();
  expect(within(prices).getByRole('button', { name: 'Print grocery list' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Ingredients for this week' }).closest('section'))
    .not.toHaveTextContent('Copy grocery list');

  cleanup();
  render(<ShoppingScreen plan={plan} shopping={{ area: null, selectedCodes: [] }} onChange={vi.fn()} />);
  expect(screen.queryByRole('button', { name: 'Copy grocery list' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Print grocery list' })).not.toBeInTheDocument();
});

it('hides grocery actions when selected shops have no priced items', () => {
  const unpriceablePlan: WeekPlan = {
    ...plan,
    days: [{
      ...plan.days[0],
      meals: [{
        ...plan.days[0].meals[0],
        ingredients: [{ name: 'fish sauce', grams: 50 }],
      }],
    }],
  };
  render(
    <ShoppingScreen
      plan={unpriceablePlan}
      shopping={{ ...shopping, selectedCodes: [3] }}
      onChange={vi.fn()}
    />,
  );

  expect(screen.queryByRole('button', { name: 'Copy grocery list' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Print grocery list' })).not.toBeInTheDocument();
});
