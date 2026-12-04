# Phase 3: Area Shop List & Store Chooser - Pattern Map

**Mapped:** 2026-11-27
**Files analyzed:** 13 (4 new, 8 modified, 1 optional extension)
**Analogs found:** 13 / 13 (all analogs git-tracked source)

> Source precedence: locked CONTEXT.md decisions (D-01..D-08) and the approved
> UI-SPEC override `.planning/research/SUMMARY.md`. Notably the research suggested
> **persisting** selection in `AppState` v2 and resolving shops via a catalog funnel;
> D-04 makes selection **ephemeral** and D-01 resolves via the area record's
> `premiseCodes`. Do not copy the research's storage/migration plan.

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `src/lib/shops.ts` (new; alternatively extend `src/lib/catalog.ts`) | service / utility | transform (offline JSON lookup) | `src/lib/catalog.ts` (`districtCatalog`), with the premise map in `src/lib/areas.ts:25-31` | role-match |
| `src/components/StoreChooser.tsx` (new) | component | request-response (props in / callback out) | `src/components/AreaPicker.tsx` | exact (panel/empty/error/count structure); partial (checkbox vs single-select rows) |
| `src/lib/types.ts` (modify) | model | transform | `src/lib/types.ts` itself (`SelectedArea`, `AreaSearchResult`, `PremisePrice`) | exact (self-extend) |
| `src/App.tsx` (modify) | controller | request-response / orchestration | `src/App.tsx` itself (`start`, `handleSettingsChange`, `persist`) | exact (self-extend) |
| `src/components/Onboarding.tsx` (modify) | component (host) | request-response | `src/components/Onboarding.tsx` itself + `AreaPicker` integration at line 135 | exact (self-extend) |
| `src/components/Settings.tsx` (modify) | component (host) | request-response / draft-confirm | `src/components/Settings.tsx` itself + `AreaPicker` integration at line 139 | exact (self-extend) |
| `src/styles.css` (modify) | config (stylesheet) | transform (presentation) | `src/styles.css` itself (`.store-list`, `.area-picker__*`) | exact (self-extend) |
| `tests/shops.test.ts` (new) | test | transform / data-wide invariants | `tests/areas.test.ts` | exact |
| `tests/storechooser.test.tsx` (new) | test | request-response (component) | `tests/areapicker.test.tsx` | exact |
| `tests/onboarding.test.tsx` (modify) | test | request-response | `tests/onboarding.test.tsx` itself (area-picker integration tests at lines 29-65) | exact (self-extend) |
| `tests/settings.test.tsx` (modify) | test | request-response / draft-confirm | `tests/settings.test.tsx` itself (picker + dialog tests at lines 31-125) | exact (self-extend) |
| `tests/app.test.tsx` (modify) | test | request-response / persistence | `tests/app.test.tsx` itself (no-write assertion at lines 66-85) | exact (self-extend) |
| `tests/areas.test.ts` (optional extend) | test | transform / data-wide invariants | `tests/areas.test.ts` itself | exact (self-extend) |

## Pattern Assignments

### `src/lib/shops.ts` (service/utility, transform) — NEW

**Primary analog:** `src/lib/catalog.ts` (same role: pure offline resolution over bundled JSON,
returns domain-shaped data with an honest fallback).
**Secondary analog:** `src/lib/areas.ts` (builds a premise-code→location map from `prices.json`
with the exact flatMap over `states → districts → premises` that shop resolution needs).

**Imports pattern** (`src/lib/areas.ts:3-10`):
```typescript
import areasJson from '../data/generated/areas.json';
import pricesJson from '../data/generated/prices.json';
import type {
  AreaIndex, AreaSearchResult, DistrictArea, PostcodeArea, PriceData, TownArea,
} from './types';

const index = areasJson as AreaIndex;
const data = pricesJson as PriceData;
```
`src/lib/catalog.ts:1-5` is the alternative if this is added there:
```typescript
import { RECIPES } from '../data/recipes';
import { priceableIngredients } from './packs';
import type {
  DistrictCatalog, MealSlot, PremisePrice, PriceData, Recipe,
} from './types';
```

