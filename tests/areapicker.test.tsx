// tests/areapicker.test.tsx
// @ts-expect-error - @types/node is intentionally absent; fs is available at runtime.
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import areasJson from '../src/data/generated/areas.json';
import { AreaPicker } from '../src/components/AreaPicker';
import { searchAreas } from '../src/lib/areas';
import { titleCaseLabel } from '../src/lib/display';
import { STORAGE_KEY } from '../src/lib/storage';
import type { AreaIndex, SelectedArea } from '../src/lib/types';

const index = areasJson as AreaIndex;

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
});

const input = () => screen.getByLabelText('Search area by postcode or town');

const postcodeChoice: SelectedArea = {
  kind: 'postcode',
  key: '01000',
  label: '01000',
  state: 'Perlis',
  district: 'Kangar',
};

describe('AreaPicker', () => {
  it('shows the documented empty state for zero matches with no raw error text', async () => {
    const user = userEvent.setup();
    const { container } = render(<AreaPicker value={null} onSelect={vi.fn()} />);
    await user.type(input(), '@#');
    expect(screen.getByText('No areas found')).toBeInTheDocument();
    expect(screen.getByText(/Try a 5-digit postcode, town, or district name/)).toBeInTheDocument();
    expect(screen.queryByRole('option')).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(container, 'no price or attribution text inside the area search').not.toHaveTextContent(/Prices as of/);
    expect(container, 'no price or attribution text inside the area search').not.toHaveTextContent(/CC BY 4\.0/i);
  });

  it('hides the empty state in the default state before any query is typed', () => {
    render(<AreaPicker value={null} onSelect={vi.fn()} />);
    expect(input()).toHaveValue('');
    expect(screen.queryByText('No areas found')).not.toBeInTheDocument();
    expect(screen.queryByText('0 areas found')).not.toBeInTheDocument();
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('option')).not.toBeInTheDocument();
  });

  it('clears the query and hides results after picking an area', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<AreaPicker value={null} onSelect={onSelect} />);
    await user.type(input(), '01000');
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    await user.click(screen.getByRole('option', { name: /01000.*Perlis.*Kangar/i }));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(input(), 'typed query is cleared after picking').toHaveValue('');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('option')).not.toBeInTheDocument();
    expect(screen.queryByText(/areas found/)).not.toBeInTheDocument();
  });

  it('reports searching state changes so siblings can hide stale results', async () => {
    const user = userEvent.setup();
    const onSearchChange = vi.fn();
    render(<AreaPicker value={null} onSelect={vi.fn()} onSearchChange={onSearchChange} />);
    await user.type(input(), '01000');
    expect(onSearchChange).toHaveBeenLastCalledWith(true);
    await user.clear(input());
    expect(onSearchChange).toHaveBeenLastCalledWith(false);
  });

  it('shows the field title and a single-result header for one match', async () => {
    const user = userEvent.setup();
    const { container } = render(<AreaPicker value={null} onSelect={vi.fn()} />);
    expect(screen.getByText('Search your grocery area')).toBeInTheDocument();
    await user.type(input(), '01000');
    expect(screen.getByText('1 area found')).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /01000.*Perlis.*Kangar/i })).toBeInTheDocument();
    expect(container, 'no price or attribution text inside the area search').not.toHaveTextContent(/Prices as of/);
    expect(container, 'no price or attribution text inside the area search').not.toHaveTextContent(/CC BY 4\.0/i);
  });

  it('keeps the capability and examples in the placeholder only', () => {
    render(<AreaPicker value={null} onSelect={vi.fn()} />);
    expect(screen.getByText('Search your grocery area')).toBeInTheDocument();
    const placeholder = input().getAttribute('placeholder') ?? '';
    expect(placeholder, 'placeholder states both search modes').toMatch(/Postcode or town/);
    expect(placeholder, 'placeholder offers a postcode example').toMatch(/\d{5}/);
    expect(placeholder, 'placeholder offers a town example').toMatch(/[A-Za-z]/);
    expect(screen.queryByText('Search by postcode or town')).not.toBeInTheDocument();
    expect(screen.queryByText('Postcode, town, or district.')).not.toBeInTheDocument();
    expect(screen.queryByText('Postcodes include a leading zero, e.g. 01000.'))
      .not.toBeInTheDocument();
    // The aria-label query used across the suite must still resolve the input.
    expect(screen.getByLabelText('Search area by postcode or town')).toBe(input());
  });

  it('shows a capped header and a labelled listbox for many matches', async () => {
    const user = userEvent.setup();
    render(<AreaPicker value={null} onSelect={vi.fn()} />);
    await user.type(input(), 'a');
    expect(screen.getByText('8 areas found')).toBeInTheDocument();
    expect(screen.getAllByRole('option')).toHaveLength(8);
    expect(screen.getByRole('listbox', { name: 'Area search results' })).toBeInTheDocument();
  });

  it('keeps a labeled district fallback row in the same result list', async () => {
    const user = userEvent.setup();
    render(<AreaPicker value={null} onSelect={vi.fn()} />);
    await user.type(input(), 'Kangar');
    const listbox = screen.getByRole('listbox', { name: 'Area search results' });
    const fallback = within(listbox).getByText(
      'District area — includes shops without a reliable postcode',
    );
    const row = fallback.closest('[role="option"]');
    expect(row).not.toBeNull();
    expect(row).toHaveTextContent('Perlis · Kangar');
    expect(row).toHaveTextContent('District area');
  });

  it('renders state and district context plus a source badge on a postcode row', async () => {
    const user = userEvent.setup();
    render(<AreaPicker value={null} onSelect={vi.fn()} />);
    await user.type(input(), '01000');
    const row = screen.getByRole('option', { name: /01000.*Perlis.*Kangar/i });
    expect(row).toHaveTextContent('Perlis · Kangar');
    expect(row).toHaveTextContent('Postcode');
  });

  it('supports ArrowDown, Enter and Escape without leaving the search field', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<AreaPicker value={null} onSelect={onSelect} />);
    const search = screen.getByLabelText(/search area by postcode or town/i);
    await user.clear(search);
    await user.type(search, 'a');
    expect(screen.getAllByRole('option').length).toBeGreaterThan(1);
    search.focus();
    await user.keyboard('{ArrowDown}');
    expect(search).toHaveAttribute('aria-activedescendant');
    const activeId = search.getAttribute('aria-activedescendant');
    expect(activeId).toBeTruthy();
    expect(document.getElementById(activeId!)).toHaveClass('area-picker__row--active');
    await user.keyboard('{Enter}');
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText(/search area by postcode or town/i)).toHaveFocus();
  });

  it('selects a focused row with Enter and reflects aria-selected', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<AreaPicker value={postcodeChoice} onSelect={onSelect} />);
    await user.type(input(), '01000');
    const row = screen.getByRole('option', { name: /01000.*Perlis.*Kangar/i });
    expect(row).toHaveAttribute('aria-selected', 'true');
    row.focus();
    await user.keyboard('{Enter}');
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith(postcodeChoice);
  });

  it('selects a row on click without persisting to localStorage', async () => {
    const user = userEvent.setup();
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    const onSelect = vi.fn();
    render(<AreaPicker value={null} onSelect={onSelect} />);
    await user.type(input(), '01000');
    await user.click(screen.getByRole('option', { name: /01000.*Perlis.*Kangar/i }));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith(postcodeChoice);
    expect(setItem).not.toHaveBeenCalled();
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('pressing Enter in the area search does not submit the host form', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const onSelect = vi.fn();
    // A submit button is required for the browser's implicit-submission condition.
    render(
      <form onSubmit={onSubmit}>
        <AreaPicker value={null} onSelect={onSelect} />
        <button type="submit">Start my plan</button>
      </form>,
    );
    const field = screen.getByLabelText('Search area by postcode or town');
    await user.type(field, '01000');
    await user.click(field);
    await user.keyboard('{Enter}');
    expect(onSubmit).not.toHaveBeenCalled();
    expect(onSelect).not.toHaveBeenCalled();
    expect(field).toHaveValue('01000');
  });

  it('title-cases town labels at display time without changing search results', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const capsTown = Object.values(index.towns).find(
      town => /[A-Z]/.test(town.raw) && town.raw === town.raw.toUpperCase()
        && town.normalized === town.raw.toLowerCase(),
    )!;
    const query = capsTown.raw.toLowerCase();
    expect(searchAreas(query).some(row => row.kind === 'town' && row.label === capsTown.raw),
      'the committed town row is reachable through search').toBe(true);

    render(<AreaPicker value={null} onSelect={onSelect} />);
    await user.type(input(), query);

    const options = screen.getAllByRole('option');
    const labels = options.map(option => option.querySelector('.area-picker__label')?.textContent);
    expect(labels, 'the row shows the formatted town label')
      .toContain(titleCaseLabel(capsTown.raw));
    expect(labels, 'no row shows the raw capitals').not.toContain(capsTown.raw);

    // Searching and selection still carry the verbatim label to the caller.
    await user.click(options[labels.indexOf(titleCaseLabel(capsTown.raw))]);
    expect(onSelect, 'persisted label stays verbatim')
      .toHaveBeenCalledWith(expect.objectContaining({ label: capsTown.raw }));
    expect(searchAreas(query).some(row => row.label === capsTown.raw),
      'the search API still returns the raw label').toBe(true);
  });
});

describe('reachability invariant guard', () => {
  it('keeps the 165-district and per-shop reachability assertions unweakened', () => {
    const coverage = readFileSync('tests/coverage.test.ts', 'utf8');
    const areas = readFileSync('tests/areas.test.ts', 'utf8');
    expect(coverage).toContain('expect(districts).toBe(165)');
    expect(coverage, 'per-district priced week and basket assertion remains')
      .toContain('a non-empty basket in every district');
    expect(areas).toContain('expect(districtKeys.length).toBe(165)');
  });
});
