import { useState } from 'react';
import type { FormEvent } from 'react';
import { calculateBudget } from '../lib/profile';
import type {
  ActivityLevel, HealthProfile, Sex, Weekday,
} from '../lib/types';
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
  const [cheatDay, setCheatDay] = useState<Weekday>(initial?.cheatDay ?? 'sunday');
  const [error, setError] = useState<string | null>(null);
  const previewProfile: HealthProfile = {
    sex,
    age: Number(age),
    weightKg: Number(weightKg),
    heightCm: Number(heightCm),
    activity,
    cheatDay,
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
      <h1>Health profile</h1>
      <p className="intro">Your body measurements and activity determine the calorie targets for your week.</p>

      <p className="form-group-title">1 · YOUR BODY</p>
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
      <p className="form-group-title">2 · YOUR PLAN</p>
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
      <button type="submit">{initial ? 'Save profile' : 'Start my plan'}</button>
    </form>
  );
}

export default Onboarding;