**Premise-code lookup pattern** (`src/lib/areas.ts:20-31`) — adapt `PremiseLocation` → `PremisePrice`:
```typescript
/**
 * Immutable premise-code to location lookup, derived once from the committed
 * snapshot. Postcode records carry only premise codes, so their state and
 * district context is resolved here (UI-SPEC "Picker interaction rules").
 */
const premiseLocations: Record<number, PremiseLocation> = Object.fromEntries(
  Object.entries(data.states).flatMap(([state, byDistrict]) =>
    Object.entries(byDistrict).flatMap(([district, premises]) =>
      premises.map(premise => [premise.premiseCode, { state, district }]),
    ),
  ),
) as Record<number, PremiseLocation>;
```
Resolution target (D-01/D-03), following the `build`-helper style in
`src/lib/catalog.ts:75-83` and the explicit empty fallback at `src/lib/catalog.ts:115-123`:
```typescript
export function shopsForArea(area: AreaSearchResult): PremisePrice[] {
  const seen = new Set<number>();
  const shops: PremisePrice[] = [];
  for (const code of area.premiseCodes) {
    const premise = premiseByCode[code];
    if (premise === undefined || seen.has(code)) continue; // D-03: skip missing codes
    seen.add(code);
    shops.push(premise);
  }
  return shops; // empty array is the documented no-shops state (D-03)
}
```

**Error-handling / fail-soft pattern** (`src/lib/catalog.ts:115-123`, `src/lib/basket.ts` convention
recorded in AGENTS.md "Error Handling"): return an empty result rather than throwing so the UI can
render the no-shops copy; never widen to a nationwide catalog. Wrap thrown values only at the UI
boundary (see Shared Patterns).

**Row shape** (`src/lib/types.ts:127-134`, `PremisePrice`): `premiseCode`, `premise`, `address`,
`premiseType`, `asOf`, `items`. Render only `premise` + `address` per D-02.

---

### `src/components/StoreChooser.tsx` (component, request-response) — NEW

**Analog:** `src/components/AreaPicker.tsx` — copy its controlled props, defensive-safe wrapper,
empty/error/count branches, capped list, named + default export. Replace single-select `role=option`
rows with native checkbox + `<label>` per UI-SPEC.

**Imports / props pattern** (`src/components/AreaPicker.tsx:1-9`):
```typescript
import { useState } from 'react';
import type { KeyboardEvent } from 'react';
import { searchAreas } from '../lib/areas';
import type { AreaSearchResult, SelectedArea } from '../lib/types';

export interface AreaPickerProps {
  value: SelectedArea | null;
  onSelect: (area: SelectedArea) => void;
}
```
StoreChooser equivalent (no `useState` needed if the host owns the ephemeral set; use `number[]`
because `premiseCodes` is `number[]` in the committed index):
```typescript
import type { PremisePrice } from '../lib/types';

export interface StoreChooserProps {
  shops: PremisePrice[];
  selectedCodes: number[];
  onChange: (codes: number[]) => void;
}
```

**Defensive error wrapper pattern** (`src/components/AreaPicker.tsx:24-31`):
```typescript
/** Literal search cannot throw; keep the documented copy off the DOM if it ever does. */
function safeSearch(query: string): { results: AreaSearchResult[]; error: boolean } {
  try {
    return { results: searchAreas(query), error: false };
  } catch {
    return { results: [], error: true };
  }
}
```
Adapt to `{ shops, error }` around `shopsForArea(area)`; never surface a raw exception message
(UI-SPEC line 89/113).

**Empty / error / live-count pattern** (`src/components/AreaPicker.tsx:11-15, 75-86`) — copy literally
and swap copy to the UI-SPEC contract ("No shops found in this area", "1 selected"/"N selected"):
```typescript
const EMPTY_HEADING = 'No areas found';
const EMPTY_BODY = 'Try a 5-digit postcode such as 01000, or type a town or district name.';
const ERROR_COPY =
  "We couldn't read that search. Try a 5-digit postcode (for example 01000) or a shorter town name.";
```
```tsx
{error ? (
  <p className="area-picker__empty" role="alert">{ERROR_COPY}</p>
) : results.length === 0 ? (
  <div className="area-picker__empty">
    <h3>{EMPTY_HEADING}</h3>
    <p>{EMPTY_BODY}</p>
  </div>
) : (
  <>
    <p className="area-picker__count" role="status">
      {results.length === 1 ? '1 area found' : `${results.length} areas found`}
    </p>
    <div className="area-picker__list" role="listbox" aria-label="Area search results">
```

