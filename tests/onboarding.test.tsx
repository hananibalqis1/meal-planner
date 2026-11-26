// tests/onboarding.test.tsx
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Onboarding } from '../src/components/Onboarding';
import prices from '../src/data/generated/prices.json';
import type { PriceData } from '../src/lib/types';

afterEach(cleanup);

const data = prices as PriceData;

describe('Onboarding', () => {
  it('shows live BMI and calls onComplete with the selected cheat day', async () => {
    const fn = vi.fn();
    render(<Onboarding onComplete={fn} />);
    fireEvent.change(screen.getByLabelText(/sex/i), { target: { value: 'male' } });
    fireEvent.change(screen.getByLabelText(/age/i), { target: { value: '30' } });
    fireEvent.change(screen.getByLabelText(/weight/i), { target: { value: '80' } });
    fireEvent.change(screen.getByLabelText(/height/i), { target: { value: '175' } });
    fireEvent.change(screen.getByLabelText(/activity/i), { target: { value: 'moderate' } });
    fireEvent.change(screen.getByLabelText(/state/i), { target: { value: 'Selangor' } });
    fireEvent.change(screen.getByLabelText(/district/i), { target: { value: 'Petaling' } });
    fireEvent.change(screen.getByLabelText(/cheat day/i), { target: { value: 'wednesday' } });

    await fireEvent.click(screen.getByRole('button', { name: /start my plan/i }));
    expect(fn).toHaveBeenCalledWith(expect.objectContaining({ cheatDay: 'wednesday', weightKg: 80 }));
    expect(screen.getByText(/26.1/)).toBeInTheDocument();
  });

  it('preselects Sunday as the cheat day', () => {
    render(<Onboarding onComplete={vi.fn()} />);
    expect(screen.getByLabelText(/cheat day/i)).toHaveValue('sunday');
  });

  it('offers states and districts from the bundled price snapshot', () => {
    render(<Onboarding onComplete={vi.fn()} />);
    const stateSelect = screen.getByLabelText(/state/i) as HTMLSelectElement;
    expect(Array.from(stateSelect.options).map(option => option.value))
      .toEqual(Object.keys(data.states).sort());

    fireEvent.change(stateSelect, { target: { value: 'Johor' } });
    const districtSelect = screen.getByLabelText(/district/i) as HTMLSelectElement;
    expect(Array.from(districtSelect.options).map(option => option.value))
      .toEqual(Object.keys(data.states.Johor).sort());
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
    fireEvent.change(screen.getByLabelText(/age/i), { target: { value: '12' } });
    fireEvent.click(screen.getByRole('button', { name: /start my plan/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/invalid age/i);
    expect(fn).not.toHaveBeenCalled();
  });

  it('clears the validation error as soon as any field is edited', () => {
    render(<Onboarding onComplete={vi.fn()} />);
    fireEvent.change(screen.getByLabelText(/age/i), { target: { value: '12' } });
    fireEvent.click(screen.getByRole('button', { name: /start my plan/i }));
    expect(screen.getByRole('alert')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/height/i), { target: { value: '180' } });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
