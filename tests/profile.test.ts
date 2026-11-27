// tests/profile.test.ts
import { describe, it, expect } from 'vitest';
import { calculateBudget } from '../src/lib/profile';
import type { Profile } from '../src/lib/types';

const base: Profile = { sex: 'male', age: 30, weightKg: 80, heightCm: 175,
  activity: 'moderate', cheatDay: 'sunday', state: 'Selangor', district: 'Petaling',
  area: { kind: 'district', key: 'Selangor|Petaling', label: 'Petaling', state: 'Selangor', district: 'Petaling' } };

describe('calculateBudget', () => {
  it('computes BMR, TDEE and the seven-day budget', () => {
    const b = calculateBudget(base);
    expect(b.bmr).toBe(1749);
    expect(b.tdee).toBe(2711);
    expect(b.weeklyBudget).toBe(15179);
    expect(b.cheatLimit).toBe(2711);
    expect(b.plannedDayTarget).toBe(2078);
  });
  it('warns when the six-day target breaches the safety floor', () => {
    const b = calculateBudget({ ...base, sex: 'female', weightKg: 60, heightCm: 160, activity: 'sedentary' });
    expect(b.plannedDayTarget).toBeLessThan(b.floor);
    expect(b.warning).toMatch(/floor|too low|gentler/i);
  });
  it('rejects implausible inputs without producing NaN', () => {
    expect(() => calculateBudget({ ...base, heightCm: 0 })).toThrow(/height/i);
    expect(() => calculateBudget({ ...base, weightKg: -5 })).toThrow(/weight/i);
    expect(() => calculateBudget({ ...base, age: 0 })).toThrow(/age/i);
  });
  it('computes BMI 22 target weight and weeks to goal', () => {
    const b = calculateBudget(base);
    expect(b.bmi).toBe(26.1);
    expect(b.targetWeightKg).toBeCloseTo(22 * 1.75 * 1.75, 1);
    expect(b.weeksToGoal).toBeGreaterThan(0);
  });
});