**List-row pattern** (`src/components/AreaPicker.tsx:87-110`): keyed map, per-row selection state,
44px scrollable rows, 18rem cap. For StoreChooser keep the container/cap and use native controls:
```tsx
<div className="area-picker__list" role="listbox" aria-label="Area search results">
  {results.map(result => {
    const selected =
      value !== null && value.kind === result.kind && value.key === result.key;
    return (
      <div
        key={`${result.kind}|${result.key}`}
        className="area-picker__row"
        role="option"
        aria-selected={selected}
        tabIndex={0}
        onClick={() => choose(result)}
        onKeyDown={event => onRowKeyDown(event, result)}
      >
        <span className="area-picker__label">{result.label}</span>
        <span className="area-picker__meta">{result.state} · {result.district}</span>
```
UI-SPEC overrides: group rows under `<h2>Shops in your area</h2>`; each row is
`<input type="checkbox" id={...} aria-label={`Select ${shop.premise} — ${shop.address}`}>`
+ `<label htmlFor={...}>`, text only (`premise`, `address`), no `dangerouslySetInnerHTML`, no
per-row state/district (D-02). Bulk actions "Select all shops" / "Clear selection" call
`onChange(shops.map(s => s.premiseCode))` / `onChange([])`.

**Export pattern** (`src/components/AreaPicker.tsx:37, 117`): `export function StoreChooser(...)`
plus `export default StoreChooser;`.

---

### `src/lib/types.ts` (model, transform) — MODIFY

**Analog:** itself. Copy the JSDoc-on-interface style and the existing `Record<number, ...>` /
`number[]` code conventions.

**SelectedArea / AreaSearchResult** (`src/lib/types.ts:31-46`):
```typescript
/** The exact area a user chose, with the location context derived from the index. */
export interface SelectedArea {
  kind: AreaKind;
  /** Verbatim index key: 5-char postcode, normalizedTown|state|district, or state|district. */
  key: string;
  /** Address-derived label preserved for display. */
  label: string;
  /** State and district derived from the chosen area at selection time. */
  state: string;
  district: string;
}

/** One ranked row returned by offline area search. */
export interface AreaSearchResult extends SelectedArea {
  premiseCodes: number[];
}
```
**Row/result shape** (`src/lib/types.ts:127-134`) — reuse `PremisePrice` verbatim; do not redefine:
```typescript
export interface PremisePrice {
  premiseCode: number;
  premise: string;
  address: string;
  premiseType: string;
  asOf: string;
  items: PriceRecord[];
}
```
**Integration gotcha (must resolve here):** the chosen area stored on the profile is
`Profile.area: SelectedArea` (`src/lib/types.ts:48-59`), and `AreaPicker`'s `choose`
(`src/components/AreaPicker.tsx:41-49`) builds the `SelectedArea` **without** `premiseCodes`.
D-01 requires the selected area record's `premiseCodes`, so Phase 3 must either (a) add
`premiseCodes: number[]` to `SelectedArea` and pass them through `AreaPicker`'s `choose`, or
(b) add a `resolveArea(index, key)` lookup in `src/lib/areas.ts` and use that at resolution time.
Recommend (a) as the single-source fix consistent with "extend types rather than redefine".

`import type` separation convention: `src/App.tsx:14-15`, `src/lib/basket.ts:4-6`.

---

### `src/App.tsx` (controller, request-response) — MODIFY

**Analog:** itself. Copy `useState` declarations, `persist`, `start`, `handleSettingsChange`.

**State + persist pattern** (`src/App.tsx:23-39`):
```typescript
export default function App() {
  const [state, setState] = useState<AppState | null>(() => loadState());
  // Settings regenerates the whole week; bumping this (with the cheat day in
  // the key) remounts WeekPlanView so its locally seeded log cannot go stale.
  const [planVersion, setPlanVersion] = useState(0);
  const [saveError, setSaveError] = useState<string | null>(null);

  const persist = (next: AppState): void => {
    // Keep the in-memory plan usable even when the browser refuses to store it.
    setState(next);
    try {
      saveState(next);
      setSaveError(null);
    } catch (cause) {
      setSaveError(cause instanceof Error ? cause.message : String(cause));
    }
  };
```
Add ephemeral selection state, e.g.
`const [selectedCodes, setSelectedCodes] = useState<number[]>([]);` — **never** add it to the
`persist({ version: 2, ... })` payloads at `src/App.tsx:46-49` and `80-83`; that would change the
v2 `AppState`/`STATE_VERSION` schema, which UI-SPEC line 130 and D-04 forbid.

