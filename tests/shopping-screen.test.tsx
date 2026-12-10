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

it('uses the same sentence-case row and total hierarchy in both basket tabs', () => {
  render(<ShoppingScreen plan={plan} shopping={shopping} onChange={vi.fn()} />);

  const assertRows = (panel: HTMLElement): void => {
    const rows = panel.querySelectorAll('.basket-item-row');
    expect(rows).toHaveLength(1);
    expect(rows[0].querySelector('.basket-item-name')).toHaveTextContent('Oats');
    expect(rows[0].querySelector('.basket-item-name')).not.toHaveTextContent('OATS');
    expect(rows[0].querySelector('.basket-item-product')).toBeNull();
    expect(rows[0].querySelector('.basket-item-quantity')).toHaveTextContent('1 × 250 g');
    expect(rows[0].querySelector('.basket-item-price')).toHaveTextContent('RM 3.00');
    expect(panel.querySelector('.basket-store-total')).toBeTruthy();
  };

  assertRows(screen.getByRole('tabpanel', { name: 'Single basket' }));
  expect(document.querySelector('.basket-store-meta')).toHaveTextContent(
    "Lotus'S Stores (Malaysia) Sdn. Bhd. Lot 37820 & 11196, Mukim Kajang, Saujana Impian, 43000 Kajang, Selangor Darul Ehsan.",
  );
  expect(document.querySelector('.basket-store-meta')).not.toHaveTextContent('2026-11-29');
  expect(screen.getByText('Prices as of 29 Nov 2026')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('tab', { name: 'Split basket' }));
  assertRows(screen.getByRole('tabpanel', { name: 'Split basket' }));
  expect(document.querySelector('.basket-savings')).toHaveTextContent(/You save|more than one shop saves nothing/);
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

  const warning = document.querySelector('.basket-unpriced');
  expect(warning).toHaveTextContent('Tofu');
  expect(warning).not.toHaveTextContent('TOFU');
});
