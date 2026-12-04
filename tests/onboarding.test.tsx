// tests/onboarding.test.tsx
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Onboarding } from '../src/components/Onboarding';
import { titleCaseLabel } from '../src/lib/display';
import { shopsForArea } from '../src/lib/shops';
import type { SelectedArea } from '../src/lib/types';

/** The same deterministic default area the host used before any search. */
const DEFAULT_AREA: SelectedArea = {
  kind: 'district',
  key: 'Johor|Batu Pahat',
  label: 'Batu Pahat',
  state: 'Johor',
  district: 'Batu Pahat',
};

/** G-04-6 / amend-area-only: choose the default district through the real picker. */
function chooseDefaultArea(): void {
  fireEvent.change(screen.getByLabelText(/search area by postcode or town/i), {
    target: { value: 'Batu Pahat' },
  });
  fireEvent.click(screen.getByRole('option', { name: /Batu Pahat.*Johor.*District area/ }));
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Onboarding', () => {
  it('shows live BMI and calls onComplete with the selected cheat day', async () => {
    const fn = vi.fn();
    render(<Onboarding onComplete={fn} selectedCodes={[]} onSelectionChange={vi.fn()} />);
    fireEvent.change(screen.getByLabelText(/sex/i), { target: { value: 'male' } });
    fireEvent.change(screen.getByLabelText(/age/i), { target: { value: '30' } });
    fireEvent.change(screen.getByLabelText(/weight/i), { target: { value: '80' } });
    fireEvent.change(screen.getByLabelText(/height/i), { target: { value: '175' } });
    fireEvent.change(screen.getByLabelText(/activity/i), { target: { value: 'moderate' } });
    fireEvent.change(screen.getByLabelText(/cheat day/i), { target: { value: 'wednesday' } });
    chooseDefaultArea();

    await fireEvent.click(screen.getByRole('button', { name: 'Start my plan' }));
    expect(fn).toHaveBeenCalledWith(expect.objectContaining({ cheatDay: 'wednesday', weightKg: 80 }));
    // Exact text: the new chooser freshness line contains "2026-11", which the
    // loose /26.1/ pattern would otherwise match as a second element.
    expect(screen.getByText('26.1')).toBeInTheDocument();
  });

  it('preselects Sunday as the cheat day', () => {
    render(<Onboarding onComplete={vi.fn()} selectedCodes={[]} onSelectionChange={vi.fn()} />);
    expect(screen.getByLabelText(/cheat day/i)).toHaveValue('sunday');
  });

  it('renders the area picker in place of the state and district dropdowns', () => {
    render(<Onboarding onComplete={vi.fn()} selectedCodes={[]} onSelectionChange={vi.fn()} />);
    expect(screen.getByLabelText(/search area by postcode or town/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/^state$/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/^district$/i)).not.toBeInTheDocument();
  });

  it('gates submit until an area is chosen; the default area is preview-only', () => {
    const fn = vi.fn();
    render(<Onboarding onComplete={fn} selectedCodes={[]} onSelectionChange={vi.fn()} />);
    expect(screen.getByLabelText(/search area by postcode or town/i)).toHaveValue('');

    // No implicit default-area submit: the gated button cannot complete the form.
    fireEvent.click(screen.getByRole('button', { name: 'Choose your area' }));
    expect(fn).not.toHaveBeenCalled();
    expect(screen.getByRole('heading', { name: 'Choose a grocery area first' })).toBeInTheDocument();
    expect(screen.getByText('Pick an area above, then start your plan.')
      .closest('[role="status"]')).not.toBeNull();

    // Only an explicit selection unlocks the original CTA and submits its area.
    chooseDefaultArea();
    fireEvent.click(screen.getByRole('button', { name: 'Start my plan' }));
    expect(fn).toHaveBeenCalledWith(expect.objectContaining({
      state: 'Johor',
      district: 'Batu Pahat',
      area: expect.objectContaining({
        kind: 'district', key: 'Johor|Batu Pahat', state: 'Johor', district: 'Batu Pahat',
      }),
    }));
  });

  it('labels the disabled submit "Choose your area" until an area is chosen, then "Start my plan"', () => {
    render(<Onboarding onComplete={vi.fn()} selectedCodes={[]} onSelectionChange={vi.fn()} />);
    const gated = screen.getByRole('button', { name: 'Choose your area' });
    expect(gated).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Start my plan' })).not.toBeInTheDocument();

    chooseDefaultArea();
    const enabled = screen.getByRole('button', { name: 'Start my plan' });
    expect(enabled).toBeEnabled();
    expect(screen.queryByRole('button', { name: 'Choose your area' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Choose a grocery area first' })).not.toBeInTheDocument();
  });

  it('selects a searched area row and completes with its derived location', () => {
    const fn = vi.fn();
    render(<Onboarding onComplete={fn} selectedCodes={[]} onSelectionChange={vi.fn()} />);
    fireEvent.change(screen.getByLabelText(/search area by postcode or town/i), {
      target: { value: '01000' },
    });
    fireEvent.click(screen.getByRole('option', { name: /01000.*Perlis.*Kangar/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Start my plan' }));
    expect(fn).toHaveBeenCalledWith(expect.objectContaining({
      state: 'Perlis',
      district: 'Kangar',
      area: expect.objectContaining({
        kind: 'postcode', key: '01000', state: 'Perlis', district: 'Kangar',
      }),
    }));
  });

  it('updates the BMI preview when the weight changes', () => {
    render(<Onboarding onComplete={vi.fn()} selectedCodes={[]} onSelectionChange={vi.fn()} />);
    fireEvent.change(screen.getByLabelText(/weight/i), { target: { value: '70' } });
    // 70 kg / (1.75 m)^2 = 22.857... -> 22.9
    expect(screen.getByText(/22\.9/)).toBeInTheDocument();
  });

  it('reports a validation error thrown for an implausible age without completing', () => {
    const fn = vi.fn();
    render(<Onboarding onComplete={fn} selectedCodes={[]} onSelectionChange={vi.fn()} />);
    fireEvent.change(screen.getByLabelText(/age/i), { target: { value: '12' } });
    chooseDefaultArea();
    fireEvent.click(screen.getByRole('button', { name: 'Start my plan' }));
    expect(screen.getByRole('alert')).toHaveTextContent(/invalid age/i);
    expect(fn).not.toHaveBeenCalled();
  });

  it('clears the validation error as soon as any field is edited', () => {
    render(<Onboarding onComplete={vi.fn()} selectedCodes={[]} onSelectionChange={vi.fn()} />);
    fireEvent.change(screen.getByLabelText(/age/i), { target: { value: '12' } });
    chooseDefaultArea();
    fireEvent.click(screen.getByRole('button', { name: 'Start my plan' }));
    expect(screen.getByRole('alert')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/height/i), { target: { value: '180' } });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('resolves shops, clears selection on area change and never persists it', async () => {
    const user = userEvent.setup();
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    const onSelectionChange = vi.fn();
    const { rerender } = render(
      <Onboarding onComplete={vi.fn()} selectedCodes={[]} onSelectionChange={onSelectionChange} />,
    );

    expect(screen.queryByText('Shops in your area'), 'hidden before explicit area entry')
      .not.toBeInTheDocument();
    expect(screen.queryByText('0 selected')).not.toBeInTheDocument();

    // Enter the deterministic Johor|Batu Pahat district row through the picker.
    await user.type(screen.getByLabelText(/search area by postcode or town/i), 'Batu Pahat');
    await user.click(screen.getByRole('option', { name: /Batu Pahat.*Johor.*District area/ }));
    expect(screen.getByText('Shops in your area')).toBeInTheDocument();
    expect(screen.getByText('0 selected')).toHaveAttribute('role', 'status');

    const shop = shopsForArea(DEFAULT_AREA)[0];
    rerender(
      <Onboarding
        onComplete={vi.fn()}
        selectedCodes={[shop.premiseCode]}
        onSelectionChange={onSelectionChange}
      />,
    );
    expect(screen.getByRole('checkbox', {
      name: `Select ${titleCaseLabel(shop.premise)} — ${titleCaseLabel(shop.address)}`,
    })).toBeChecked();
    expect(screen.getByText('1 selected')).toHaveAttribute('role', 'status');
    expect(setItem).not.toHaveBeenCalled();

    // A newly chosen area owns different shops, so the previous selection clears.
    fireEvent.change(screen.getByLabelText(/search area by postcode or town/i), {
      target: { value: '01000' },
    });
    fireEvent.click(screen.getByRole('option', { name: /01000.*Perlis.*Kangar/i }));
    expect(onSelectionChange).toHaveBeenCalledWith([]);
    expect(setItem).not.toHaveBeenCalled();
  });

  it('does not complete when Enter is pressed in the area search', async () => {
    const user = userEvent.setup();
    const fn = vi.fn();
    render(<Onboarding onComplete={fn} selectedCodes={[]} onSelectionChange={vi.fn()} />);

    const field = screen.getByLabelText(/search area by postcode or town/i);
    await user.type(field, '01000');
    await user.click(field);
    await user.keyboard('{Enter}');

    // Context is intact: the query and gated button stay, but Enter in the
    // search is not an area selection, so the chooser stays hidden.
    expect(fn).not.toHaveBeenCalled();
    expect(field).toHaveValue('01000');
    expect(screen.queryByText('Shops in your area')).not.toBeInTheDocument();
    expect(screen.queryByText('0 selected')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Choose your area' })).toBeDisabled();

    // The legitimate submit path is still live once an area is explicitly chosen.
    chooseDefaultArea();
    await user.click(screen.getByRole('button', { name: 'Start my plan' }));
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('groups the form into body, grocery area and plan sections', () => {
    render(<Onboarding onComplete={vi.fn()} selectedCodes={[]} onSelectionChange={vi.fn()} />);
    const body = screen.getByText('1 · YOUR BODY');
    const area = screen.getByText('2 · YOUR GROCERY AREA');
    const plan = screen.getByText('3 · YOUR PLAN');
    expect(body.compareDocumentPosition(area) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(area.compareDocumentPosition(plan) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const sex = screen.getByLabelText(/sex/i);
    expect(body.compareDocumentPosition(sex) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(sex.compareDocumentPosition(area) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