**Reset-on-area-change pattern** — `start` (`src/App.tsx:41-50`) is the fresh-plan boundary:
```typescript
const start = (profile: Profile): void => {
  const budget = calculateBudget(profile);
  const catalog = districtCatalog(data, profile.state, profile.district);
  const plan = generateWeekPlan(profile, budget, catalog, RECIPES);
  const basket = buildBasket(plan, catalog);
  persist({
    version: 2, profile, budget, plan, basket,
    cheatLog: { ...EMPTY_CHEAT_LOG },
  });
};
```
`handleSettingsChange` (`src/App.tsx:67-84`) is the area-change boundary; its existing
`regenerates` gate (lines 74-78) is the exact condition under which D-08 requires clearing the
selection. Pass a `selectedCodes`/`onSelectionChange` pair down to `Onboarding` (rendered at line
86) and `Settings` (rendered at lines 102-106).

**Remount-by-key pattern** (`src/App.tsx:93-100`) if a hard reset of the chooser is preferred over
explicit clearing:
```tsx
<WeekPlanView
  key={`${state.profile.cheatDay}-${planVersion}`}
  plan={state.plan}
  ...
/>
```

**Error display pattern** (`src/App.tsx:91`):
```tsx
{saveError !== null && <p className="storage-error" role="alert">{saveError}</p>}
```

---

### `src/components/Onboarding.tsx` (component host, request-response) — MODIFY

**Analog:** itself; integration point is `src/components/Onboarding.tsx:135`.

**Local draft + stale-error pattern** (`src/components/Onboarding.tsx:45-55, 76-85`):
```typescript
export function Onboarding({ onComplete }: OnboardingProps) {
  const [sex, setSex] = useState<Sex>('male');
  ...
  const [area, setArea] = useState<SelectedArea>(DEFAULT_AREA);
  const [cheatDay, setCheatDay] = useState<Weekday>('sunday');
  const [error, setError] = useState<string | null>(null);
  ...
  /** Any field edit makes a previously shown validation message stale. */
  const edited = (): void => setError(null);

  /** Selection updates the draft location only; the submit is the save trigger. */
  const selectArea = (next: SelectedArea): void => {
    edited();
    setArea(next);
    setState(next.state);
    setDistrict(next.district);
  };
```
D-08 extends `selectArea` with `setSelectedCodes([])` (new local `useState<number[]>` — D-07:
no shops selected by default). Do not write to `localStorage` here.

**Insertion point** (`src/components/Onboarding.tsx:135`):
```tsx
      <AreaPicker value={area} onSelect={selectArea} />
```
Insert `<StoreChooser shops={shops} selectedCodes={selectedCodes} onChange={setSelectedCodes} />`
directly after it (D-05): derive `shops` from `selectArea`'s chosen area via `shopsForArea`, or
accept them from `App.tsx`. Keep `submit` (lines 87-97) and its `role="alert"` (line 153)
unchanged — selection stays out of `Profile`.

**Fail-soft BMI preview** (`src/components/Onboarding.tsx:69-74`) demonstrates the empty-`catch`
with explanatory comment convention if shop resolution is wrapped locally.

---

### `src/components/Settings.tsx` (component host, request-response / draft-confirm) — MODIFY

**Analog:** itself; integration point is `src/components/Settings.tsx:139`.

**Draft / useEffect / update / selectArea pattern** (`src/components/Settings.tsx:51-79`):
```typescript
export function Settings({ profile, catalog, onChange }: SettingsProps) {
  const [draft, setDraft] = useState<Profile>(profile);
  const [pending, setPending] = useState<Profile | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => setDraft(profile), [profile]);
  ...
  const update = (patch: Partial<Profile>): void => {
    setDraft(current => ({ ...current, ...patch }));
    setError(null);
  };

  /** Selection updates the draft only; submit and confirm own the save path. */
  const selectArea = (next: SelectedArea): void => {
    update({ area: next, state: next.state, district: next.district });
  };
```
D-08: clear the draft selection inside `selectArea` too. Because `useEffect` at line 56 resets the
draft from `profile` on external change, keep the ephemeral selection in local state (not in
`draft`) so it cannot leak into `onChange(draft)`.

