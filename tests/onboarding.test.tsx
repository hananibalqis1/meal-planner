// tests/onboarding.test.tsx
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Onboarding } from '../src/components/Onboarding';
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Onboarding', () => {
  it('explains the product before asking for the health profile', () => {
    render(<Onboarding onComplete={vi.fn()} />);
    expect(screen.getByText('Healthy Meal Planner')).toBeInTheDocument();
    expect(screen.getByText(/halal.*calorie-aware.*weekly meal plan/i)).toBeInTheDocument();
    expect(screen.getAllByText(/nearby grocery prices/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/works offline/i)).toBeInTheDocument();
    expect(screen.getByText(/about 1 minute/i)).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /your healthy week starts here/i })
        .compareDocumentPosition(screen.getByLabelText(/age/i)),
    ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('shows contextual activity and flexible-day guidance', () => {
    render(<Onboarding onComplete={vi.fn()} />);
    expect(screen.getByText(/how active are you/i)).toBeInTheDocument();
    expect(screen.getByText(/regular exercise or an active routine/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/flexible day/i)).toBeInTheDocument();
    expect(screen.getByText(/one flexible day\. six days follow your meal plan/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/cheat day/i)).toBeNull();
  });

  it('places the sex helper text below its select control', () => {
    render(<Onboarding onComplete={vi.fn()} />);
    const select = screen.getByLabelText(/sex used for your calorie estimate/i);
    const helper = screen.getByText(/this helps estimate how much energy your body uses/i);

    expect(select.compareDocumentPosition(helper)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(select).toHaveAttribute('aria-describedby', 'sex-help');
    expect(helper).toHaveAttribute('id', 'sex-help');
  });

  it('shows live BMI and calls onComplete with the selected flexible day', async () => {
    const fn = vi.fn();
    render(<Onboarding onComplete={fn} />);
    fireEvent.change(screen.getByLabelText(/sex/i), { target: { value: 'male' } });
    fireEvent.change(screen.getByLabelText(/age/i), { target: { value: '30' } });
    fireEvent.change(screen.getByLabelText(/weight/i), { target: { value: '80' } });
    fireEvent.change(screen.getByLabelText(/height/i), { target: { value: '175' } });
    fireEvent.change(screen.getByLabelText(/how active are you/i), { target: { value: 'moderate' } });
    fireEvent.change(screen.getByLabelText(/flexible day/i), { target: { value: 'wednesday' } });

    await fireEvent.click(screen.getByRole('button', { name: 'Create my weekly plan' }));
    expect(fn).toHaveBeenCalledWith(expect.objectContaining({ cheatDay: 'wednesday', weightKg: 80 }));
    // Exact text: the new chooser freshness line contains "2026-11", which the
    // loose /26.1/ pattern would otherwise match as a second element.
    expect(screen.getByText('26.1')).toBeInTheDocument();
  });

  it('preselects Sunday as the cheat day', () => {
    render(<Onboarding onComplete={vi.fn()} />);
    expect(screen.getByLabelText(/flexible day/i)).toHaveValue('sunday');
  });

  it('updates the BMI preview when the weight changes', () => {
    render(<Onboarding onComplete={vi.fn()} />);
    fireEvent.change(screen.getByLabelText(/weight/i), { target: { value: '70' } });
    // 70 kg / (1.75 m)^2 = 22.857... -> 22.9
    expect(screen.getByText(/22\.9/)).toBeInTheDocument();
  });

  it('reports a validation error thrown for an implausible age without completing', () => {
    const fn = vi.fn();
    render(<Onboarding onComplete={fn} />);
    const age = screen.getByLabelText(/age/i);
    fireEvent.change(age, { target: { value: '12' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create my weekly plan' }));
    expect(screen.getByRole('alert')).toHaveTextContent(/invalid age/i);
    expect(age).toHaveAttribute('aria-invalid', 'true');
    expect(age).toHaveAttribute('aria-describedby', 'health-error');
    expect(fn).not.toHaveBeenCalled();
  });

  it('clears the validation error as soon as any field is edited', () => {
    render(<Onboarding onComplete={vi.fn()} />);
    fireEvent.change(screen.getByLabelText(/age/i), { target: { value: '12' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create my weekly plan' }));
    expect(screen.getByRole('alert')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/height/i), { target: { value: '180' } });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('starts without a grocery area or shops', () => {
    render(<Onboarding onComplete={vi.fn()} />);
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(screen.getByRole('button', { name: 'Create my weekly plan' })).toBeEnabled();
  });
});
