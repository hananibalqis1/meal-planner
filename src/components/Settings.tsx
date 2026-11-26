import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import prices from '../data/generated/prices.json';
import { calculateBudget } from '../lib/profile';
import type {
  ActivityLevel, DistrictCatalog, PriceData, Profile, Sex, Weekday,
} from '../lib/types';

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

function titleCase(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function districtsFor(state: string): string[] {
  return Object.keys(data.states[state] ?? {}).sort();
}

export interface SettingsProps {
  profile: Profile;
  catalog: DistrictCatalog;
  onChange: (profile: Profile) => void;
}

/**
 * Edits the saved profile. Body-stat changes are applied on Save; changing the
 * cheat day, state or district also rebuilds the week, so it goes through the
 * same cancel/confirm dialog pattern as the week-plan cheat-day control.
 */
export function Settings({ profile, catalog, onChange }: SettingsProps) {
  const [draft, setDraft] = useState<Profile>(profile);
  const [pending, setPending] = useState<Profile | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => setDraft(profile), [profile]);

  let bmiPreview = '—';
  try {
    bmiPreview = calculateBudget(draft).bmi.toFixed(1);
  } catch {
    // Incomplete or implausible input: the preview stays blank until corrected.
  }

  const changesLocationOrCheatDay =
    draft.cheatDay !== profile.cheatDay ||
    draft.state !== profile.state ||
    draft.district !== profile.district;

  const update = (patch: Partial<Profile>): void => {
    setDraft(current => ({ ...current, ...patch }));
    setError(null);
  };

  const changeState = (next: string): void => {
    update({ state: next, district: districtsFor(next)[0] ?? '' });
  };

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    try {
      calculateBudget(draft);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
      return;
    }
    setError(null);
    if (changesLocationOrCheatDay) setPending(draft);
    else onChange(draft);
  };

  const confirm = (): void => {
    if (pending === null) return;
    onChange(pending);
    setPending(null);
  };

  const dates = [...new Set(catalog.premises.map(premise => premise.asOf))].sort().reverse();

  return (
    <section className="settings" aria-label="Settings">
      <h1>Settings</h1>
      <form className="card settings-form" onSubmit={submit}>
        <div className="field">
          <label htmlFor="settings-sex">Sex</label>
          <select id="settings-sex" value={draft.sex}
            onChange={event => update({ sex: event.target.value as Sex })}>
            <option value="male">Male</option>
            <option value="female">Female</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="settings-age">Age</label>
          <input id="settings-age" type="number" value={draft.age}
            onChange={event => update({ age: Number(event.target.value) })} />
        </div>
        <div className="field">
          <label htmlFor="settings-weight">Weight (kg)</label>
          <input id="settings-weight" type="number" value={draft.weightKg}
            onChange={event => update({ weightKg: Number(event.target.value) })} />
        </div>
        <div className="field">
          <label htmlFor="settings-height">Height (cm)</label>
          <input id="settings-height" type="number" value={draft.heightCm}
            onChange={event => update({ heightCm: Number(event.target.value) })} />
        </div>
        <div className="field">
          <label htmlFor="settings-activity">Activity</label>
          <select id="settings-activity" value={draft.activity}
            onChange={event =>
              update({ activity: event.target.value as ActivityLevel })}>
            {ACTIVITIES.map(option =>
              <option key={option.value} value={option.value}>{option.label}</option>,
            )}
          </select>
        </div>
        <div className="field">
          <label htmlFor="settings-state">State</label>
          <select id="settings-state" value={draft.state}
            onChange={event => changeState(event.target.value)}>
            {STATES.map(name => <option key={name} value={name}>{name}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="settings-district">District</label>
          <select id="settings-district" value={draft.district}
            onChange={event => update({ district: event.target.value })}>
            {districtsFor(draft.state).map(name =>
              <option key={name} value={name}>{name}</option>,
            )}
          </select>
        </div>
        <div className="field">
          <label htmlFor="settings-cheat-day">Cheat day</label>
          <select id="settings-cheat-day" value={draft.cheatDay}
            onChange={event => update({ cheatDay: event.target.value as Weekday })}>
            {WEEKDAYS.map(day =>
              <option key={day} value={day}>{titleCase(day)}</option>,
            )}
          </select>
        </div>

        <section className="card bmi-preview" aria-label="BMI preview">
          <h2>Your BMI</h2>
          <output>{bmiPreview}</output>
        </section>

        {error !== null && <p role="alert">{error}</p>}
        <button type="submit">Save settings</button>
      </form>

      <section className="card provenance" aria-label="Price provenance">
        <h2>Price provenance</h2>
        <p className="source-note">{catalog.note}</p>
        <p>
          Prices as of {dates.length > 0 ? dates.join(', ') : 'unknown'} · {data.meta.license}
        </p>
        <ul className="source-urls">
          {data.meta.sourceUrls.map(url => (
            <li key={url}><a href={url} rel="noreferrer" target="_blank">{url}</a></li>
          ))}
        </ul>
      </section>

      {pending !== null && (
        <div className="confirm-backdrop">
          <div role="dialog" aria-modal="true" aria-labelledby="settings-regenerate-title"
            aria-describedby="settings-regenerate-desc">
            <h2 id="settings-regenerate-title">Regenerate your plan?</h2>
            <p id="settings-regenerate-desc">
              Changing the cheat day, state or district regenerates the week and resets the
              logged cheat kcal to zero. Your other profile changes are saved too.
            </p>
            <button type="button" onClick={() => setPending(null)}>Cancel</button>
            <button type="button" onClick={confirm}>Regenerate plan</button>
          </div>
        </div>
      )}
    </section>
  );
}

export default Settings;