**Area-change gate** (`src/components/Settings.tsx:34-37, 65-69, 81-98`) — reuse `areaKey` and the
pending/confirm flow; selection persistence happens only on submit/confirm:
```typescript
function areaKey(area: SelectedArea | null): string {
  return area === null ? '' : area.key;
}
...
const changesLocationOrCheatDay =
  draft.cheatDay !== profile.cheatDay ||
  draft.state !== profile.state ||
  draft.district !== profile.district ||
  areaKey(draft.area) !== areaKey(profile.area);
...
if (changesLocationOrCheatDay) setPending(draft);
else onChange(draft);
```

**Insertion point** (`src/components/Settings.tsx:139`):
```tsx
        <AreaPicker value={draft.area} onSelect={selectArea} />
```
Insert the chooser directly after it (D-05). Leave the provenance block untouched
(`src/components/Settings.tsx:159-170`; UI-SPEC line 133) and leave the confirm dialog
(lines 172-185) unchanged.

---

### `src/styles.css` (config stylesheet, transform) — MODIFY

**Analog:** itself. Reuse existing classes; UI-SPEC line 29 says no new design system.

**Reusable base** (`src/styles.css:38-60`):
```css
.card {
  background: #ffffff;
  border: 1px solid #c8e6c9;
  border-radius: 10px;
  padding: 1rem;
  margin: 1rem 0;
  box-shadow: 0 1px 3px rgb(27 94 32 / 10%);
}

.cards,
.store-list {
  display: grid;
  grid-template-columns: 1fr;
  gap: 0.75rem;
  margin: 1rem 0;
}
```
The retained `.cards` / `.store-list` pair is a generic one-column grid base. The week plan
no longer uses it: gap closure G-03-4 renders a `.week-table` inside `.week-table-scroll`
(min-width 44rem, horizontal scroll) with a sticky `th[scope='row']` day column and a cream,
green-bordered `.cheat-row`; slot cells reuse the `.basket-table` cell tokens.

**Capped scroll / selected tint / focus ring** (`src/styles.css:98-139`):
```css
/* Area picker: panel, capped scroll list, 44px rows and long-text backstops. */
.area-picker__list {
  max-height: 18rem;
  overflow-y: auto;
  margin: 0.5rem 0 0;
}
.area-picker__row {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  min-height: 2.75rem;
  padding: 1rem;
  margin-bottom: 0.5rem;
  border: 1px solid #c8e6c9;
  border-radius: 6px;
  cursor: pointer;
}
.area-picker__row[aria-selected='true'] {
  border-color: #1b5e20;
  background: #f1f8e9;
}
.area-picker__row:focus-visible {
  outline: 3px solid #ff8f00;
  outline-offset: 2px;
}
```
Add `.store-chooser__count`, `.store-chooser__row`/checkbox-label rules reusing the 18rem cap,
44px min row, `#1b5e20`/`#f1f8e9` selected state, `#ff8f00` focus ring and
`overflow-wrap: anywhere` for long names/addresses. Global `:focus-visible` is at
`src/styles.css:182-185`; `.store-card h2` at line 316. All spacing/typography/color tokens already
exist — introduce no new off-scale values (UI-SPEC lines 35-47).

---

### `tests/shops.test.ts` (test, transform) — NEW

**Analog:** `tests/areas.test.ts` — same "data-wide invariants over the committed snapshot" style
and fixture derivation.

**Imports + fixture pattern** (`tests/areas.test.ts:1-28`):
```typescript
// Data-wide invariants over the committed areas.json artifact. The fixture
// tests in pipeline.test.mjs prove the parse rules; only a full-snapshot scan
// can prove every bundled shop stays reachable and no phantom key slipped in.
import { describe, expect, it } from 'vitest';
import areas from '../src/data/generated/areas.json';
import prices from '../src/data/generated/prices.json';
import { searchAreas } from '../src/lib/areas';
import type { AreaIndex, PriceData } from '../src/lib/types';

const index = areas as AreaIndex;
const data = prices as PriceData;

/** Every premiseCode in the snapshot, plus its state|district pair. */
const shopCodes = new Set<number>();
for (const [state, byDistrict] of Object.entries(data.states)) {
  for (const [district, shops] of Object.entries(byDistrict)) {
    for (const shop of shops) shopCodes.add(shop.premiseCode);
  }
}
```

