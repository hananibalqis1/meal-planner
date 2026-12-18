import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import ShoppingScreen from '../src/components/ShoppingScreen';
import { ITEM_ALIASES } from '../src/data/item-aliases';
import type { PremisePrice, WeekPlan } from '../src/lib/types';

const shops: PremisePrice[] = [
  {
    premiseCode: 1,
    premise: 'MYDIN USJ',
    address: "LOTUS'S STORES (MALAYSIA) SDN. BHD. LOT 37820 & 11196, MUKIM KAJANG, SAUJANA IMPIAN, 43000 KAJANG, SELANGOR DARUL EHSAN.",
    premiseType: 'Hypermarket',
    asOf: '2026-11-29',
    items: [{ itemCode: ITEM_ALIASES.oats[0], item: 'OATS', unit: '250 G', price: 3 }],
  },
];

vi.mock('../src/lib/shops', () => ({ shopsForArea: () => shops }));
vi.mock('../src/components/AreaPicker', () => ({ default: () => null }));
vi.mock('../src/components/StoreChooser', () => ({ default: () => null }));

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

it('uses the same sentence-case row hierarchy in both basket tabs', () => {
  render(<ShoppingScreen plan={plan} shopping={shopping} onChange={vi.fn()} />);

  const assertRows = (panel: HTMLElement): void => {
    const rows = panel.querySelectorAll('.basket-item-row');
    expect(rows).toHaveLength(1);
    expect(rows[0].querySelector('.basket-item-name')).toHaveTextContent('Oats');
    expect(rows[0].querySelector('.basket-item-name')).not.toHaveTextContent('OATS');
    expect(rows[0].querySelector('.basket-item-product')).toBeNull();
    expect(rows[0].querySelector('.basket-item-quantity')).toHaveTextContent('1 × 250 g');
    expect(rows[0].querySelector('.basket-item-price')).toHaveTextContent('RM 3.00');
    expect(panel.querySelector('.basket-store-total')).toBeNull();
  };

  assertRows(screen.getByRole('tabpanel', { name: 'Single shop' }));
  expect(document.querySelector('.basket-store-meta')).toHaveTextContent(
    "Lotus'S Stores (Malaysia) Sdn. Bhd. Lot 37820 & 11196, Mukim Kajang, Saujana Impian, 43000 Kajang, Selangor Darul Ehsan.",
  );
  expect(document.querySelector('.basket-store-meta')).not.toHaveTextContent('2026-11-29');
  expect(screen.getByText('Prices as of 29 Nov 2026')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('tab', { name: 'Cheapest per item' }));
  assertRows(screen.getByRole('tabpanel', { name: 'Cheapest per item' }));
  expect(document.querySelector('.basket-savings')).toHaveTextContent(/You save|more than one shop saves nothing/);
});

it('shows missing ingredients inside each store card without hiding priced rows', () => {
  const planWithMissingIngredient: WeekPlan = {
    ...plan,
    days: [{
      ...plan.days[0],
      meals: [{
        ...plan.days[0].meals[0],
        ingredients: [
          { name: 'oats', grams: 100 },
          { name: 'rice', grams: 100 },
        ],
      }],
    }],
  };

  render(<ShoppingScreen
    plan={planWithMissingIngredient}
    shopping={shopping}
    onChange={vi.fn()}
  />);

  const store = screen.getByRole('heading', { name: 'Mydin Usj' }).closest('.basket-store')!;
  expect(store.querySelector('.basket-item-row')).toHaveTextContent('Oats');
  expect(store.querySelector('.basket-store-missing')).toHaveTextContent('Missing at this shop');
  expect(store.querySelector('.basket-store-missing')).toHaveTextContent('Rice');
  expect(store.querySelector('.basket-store-missing strong')).toBeNull();
  expect(
    store.querySelector('.basket-store-missing')!
      .compareDocumentPosition(store.querySelector('.basket-item-row')!) & Node.DOCUMENT_POSITION_FOLLOWING,
    'missing items come first in the card, before the priced list',
  ).toBeTruthy();

  const summary = document.querySelector('.basket-summary__row')!;
  expect(document.querySelector('.basket-summary__shop')).toHaveTextContent('Mydin Usj · Missing 1 item');
  expect(summary).toHaveTextContent('Missing 1 item');
  expect(summary).not.toHaveTextContent('Missing: Rice');
  expect(document.querySelector('.basket-unpriced'), 'no duplicate bottom list for one shop').toBeNull();
  expect(document.querySelector('.weekly-needs strong'), 'ingredient names are not bold').toBeNull();
  expect(screen.queryByText('From plan to basket')).not.toBeInTheDocument();
  expect(screen.queryByText('Choose your area and shops, then compare nearby prices.'))
    .not.toBeInTheDocument();
});

