import { useState } from 'react';
import type { FormEvent } from 'react';
import prices from '../data/generated/prices.json';
import { calculateBudget } from '../lib/profile';
import type { ActivityLevel, PriceData, Profile, Sex, Weekday } from '../lib/types';

const data = prices as PriceData;
const STATES = Object.keys(data.states).sort();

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

function districtsFor(state: string): string[] {
  return Object.keys(data.states[state] ?? {}).sort();
}

export interface OnboardingProps {
  onComplete: (profile: Profile) => void;
}

/** Collects every Profile field with a live BMI preview from the shared math. */
export function Onboarding({ onComplete }: OnboardingProps) {
  const [sex, setSex] = useState<Sex>('male');
  const [age, setAge] = useState('30');
  const [weightKg, setWeight] = useState('80');
  const [heightCm, setHeight] = useState('175');
  const [activity, setActivity] = useState<ActivityLevel>('moderate');
  const [state, setState] = useState(STATES[0] ?? '');
  const [district, setDistrict] = useState(() => districtsFor(STATES[0] ?? '')[0] ?? '');
  const [cheatDay, setCheatDay] = useState<Weekday>('sunday');
  const [error, setError] = useState<string | null>(null);

  const profile: Profile = {
    sex,
    age: Number(age),
    weightKg: Number(weightKg),
    heightCm: Number(heightCm),
    activity,
    cheatDay,
    state,
    district,
  };

  let bmiPreview = '—';
  try {
    bmiPreview = calculateBudget(profile).bmi.toFixed(1);
  } catch {
    // Incomplete or implausible input: the preview stays blank until corrected.
  }

  /** Any field edit makes a previously shown validation message stale. */
  const edited = (): void => setError(null);

  const changeState = (next: string): void => {
    edited();
    setState(next);
    setDistrict(districtsFor(next)[0] ?? '');
  };

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    try {
      calculateBudget(profile);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
      return;
    }
    setError(null);
    onComplete(profile);
  };

  return (
    <form className="onboarding" onSubmit={submit}>
      <h1>Start your halal meal plan</h1>
      <p className="intro">Seven days of meals, one grocery trip. Enter your details to see your budget.</p>

      <div className="field">
        <label htmlFor="sex">Sex</label>
        <select id="sex" value={sex} onChange={event => { edited(); setSex(event.target.value as Sex); }}>
          <option value="male">Male</option>
          <option value="female">Female</option>
        </select>
      </div>
      <div className="field">
        <label htmlFor="age">Age</label>
        <input id="age" type="number" value={age}
          onChange={event => { edited(); setAge(event.target.value); }} />
      </div>
      <div className="field">
        <label htmlFor="weight">Weight (kg)</label>
        <input id="weight" type="number" value={weightKg}
          onChange={event => { edited(); setWeight(event.target.value); }} />
      </div>
      <div className="field">
        <label htmlFor="height">Height (cm)</label>
        <input id="height" type="number" value={heightCm}
          onChange={event => { edited(); setHeight(event.target.value); }} />
      </div>
      <div className="field">
        <label htmlFor="activity">Activity</label>
        <select id="activity" value={activity}
          onChange={event => { edited(); setActivity(event.target.value as ActivityLevel); }}>
          {ACTIVITIES.map(option =>
            <option key={option.value} value={option.value}>{option.label}</option>,
          )}
        </select>
      </div>
      <div className="field">
        <label htmlFor="state">State</label>
        <select id="state" value={state} onChange={event => changeState(event.target.value)}>
          {STATES.map(name => <option key={name} value={name}>{name}</option>)}
        </select>
      </div>
      <div className="field">
        <label htmlFor="district">District</label>
        <select id="district" value={district}
          onChange={event => { edited(); setDistrict(event.target.value); }}>
          {districtsFor(state).map(name => <option key={name} value={name}>{name}</option>)}
        </select>
      </div>
      <div className="field">
        <label htmlFor="cheat-day">Cheat day</label>
        <select id="cheat-day" value={cheatDay}
          onChange={event => { edited(); setCheatDay(event.target.value as Weekday); }}>
          {WEEKDAYS.map(day =>
            <option key={day} value={day}>
              {day.charAt(0).toUpperCase() + day.slice(1)}
            </option>,
          )}
        </select>
      </div>

      <section className="card bmi-preview" aria-label="BMI preview">
        <h2>Your BMI</h2>
        <output>{bmiPreview}</output>
      </section>

      {error !== null && <p role="alert">{error}</p>}
      <button type="submit">Start my plan</button>
    </form>
  );
}

export default Onboarding;