**Invariant assertion style** (`tests/areas.test.ts:30-42, 75-86`):
```typescript
describe('committed areas.json data-wide invariants', () => {
  it('references exactly the snapshot shops and covers each district fallback exactly', () => {
    expect(referencedCodes).toEqual(shopCodes);
    expect(shopCodes.size).toBe(325);
    ...
  });
  ...
  it('returns every district name as its own labeled district row within the cap', () => {
    for (const [key, district] of Object.entries(index.districts)) {
      const results = searchAreas(district.district);
      expect(results.length, `${key} search must stay inside the cap`).toBeLessThanOrEqual(8);
      ...
```
Cover: multi-district postcode resolves shops from all its `premiseCodes` (D-01); a referenced
missing code is skipped (D-03); all valid codes yield rows; empty result when none survive;
deduplication. Keep assertions message-bearing (`expect(x, 'context message')`) as above.

---

### `tests/storechooser.test.tsx` (test, request-response) — NEW

**Analog:** `tests/areapicker.test.tsx` — copy setup, empty-state, count, interaction and
no-localStorage assertions; use native checkbox queries for multi-select.

**Setup / helper pattern** (`tests/areapicker.test.tsx:1-23`):
```typescript
// tests/areapicker.test.tsx
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AreaPicker } from '../src/components/AreaPicker';
import { STORAGE_KEY } from '../src/lib/storage';
import type { SelectedArea } from '../src/lib/types';

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
});

const input = () => screen.getByLabelText('Search area by postcode or town');
```

**Empty / error / count assertions** (`tests/areapicker.test.tsx:26-53`):
```typescript
it('shows the documented empty state for zero matches with no raw error text', async () => {
  const user = userEvent.setup();
  render(<AreaPicker value={null} onSelect={vi.fn()} />);
  await user.type(input(), '@#');
  expect(screen.getByText('No areas found')).toBeInTheDocument();
  expect(screen.getByText(/Try a 5-digit postcode such as 01000/)).toBeInTheDocument();
  expect(screen.queryByRole('option')).not.toBeInTheDocument();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});
...
expect(screen.getByText('1 area found')).toBeInTheDocument();
expect(screen.getByRole('option', { name: /01000.*Perlis.*Kangar/i })).toBeInTheDocument();
```

**Interaction + no-persistence assertions** (`tests/areapicker.test.tsx:78-102`):
```typescript
const onSelect = vi.fn();
render(<AreaPicker value={postcodeChoice} onSelect={onSelect} />);
...
expect(onSelect).toHaveBeenCalledTimes(1);
expect(onSelect).toHaveBeenCalledWith(postcodeChoice);
...
it('selects a row on click without persisting to localStorage', async () => {
  const user = userEvent.setup();
  const setItem = vi.spyOn(Storage.prototype, 'setItem');
  ...
  expect(setItem).not.toHaveBeenCalled();
  expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
});
```
For StoreChooser: `screen.getByRole('checkbox', { name: /Select .* — .* / })`, `user.click`,
assert `onChange` payload and the live `role="status"` count ("0 selected" → "1 selected" →
"N selected"); assert "Select all shops" / "Clear selection" and default-none (D-07); assert no
`localStorage` writes (D-04).

---

### `tests/onboarding.test.tsx` (test) — MODIFY

**Analog:** itself; extend the area-integration tests at lines 29-65.

