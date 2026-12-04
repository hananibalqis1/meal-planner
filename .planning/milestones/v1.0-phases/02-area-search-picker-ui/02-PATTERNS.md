# Phase 2: Area Search & Picker UI - Pattern Map

**Mapped:** 2026-11-27
**Files analyzed:** 15 (4 new, 11 modified; 2 generated JSON inputs read-only)
**Analogs found:** 15 / 15 (all analog paths verified git-tracked via `git ls-files --error-unmatch`)

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `src/lib/areas.ts` (**NEW**) | utility (pure lib module) | transform — search/rank over static JSON | `src/lib/catalog.ts` | role-match |
| `src/components/AreaPicker.tsx` (**NEW**) | component | event-driven — input → results → `onSelect` callback | `src/components/Onboarding.tsx` (controlled form); `src/components/Dialog.tsx` (a11y/keyboard) | role-match |
| `src/lib/types.ts` (MODIFY) | model (shared contracts) | transform — type definitions | `src/lib/types.ts` (extend in place) | exact (self) |
| `src/lib/storage.ts` (MODIFY) | utility (single storage boundary) | file-I/O — versioned `localStorage` | `src/lib/storage.ts` (migrate in place) | exact (self) |
| `src/components/Onboarding.tsx` (MODIFY) | component | request-response — form submit | `src/components/Onboarding.tsx` (replace dropdowns in place) | exact (self) |
| `src/components/Settings.tsx` (MODIFY) | component | request-response — confirm dialog → `onChange` | `src/components/Settings.tsx` (replace dropdowns in place) | exact (self) |
| `src/App.tsx` (MODIFY — minimal) | controller / orchestrator | request-response — save/regenerate | `src/App.tsx` (`start`, `handleSettingsChange`) | exact (self) |
| `src/styles.css` (MODIFY) | config (global stylesheet) | presentation | `src/styles.css` (`.field`, `.card`, focus ring) | exact (self) |
| `tests/areaSearch.test.ts` (**NEW**) | test | transform — pure unit test | `tests/catalog.test.ts` (pure-lib test); `tests/areas.test.ts` (JSON import/cast) | role-match |
| `tests/areapicker.test.tsx` (**NEW**) | test | event-driven — component interactions | `tests/onboarding.test.tsx`, `tests/settings.test.tsx` | role-match |
| `tests/areas.test.ts` (MODIFY) | test | batch — data-wide invariant | `tests/areas.test.ts` (extend in place) | exact (self) |
| `tests/storage.test.ts` (MODIFY) | test | file-I/O — migration round-trip | `tests/storage.test.ts` (extend in place) | exact (self) |
| `tests/onboarding.test.tsx` (MODIFY) | test | event-driven — component | `tests/onboarding.test.tsx` (extend in place) | exact (self) |
| `tests/settings.test.tsx` (MODIFY) | test | request-response — component/integration | `tests/settings.test.tsx` (extend in place) | exact (self) |
| `tests/app.test.tsx` (MODIFY) | test | request-response — end-to-end persistence | `tests/app.test.tsx` (extend in place) | exact (self) |

**Read-only inputs (do not edit):** `src/data/generated/areas.json`, `src/data/generated/prices.json` — committed generated snapshots (AGENTS.md conventions; RESEARCH.md line 196).

---

## Pattern Assignments

### `src/lib/areas.ts` (NEW — utility, transform)

**Primary analog:** `src/lib/catalog.ts` — same role (pure lib module over a bundled JSON import), same match style (literal key resolution), same declaration conventions.
**Supporting analogs:** `src/data/generated/areas.json` (the index shape), `src/lib/types.ts` (`AreaIndex` contract), `src/components/Onboarding.tsx:3,7` (static JSON import + cast).

**Imports pattern** (`src/lib/catalog.ts:1-5`) — value imports first, type-only imports in a separate `import type` statement (no path aliases exist):
```typescript
import { RECIPES } from '../data/recipes';
import { priceableIngredients } from './packs';
import type {
  DistrictCatalog, MealSlot, PremisePrice, PriceData, Recipe,
} from './types';
```
For `areas.ts`, add the two static imports following `src/components/Onboarding.tsx:3` / `tests/areas.test.ts:5-6`:
```typescript
import areas from '../data/generated/areas.json';
import prices from '../data/generated/prices.json';
import type { AreaIndex, PriceData } from './types';
const index = areas as AreaIndex;
const data = prices as PriceData;
```
**No `fetch`, no `RegExp(query)`, no runtime dependency** (RESEARCH.md Pattern 1/2, Anti-Patterns; UI-SPEC line 126).

