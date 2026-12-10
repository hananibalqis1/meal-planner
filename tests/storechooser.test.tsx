// tests/storechooser.test.tsx — full observable contract of the inline shop chooser.
// Fixtures are derived from the committed area/price snapshot, never hardcoded.
// @ts-expect-error - @types/node is intentionally absent; fs is available at runtime.
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import StoreChooser from '../src/components/StoreChooser';
import { titleCaseLabel } from '../src/lib/display';
import * as shops from '../src/lib/shops';
import { shopsForArea, shopsForCodes } from '../src/lib/shops';
import { STORAGE_KEY } from '../src/lib/storage';
import areasJson from '../src/data/generated/areas.json';
import type { AreaIndex, SelectedArea } from '../src/lib/types';

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
});

const index = areasJson as AreaIndex;

// Pick the first committed district whose codes resolve to at least two real
// premises. Nothing here depends on a hardcoded premise code, name or address.
const fixture = Object.entries(index.districts).find(
  ([, record]) => shopsForCodes(record.premiseCodes).length >= 2,
);
if (fixture === undefined) {
  throw new Error('Committed areas.json has no district with two resolvable premises');
}
const [fixtureKey, fixtureRecord] = fixture;
const [fixtureState, fixtureDistrict] = fixtureKey.split('|');
const area: SelectedArea = {
  kind: 'district',
  key: fixtureKey,
  label: fixtureDistrict,
  state: fixtureState,
  district: fixtureDistrict,
};
const listed = shopsForCodes(fixtureRecord.premiseCodes);
const first = listed[0];
const second = listed[1];

const renderChooser = (selectedCodes: number[] = [], onChange = vi.fn()) =>
  render(<StoreChooser area={area} selectedCodes={selectedCodes} onChange={onChange} />);