**Existing picker-integration pattern** (`tests/onboarding.test.tsx:29-48`):
```typescript
it('renders the area picker in place of the state and district dropdowns', () => {
  render(<Onboarding onComplete={vi.fn()} />);
  expect(screen.getByLabelText(/search area by postcode or town/i)).toBeInTheDocument();
  expect(screen.queryByLabelText(/^state$/i)).not.toBeInTheDocument();
  expect(screen.queryByLabelText(/^district$/i)).not.toBeInTheDocument();
});

it('submits the deterministic default area when no query is typed', () => {
  const fn = vi.fn();
  render(<Onboarding onComplete={fn} />);
  ...
  expect(fn).toHaveBeenCalledWith(expect.objectContaining({
    state: 'Johor', district: 'Batu Pahat', area: expect.objectContaining({...}),
  }));
});
```
Add: chooser renders after the picker with "0 selected"; selecting shops updates the count;
changing the searched area resets the count to "0 selected" (D-08); submit still calls
`onComplete(profile)` with no selection field (D-04). Keep `afterEach(cleanup)` (line 6).

---

### `tests/settings.test.tsx` (test) — MODIFY

**Analog:** itself; extend the picker + dialog tests at lines 31-125.

**Area-change confirmation pattern** (`tests/settings.test.tsx:65-87`):
```typescript
it('requires confirmation for an area-only change and saves its derived location', async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();
  render(<Settings profile={profile} catalog={catalog} onChange={onChange} />);

  // 47500 resolves to the same Selangor / Petaling location as the fixture,
  // so only the area key changes — the gate must still open the dialog.
  await user.type(screen.getByLabelText(/search area by postcode or town/i), '47500');
  await user.click(screen.getByRole('option', { name: /47500.*Selangor.*Petaling/i }));
  await user.click(screen.getByRole('button', { name: /save settings/i }));

  expect(screen.getByRole('dialog')).toBeInTheDocument();
  expect(onChange).not.toHaveBeenCalled();
  ...
```
Add: draft selection clears when the area changes (D-08); selection is not part of the saved
`Profile`/`AppState` (D-04); provenance block still renders (UI-SPEC line 133). Reuse the
`profile`/`catalog` fixtures at lines 17-24.

---

### `tests/app.test.tsx` (test) — MODIFY

**Analog:** itself; the existing "selection is draft-only until submit" assertion is the exact
template for proving ephemerality.

**No-write-before-submit pattern** (`tests/app.test.tsx:66-85`):
```typescript
it('saves a leading-zero postcode selection through the existing onboarding submit', async () => {
  const user = userEvent.setup();
  render(<App />);

  await user.type(screen.getByLabelText(/search area by postcode or town/i), '01000');
  const row = screen.getByRole('option', { name: /01000.*Perlis.*Kangar/i });
  await user.click(row);

  // Selection only changes the draft; the submit below is the sole save trigger.
  expect(localStorage.getItem(STORAGE_KEY)).toBeNull();

  await user.click(screen.getByRole('button', { name: /start my plan/i }));
  const state = savedState();
  expect(state.version).toBe(2);
  ...
```
Add: selecting shops produces no `localStorage` write; reload after selection does not restore a
shop set (ephemeral, D-04); the persisted `AppState` shape is unchanged (no `selectedCodes` key).
Reuse `savedState()` (lines 15-19), `weekRegion()` (21-23) and `afterEach` cleanup (10-13).

---

### `tests/areas.test.ts` (test, optional extension)

**Analog:** itself. If shop-resolution invariants are folded here instead of a new
`tests/shops.test.ts`, append to the existing `describe('committed areas.json data-wide invariants')`
block (`tests/areas.test.ts:30-87`), reusing the `shopCodes`/`referencedCodes` fixtures at lines
13-28. Keep this file's "full-snapshot scan" rationale header (lines 1-3).

## Shared Patterns

### Bundled JSON, typed at the boundary (offline-first)
**Source:** `src/lib/areas.ts:3-10`, `src/components/Onboarding.tsx:3,10`, `src/components/Settings.tsx:5,11`
**Apply to:** `src/lib/shops.ts`, both host components, all new tests
```typescript
import prices from '../data/generated/prices.json';
const data = prices as PriceData;
```
No `fetch`, no map/GPS, no new dependencies. Import type-only symbols with `import type`
(`src/App.tsx:14-15`).

### Controlled props-in / callback-out
**Source:** `src/components/AreaPicker.tsx:6-9, 37-49`
**Apply to:** `src/components/StoreChooser.tsx`, `src/App.tsx`, both hosts
```typescript
export interface AreaPickerProps {
  value: SelectedArea | null;
  onSelect: (area: SelectedArea) => void;
}
```
Export both a named component and a default (`AreaPicker.tsx:37,117`); name props interfaces
`<Component>Props` in the same file (AGENTS.md naming conventions).

