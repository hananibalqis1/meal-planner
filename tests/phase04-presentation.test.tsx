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
    expect(ruleBody('.table-scroll')).toContain('overflow-x: auto');
  });

  it('pins the basket Item column with a min-width and a tinted rowheader', () => {
    const scroll = ruleBody('.basket-table-scroll');
    expect(scroll).toContain('overflow-x: auto');
    expect(scroll, 'the basket wrapper cannot widen the page').toContain('max-width: 100%');
    expect(ruleBody('.basket-table')).toContain('min-width: 44rem');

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
    expect(pinnedRow).toContain('width: 10rem');
    expect(pinnedRow).toContain('overflow-wrap: anywhere');

    // The scoped tint and the 44rem minimum survive the column narrowing.
    expect(ruleBody(".basket-table tr.estimated th[scope='row']"))
      .toContain('background: #f1f8e9');
    expect(ruleBody('.basket-table')).toContain('min-width: 44rem');
  });

  it('keeps the approved summary typography with a sole bold grand total', () => {
    expect(ruleBody('.store-card h2')).toMatch(/font-size:\s*1rem/);
    expect(ruleBody('.store-card h2')).toMatch(/font-weight:\s*600/);
    expect(ruleBody('.summary-figures .label')).toMatch(/font-size:\s*0?\.9rem/);
    expect(ruleBody('.summary-figures .label')).toMatch(/font-weight:\s*600/);
    expect(ruleBody('.summary-figures .value')).toMatch(/font-size:\s*1rem/);
    expect(ruleBody('.summary-figures .value')).toMatch(/font-weight:\s*600/);
    expect(ruleBody('.grand-total')).toMatch(/font-size:\s*1\.3rem/);
    expect(ruleBody('.grand-total')).toMatch(/font-weight:\s*700/);
    expect(ruleBody('.subtotal')).toMatch(/font-weight:\s*600/);
  });

  it('renders provenance, a text-first estimate label and a summary after the stores', () => {
    const view = render(
      <ShoppingList basket={basket} hasArea areaShopCount={1} selectedCount={1} />,
    );
    expect(screen.getByText('estimated')).toBeTruthy();
    expect(screen.getByText('Price date: 2026-11-01')).toBeTruthy();
    expect(screen.getByText('Test catalog note')).toBeTruthy();
    expect(screen.getByText(/Grand total:/)).toBeTruthy();
    expect(view.container.querySelector('.store-list ~ .list-summary')).not.toBeNull();
    view.unmount();

    render(<ShoppingList basket={basket} hasArea areaShopCount={1} selectedCount={0} />);
    expect(screen.getByText('No shops selected')).toBeTruthy();
    expect(screen.queryByText(/Grand total:/)).toBeNull();
  });

  it('keeps table headings and columns stable', () => {
    expect(ruleBody('.basket-table')).toContain('table-layout: fixed');
    expect(ruleBody('.week-table')).toContain('table-layout: fixed');

    expect(css).toMatch(/\.basket-table thead th,\s*\.week-table thead th \{[^}]*position:\s*sticky/);
    expect(css).toMatch(/\.basket-table thead th,\s*\.week-table thead th \{[^}]*top:\s*0/);
    expect(css).toMatch(/\.basket-table thead th,\s*\.week-table thead th \{[^}]*z-index:\s*3/);

    expect(ruleBody('.basket-table td:nth-child(n + 3)')).toContain('text-align: right');
    expect(ruleBody('.week-table td:last-child')).toContain('text-align: right');

    for (const wrapper of ['.basket-table-scroll', '.week-table-scroll']) {
      expect(ruleBody(wrapper)).toContain('max-height: 70vh');
      expect(ruleBody(wrapper)).toContain('overflow-y: auto');
      expect(ruleBody(wrapper)).toContain('max-width: 100%');
    }

    const printBlock = css.slice(css.indexOf('@media print'));
    expect(printBlock).toMatch(/\.basket-table thead th,\s*\.week-table thead th \{[^}]*position:\s*static/);

    expect(css).toMatch(/@media screen and \(max-width: 48rem\) \{[^}]*box-shadow:\s*inset -8px 0 8px -8px/);

    // The week Day column must not absorb the leftover width at desktop.
    expect(ruleBody(".week-table thead th[scope='col']:first-child")).toContain('width: 10rem');
    expect(ruleBody(".week-table th[scope='row']")).toContain('width: 10rem');

    // The sticky corner must paint above the shared scrolling headers on both axes.
    const sharedHeader = ruleBody('.basket-table thead th,\n.week-table thead th');
    const sharedZ = Number(/z-index:\s*(\d+)/.exec(sharedHeader)![1]);
    const corners = [...css.matchAll(/\.basket-table thead th\[scope='col'\]:first-child(?:\s*,\s*\.week-table thead th\[scope='col'\]:first-child)?\s*\{([^}]*)\}/g)];
    const cornerZ = Math.max(...corners.map(match => Number(/z-index:\s*(\d+)/.exec(match[1])?.[1] ?? 0)));
    expect(cornerZ).toBeGreaterThan(sharedZ);

    // Narrow-screen backstop: the pinned item column still wraps and stays contained.
    expect(ruleBody(".basket-table th[scope='row']")).toContain('overflow-wrap: anywhere');
    expect(ruleBody('.table-scroll')).toContain('overflow-x: auto');
  });
});
