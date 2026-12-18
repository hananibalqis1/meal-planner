// Nyquist audit gap for 04-04-02: that plan task's <automated> command embeds
// `# [HEAD=0 EXPECT>=1 @UNPINNED]` markers inline, so bash comments out every
// gate after the first. This test makes the whole contract fail-detectable.
// @ts-expect-error - @types/node is intentionally absent; fs is available at runtime.
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import ShoppingList from '../src/components/ShoppingList';
import type { Basket } from '../src/lib/types';

const css = readFileSync('src/styles.css', 'utf8');

afterEach(() => {
  cleanup();
});

function ruleBody(selector: string): string {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) throw new Error(`Missing CSS rule: ${selector}`);
  return css.slice(start, css.indexOf('}', start));
}

const basket: Basket = {
  stores: [{
    premiseCode: 1,
    premise: 'TEST PREMISE WITH A VERY LONG NAME',
    address: 'A VERY LONG ADDRESS THAT MUST WRAP AT NARROW WIDTHS',
    premiseType: 'Supermarket',
    asOf: '2026-11-01',
    lines: [
      {
        itemCode: 100, item: 'TEST ITEM', unit: '1 kg', qty: 1,
        unitPrice: 10, lineTotal: 10, ingredient: 'rice',
        estimated: false, estimateSource: null,
      },
      {
        itemCode: 101, item: 'TEST ESTIMATE', unit: '500 g', qty: 1,
        unitPrice: 6, lineTotal: 6, ingredient: 'chicken',
        estimated: true, estimateSource: 'selected',
      },
    ],
    subtotal: 16,
  }],
  grandTotal: 16,
  confirmedTotal: 10,
  estimatedTotal: 6,
  unpriced: [],
  sourceNote: 'Test catalog note',
};