describe('StoreChooser', () => {
  it('defaults the shops heading to h2 for standalone use such as Settings', () => {
    renderChooser();
    expect(screen.getByRole('heading', { name: 'Shops in your area' }))
      .toHaveProperty('tagName', 'H2');
  });

  it('shows the documented empty state for zero valid shops, never a raw error', () => {
    render(<StoreChooser area={null} selectedCodes={[]} onChange={vi.fn()} />);
    expect(screen.getByRole('heading', { name: 'No shops found in this area' }))
      .toBeInTheDocument();
    expect(screen.getByText(
      /No shops are included for this area in the offline snapshot\./i,
    )).toBeInTheDocument();
    expect(screen.getByText(/Try a nearby town or district/i)).toBeInTheDocument();
    expect(screen.queryByRole('alert'), 'empty state is not an error').not.toBeInTheDocument();
    expect(screen.queryByRole('checkbox'), 'empty state has no shop rows').not.toBeInTheDocument();
    expect(document.querySelector('.store-chooser'), 'no price text inside shop chooser').not.toHaveTextContent(/Prices as of/);
    expect(document.querySelector('.store-chooser'), 'no price-data text inside shop chooser').not.toHaveTextContent(/CC BY 4\.0/i);
  });

  it('shows the same empty state for an area whose premise codes all go unresolved', () => {
    const unknown: SelectedArea = {
      kind: 'district',
      key: 'No State|No District',
      label: 'No District',
      state: 'No State',
      district: 'No District',
    };
    render(<StoreChooser area={unknown} selectedCodes={[]} onChange={vi.fn()} />);
    expect(screen.getByRole('heading', { name: 'No shops found in this area' }))
      .toBeInTheDocument();
    expect(screen.getByText(
      /No shops are included for this area in the offline snapshot\./i,
    )).toBeInTheDocument();
    expect(screen.getByText(/Try a nearby town or district/i)).toBeInTheDocument();
    expect(screen.queryByRole('alert'), 'empty state is not an error').not.toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    expect(document.querySelector('.store-chooser'), 'no price text inside shop chooser').not.toHaveTextContent(/Prices as of/);
    expect(document.querySelector('.store-chooser'), 'no price-data text inside shop chooser').not.toHaveTextContent(/CC BY 4\.0/i);
  });

  it('keeps the shadcn checkbox operable by its accessible name', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<StoreChooser area={area} selectedCodes={[]} onChange={onChange}/>);
    const checkbox = screen.getAllByRole('checkbox')[0];
    const name = checkbox.getAttribute('aria-label')!;
    await user.click(screen.getByRole('checkbox', { name }));
    expect(onChange).toHaveBeenCalled();
  });

  it('renders one labelled checkbox per shop with premise and address text only', () => {
    renderChooser();
    const boxes = screen.getAllByRole('checkbox');
    expect(boxes, 'one native checkbox per resolved shop').toHaveLength(listed.length);
    for (const shop of listed) {
      // Accessible names collapse whitespace runs and trim edges (trailing commas).
      const name = `Select ${titleCaseLabel(shop.premise)} — ${titleCaseLabel(shop.address)}`
        .replace(/\s+/g, ' ').trim();
      const box = screen.getByRole('checkbox', { name });
      expect(box, `checkbox id for ${shop.premiseCode}`).toHaveAttribute(
        'id',
        `store-${shop.premiseCode}`,
      );
      const label = document.querySelector(`label[for="store-${shop.premiseCode}"]`);
      expect(label, `native label tied by htmlFor for ${shop.premiseCode}`).not.toBeNull();
      const row = box.closest('.store-chooser__row');
      expect(row, `row exists for ${shop.premiseCode}`).not.toBeNull();
      expect(row?.textContent, 'row shows formatted premise and address and nothing else')
        .toBe(`${titleCaseLabel(shop.premise)}${titleCaseLabel(shop.address)}`);
      expect(row?.querySelector('.store-chooser__meta'), 'no per-row district detail')
        .toBeNull();
    }
    expect(document.querySelector('.store-chooser'), 'no price text inside shop chooser').not.toHaveTextContent(/Prices as of/);
    expect(document.querySelector('.store-chooser'), 'no price-data text inside shop chooser').not.toHaveTextContent(/CC BY 4\.0/i);
  });

  it('mirrors zero, one and many selections in the live role=status count', () => {
    const { rerender } = renderChooser([]);
    expect(screen.getByRole('status'), 'count before any selection')
      .toHaveTextContent('0 selected');
    rerender(<StoreChooser area={area} selectedCodes={[first.premiseCode]} onChange={vi.fn()} />);
    expect(screen.getByRole('status'), 'count with one selection')
      .toHaveTextContent('1 selected');
    rerender(
      <StoreChooser
        area={area}
        selectedCodes={[first.premiseCode, second.premiseCode]}
        onChange={vi.fn()}
      />,
    );
    expect(screen.getByRole('status'), 'count with two selections')
      .toHaveTextContent('2 selected');
  });

  it('labels rows as unselected options with no two-shop cap copy before the list', () => {
    renderChooser();
    const hint = screen.getByText(/unselected options/i);
    expect(hint).toBeInTheDocument();
    const firstBox = screen.getAllByRole('checkbox')[0];
    expect(
      firstBox.compareDocumentPosition(hint) & Node.DOCUMENT_POSITION_PRECEDING,
      'selection instruction precedes the first shop row',
    ).toBeTruthy();
    expect(
      document.querySelector('.store-chooser')?.textContent,
      'no two-shop cap claim remains in the chooser',
    ).not.toMatch(/up to 2|covered shops/i);
  });

  it('uses one derived toggle whose label and aria-pressed follow selection state', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const allCodes = listed.map(shop => shop.premiseCode);
    const { rerender } = renderChooser([], onChange);

    const selectToggle = screen.getByRole('button', { name: 'Select all shops' });
    expect(screen.getAllByRole('button'), 'a single bulk control, not a two-button pair')
      .toHaveLength(1);
    expect(selectToggle).toHaveAttribute('aria-pressed', 'false');
    await user.click(selectToggle);
    expect(onChange, 'select-all payload').toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(allCodes);

    onChange.mockClear();
    rerender(<StoreChooser area={area} selectedCodes={allCodes} onChange={onChange} />);
    const clearToggle = screen.getByRole('button', { name: 'Clear all selection' });
    expect(screen.getAllByRole('button'), 'still a single bulk control').toHaveLength(1);
    expect(clearToggle).toHaveAttribute('aria-pressed', 'true');
    await user.click(clearToggle);
    expect(onChange, 'clear payload').toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith([]);
  });

  it('keeps the select-all label and pressed state off for a partial selection', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderChooser([first.premiseCode], onChange);
    const toggle = screen.getByRole('button', { name: 'Select all shops' });
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await user.click(toggle);
    expect(onChange, 'a partial selection still selects every listed shop')
      .toHaveBeenCalledWith(listed.map(shop => shop.premiseCode));
  });

  it('toggles a single shop from both the checkbox and its associated label', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const name = `Select ${titleCaseLabel(first.premise)} — ${titleCaseLabel(first.address)}`
      .replace(/\s+/g, ' ').trim();
    const { rerender } = renderChooser([], onChange);
    await user.click(screen.getByRole('checkbox', { name }));
    expect(onChange, 'checkbox toggle').toHaveBeenCalledWith([first.premiseCode]);

    onChange.mockClear();
    rerender(<StoreChooser area={area} selectedCodes={[]} onChange={onChange} />);
    const label = document.querySelector(`label[for="store-${first.premiseCode}"]`);
    expect(label).not.toBeNull();
    await user.click(label as HTMLElement);
    expect(onChange, 'label toggle').toHaveBeenCalledWith([first.premiseCode]);

    onChange.mockClear();
    rerender(<StoreChooser area={area} selectedCodes={[first.premiseCode]} onChange={onChange} />);
    await user.click(screen.getByRole('checkbox', { name }));
    expect(onChange, 'unchecking removes only that code').toHaveBeenCalledWith([]);
  });

  it('toggles exactly once when the shop name, address, or whole row is tapped', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const { rerender } = renderChooser([], onChange);
    const row = document.querySelector('.store-chooser__row') as HTMLElement;
    expect(row).not.toBeNull();

    await user.click(row.querySelector('.store-chooser__name') as HTMLElement);
    expect(onChange, 'tapping the shop name toggles once').toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith([first.premiseCode]);

    onChange.mockClear();
    rerender(<StoreChooser area={area} selectedCodes={[]} onChange={onChange} />);
    await user.click(row.querySelector('.store-chooser__address') as HTMLElement);
    expect(onChange, 'tapping the address toggles once').toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith([first.premiseCode]);

    onChange.mockClear();
    rerender(<StoreChooser area={area} selectedCodes={[]} onChange={onChange} />);
    await user.click(row);
    expect(onChange, 'tapping the row padding toggles once').toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith([first.premiseCode]);
  });

  it('toggles a focused shop checkbox with the Space key', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderChooser([], onChange);
    const box = screen.getAllByRole('checkbox')[0];
    box.focus();
    await user.keyboard(' ');
    expect(onChange, 'Space toggles the focused checkbox').toHaveBeenCalledWith([first.premiseCode]);
  });

  it('keeps the shop checkbox a fixed square with a visible ticked state in CSS', () => {
    const css = readFileSync('src/styles.css', 'utf8');
    const box = css.match(/\.store-chooser__checkbox\s*\{([^}]*)\}/)?.[1] ?? '';
    expect(box, 'checkbox rule exists').not.toBe('');
    expect(box).toMatch(/width:\s*1\.75rem/);
    expect(box).toMatch(/height:\s*1\.75rem/);
    expect(box).toMatch(/flex:\s*none/);
    expect(box).toMatch(/appearance:\s*none/);
    expect(css, 'ticked state paints a filled box with a tick image')
      .toMatch(/\.store-chooser__checkbox:checked\s*\{[^}]*background-color:\s*#1b5e20[^}]*background-image:/s);
    expect(css, 'visible focus ring for keyboard users')
      .toMatch(/\.store-chooser__checkbox:focus-visible\s*\{[^}]*outline:/);
  });

  it('renders all surviving rows when referenced premise codes are missing', () => {
    const surviving = listed.slice(0, 1);
    vi.spyOn(shops, 'shopsForArea').mockReturnValue(surviving);
    renderChooser();
    expect(screen.getAllByRole('checkbox'), 'only surviving rows render')
      .toHaveLength(surviving.length);
    expect(screen.getByRole('checkbox', {
      name: `Select ${titleCaseLabel(surviving[0].premise)} — ${titleCaseLabel(surviving[0].address)}`
        .replace(/\s+/g, ' ').trim(),
    })).toBeInTheDocument();
    expect(screen.queryByRole('alert'), 'partial resolution is not an error')
      .not.toBeInTheDocument();
  });

  it('limits bulk actions to the shops actually listed', async () => {
    const user = userEvent.setup();
    const surviving = listed.slice(0, 1);
    vi.spyOn(shops, 'shopsForArea').mockReturnValue(surviving);
    const onChange = vi.fn();
    renderChooser([], onChange);
    const toggle = screen.getByRole('button', { name: 'Select all shops' });
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await user.click(toggle);
    expect(onChange, 'select-all excludes missing premises')
      .toHaveBeenCalledWith([surviving[0].premiseCode]);
  });

  it('renders documented error copy with no raw exception text when resolution throws', () => {
    const raw = 'RAW_SHOP_RESOLUTION_EXPLOSION_42';
    vi.spyOn(shops, 'shopsForArea').mockImplementation(() => {
      throw new Error(raw);
    });
    renderChooser();
    expect(screen.getByRole('alert')).toHaveTextContent(
      "We couldn't load shops for this area. Choose another area and try again.",
    );
    expect(document.body, 'raw exception never reaches the UI').not.toHaveTextContent(raw);
    expect(screen.queryByRole('checkbox'), 'error state has no shop rows')
      .not.toBeInTheDocument();
    expect(document.querySelector('.store-chooser'), 'no price text inside shop chooser').not.toHaveTextContent(/Prices as of/);
    expect(document.querySelector('.store-chooser'), 'no price-data text inside shop chooser').not.toHaveTextContent(/CC BY 4\.0/i);
  });

  it('never writes the ephemeral selection to localStorage', async () => {
    const user = userEvent.setup();
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    const { rerender } = renderChooser();
    await user.click(screen.getByRole('button', { name: 'Select all shops' }));
    rerender(
      <StoreChooser
        area={area}
        selectedCodes={listed.map(shop => shop.premiseCode)}
        onChange={vi.fn()}
      />,
    );
    await user.click(screen.getByRole('button', { name: 'Clear all selection' }));
    expect(setItem, 'no chooser interaction persists').not.toHaveBeenCalled();
    expect(localStorage.getItem(STORAGE_KEY), 'storage key stays empty').toBeNull();
  });
});

describe('reachability invariant guard', () => {
  it('keeps every bundled shop reachable and the byte ceiling intact', () => {
    const coverage = readFileSync('tests/coverage.test.ts', 'utf8');
    const areas = readFileSync('tests/areas.test.ts', 'utf8');
    const ceiling = readFileSync('scripts/area-index.mjs', 'utf8');
    expect(areas).toContain('expect(referencedCodes).toEqual(shopCodes)');
    expect(coverage).toContain('expect(districts).toBe(165)');
    expect(ceiling).toContain('2 * 1024 * 1024');
  });
});