it('puts cheapest complete shops first, then incomplete shops by subtotal', () => {
  const item = (ingredient: string, unit: string, price: number) => ({
    itemCode: ITEM_ALIASES[ingredient][0],
    item: ingredient.toUpperCase(),
    unit,
    price,
  });
  const shop = (premiseCode: number, premise: string, items: PremisePrice['items']): PremisePrice => ({
    premiseCode,
    premise,
    address: `${premise} address`,
    premiseType: 'Hypermarket',
    asOf: '2026-11-29',
    items,
  });
  // MYDIN USJ (already in `shops`) prices oats only for RM 3.00, so it is
  // incomplete with two gaps. The shops below distinguish "fewest gaps first"
  // (old ordering) from Option B: complete first, then subtotal ascending.
  shops.push(
    shop(2, 'COMPLETE SHOP', [
      item('oats', '250 G', 10), item('rice', '5 KG', 10), item('sugar', '500 G', 10),
    ]),
    shop(3, 'PRICEY PARTIAL', [
      item('oats', '250 G', 50), item('rice', '5 KG', 50),
    ]),
    shop(4, 'CHEAP PARTIAL', [
      item('oats', '250 G', 1),
    ]),
  );
  try {
    const planWithThreeIngredients: WeekPlan = {
      ...plan,
      days: [{
        ...plan.days[0],
        meals: [{
          ...plan.days[0].meals[0],
          ingredients: [
            { name: 'oats', grams: 100 },
            { name: 'rice', grams: 100 },
            { name: 'sugar', grams: 100 },
          ],
        }],
      }],
    };

    render(<ShoppingScreen
      plan={planWithThreeIngredients}
      shopping={{ ...shopping, selectedCodes: [1, 2, 3, 4] }}
      onChange={vi.fn()}
    />);

    const summaryNames = [...document.querySelectorAll('.basket-summary__shop')]
      .map(el => el.textContent?.trim());
    expect(summaryNames).toEqual([
      'Complete Shop · All items',
      'Cheap Partial · Missing 2 items',
      'Mydin Usj · Missing 2 items',
      'Pricey Partial · Missing 1 item',
    ]);

    const cardNames = [...document.querySelectorAll('.basket-store .basket-store-header h4')]
      .map(el => el.textContent?.trim());
    expect(cardNames).toEqual([
      'Complete Shop',
      'Cheap Partial',
      'Mydin Usj',
      'Pricey Partial',
    ]);
  } finally {
    shops.length = 1;
  }
});

it('sentence-cases unmapped basket labels at the display boundary', () => {
  const unmappedPlan: WeekPlan = {
    ...plan,
    days: [{
      ...plan.days[0],
      meals: [{
        ...plan.days[0].meals[0],
        ingredients: [
          { name: 'oats', grams: 100 },
          { name: 'TOFU', grams: 100 },
        ],
      }],
    }],
  };
  render(<ShoppingScreen plan={unmappedPlan} shopping={shopping} onChange={vi.fn()} />);

  const missing = document.querySelector('.basket-store-missing');
  // Tofu has a nutrition entry, so its quantity is known; it is only unpriced.
  expect(missing).toHaveTextContent('Tofu');
  expect(missing).not.toHaveTextContent('TOFU');
  expect(document.querySelector('.basket-unpriced'), 'single shop: card already lists it').toBeNull();
});