**Literal-matching helper pattern** (`src/lib/catalog.ts:17-23`) — exact match first, then case-insensitive/trimmed fallback; this is the closest existing precedent for the normalize + literal `startsWith`/`includes` ranking helpers:
```typescript
/** Exact key first, then a case-insensitive match so UI spellings still resolve. */
function resolveKey(keys: string[], requested: string): string | undefined {
  const exact = keys.find(key => key === requested);
  if (exact !== undefined) return exact;
  const needle = requested.trim().toLowerCase();
  return keys.find(key => key.trim().toLowerCase() === needle);
}
```

**Module constants pattern** (`src/lib/catalog.ts:7-8`) — `UPPER_SNAKE_CASE`, e.g. a `RESULT_LIMIT = 8` / badge label constants:
```typescript
const NO_DATA_NOTE = 'No price data available for this area';
const SLOTS: MealSlot[] = ['breakfast', 'lunch', 'dinner', 'supper'];
```

**Derived-lookup pattern** (`src/lib/catalog.ts:39-41`) — use `Object.fromEntries(...) as Record<...>` for frozen/derived maps; keeps the pure, non-mutable-module-singleton rule (AGENTS.md architecture). This is the pattern for the `premiseCode → {state, district}` map needed to give postcode rows context (RESEARCH.md Pattern 2):
```typescript
const perSlot = Object.fromEntries(SLOTS.map(slot =>
  [slot, templates.filter(recipe => recipe.slots.includes(slot)).length],
)) as Record<MealSlot, number>;
```

**Data shape consumed** (`src/data/generated/areas.json`, verified via node this session): `postcodes["01000"] = {"premiseCodes":[1766,17563]}` (no state/district — must resolve through `prices.json`); `towns["alor gajah|Melaka|Alor Gajah"] = {"normalized":"alor gajah","raw":"ALOR GAJAH","state":"Melaka","district":"Alor Gajah","premiseCodes":[21517]}`; `districts["Johor|Batu Pahat"] = {"state":"Johor","district":"Batu Pahat","premiseCodes":[1117,20760]}`. Contract types at `src/lib/types.ts:137-166`.

**Style rules to copy:** two-space indent, single quotes, semicolons, trailing commas, explicit return types on exported functions (`export function searchAreas(query: string): AreaSearchResult[]`), `import type` for types, JSDoc for domain rules (`src/lib/catalog.ts:57-63`), fixed code-authored digit check — never `Number()`/`parseInt()` on a postcode (RESEARCH.md Pitfall 2).

---

### `src/components/AreaPicker.tsx` (NEW — component, event-driven)

**Primary analog:** `src/components/Onboarding.tsx` — controlled input(s) with local state, derived values, live validation and an upward callback.
**Supporting analog:** `src/components/Dialog.tsx` — hand-authored accessibility (focus management, `role`/`aria-*` attributes, keyboard handling); UI-SPEC line 127 prescribes a labelled listbox (`aria-label` on input, `role="option"`/`aria-selected` on rows), no component library (UI-SPEC lines 23-27, `shadcn_initialized: false`).

**Imports pattern** (`src/components/Onboarding.tsx:1-7`) — hooks, `import type { FormEvent }`, static data, lib function, then `import type` types:
```typescript
import { useState } from 'react';
import type { FormEvent } from 'react';
import prices from '../data/generated/prices.json';
import { calculateBudget } from '../lib/profile';
import type { ActivityLevel, PriceData, Profile, Sex, Weekday } from '../lib/types';
```

**Props/callback pattern** (`src/components/Onboarding.tsx:26-31`) — `<Component>Props` interface in the same file, named export + default export, callback prop upward:
```typescript
export interface OnboardingProps {
  onComplete: (profile: Profile) => void;
}
```
For the picker: `export interface AreaPickerProps { ...; onSelect: (area: SelectedArea) => void; }` — selection emits upward only; it must **not** regenerate (`src/App.tsx:41-50`, D-03, RESEARCH.md Pitfall 6).

**Controlled input + local state pattern** (`src/components/Onboarding.tsx:32-40`, `60-61`) — query/selection in `useState`, `edited()` clears stale messages:
```typescript
const [state, setState] = useState(STATES[0] ?? '');
const [district, setDistrict] = useState(() => districtsFor(STATES[0] ?? '')[0] ?? '');
...
/** Any field edit makes a previously shown validation message stale. */
const edited = (): void => setError(null);
```

