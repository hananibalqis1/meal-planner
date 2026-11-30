// tests/areapicker.test.tsx
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AreaPicker } from '../src/components/AreaPicker';
import { STORAGE_KEY } from '../src/lib/storage';
import type { SelectedArea } from '../src/lib/types';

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
    render(<AreaPicker value={null} onSelect={vi.fn()} />);
    await user.type(input(), '@#');
    expect(screen.getByText('No areas found')).toBeInTheDocument();
    expect(screen.getByText(/Try a 5-digit postcode such as 01000/)).toBeInTheDocument();
    expect(screen.queryByRole('option')).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows the leading-zero hint and a single-result header for one match', async () => {
    const user = userEvent.setup();
    render(<AreaPicker value={null} onSelect={vi.fn()} />);
    expect(screen.getByText('Postcodes include a leading zero, e.g. 01000.'))
      .toBeInTheDocument();
    await user.type(input(), '01000');
    expect(screen.getByText('1 area found')).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /01000.*Perlis.*Kangar/i })).toBeInTheDocument();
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
});
