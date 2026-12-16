import { useState } from 'react';
import type { FormEvent } from 'react';
import { calculateBudget } from '../lib/profile';
import {
  ACTIVITY_HELP,
  FLEXIBLE_DAY_COPY,
  FLEXIBLE_DAY_LABEL,
} from '../lib/ui-copy';
import type {
  ActivityLevel, HealthProfile, Sex, Weekday,
} from '../lib/types';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';

const ACTIVITIES: { value: ActivityLevel; label: string }[] = [
  { value: 'sedentary', label: 'Sedentary' },
  { value: 'light', label: 'Light' },
  { value: 'moderate', label: 'Moderate' },
  { value: 'active', label: 'Active' },
  { value: 'veryActive', label: 'Very active' },
];

const WEEKDAYS: Weekday[] = [
  'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday',
];

export interface OnboardingProps {
  initial?: HealthProfile;
  onComplete: (profile: HealthProfile) => void;
}

export function Onboarding({ initial, onComplete }: OnboardingProps) {
  const [sex, setSex] = useState<Sex>(initial?.sex ?? 'male');
  const [age, setAge] = useState(String(initial?.age ?? 30));
  const [weightKg, setWeight] = useState(String(initial?.weightKg ?? 80));
  const [heightCm, setHeight] = useState(String(initial?.heightCm ?? 175));
  const [activity, setActivity] = useState<ActivityLevel>(initial?.activity ?? 'moderate');
  const [flexibleDay, setFlexibleDay] = useState<Weekday>(initial?.cheatDay ?? 'sunday');
  const [error, setError] = useState<string | null>(null);
  const previewProfile: HealthProfile = {
    sex,
    age: Number(age),
    weightKg: Number(weightKg),
    heightCm: Number(heightCm),
    activity,
    cheatDay: flexibleDay,
  };

  let bmiPreview = '—';
  try {
    bmiPreview = calculateBudget(previewProfile).bmi.toFixed(1);
  } catch {
    // Incomplete or implausible input: the preview stays blank until corrected.
  }

  /** Any field edit makes a previously shown validation message stale. */
  const edited = (): void => {
    setError(null);
  };

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    try {
      calculateBudget(previewProfile);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
      return;
    }
    setError(null);
    onComplete(previewProfile);
  };

  return (
    <form className="onboarding" onSubmit={submit}>
      <section className="page-intro" aria-labelledby="onboarding-title">
        <p className="page-intro__kicker">Healthy Meal Planner</p>
        <h1 id="onboarding-title">Your healthy week starts here.</h1>
        <p className="page-intro__summary">
          A halal, calorie-aware weekly meal plan built around your body, routine,
          and nearby grocery prices.
        </p>
        <div className="benefit-grid" aria-label="What you will get">
          <div className="benefit-item"><span className="benefit-item__icon" aria-hidden="true">✓</span><span>Six planned meal days</span></div>
          <div className="benefit-item"><span className="benefit-item__icon" aria-hidden="true">✓</span><span>One flexible day</span></div>
          <div className="benefit-item"><span className="benefit-item__icon" aria-hidden="true">✓</span><span>Nearby grocery prices</span></div>
          <div className="benefit-item"><span className="benefit-item__icon" aria-hidden="true">✓</span><span>Works offline</span></div>
        </div>
        <p className="help-text">About 1 minute to set up. You can change these details later.</p>
      </section>

      <section className="section-shell" aria-labelledby="body-details-title">
        <p className="form-group-title" id="body-details-title">1 · YOUR DETAILS</p>
        <div className="field">
          <Label htmlFor="sex">Sex used for your calorie estimate</Label>
          <select
            id="sex"
            value={sex}
            aria-describedby="sex-help"
            onChange={event => { edited(); setSex(event.target.value as Sex); }}
          >
            <option value="male">Male</option>
            <option value="female">Female</option>
          </select>
          <p className="help-text" id="sex-help">
            This helps estimate how much energy your body uses.
          </p>
        </div>
        <div className="field">
          <Label htmlFor="age">Age</Label>
          <Input id="age" aria-invalid={error !== null} aria-describedby={error !== null ? 'health-error' : undefined} type="number" value={age}
            onChange={event => { edited(); setAge(event.target.value); }} />
        </div>
        <div className="field">
          <Label htmlFor="weight">Weight in kilograms</Label>
          <Input id="weight" type="number" value={weightKg}
            onChange={event => { edited(); setWeight(event.target.value); }} />
        </div>
        <div className="field">
          <Label htmlFor="height">Height in centimetres</Label>
          <Input id="height" type="number" value={heightCm}
            onChange={event => { edited(); setHeight(event.target.value); }} />
        </div>
      </section>

      <section className="section-shell" aria-labelledby="routine-title">
        <p className="form-group-title" id="routine-title">2 · YOUR ROUTINE</p>
        <div className="field">
          <Label htmlFor="activity">How active are you?</Label>
          <select
            id="activity"
            value={activity}
            aria-describedby="activity-help"
            onChange={event => { edited(); setActivity(event.target.value as ActivityLevel); }}
          >
            {ACTIVITIES.map(option =>
              <option key={option.value} value={option.value}>{option.label}</option>,
            )}
          </select>
          <p className="help-text" id="activity-help">{ACTIVITY_HELP[activity]}</p>
        </div>
        <div className="field">
          <Label htmlFor="flexible-day">{FLEXIBLE_DAY_LABEL}</Label>
          <select
            id="flexible-day"
            value={flexibleDay}
            aria-describedby="flexible-day-help"
            onChange={event => { edited(); setFlexibleDay(event.target.value as Weekday); }}
          >
            {WEEKDAYS.map(day =>
              <option key={day} value={day}>
                {day.charAt(0).toUpperCase() + day.slice(1)}
              </option>,
            )}
          </select>
          <p className="help-text" id="flexible-day-help">{FLEXIBLE_DAY_COPY}</p>
        </div>
      </section>

      <section className="card bmi-preview" aria-label="BMI preview">
        <h2>Your BMI estimate</h2>
        <output>{bmiPreview}</output>
        <p className="help-text">This is one supporting health indicator used alongside your meal target.</p>
      </section>

      {error !== null && <p id="health-error" role="alert">{error}</p>}
      <Button type="submit">{initial ? 'Save profile' : 'Create my weekly plan'}</Button>
    </form>
  );
}

export default Onboarding;