**Error/status rendering pattern** (`src/components/Onboarding.tsx:147`; UI-SPEC lines 84-89) — `role="alert"` for error copy, text interpolation only (never `dangerouslySetInnerHTML`), capped/scrollable result list with UI-SPEC copy:
```tsx
{error !== null && <p role="alert">{error}</p>}
```
Expected validation failure during a live preview uses the empty-catch-with-comment idiom (`src/components/Onboarding.tsx:53-58`):
```typescript
let bmiPreview = '—';
try {
  bmiPreview = calculateBudget(profile).bmi.toFixed(1);
} catch {
  // Incomplete or implausible input: the preview stays blank until corrected.
}
```

**Accessibility/keyboard pattern** (`src/components/Dialog.tsx:29-66`, `68-78`) — `useEffect` + `useRef`, keydown handler with `Escape`/`Tab`, `cancelRef` to avoid stale closures, and `role`/`aria-*` attributes. Reuse this idiom for `role="option"`, `aria-selected`, Enter-to-select and the `#ff8f00` focus ring (UI-SPEC lines 72, 127; CSS `src/styles.css:113-119`):
```typescript
  const ref = useRef<HTMLDivElement>(null);
  const cancelRef = useRef(onCancel);
  cancelRef.current = onCancel;
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') { event.preventDefault(); cancelRef.current(); return; }
      if (event.key !== 'Tab') return;
      ...
    };
    document.addEventListener('keydown', onKeyDown);
    return () => { document.removeEventListener('keydown', onKeyDown); };
  }, []);
```
```tsx
<div ref={ref} role="dialog" aria-modal="true"
  aria-labelledby={titleId} aria-describedby={descriptionId} tabIndex={-1}>
```

**Named + default export convention:** `src/components/Onboarding.tsx:31,153` (`export function Onboarding(...)` then `export default Onboarding;`).

---

### `src/lib/types.ts` (MODIFY — model, transform)

**Analog:** itself — extend in place, do not redefine the Phase 1 contracts (CONTEXT.md line 54).

**Profile shape to extend** (`src/lib/types.ts:29-38`) — keep `state`/`district` derived and present so `districtCatalog`, `plan`, `basket` and domain fixtures stay untouched (RESEARCH.md line 114):
```typescript
export interface Profile {
  sex: Sex;
  age: number;
  weightKg: number;
  heightCm: number;
  activity: ActivityLevel;
  cheatDay: Weekday;
  state: string;
  district: string;
}
```

**Area contracts to consume/extend** (`src/lib/types.ts:125-166`) — closed unions via `as const`-style literal unions, JSDoc field comments, `Record<K, V>` keyed maps; add `SelectedArea` + `AreaSearchResult` types here (or in `areas.ts` per RESEARCH.md Pattern 1) rather than duplicating keys:
```typescript
export interface PostcodeArea { premiseCodes: number[]; }
export interface TownArea {
  /** Canonical key part: normalizedTown|state|district (D-07). */
  normalized: string;
  /** Address-derived token preserved for display (D-08). */
  raw: string;
  state: string;
  district: string;
  premiseCodes: number[];
}
/** Contract for the committed areas.json artifact consumed in Phase 2. */
export interface AreaIndex {
  meta: AreaIndexMeta;
  /** Key = 5-character postcode string, including leading zeros (D-04). */
  postcodes: Record<string, PostcodeArea>;
  /** Key = normalizedTown|state|district (D-07). */
  towns: Record<string, TownArea>;
  /** Key = state|district; covers every shop even without a postcode. */
  districts: Record<string, DistrictArea>;
}
```

**Import conventions it must preserve:** consumers use `import type` in a separate statement (e.g. `src/App.tsx:14-15`, `src/lib/catalog.ts:3-5`). `Profile.area` optional-vs-required is an open decision (RESEARCH.md A3/Open Question 1) — if optional in TS only, lower fixture churn; v2 storage guard should still require it.

---

### `src/lib/storage.ts` (MODIFY — utility, file-I/O)

**Analog:** itself — add the v1→v2 branch in `loadState` in place; keep the single storage boundary.

**Version constants + shape** (`src/lib/storage.ts:3-14`):
```typescript
export const STORAGE_KEY = 'meal-planner';
export const STATE_VERSION = 1;

/** Everything needed to restore the app offline, pinned to a schema version. */
export interface AppState {
  version: 1;
  profile: Profile;
  budget: Budget;
  plan: WeekPlan;
  basket: Basket;
  cheatLog: Record<Weekday, number>;
}
```
Bump `STATE_VERSION = 2` and `AppState.version: 2`.

