import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import AreaPicker from './AreaPicker';
import Dialog from './Dialog';
import StoreChooser from './StoreChooser';
import { priceData } from '../lib/price-data';
import { calculateBudget } from '../lib/profile';
import type {
  ActivityLevel, DistrictCatalog, Profile, SelectedArea, Sex, Weekday,
} from '../lib/types';

const STATES = Object.keys(priceData.states).sort();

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
  return Object.keys(priceData.states[state] ?? {}).sort();
}

/** Area key for change detection; an absent area reads as an empty string. */
function areaKey(area: SelectedArea | null): string {
  return area === null ? '' : area.key;
}

export interface SettingsProps {
  profile: Profile;
  catalog: DistrictCatalog;
  onChange: (profile: Profile) => void;
  selectedCodes: number[];
  onSelectionChange: (codes: number[]) => void;
}

/**
 * Edits the saved profile. Body-stat changes are applied on Save; changing the
 * cheat day or the chosen area (and its derived state/district) rebuilds the
 * week, so it goes through the same cancel/confirm dialog pattern as the
 * week-plan cheat-day control.
 */
export function Settings({
  profile, catalog, onChange, selectedCodes, onSelectionChange,
}: SettingsProps) {
  const [draft, setDraft] = useState<Profile>(profile);
  const [areaEntered, setAreaEntered] = useState(false);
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
    draft.district !== profile.district ||
    areaKey(draft.area) !== areaKey(profile.area);

  const update = (patch: Partial<Profile>): void => {
    setDraft(current => ({ ...current, ...patch }));
    setError(null);
  };

  /** Selection updates the draft only; submit and confirm own the save path. */
  const selectArea = (next: SelectedArea): void => {
    update({ area: next, state: next.state, district: next.district });
    setAreaEntered(true);
    // Those shops belong to the previous area, so a new choice starts clean (D-08).
    onSelectionChange([]);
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
        <p className="form-group-title">1 · YOUR BODY</p>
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
        <p className="form-group-title">2 · YOUR GROCERY AREA</p>
        <AreaPicker value={draft.area} onSelect={selectArea} />
        {areaEntered && (
          <StoreChooser
            area={draft.area}
            selectedCodes={selectedCodes}
            onChange={onSelectionChange}
          />
        )}
        <p className="form-group-title">3 · YOUR PLAN</p>
        <div className="field">
          <label htmlFor="settings-cheat-day">Flexible day</label>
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
          Prices as of {dates.length > 0 ? dates.join(', ') : 'unknown'} · {priceData.meta.license}
        </p>
        <ul className="source-urls">
          {priceData.meta.sourceUrls.map(url => (
            <li key={url}><a href={url} rel="noreferrer" target="_blank">{url}</a></li>
          ))}
        </ul>
      </section>

      {pending !== null && (
        <Dialog
          titleId="settings-regenerate-title"
          descriptionId="settings-regenerate-desc"
          title="Regenerate your plan?"
          description={
            'Changing the flexible day, area, state or district regenerates the week and ' +
            'resets the logged flexible-day calories to zero. Your other profile changes are saved too.'
          }
          confirmLabel="Regenerate plan"
          onCancel={() => setPending(null)}
          onConfirm={confirm}
        />
      )}
    </section>
  );
}

export default Settings;
