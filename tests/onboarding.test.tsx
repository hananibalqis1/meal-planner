// tests/onboarding.test.tsx
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Onboarding } from '../src/components/Onboarding';

afterEach(cleanup);

describe('Onboarding', () => {
  it('shows live BMI and calls onComplete with the selected cheat day', async () => {
    const fn = vi.fn();
    render(<Onboarding onComplete={fn} />);
    fireEvent.change(screen.getByLabelText(/sex/i), { target: { value: 'male' } });
    fireEvent.change(screen.getByLabelText(/age/i), { target: { value: '30' } });
    fireEvent.change(screen.getByLabelText(/weight/i), { target: { value: '80' } });
    fireEvent.change(screen.getByLabelText(/height/i), { target: { value: '175' } });
    fireEvent.change(screen.getByLabelText(/activity/i), { target: { value: 'moderate' } });
    fireEvent.change(screen.getByLabelText(/cheat day/i), { target: { value: 'wednesday' } });

    await fireEvent.click(screen.getByRole('button', { name: /start my plan/i }));
    expect(fn).toHaveBeenCalledWith(expect.objectContaining({ cheatDay: 'wednesday', weightKg: 80 }));
    expect(screen.getByText(/26.1/)).toBeInTheDocument();
  });

  it('preselects Sunday as the cheat day', () => {
    render(<Onboarding onComplete={vi.fn()} />);
    expect(screen.getByLabelText(/cheat day/i)).toHaveValue('sunday');
  });

  it('renders the area picker in place of the state and district dropdowns', () => {
    render(<Onboarding onComplete={vi.fn()} />);
    expect(screen.getByLabelText(/search area by postcode or town/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/^state$/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/^district$/i)).not.toBeInTheDocument();
  });

  it('submits the deterministic default area when no query is typed', () => {
    const fn = vi.fn();
    render(<Onboarding onComplete={fn} />);
    expect(screen.getByLabelText(/search area by postcode or town/i)).toHaveValue('');
    fireEvent.click(screen.getByRole('button', { name: /start my plan/i }));
    expect(fn).toHaveBeenCalledWith(expect.objectContaining({
      state: 'Johor',
      district: 'Batu Pahat',
      area: expect.objectContaining({
        kind: 'district', key: 'Johor|Batu Pahat', state: 'Johor', district: 'Batu Pahat',
      }),
    }));
  });

  it('selects a searched area row and completes with its derived location', () => {
    const fn = vi.fn();
    render(<Onboarding onComplete={fn} />);
    fireEvent.change(screen.getByLabelText(/search area by postcode or town/i), {
      target: { value: '01000' },
    });
    fireEvent.click(screen.getByRole('option', { name: /01000.*Perlis.*Kangar/i }));
    fireEvent.click(screen.getByRole('button', { name: /start my plan/i }));
    expect(fn).toHaveBeenCalledWith(expect.objectContaining({
      state: 'Perlis',
      district: 'Kangar',
      area: expect.objectContaining({
        kind: 'postcode', key: '01000', state: 'Perlis', district: 'Kangar',
      }),
    }));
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