describe('04-04-02 presentation and long-text backstop', () => {
  it('keeps the wrap and table-containment mechanisms in CSS', () => {
    expect(ruleBody('.store-card h2')).toContain('overflow-wrap: anywhere');
    expect(ruleBody('.store-address')).toContain('overflow-wrap: anywhere');
    expect(ruleBody('.ingredient')).toContain('overflow-wrap: anywhere');
    expect(ruleBody('.table-scroll')).toContain('max-width: 100%');
  });

  it('pins the basket Item column with a min-width and a tinted rowheader', () => {
    const scroll = ruleBody('.table-scroll');
    expect(scroll).not.toContain('overflow-x: auto');
    expect(scroll, 'the basket wrapper cannot widen the page').toContain('max-width: 100%');
    expect(ruleBody('.basket-table')).toContain('min-width: min(44rem, 100%)');

    const pinnedHead = ruleBody(".basket-table thead th[scope='col']:first-child");
    expect(pinnedHead).toContain('position: sticky');
    expect(pinnedHead).toContain('left: 0');
    expect(pinnedHead).toContain('z-index: 2');

    const pinnedRow = ruleBody(".basket-table th[scope='row']");
    expect(pinnedRow).toContain('position: sticky');
    expect(pinnedRow).toContain('left: 0');
    expect(pinnedRow).toContain('z-index: 1');

    expect(ruleBody(".basket-table tr.estimated th[scope='row']"))
      .toContain('background: #f1f8e9');
  });

  it('scopes nowrap to thead headers so the pinned Item rowheader wraps', () => {
    // nowrap reaches only the two thead selectors; basket rowheaders must wrap.
    expect(css).toMatch(
      /\.basket-table thead th,\s*\.week-table thead th \{[^}]*white-space:\s*nowrap/,
    );

    const pinnedRow = ruleBody(".basket-table th[scope='row']");
    expect(pinnedRow, 'rowheaders must not inherit the shared nowrap')
      .not.toContain('white-space: nowrap');
    expect(pinnedRow).toContain('width: 24%');
    expect(pinnedRow).toContain('overflow-wrap: anywhere');

    // The scoped tint and the 44rem minimum survive the column narrowing.
    expect(ruleBody(".basket-table tr.estimated th[scope='row']"))
      .toContain('background: #f1f8e9');
    expect(ruleBody('.basket-table')).toContain('min-width: min(44rem, 100%)');
  });

  it('keeps the approved summary typography with a sole bold grand total', () => {
    expect(ruleBody('.store-card h2')).toContain('font-size: var(--font-size-body)');
    expect(ruleBody('.store-card h2')).toMatch(/font-weight:\s*600/);
    expect(ruleBody('.summary-figures .label')).toContain('font-size: var(--font-size-small)');
    expect(ruleBody('.summary-figures .label')).toMatch(/font-weight:\s*600/);
    expect(ruleBody('.summary-figures .value')).toContain('font-size: var(--font-size-body)');
    expect(ruleBody('.summary-figures .value')).toMatch(/font-weight:\s*600/);
    expect(ruleBody('.grand-total')).toContain('font-size: var(--font-size-title)');
    expect(ruleBody('.grand-total')).toMatch(/font-weight:\s*700/);
    expect(ruleBody('.subtotal')).toMatch(/font-weight:\s*600/);
  });

  it('renders provenance, a text-first estimate label and a summary after the stores', () => {
    const view = render(
      <ShoppingList basket={basket} hasArea areaShopCount={1} selectedCount={1} />,
    );
    expect(screen.getByText('estimated')).toBeTruthy();
    for (const row of view.container.querySelectorAll('tbody tr')) {
      expect(Array.from(row.querySelectorAll('td'), cell => cell.dataset.label))
        .toEqual(['Pack', 'Qty', 'Unit price', 'Line total']);
    }
    expect(screen.getByText('Price date: 2026-11-01')).toBeTruthy();
    expect(screen.getByText('Test catalog note')).toBeTruthy();
    expect(screen.getByText(/Grand total:/)).toBeTruthy();
    expect(view.container.querySelector('.store-list ~ .list-summary')).not.toBeNull();
    view.unmount();

    render(<ShoppingList basket={basket} hasArea areaShopCount={1} selectedCount={0} />);
    expect(screen.getByText('No shops selected')).toBeTruthy();
    expect(screen.queryByText(/Grand total:/)).toBeNull();
  });

  it('keeps table headings and columns stable without an inner scroll', () => {
    expect(ruleBody('.basket-table')).toContain('min-width: min(44rem, 100%)');
    expect(ruleBody('.week-table')).toContain('min-width: 44rem');

    expect(css).toMatch(/\.basket-table thead th,\s*\.week-table thead th \{[^}]*position:\s*sticky/);
    expect(css).toMatch(/\.basket-table thead th,\s*\.week-table thead th \{[^}]*top:\s*0/);
    expect(css).toMatch(/\.basket-table thead th,\s*\.week-table thead th \{[^}]*z-index:\s*3/);

    expect(ruleBody('.basket-table td:nth-child(n + 3)')).toContain('text-align: right');
    expect(ruleBody(".week-table td[data-label='Daily kcal']")).toContain('text-align: right');
    expect(ruleBody('.week-table thead th:not(:first-child)')).toContain('white-space: normal');

    expect(ruleBody('.table-scroll')).not.toContain('max-height');
    expect(ruleBody('.table-scroll')).not.toContain('overflow-y');
    expect(css).not.toContain('box-shadow: inset');

    // Percentage widths keep the identifier column about one-sixth/one-quarter.
    expect(ruleBody(".week-table thead th[scope='col']:first-child")).toContain('width: 16%');
    expect(ruleBody(".week-table th[scope='row']")).toContain('width: 16%');
    expect(ruleBody(".basket-table thead th[scope='col']:first-child")).toContain('width: 24%');
    expect(ruleBody(".basket-table th[scope='row']")).toContain('width: 24%');

    // The sticky corner must paint above the shared scrolling headers on both axes.
    const sharedHeader = ruleBody('.basket-table thead th,\n.week-table thead th');
    const sharedZ = Number(/z-index:\s*(\d+)/.exec(sharedHeader)![1]);
    const corners = [...css.matchAll(/\.basket-table thead th\[scope='col'\]:first-child(?:\s*,\s*\.week-table thead th\[scope='col'\]:first-child)?\s*\{([^}]*)\}/g)];
    const cornerZ = Math.max(...corners.map(match => Number(/z-index:\s*(\d+)/.exec(match[1])?.[1] ?? 0)));
    expect(cornerZ).toBeGreaterThan(sharedZ);

    expect(ruleBody(".basket-table th[scope='row']")).toContain('overflow-wrap: anywhere');
  });

  it('gives the weekly plan more room for calories and keeps meal names regular', () => {
    expect(ruleBody('.meal-matrix table')).toContain('table-layout: fixed');
    expect(ruleBody('.meal-matrix table thead th:first-child')).toContain('width: 12%');
    expect(ruleBody('.meal-matrix table thead th:not(:first-child):not(:last-child)'))
      .toContain('width: 18%');
    expect(ruleBody('.meal-matrix table thead th:last-child')).toContain('width: 16%');
    expect(ruleBody(".meal-matrix table tbody td[data-label='Daily kcal']"))
      .toContain('text-align: right');
    expect(ruleBody('.meal-name')).toContain('font-weight: var(--font-weight-regular)');
  });

  it('shows labels and releases table widths and pinned headers on phones', () => {
    const mobile = css.split('@media screen and (max-width: 48rem)')[1]?.split('@media print')[0];
    expect(mobile).toMatch(/\.week-table,\s*\.basket-table\s*\{[^}]*min-width: 0/);
    expect(mobile).toMatch(/\.table-scroll tbody tr\s*\{[^}]*display: block/);
    expect(mobile).toMatch(/th\[scope='row'\][^{]*\{[^}]*position: static/);
    expect(mobile).toMatch(/td::before\s*\{[^}]*content: attr\(data-label\)/);
  });

  it('keeps comparison rows aligned and totals visually separated', () => {
    expect(ruleBody('.basket-item-row')).toContain('grid-template-columns: minmax(0, 1fr) auto auto');
    expect(ruleBody('.basket-item-row')).toContain('min-width: 0');
    expect(ruleBody('.basket-item-price')).toContain('text-align: right');
    expect(ruleBody('.basket-item-name')).toContain('overflow-wrap: anywhere');
    expect(ruleBody('.basket-store')).toContain('overflow: hidden');
    expect(ruleBody('.basket-store-total-value')).toContain('font-size: var(--font-size-title)');
    expect(ruleBody('.basket-summary__row')).toContain('border-bottom: 1px solid');
    expect(ruleBody('.basket-tab-list .basket-tab')).toContain('background: transparent');
    expect(ruleBody('.basket-tab-list .basket-tab'), 'global button margin must not leak into tabs')
      .toContain('margin: 0');
    expect(ruleBody('.basket-tab-list .basket-tab'), 'global button radius must not leak into tabs')
      .toContain('border-radius: 0');
    expect(ruleBody('.shopping-list .list-actions'), 'Step 3 to actions gap stays 32px')
      .toContain('margin-top: 2rem');
  });

  it('stacks basket rows and keeps long values wrapping on narrow screens', () => {
    const mobile = css.slice(css.lastIndexOf('@media screen and (max-width: 48rem)'));
    expect(mobile).toMatch(/\.basket-item-row\s*\{[^}]*grid-template-columns:\s*1fr/);
    expect(mobile).toMatch(/\.basket-item-price\s*\{[^}]*text-align:\s*left/);
    expect(mobile).toMatch(/\.basket-item-name\s*\{[^}]*white-space:\s*normal/);
  });

  it('gives meal-plan cards the same internal padding as shared cards', () => {
    expect(ruleBody('.weekly-target-card')).toContain('padding: var(--space-4)');
    expect(ruleBody('.meal-day-card')).toContain('padding: var(--space-4)');
  });

  it('keeps the app content inset from the header and viewport edge', () => {
    expect(ruleBody('main.app-content')).toContain(
      'padding: var(--space-6) var(--space-4) var(--space-8)',
    );
  });

  it('uses one shared shell inset instead of nested page padding', () => {
    expect(css).toMatch(
      /\.app-content > \.(?:onboarding|dashboard|week-plan|shopping-list|settings|meal-planner)[\s\S]*?padding: 0/,
    );
  });
});
