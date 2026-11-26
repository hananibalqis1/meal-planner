// tests/shoppinglist.test.tsx
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ShoppingList } from '../src/components/ShoppingList';
import type { Basket } from '../src/lib/types';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

// Product names, pack units and prices are copied verbatim from the bundled
// PriceCatcher snapshot; the UI must never rewrite them.
const basket: Basket = {
  stores: [
    {
      premiseCode: 3178,
      premise: 'AEON BIG SUBANG JAYA',
      address: 'NO 3 JALAN SS16/1,47500 SUBANG JAYA, SELANGOR DARUL EHSAN,',
      premiseType: 'Hypermarket',
      asOf: '2026-11-25',
      lines: [
        {
          itemCode: 1583, item: 'BERAS SUPER CAP JATI TWR  5% (IMPORT)', unit: '1kg',
          qty: 1, unitPrice: 13.9, lineTotal: 13.9, ingredient: 'rice',
        },
        {
          itemCode: 1964, item: 'QUAKER OATS INSTANT OATMEALS', unit: '500 g',
          qty: 1, unitPrice: 7.1, lineTotal: 7.1, ingredient: 'oats',
        },
      ],
      subtotal: 21,
    },
    {
      premiseCode: 5274,
      premise: 'MYDIN USJ',
      address: 'NO 1 JALAN USJ 1, SUBANG JAYA, SELANGOR,',
      premiseType: 'Pasar Raya / Supermarket',
      asOf: '2026-11-24',
      lines: [
        {
          itemCode: 1, item: 'AYAM BERSIH - STANDARD', unit: '1kg',
          qty: 1, unitPrice: 8.19, lineTotal: 8.19, ingredient: 'chicken breast',
        },
        {
          itemCode: 1109, item: 'TELUR AYAM GRED A', unit: '30 biji',
          qty: 1, unitPrice: 5.71, lineTotal: 5.71, ingredient: 'egg',
        },
      ],
      subtotal: 13.9,
    },
  ],
  grandTotal: 34.9,
  unpriced: ['tofu'],
  sourceNote: 'Prices from Selangor — Petaling.',
};

describe('ShoppingList', () => {
  it('shows store subtotals, the grand total and price provenance', () => {
    render(<ShoppingList basket={basket} />);
    expect(screen.getByText(/Grand total/i)).toBeInTheDocument();
    expect(screen.getAllByText(/subtotal/i).length).toBe(basket.stores.length);
    expect(screen.getByText(/as of/i)).toBeInTheDocument();
    expect(screen.getByText(/CC BY 4.0/i)).toBeInTheDocument();
  });

  it('keeps product names verbatim and shows each store metadata and line values', () => {
    render(<ShoppingList basket={basket} />);
    const aeon = screen.getByRole('article', { name: /AEON BIG SUBANG JAYA/i });
    expect(aeon).toHaveTextContent(basket.stores[0].address);
    expect(aeon).toHaveTextContent(basket.stores[0].premiseType);
    expect(aeon).toHaveTextContent(basket.stores[0].asOf);
    // Testing Library collapses whitespace, but the fixture keeps the source's double space.
    expect(within(aeon).getByText(/BERAS SUPER CAP JATI TWR\s+5% \(IMPORT\)/))
      .toBeInTheDocument();
    expect(within(aeon).getByText('QUAKER OATS INSTANT OATMEALS')).toBeInTheDocument();
    expect(within(aeon).getByText('1kg')).toBeInTheDocument();
    expect(aeon).toHaveTextContent('RM 13.90');
    expect(aeon).toHaveTextContent('RM 21.00');
    const mydin = screen.getByRole('article', { name: /MYDIN USJ/i });
    expect(within(mydin).getByText('TELUR AYAM GRED A')).toBeInTheDocument();
    expect(within(mydin).getByText('30 biji')).toBeInTheDocument();
    expect(mydin).toHaveTextContent('RM 8.19');
    expect(mydin).toHaveTextContent('RM 13.90');
    expect(screen.getByText(/Grand total: RM 34.90/)).toBeInTheDocument();
  });

  it('reports unpriced ingredients and the catalog source note', () => {
    render(<ShoppingList basket={basket} />);
    expect(screen.getByText(/tofu/)).toBeInTheDocument();
    expect(screen.getByText(basket.sourceNote)).toBeInTheDocument();
  });

  it('copies the whole list and offers a print action', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    const print = vi.spyOn(window, 'print').mockImplementation(() => {});
    render(<ShoppingList basket={basket} />);

    await user.click(screen.getByRole('button', { name: /copy list/i }));
    expect(writeText).toHaveBeenCalledTimes(1);
    const text = writeText.mock.calls[0][0] as string;
    expect(text).toContain('AEON BIG SUBANG JAYA');
    expect(text).toContain('BERAS SUPER CAP JATI TWR  5% (IMPORT)');
    expect(text).toContain('Grand total: RM 34.90');
    expect(text).toContain('CC BY 4.0');
    expect(screen.getByRole('status')).toHaveTextContent(/copied/i);

    await user.click(screen.getByRole('button', { name: /print list/i }));
    expect(print).toHaveBeenCalledTimes(1);
  });

  it('still shows a grand total when no store could be priced', () => {
    render(<ShoppingList basket={{ ...basket, stores: [], grandTotal: 0 }} />);
    expect(screen.getByText(/Grand total: RM 0.00/)).toBeInTheDocument();
    expect(screen.queryAllByText(/subtotal/i)).toHaveLength(0);
    expect(screen.getByText(/tofu/)).toBeInTheDocument();
  });
});