### Defensive wrapper + documented copy instead of raw errors
**Source:** `src/components/AreaPicker.tsx:24-31, 75-81`
**Apply to:** `StoreChooser`, shop resolution call sites, `role="alert"` error copy
```typescript
function safeSearch(query: string): { results: AreaSearchResult[]; error: boolean } {
  try {
    return { results: searchAreas(query), error: false };
  } catch {
    return { results: [], error: true };
  }
}
```
UI normalization of thrown values: `cause instanceof Error ? cause.message : String(cause)`
(`src/App.tsx:37`, `src/components/Onboarding.tsx:92`, `src/components/Settings.tsx:86`).

### User-facing status / alert roles
**Source:** `src/components/AreaPicker.tsx:76,84`, `src/components/Onboarding.tsx:153`,
`src/components/Settings.tsx:155`, `src/App.tsx:91`
**Apply to:** "N selected" count (`role="status"`), empty-state heading, error copy (`role="alert"`)
```tsx
<p className="area-picker__count" role="status">
  {results.length === 1 ? '1 area found' : `${results.length} areas found`}
</p>
```

### Ephemeral selection — single storage boundary
**Source:** `src/App.tsx:30-39` (`persist` is the only `saveState` caller), `src/lib/storage.ts`
(do not touch schema or `STATE_VERSION`)
**Apply to:** `src/App.tsx`, `src/components/Onboarding.tsx`, `src/components/Settings.tsx`
Selection lives in React state; never add it to the `AppState` payload at `src/App.tsx:46-49, 80-83`.
Tests prove it with `vi.spyOn(Storage.prototype, 'setItem')` and
`expect(localStorage.getItem(STORAGE_KEY)).toBeNull()` (`tests/areapicker.test.tsx:91-102`,
`tests/app.test.tsx:66-85`).

### Derived lookup map over `prices.json`
**Source:** `src/lib/areas.ts:20-31`
**Apply to:** `src/lib/shops.ts` (premise-code → `PremisePrice`)
```typescript
const premiseLocations: Record<number, PremiseLocation> = Object.fromEntries(
  Object.entries(data.states).flatMap(([state, byDistrict]) =>
    Object.entries(byDistrict).flatMap(([district, premises]) =>
      premises.map(premise => [premise.premiseCode, { state, district }]),
    ),
  ),
) as Record<number, PremiseLocation>;
```

### Verbatim text only (no HTML injection)
**Source:** `src/lib/types.ts:127-134` (`PremisePrice`), UI-SPEC line 123, AGENTS.md "Comments"
**Apply to:** shop rows — render `premise` + `address` as text; omit state/district (D-02); no
`dangerouslySetInnerHTML`.

### Test conventions
**Source:** `tests/areapicker.test.tsx:1-13`, `tests/areas.test.ts:1-11`,
`tests/settings.test.tsx:1-24`
**Apply to:** all new tests — short header comment, `afterEach(cleanup)` + `localStorage.clear()`,
Vitest globals, `@testing-library/react` + `userEvent`, fixtures derived from committed JSON,
message-bearing `expect(actual, message)` assertions. Keep the 114-test suite green (AGENTS.md
quality constraint).

## No Analog Found

No new file lacks a close analog. One partial match is called out for the planner:

| File | Role | Data Flow | Reason |
|------|------|-----------|--------|
| `src/components/StoreChooser.tsx` | component | request-response | No existing native-checkbox **multi-select** component; `src/components/AreaPicker.tsx` is the exact structural analog but is single-select (`role=option`), so checkbox/label and bulk-action patterns come from the UI-SPEC, not from codebase code. |

## Metadata

**Analog search scope:** `src/lib/`, `src/components/`, `src/App.tsx`, `src/styles.css`,
`src/data/generated/`, `tests/`, `.planning/codebase/STRUCTURE.md`, `.planning/research/SUMMARY.md`.
**Files scanned:** 21 source/test/data files + 4 planning docs; 13 analogs named.
**Tracked-source gate:** all 13 named analog paths verified non-empty via
`git ls-files -- <path>` in `/home/hanan/projects/meal-planner` (git repo root).
**Pattern extraction date:** 2026-11-27.
