// tests/shoppinglist.test.tsx
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ShoppingList } from '../src/components/ShoppingList';
import { titleCaseLabel } from '../src/lib/display';
import { priceData } from '../src/lib/price-data';
import type { Basket, EstimateSource } from '../src/lib/types';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

// Values come from the bundled PriceCatcher snapshot; presentation applies
// display-time title casing to snapshot-sourced labels while pack units,
// prices, dates and provenance stay exact. Never rewrite the source values.
const data = priceData;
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
  confirmedTotal: 34.9,
  estimatedTotal: 0,
  unpriced: ['tofu'],
  sourceNote: 'Prices from Selangor — Petaling.',
};

/** A basket with one labelled area estimate, hosted on the first ticked store. */
const estimatedBasket: Basket = {
  ...basket,
  stores: [
    {
      ...basket.stores[0],
      lines: [
        ...basket.stores[0].lines,
        {
          itemCode: 1964, item: 'QUAKER OATS INSTANT OATMEALS', unit: '500 g',
          qty: 1, unitPrice: 8.5, lineTotal: 8.5, ingredient: 'oats',
          estimated: true, estimateSource: 'area',
        },
      ],
      subtotal: 29.5,
    },
    basket.stores[1],
  ],
  grandTotal: 43.4,
  confirmedTotal: 34.9,
  estimatedTotal: 8.5,
  unpriced: [],
};

/** Approved 04-UI-SPEC copy, asserted verbatim so wording cannot drift silently. */
const COPY = {
  noArea: 'Your shopping list needs a grocery area before prices can be found. Set one in Settings, then come back here.',
  noShopsFound: 'No shops are included for this area in the offline snapshot. Try a nearby town or district in Settings, then tick the shops you visit.',
  noShopsSelected: "Tick the shops you actually visit in Settings. We'll price your basket only from those shops, and no total is shown until at least one is selected.",
  planEmpty: 'Generate a weekly meal plan first. There are no ingredients to price yet.',
  basketError: "We couldn't price your basket. Check your grocery area and selected shops in Settings, then try again.",
} as const;

/** Formatted label as a regex so Testing Library's whitespace collapsing still matches. */
function labelPattern(value: string): RegExp {
  const escaped = titleCaseLabel(value).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(escaped.replace(/\s+/g, '\\s+'));
}

/** Summary figures are a text-first .label span followed by a .value span. */
function expectFigure(container: HTMLElement, label: string, value: string): void {
  const figures = container.querySelector<HTMLElement>('.summary-figures')!;
  const labelNode = within(figures).getByText(label);
  const valueNode = within(figures).getByText(value);
  expect(labelNode.className).toContain('label');
  expect(valueNode.className).toContain('value');
  expect(labelNode.compareDocumentPosition(valueNode) & Node.DOCUMENT_POSITION_FOLLOWING)
    .toBeTruthy();
}