**Guard pattern** (`src/lib/storage.ts:16-57`, `92-101`) — `is*` prefixes, chained `&&`, explicit return types; the current `isProfile` location checks are exactly where the new `area` field validation goes:
```typescript
function isProfile(value: unknown): value is Profile {
  return hasNumbers(value, ['age', 'weightKg', 'heightCm']) &&
    isRecord(value) &&
    isEnum(value.sex, SEXES) &&
    isEnum(value.activity, ACTIVITIES) &&
    isEnum(value.cheatDay, WEEKDAYS) &&
    typeof value.state === 'string' && value.state.trim().length > 0 &&
    typeof value.district === 'string' && value.district.trim().length > 0 &&
    isInRange(value.age, 18, 59) &&
    ...
}
/** Guards the whole versioned shape so a parseable-but-broken payload is discarded. */
function isAppState(value: unknown): value is AppState {
  return isRecord(value) &&
    value.version === STATE_VERSION &&
    isProfile(value.profile) && ...
}
```

**Load/save pattern** (`src/lib/storage.ts:103-131`) — migrate **before** the version guard; keep fail-soft on corrupt/unknown payloads; preserve the `cause`-chained save error:
```typescript
/** Throws an actionable message so the UI can explain why persistence failed. */
export function saveState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (cause) {
    const reason = cause instanceof DOMException &&
      (cause.name === 'QuotaExceededError' || cause.code === 22)
      ? 'browser storage is full'
      : 'browser storage is blocked (check your privacy settings)';
    throw new Error(`Could not save your plan locally: ${reason}. Changes will be lost on reload.`, { cause });
  }
}

/** Missing, corrupt, incompatible or structurally invalid data is a fresh start. */
export function loadState(): AppState | null {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw === null) return null;
  let parsed: unknown;
  try { parsed = JSON.parse(raw); } catch { return null; }
  return isAppState(parsed) ? parsed : null;
}
```
Migration sketch (RESEARCH.md Pattern 3 / lines 501-516): if `parsed.version === 1 && isAppStateV1(parsed)`, synthesize `area = { kind: 'district', key: `${state}|${district}`, label: district }`, set `version: 2`, then re-run `isAppState`. Do **not** regenerate plan/basket at load (RESEARCH.md Pattern 3).

---

### `src/components/Onboarding.tsx` (MODIFY — component, request-response)

**Analog:** itself — replace the `State`/`District` `<select>` blocks (`src/components/Onboarding.tsx:117-129`) with `<AreaPicker/>`, keeping everything else.

**Dropdowns being replaced:**
```tsx
<div className="field">
  <label htmlFor="state">State</label>
  <select id="state" value={state} onChange={event => changeState(event.target.value)}>
    {STATES.map(name => <option key={name} value={name}>{name}</option>)}
  </select>
</div>
<div className="field">
  <label htmlFor="district">District</label>
  <select id="district" value={district} onChange={event => { edited(); setDistrict(event.target.value); }}>
    {districtsFor(state).map(name => <option key={name} value={name}>{name}</option>)}
  </select>
</div>
```

**Keep unchanged:** default state/district derivation (`src/components/Onboarding.tsx:8,22-24,37-38`) for the deterministic default area needed by `tests/app.test.tsx:29`; `profile` assembly (`42-51`) extended with `area`; live BMI preview (`53-58`); `edited()` (`60-61`); `changeState` (`63-67`); submit/validation (`69-79`); `role="alert"` (`147`) and `Start my plan` submit button (`148`).
```typescript
const submit = (event: FormEvent<HTMLFormElement>): void => {
  event.preventDefault();
  try { calculateBudget(profile); }
  catch (cause) {
    setError(cause instanceof Error ? cause.message : String(cause));
    return;
  }
  setError(null);
  onComplete(profile);
};
```
Selection updates local draft only — regeneration happens through this existing `onComplete` submit (D-03, RESEARCH.md Pitfall 6).

---

### `src/components/Settings.tsx` (MODIFY — component, request-response)

**Analog:** itself — replace the `State`/`District` `<select>` blocks (`src/components/Settings.tsx:130-145`) with `<AreaPicker/>`.

**Area-only change detection trap** (`src/components/Settings.tsx:58-61`) — must include the area key, otherwise switching postcodes within the same `state|district` saves silently with no confirm (RESEARCH.md Pitfall 7):
```typescript
const changesLocationOrCheatDay =
  draft.cheatDay !== profile.cheatDay ||
  draft.state !== profile.state ||
  draft.district !== profile.district;
```
`update(patch)` (`63-66`), `submit` (`72-83`) and `confirm` (`85-89`) are the draft/confirm flow the picker feeds into; keep them.

