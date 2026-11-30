// tests/shoppinglist.test.tsx
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import prices from '../src/data/generated/prices.json';
import { ShoppingList } from '../src/components/ShoppingList';
import { titleCaseLabel } from '../src/lib/display';
import type { Basket, PriceData } from '../src/lib/types';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

// Values come from the bundled PriceCatcher snapshot; presentation applies
// display-time title casing to snapshot-sourced labels while pack units,
// prices, dates and provenance stay exact. Never rewrite the source values.
const data = prices as PriceData;
const premises = Object.values(data.states)
  .flatMap(byDistrict => Object.values(byDistrict))
  .flat();
const commaAddress = premises
  .map(store => store.address)
  .find(address => /,[A-Za-z0-9]/.test(address))!;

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

/** Formatted label as a regex so Testing Library's whitespace collapsing still matches. */
function labelPattern(value: string): RegExp {
  const escaped = titleCaseLabel(value).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(escaped.replace(/\s+/g, '\\s+'));
}

describe('ShoppingList', () => {
  it('shows store subtotals, the grand total and price provenance', () => {
    render(<ShoppingList basket={basket} />);
    expect(screen.getByText(/Grand total/i)).toBeInTheDocument();
    expect(screen.getAllByText(/subtotal/i).length).toBe(basket.stores.length);
    expect(screen.getByText(/as of/i)).toBeInTheDocument();
    expect(screen.getByText(/CC BY 4.0/i)).toBeInTheDocument();
  });

  it('shows formatted product names with each store metadata and line values', () => {
    render(<ShoppingList basket={basket} />);
    const aeon = screen.getByRole('article', {
      name: `${titleCaseLabel(basket.stores[0].premise)} basket`,
    });
    expect(aeon).toHaveTextContent(titleCaseLabel(basket.stores[0].address));
    expect(aeon).toHaveTextContent(basket.stores[0].premiseType);
    expect(aeon).toHaveTextContent(basket.stores[0].asOf);
    // Testing Library collapses whitespace, but the fixture keeps the source's double space.
    expect(within(aeon).getByText(labelPattern(basket.stores[0].lines[0].item)))
      .toBeInTheDocument();
    expect(within(aeon).getByText(titleCaseLabel(basket.stores[0].lines[1].item)))
      .toBeInTheDocument();
    expect(within(aeon).getByText('1kg')).toBeInTheDocument();
    expect(aeon).toHaveTextContent('RM 13.90');
    expect(aeon).toHaveTextContent('RM 21.00');
    const mydin = screen.getByRole('article', {
      name: `${titleCaseLabel(basket.stores[1].premise)} basket`,
    });
    expect(within(mydin).getByText(titleCaseLabel(basket.stores[1].lines[0].item)))
      .toBeInTheDocument();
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
    const first = basket.stores[0];
    expect(text, 'clipboard premise matches the displayed label')
      .toContain(titleCaseLabel(first.premise));
    expect(text, 'clipboard address matches the displayed label')
      .toContain(titleCaseLabel(first.address));
    expect(text, 'clipboard item matches the displayed label')
      .toContain(titleCaseLabel(first.lines[0].item));
    expect(text, 'source-cased premise is not copied').not.toContain(first.premise);
    expect(text, 'source-cased address is not copied').not.toContain(first.address);
    expect(text, 'source-cased item is not copied').not.toContain(first.lines[0].item);
    expect(text).toContain('Grand total: RM 34.90');
    expect(text).toContain('CC BY 4.0');
    expect(screen.getByRole('status')).toHaveTextContent(/copied/i);

    await user.click(screen.getByRole('button', { name: /print list/i }));
    expect(print).toHaveBeenCalledTimes(1);
  });

  it('spaces commas in the visual address and the copied clipboard text', async () => {
    // StoreChooser and AreaPicker need no edits: they call the same titleCaseLabel.
    // The full-suite run is the propagation guard proving comma spacing on every surface.
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    expect(commaAddress, 'fixture is a real snapshot address with a bare comma')
      .toMatch(/,[A-Za-z0-9]/);
    const store = { ...basket.stores[0], address: commaAddress };
    render(<ShoppingList basket={{ ...basket, stores: [store] }} />);

    const article = screen.getByRole('article', {
      name: `${titleCaseLabel(store.premise)} basket`,
    });
    const addressCell = within(article).getByText(titleCaseLabel(commaAddress));
    expect(addressCell.textContent, 'visual address has a space after every comma')
      .not.toMatch(/,(?! )/);
    expect(addressCell.textContent, 'visual address follows the shared formatter')
      .toBe(titleCaseLabel(commaAddress));

    await user.click(screen.getByRole('button', { name: /copy list/i }));
    const text = writeText.mock.calls[0][0] as string;
    const lines = text.split('\n');
    const clipboardAddress = lines[lines.findIndex(
      line => line.startsWith(titleCaseLabel(store.premise))) + 1];
    expect(clipboardAddress, 'clipboard address has a space after every comma')
      .not.toMatch(/,(?! )/);
    expect(clipboardAddress, 'clipboard address matches the visual, comma-spaced label')
      .toBe(addressCell.textContent);
  });

  it('still shows a grand total when no store could be priced', () => {
    render(<ShoppingList basket={{ ...basket, stores: [], grandTotal: 0 }} />);
    expect(screen.getByText(/Grand total: RM 0.00/)).toBeInTheDocument();
    expect(screen.queryAllByText(/subtotal/i)).toHaveLength(0);
    expect(screen.getByText(/tofu/)).toBeInTheDocument();
  });
});