describe('ShoppingList', () => {
  it('shows store subtotals, the grand total and price provenance', () => {
    render(<ShoppingList basket={basket} />);
    expect(screen.getByText(/^Grand total:/)).toBeInTheDocument();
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
    expect(text).toContain('Confirmed: RM 34.90');
    expect(text, 'a zero-value estimate is omitted from clipboard text')
      .not.toContain('Estimated:');
    expect(text, 'the zero-value estimate note is omitted from clipboard text')
      .not.toContain('Estimated prices are included in the grand total.');
    expect(text).toContain('Not priced from your shops: tofu');
    expect(text).toContain('CC BY 4.0');
    expect(screen.getByText('Shopping list copied to clipboard.')).toBeInTheDocument();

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

  it('shows no total when there are no shops in the area', () => {
    render(<ShoppingList basket={{ ...basket, stores: [], grandTotal: 0 }} />);
    expect(screen.getByRole('heading', { name: 'No shops found in this area' }))
      .toBeInTheDocument();
    expect(screen.getByText(COPY.noShopsFound)).toBeInTheDocument();
    expect(screen.queryByText(/Grand total/i)).not.toBeInTheDocument();
    expect(screen.queryAllByText(/subtotal/i)).toHaveLength(0);
  });

  // --- Phase 4: estimates, summary reorder, ordered states, provenance ---

  it('estimated: labels the row, tints it, notes it per store and copies the label', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    const { container } = render(<ShoppingList basket={estimatedBasket} />);

    const label = 'estimated';
    expect(screen.getByText(label)).toBeInTheDocument();
    expect(screen.getByText(label).className).toContain('estimate-label');
    const row = screen.getByText(label).closest('tr')!;
    expect(row.className).toContain('estimated');
    expect(within(row).getByText('500 g')).toBeInTheDocument();
    expect(row).toHaveTextContent('RM 8.50');
    expect(screen.getByText('Includes estimated prices — see the labels on each line.'))
      .toBeInTheDocument();
    expectFigure(container, 'Confirmed:', 'RM 34.90');
    expectFigure(container, 'Estimated:', 'RM 8.50');
    expect(screen.getByText('Grand total: RM 43.40')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /copy list/i }));
    const text = writeText.mock.calls[0][0] as string;
    expect(text).toContain(label);
    expect(text).toContain('Estimated: RM 8.50');
    expect(text).toContain('Grand total: RM 43.40');
  });

  it('estimated: pins the Item column with a rowheader that keeps the tint and label', () => {
    const { container } = render(<ShoppingList basket={estimatedBasket} />);
    const wrapper = container.querySelector('.basket-table-scroll');
    expect(wrapper, 'basket tables use the pinned-column scroll wrapper').not.toBeNull();
    expect(wrapper!.querySelector('.basket-table')).not.toBeNull();

    const rows = Array.from(container.querySelectorAll<HTMLTableRowElement>(
      '.basket-table tbody tr',
    ));
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) {
      const first = row.firstElementChild!;
      expect(first.tagName, 'each line row begins with a rowheader').toBe('TH');
      expect(first.getAttribute('scope')).toBe('row');
      expect(Array.from(row.children).slice(1).every(cell => cell.tagName === 'TD'),
        'the remaining cells stay data cells').toBe(true);
    }

    const estimatedRow = rows.find(row => row.classList.contains('estimated'))!;
    expect(estimatedRow, 'the estimated row keeps its tint').toBeTruthy();
    expect(estimatedRow.querySelector<HTMLElement>('th[scope="row"]')!)
      .toHaveTextContent('estimated');
  });

  it('keeps wrap-first content in the pinned Item rowheader', () => {
    const { container } = render(<ShoppingList basket={estimatedBasket} />);
    const firstHead = container.querySelector<HTMLElement>(
      '.basket-table thead th[scope="col"]',
    )!;
    expect(firstHead.textContent).toBe('Item');

    const estimatedRow = container.querySelector<HTMLTableRowElement>(
      '.basket-table tbody tr.estimated',
    )!;
    const pinnedCell = estimatedRow.firstElementChild!;
    expect(pinnedCell.tagName, 'the line begins with a rowheader').toBe('TH');
    expect(pinnedCell.getAttribute('scope')).toBe('row');
    expect((pinnedCell as HTMLElement).style.whiteSpace, 'no inline nowrap on the pinned cell')
      .not.toBe('nowrap');
    expect(pinnedCell.querySelector('.ingredient')).not.toBeNull();
    expect(pinnedCell.querySelector('.estimate-label')).not.toBeNull();
  });

  it('estimated: selected and area sources share one short text-first label', () => {
    for (const source of ['selected', 'area'] as const) {
      const variant = {
        ...estimatedBasket,
        stores: [{
          ...estimatedBasket.stores[0],
          lines: estimatedBasket.stores[0].lines.map(line => line.estimated
            ? { ...line, estimateSource: source }
            : line),
        }, estimatedBasket.stores[1]],
      };
      const { unmount } = render(<ShoppingList basket={variant} />);
      expect(screen.getByText('estimated')).toBeInTheDocument();
      expect(screen.queryByText(/average from/)).not.toBeInTheDocument();
      unmount();
    }
  });

  it('estimated: an unknown source uses the neutral label and clipboard matches every rendered label', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    const unknown = {
      ...estimatedBasket,
      stores: [{
        ...estimatedBasket.stores[0],
        lines: estimatedBasket.stores[0].lines.map(line => line.estimated
          ? { ...line, estimateSource: 'unrecognised' as EstimateSource }
          : line),
      }, estimatedBasket.stores[1]],
    };
    render(<ShoppingList basket={unknown} />);

    const neutral = 'estimated';
    expect(screen.getByText(neutral)).toBeInTheDocument();
    expect(screen.getByText(neutral).className).toContain('estimate-label');
    expect(screen.queryByText(/average from/)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /copy list/i }));
    const text = writeText.mock.calls[0][0] as string;
    expect(text).toContain(neutral);
    // Every label rendered on screen is copied verbatim into the plain text.
    for (const node of screen.getAllByText(/^estimated$/)) {
      expect(text).toContain(node.textContent!);
    }
    expect(text).toContain('Confirmed: RM 34.90');
    expect(text).toContain('Estimated: RM 8.50');
    expect(text).toContain('Estimated prices are included in the grand total.');
    expect(text).toContain('Grand total: RM 43.40');
  });

  it('summary: one section per ticked store with the summary after all stores', () => {
    const { container } = render(<ShoppingList basket={basket} />);
    const articles = screen.getAllByRole('article');
    expect(articles).toHaveLength(2);
    const stores = container.querySelector<HTMLElement>('.store-list')!;
    const summary = container.querySelector<HTMLElement>('.list-summary')!;
    expect(stores.compareDocumentPosition(summary) & Node.DOCUMENT_POSITION_FOLLOWING)
      .toBeTruthy();
    expectFigure(container, 'Confirmed:', 'RM 34.90');
    expect(screen.queryByText('Estimated:'), 'a zero-value estimate is omitted from the DOM')
      .not.toBeInTheDocument();
    expect(screen.queryByText('RM 0.00'), 'no zero-value figure is rendered').not.toBeInTheDocument();
    const grand = screen.getByText(/Grand total: RM 34.90/);
    expect(grand.className).toContain('grand-total');
    expect(within(summary).queryByText(/Estimated prices are included in the grand total./),
      'the zero-value estimate note is omitted from the DOM').not.toBeInTheDocument();
  });

  it('summary: a non-zero estimate keeps its figure, note and clipboard parity', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    const { container } = render(<ShoppingList basket={estimatedBasket} />);

    expectFigure(container, 'Estimated:', 'RM 8.50');
    expect(screen.getByText('Estimated prices are included in the grand total.'))
      .toBeInTheDocument();
    expect(screen.getByText('Grand total: RM 43.40')).toBeInTheDocument();
    expect(screen.getByText('Includes estimated prices — see the labels on each line.'))
      .toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /copy list/i }));
    const text = writeText.mock.calls[0][0] as string;
    expect(text).toContain('Estimated: RM 8.50');
    expect(text).toContain('Estimated prices are included in the grand total.');
    expect(text).toContain('Grand total: RM 43.40');
    expect(text).toContain('Includes estimated prices — see the labels on each line.');
  });

  it('summary: a ticked store with no lines still renders Subtotal: RM 0.00', () => {
    const emptyStore = {
      ...basket.stores[0], premiseCode: 9999, premise: 'UNTICKED-LINE STORE',
      lines: [], subtotal: 0,
    };
    render(<ShoppingList basket={{ ...basket, stores: [emptyStore, basket.stores[1]] }} />);
    const article = screen.getByRole('article', {
      name: `${titleCaseLabel(emptyStore.premise)} basket`,
    });
    expect(within(article).getByText('Subtotal: RM 0.00')).toBeInTheDocument();
    expect(article.querySelector('tbody tr')).toBeNull();
    expect(screen.queryByRole('article', { name: /AEON BIG SUBANG JAYA basket/i }))
      .not.toBeInTheDocument();
  });

  it('area: shows the exact no-area copy with no total', () => {
    render(<ShoppingList basket={basket} hasArea={false} />);
    expect(screen.getByRole('heading', { name: 'Choose a grocery area first' }))
      .toBeInTheDocument();
    expect(screen.getByText(COPY.noArea)).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(/Set one in Settings/);
    expect(screen.queryByText(/Grand total/i)).not.toBeInTheDocument();
  });

  it('no shops selected: shows the exact copy with no total and no silent add', () => {
    render(<ShoppingList basket={{ ...basket, stores: [], grandTotal: 0 }}
      areaShopCount={2} selectedCount={0} />);
    expect(screen.getByRole('heading', { name: 'No shops selected' })).toBeInTheDocument();
    expect(screen.getByText(COPY.noShopsSelected)).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(/no total is shown/);
    expect(screen.queryByText(/Grand total/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
  });

  it('no shops found: shows the exact area copy with a nearby-town next step', () => {
    render(<ShoppingList basket={basket} areaShopCount={0} selectedCount={0} />);
    expect(screen.getByRole('heading', { name: 'No shops found in this area' }))
      .toBeInTheDocument();
    expect(screen.getByText(COPY.noShopsFound)).toBeInTheDocument();
    expect(screen.getByRole('status'))
      .toHaveTextContent(/Try a nearby town or district in Settings/);
    expect(screen.queryByText(/Grand total/i)).not.toBeInTheDocument();
  });

  it('plan empty: shows the exact copy with no total', () => {
    render(<ShoppingList basket={basket} planEmpty />);
    expect(screen.getByRole('heading', { name: 'Your meal plan is empty' }))
      .toBeInTheDocument();
    expect(screen.getByText(COPY.planEmpty)).toBeInTheDocument();
    expect(screen.getByRole('status'))
      .toHaveTextContent(/Generate a weekly meal plan first\./);
    expect(screen.queryByText(/Grand total/i)).not.toBeInTheDocument();
  });

  it('error: a null basket renders the documented alert, never raw exception text', () => {
    render(<ShoppingList basket={null} />);
    expect(screen.getByRole('alert').textContent).toBe(COPY.basketError);
    expect(screen.queryByText(/No nutrition entry|TypeError|Error:/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Grand total/i)).not.toBeInTheDocument();
  });

  it('unpriced: uses the shops wording, keeps the group out of the total', () => {
    render(<ShoppingList basket={basket} />);
    const group = screen.getByRole('status', { name: 'Unpriced ingredients' });
    expect(within(group).getByRole('heading', { name: 'Not priced from your shops' }))
      .toBeInTheDocument();
    expect(group).toHaveTextContent(
      'These ingredients have no price at your selected shops or elsewhere in this area, so they are not in the total:',
    );
    expect(within(group).getByText('tofu')).toBeInTheDocument();
    expect(screen.queryByText(/Not priced in this district/)).not.toBeInTheDocument();
  });

  it('keeps pack size, price date, catalog source and license verbatim', () => {
    render(<ShoppingList basket={basket} />);
    expect(screen.getAllByText(/Price date: 2026-11-2/)).toHaveLength(2);
    expect(screen.getByText(/Prices as of 2026-11-25/)).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Catalog source' }))
      .toHaveTextContent(basket.sourceNote);
    expect(screen.getByText(/Price data: CC BY 4.0/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /print list/i })).toBeInTheDocument();
  });

  it('keeps the exact provenance prefix and full license text on screen and clipboard', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    render(<ShoppingList basket={basket} />);

    const list = screen.getByRole('region', { name: 'Shopping list' });
    expect(list).toHaveTextContent(/Prices as of/);
    expect(list).toHaveTextContent(data.meta.license);

    await user.click(screen.getByRole('button', { name: /copy list/i }));
    const text = writeText.mock.calls[0][0] as string;
    expect(text).toContain('Prices as of');
    expect(text).toContain(data.meta.license);
  });
});