**Confirm-dialog pattern to reuse unchanged** (`src/components/Settings.tsx:178-190`; dialog itself at `src/components/Dialog.tsx`). Update the description copy to mention the chosen area:
```tsx
{pending !== null && (
  <Dialog
    titleId="settings-regenerate-title"
    descriptionId="settings-regenerate-desc"
    title="Regenerate your plan?"
    description={
      'Changing the cheat day, state or district regenerates the week and resets ' +
      'the logged cheat kcal to zero. Your other profile changes are saved too.'
    }
    confirmLabel="Regenerate plan"
    onCancel={() => setPending(null)}
    onConfirm={confirm}
  />
)}
```
Also keep: `useEffect(() => setDraft(profile), [profile])` (`49`), `titleCase` (`25-27`), `districtsFor` (`29-31`), BMI preview (`51-56`), provenance section (`165-176`), `role="alert"` (`161`), `Save settings` button (`162`). Mirror `src/App.tsx:74-78` area-key comparison there too.

---

### `src/App.tsx` (MODIFY — minimal, controller, request-response)

**Analog:** itself — the save flow is unchanged; only region comparisons and `version` literals need touching.

**Regeneration path to leave intact** (`src/App.tsx:41-50`):
```typescript
const start = (profile: Profile): void => {
  const budget = calculateBudget(profile);
  const catalog = districtCatalog(data, profile.state, profile.district);
  const plan = generateWeekPlan(profile, budget, catalog, RECIPES);
  const basket = buildBasket(plan, catalog);
  persist({
    version: 1, profile, budget, plan, basket,
    cheatLog: { ...EMPTY_CHEAT_LOG },
  });
};
```

**Settings-change comparison** (`src/App.tsx:73-82`) — add the area key alongside `state`/`district`, and bump `version: 1` → `2` in both `start` and `handleSettingsChange`:
```typescript
// The dialog promises a log reset only for cheat-day/location changes.
const regenerates =
  profile.cheatDay !== state.profile.cheatDay ||
  profile.state !== state.profile.state ||
  profile.district !== state.profile.district;
if (regenerates) setPlanVersion(version => version + 1);
persist({
  version: 1, profile, budget, plan, basket,
  cheatLog: regenerates ? { ...EMPTY_CHEAT_LOG } : state.cheatLog,
});
```
Keep the `useState(() => loadState())` initializer (`24`), `persist` error normalization (`30-39`), `planVersion` remount key (`25-27`, `93`), `role="alert"` storage error (`90`), and the single `AppState` (no new store/context).

---

### `src/styles.css` (MODIFY — config, presentation)

**Analog:** itself — reuse existing tokens/classes; no framework, no new dependency (UI-SPEC lines 17-30).

**Reusable tokens/classes** (`src/styles.css:1-6, 38-45, 76-96, 98-119`):
```css
:root {
  font-family: system-ui, sans-serif;
  color: #1b5e20;
  background: #e8f5e9;
  line-height: 1.5;
}
.card {
  background: #ffffff;
  border: 1px solid #c8e6c9;
  border-radius: 10px;
  padding: 1rem;
  margin: 1rem 0;
}
.field { display: flex; flex-direction: column; gap: 0.25rem; margin: 0.75rem 0; }
.field label { font-weight: 600; }
.field input, .field select {
  width: 100%; padding: 0.6rem; border: 1px solid #81c784;
  border-radius: 6px; background: #ffffff; color: inherit; font: inherit;
}
button:focus-visible, a:focus-visible, input:focus-visible, select:focus-visible {
  outline: 3px solid #ff8f00;
  outline-offset: 2px;
}
```
Add `.area-picker` panel/rows/badges here with UI-SPEC spacing (4/8/16/24px), 44px min touch targets, `max-height` scroll container + `overflow-wrap: anywhere` backstops (UI-SPEC lines 47, 72, 112-113), and extend the focus-visible selector to result rows. Keep the existing `role='dialog'` styling (`src/styles.css:218-224`) and the print-hide list (`src/styles.css:341-356`) conventions.

---

### `tests/areaSearch.test.ts` (NEW — test, transform)

**Primary analog:** `tests/catalog.test.ts` — pure-lib unit test with `describe`/`it`, hand-written fixtures plus a cast of the committed snapshot, deterministic assertions.
**Supporting analog:** `tests/areas.test.ts:4-10` for importing/casting both generated JSON files.

**Imports/fixture pattern** (`tests/catalog.test.ts:1-6, 56`):
```typescript
import { describe, it, expect } from 'vitest';
import { districtCatalog, recipeSlotCoverage } from '../src/lib/catalog';
import prices from '../src/data/generated/prices.json';
import type { PriceData, PremisePrice, PriceRecord } from '../src/lib/types';
...
const realData = prices as PriceData;
```
For the new test: `import areas from '../src/data/generated/areas.json'; const index = areas as AreaIndex;` (as in `tests/areas.test.ts:5-10`).

**Assertion pattern** (`tests/catalog.test.ts:59-79`) — one behavior per `it`, explicit expected values copied from the index, `toMatch`/`toEqual`, determinism check (`96-103`):
```typescript
it('falls back from an empty district to another district in the same state', () => {
  const c = districtCatalog(data, 'Selangor', 'Petaling');
  expect(c.sourceDistrict).toBe('Klang');
  expect(c.note).toMatch(/Klang/);
});
```
Cover RESEARCH.md Validation Architecture rows: `01000`/`1000` → Perlis/Kangar, ranking order, postcode context, unusual input never throws, 8-row cap (RESEARCH.md line 629).

---

### `tests/areapicker.test.tsx` (NEW — test, event-driven component)

**Analog:** `tests/onboarding.test.tsx` + `tests/settings.test.tsx` — `render` + `screen` + `userEvent`/`fireEvent`, `afterEach(cleanup)`, role/label queries.

**Setup pattern** (`tests/onboarding.test.tsx:1-8` and `tests/settings.test.tsx:1-4,25-28`):
```tsx
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Onboarding } from '../src/components/Onboarding';
...
afterEach(cleanup);
```
**Interaction/assertion pattern** (`tests/settings.test.tsx:31-55`) — `const user = userEvent.setup();`, `await user.clear/type/click`, assert `role="alert"`/`role="dialog"` absence/presence and callback args:
```tsx
const user = userEvent.setup();
const onChange = vi.fn();
render(<Settings profile={profile} catalog={catalog} onChange={onChange} />);
await user.clear(screen.getByLabelText(/age/i));
await user.click(screen.getByRole('button', { name: /save settings/i }));
expect(screen.getByRole('alert')).toBeInTheDocument();
expect(onChange).not.toHaveBeenCalled();
```
Cover UI-SPEC state table + RESEARCH.md line 630: empty/populated/zero-one-many, "N areas found", row badges/labels, Enter selection, `role="option"`/`aria-selected`, no regeneration on row click.

---

### `tests/areas.test.ts` (MODIFY — test, batch data-wide invariant)

**Analog:** itself — extend the existing data-wide invariant file.

**Snapshot import/cast + invariant pattern** (`tests/areas.test.ts:1-10, 29-47`):
```typescript
// Data-wide invariants over the committed areas.json artifact...
import { describe, expect, it } from 'vitest';
import areas from '../src/data/generated/areas.json';
import prices from '../src/data/generated/prices.json';
import type { AreaIndex, PriceData } from '../src/lib/types';

const index = areas as AreaIndex;
const data = prices as PriceData;

describe('committed areas.json data-wide invariants', () => {
  it('references exactly the snapshot shops and covers each district fallback exactly', () => {
    ...
  });
  it('has exactly the snapshot state|district pairs as district keys', () => {
    expect(Object.keys(index.districts).length).toBe(165);
  });
});
```
Add the "each of 165 district names reachable as a labeled district result within the 8-row cap" case here (RESEARCH.md lines 616, 631; Pitfall 4); import `searchAreas` from `src/lib/areas.ts` and keep the 325/165 counts.

---

### `tests/storage.test.ts` (MODIFY — test, file-I/O migration)

**Analog:** itself — extend the versioned-storage test file. Note: the existing assertion `expect(loadState()).toBeNull()` for `{ version: 2, profile }` (`tests/storage.test.ts:73-76`) must be rewritten because v2 becomes the accepted/current version in this phase.

**Fixture + wrong-type table pattern** (`tests/storage.test.ts:7-10, 50-62, 90-108`):
```typescript
const profile: Profile = {
  sex: 'male', age: 30, weightKg: 80, heightCm: 175,
  activity: 'moderate', cheatDay: 'sunday', state: 'Selangor', district: 'Petaling',
};
describe('versioned localStorage state', () => {
  beforeEach(() => localStorage.clear());
  it('round-trips state and ignores an old version', () => {
    const state: AppState = { version: 1, profile, budget, plan, basket, cheatLog: {} as Record<Weekday, number> };
    saveState(state);
    expect(loadState()).toEqual(state);
  });
  it.each<[string, unknown]>([
    ['profile.state', { version: 1, profile: { ...profile, state: 42 }, ... }],
    ...
  ])('returns null when %s has the wrong type', (_field, payload) => {
    localStorage.setItem('meal-planner', JSON.stringify(payload));
    expect(loadState()).toBeNull();
  });
});
```
Add v2 round-trip, v1→v2 migration (with synthesized `area` and unchanged plan/basket), new-field type-guard rejection, and unknown-version rejection cases (RESEARCH.md lines 619, 632).

---

### `tests/onboarding.test.tsx` (MODIFY — test, component)

**Analog:** itself — replace `/state/`, `/district/` select assertions (`tests/onboarding.test.tsx:21-22, 35-45`) with picker interactions and a valid-default assertion (RESEARCH.md Pitfall 9).

**Pattern to keep** (`tests/onboarding.test.tsx:13-28, 54-61`): `render(<Onboarding onComplete={fn} />)`, `fireEvent.change(screen.getByLabelText(/.../i), ...)`, `expect(fn).toHaveBeenCalledWith(expect.objectContaining({ cheatDay: ..., weightKg: 80 }))`, `expect(screen.getByRole('alert')).toHaveTextContent(/invalid age/i)`. Add a combobox/option flow for `01000` (RESEARCH.md lines 518-530) using the same `userEvent` idiom if the picker exposes a listbox.

---

### `tests/settings.test.tsx` (MODIFY — test, component/integration)

**Analog:** itself — add picker-selection cases and update the fixture shape (`profile: Profile` at `tests/settings.test.tsx:17-20` gains `area`).

**Confirmation-flow pattern to mirror for area-only changes** (`tests/settings.test.tsx:44-55, 57-69`):
```tsx
it('applies a cheat-day change only after confirmation', async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();
  render(<Settings profile={profile} catalog={catalog} onChange={onChange} />);
  await user.selectOptions(screen.getByLabelText(/cheat day/i), 'tuesday');
  await user.click(screen.getByRole('button', { name: /save settings/i }));
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  expect(onChange).not.toHaveBeenCalled();
  await user.click(screen.getByRole('button', { name: /regenerate plan/i }));
  expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ cheatDay: 'tuesday' }));
});
```
Integration fixture pattern (`tests/settings.test.tsx:99-125`): hand-build `AppState`, `localStorage.setItem(STORAGE_KEY, JSON.stringify(state))`, render `<App />`, scope queries with `within(screen.getByRole('region', { name: 'Settings' }))`, assert persisted fields. Cover area-only change → dialog (RESEARCH.md line 634, Pitfall 7).

---

### `tests/app.test.tsx` (MODIFY — test, end-to-end persistence)

**Analog:** itself — add "default area submits & persists" and "reload restores chosen area" cases (RESEARCH.md lines 440, 635).

**Persistence-source-of-truth pattern** (`tests/app.test.tsx:15-19, 25-47, 66-79`):
```typescript
function savedState(): AppState {
  const raw = localStorage.getItem(STORAGE_KEY);
  expect(raw).not.toBeNull();
  return JSON.parse(raw as string) as AppState;
}
...
await user.click(screen.getByRole('button', { name: /start my plan/i }));
...
// Simulate a browser reload: the persisted state is the only source of truth.
unmount();
render(<App />);
```
The existing click of `Start my plan` with no area chosen (`tests/app.test.tsx:29`) requires Onboarding to keep a deterministic default area.

---

## Shared Patterns

### Static data import (no network)
**Sources:** `src/components/Onboarding.tsx:3,7`, `tests/areas.test.ts:5-10`, `src/lib/catalog.ts:1`
**Apply to:** `src/lib/areas.ts`, `src/components/AreaPicker.tsx`, all new tests
```typescript
import areas from '../data/generated/areas.json';
import prices from '../data/generated/prices.json';
const index = areas as AreaIndex;
const data = prices as PriceData;
```
No `fetch`, no geocoder, no new dependency; SW precaches imported assets (RESEARCH.md line 83, UI-SPEC line 126).

### Type-only imports and declaration style
**Sources:** `src/lib/catalog.ts:1-5`, `src/App.tsx:9-15`, `src/lib/storage.ts:1`
**Apply to:** every new/modified TS/TSX file
Keep `import type` in a separate statement; two-space indent; single quotes in TS, double quotes in JSX; semicolons; trailing commas; explicit return types; `import type` for type-only imports (CONVENTIONS.md; AGENTS.md lines 109-121).

### Error/status rendering
**Sources:** `src/components/Onboarding.tsx:73-75,147`, `src/components/Settings.tsx:76-77,161`, `src/App.tsx:37,90`
**Apply to:** `src/components/AreaPicker.tsx`, both hosts, all status/empty-state copy
```typescript
setError(cause instanceof Error ? cause.message : String(cause));
```
```tsx
{error !== null && <p role="alert">{error}</p>}
```
Use UI-SPEC copy (lines 84-89); never render a raw exception; zero matches → "No areas found" empty state, not an error (UI-SPEC line 108).

### Fail-soft guards and `is*` type guards
**Sources:** `src/lib/storage.ts:16-101, 119-131`, `src/lib/catalog.ts:17-23`
**Apply to:** `src/lib/areas.ts` (unusual input → empty state, never throw), `src/lib/storage.ts` (migration + guards)
Chained `&&` guards with `is*` prefixes, explicit `: boolean` / type-predicate returns; unknown/corrupt payloads return `null`.

### Immutable/derived lookups
**Sources:** `src/lib/catalog.ts:39-41, 75-83`, `src/lib/nutrition.ts` (pure helpers)
**Apply to:** `src/lib/areas.ts` premise→location map
Use `Object.fromEntries(...)`/`const` mappings; no module-level mutable singleton (AGENTS.md architecture line 279).

### Dialog confirmation + focus management
**Sources:** `src/components/Dialog.tsx` (whole file), `src/components/Settings.tsx:178-190`
**Apply to:** Settings regeneration confirm (reuse unchanged); picker keyboard semantics borrow the `useRef`/`useEffect`/`keydown` idiom
`role="dialog"` + `aria-modal`, Escape cancel, Tab trap, focus restore via `cancelRef` and `previous?.focus?.()` (`src/components/Dialog.tsx:29-66`).

### Data-wide invariant tests over committed JSON
**Sources:** `tests/areas.test.ts:29-72`, `tests/coverage.test.ts:20-56`
**Apply to:** `tests/areaSearch.test.ts`, `tests/areas.test.ts`
Cast generated JSON to `AreaIndex`/`PriceData`, scan every key, assert exact counts (325/107/250/165), no phantom keys, deterministic output.

### Component test idiom
**Sources:** `tests/onboarding.test.tsx:2-8`, `tests/settings.test.tsx:2-4`, `tests/app.test.tsx:2-8`
**Apply to:** `tests/areapicker.test.tsx` and all updated component tests
```tsx
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
afterEach(cleanup); // or localStorage.clear() in afterEach for persistence tests
```
`render` + `screen.getByRole/getByLabelText` + `userEvent`, `within(region)` scoping, `vi.fn()` callbacks, `expect.objectContaining`, jest-dom matchers (`toBeInTheDocument`, `toHaveTextContent`, `toHaveValue`, `toHaveFocus`).

---

## No Analog Found / Partial Analog

No file lacks a codebase analog entirely (all 15 mapped). Two behaviors have only **partial** precedent — planner should lean on RESEARCH.md/UI-SPEC rather than a single file:

| File | Aspect | Reason / Where to source instead |
|------|--------|----------------------------------|
| `src/lib/areas.ts` | Ranking order (exact postcode → prefix → town startsWith → includes → district), NFKD normalization, 8-row cap + district reachability | No existing ranked search in the repo; use RESEARCH.md Pattern 1 (`234-246`), UI-SPEC lines 119-126, and the literal-matching helper in `src/lib/catalog.ts:17-23` for style only. |
| `src/components/AreaPicker.tsx` | Full labelled-listbox keyboard/ARIA (`aria-label`, `role="option"`, `aria-selected`, Enter to select) | No listbox component exists; borrow accessibility mechanics from `src/components/Dialog.tsx:29-66` and follow UI-SPEC lines 123-127 (W3C APG at RESEARCH.md line 532 is LOW/advisory). |

---

## Metadata

**Analog search scope:** `src/lib/`, `src/components/`, `src/data/generated/`, `src/App.tsx`, `src/styles.css`, `tests/`, `.planning/codebase/{STRUCTURE,TESTING,CONVENTIONS,ARCHITECTURE}.md`, AGENTS.md.
**Tracked-source gate:** every analog path named above (`src/lib/catalog.ts`, `src/lib/storage.ts`, `src/lib/types.ts`, `src/data/generated/areas.json`, `src/components/Onboarding.tsx`, `src/components/Settings.tsx`, `src/components/Dialog.tsx`, `src/App.tsx`, `src/styles.css`, `tests/areas.test.ts`, `tests/onboarding.test.tsx`, `tests/settings.test.tsx`, `tests/app.test.tsx`, `tests/storage.test.ts`, `tests/catalog.test.ts`, `tests/coverage.test.ts`) was verified with `git ls-files --error-unmatch` → all TRACKED; no gitignored mirror paths emitted.
**Files scanned:** 20+ (all named analogs read in full; `areas.json` structure inspected via node without loading the single-line snapshot).
**Pattern extraction date:** 2026-11-27.
