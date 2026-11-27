---
phase: 02-area-search-picker-ui
reviewed: 2026-11-27T07:18:09Z
depth: standard
files_reviewed: 19
files_reviewed_list:
  - src/App.tsx
  - src/components/AreaPicker.tsx
  - src/components/Onboarding.tsx
  - src/components/Settings.tsx
  - src/lib/areas.ts
  - src/lib/storage.ts
  - src/lib/types.ts
  - src/styles.css
  - tests/app.test.tsx
  - tests/areaSearch.test.ts
  - tests/areapicker.test.tsx
  - tests/areas.test.ts
  - tests/coverage.test.ts
  - tests/onboarding.test.tsx
  - tests/plan.test.ts
  - tests/profile.test.ts
  - tests/settings.test.tsx
  - tests/storage.test.ts
  - tests/weekplan.test.tsx
findings:
  critical: 0
  warning: 5
  info: 4
  total: 9
  necessity: 2
status: issues_found
---

# Phase 02: Code Review Report

**Reviewed:** 2026-11-27T07:18:09Z
**Depth:** standard
**Files Reviewed:** 19
**Status:** issues_found

## Summary

Reviewed all 19 scoped files against the locked decisions D-01..D-04, the UI design contract, and AREA-01 / AREA-03. The implementation is offline-only as required (no `fetch`, `eval`, dynamic `RegExp`, innerHTML, or secrets), and the full suite passes (160 tests). However, the search layer has a concrete defect that makes postcode-prefix queries return nothing, and postcode selection resolves location from only the first premise code, silently excluding shops that share a postcode across districts. There are also a dead error path, an unsound persisted-state guard, a WCAG label-in-name violation, and several maintainability leftovers from the removed dropdowns. No source files were modified.

## Warnings

### WR-01: Postcode prefix search is unreachable — short numeric queries return "No areas found"

**File:** `src/lib/areas.ts:43-50` and `src/lib/areas.ts:112-119`

**Issue:** `numericPostcode()` always pads its input to exactly 5 characters with `padStart(5, '0')`, and every key in `index.postcodes` is also exactly 5 characters (verified: `src/data/generated/areas.json` has 107 keys, all `/^\d{5}$/`, asserted in `tests/areas.test.ts:52`). Consequently `key.startsWith(code)` on line 117 can only be true when `key === code`, making the "postcode prefix" ranking tier from the UI-SPEC (`02-UI-SPEC.md:121`) dead code. Worse, partial postcodes that already contain a leading zero are broken: probing the real index shows `searchAreas('01')`, `searchAreas('010')`, `searchAreas('0100')` and `searchAreas('8700')` all return `[]`, while `'1000'` and `'01000'` work. A user typing the first digits of a postcode they know gets the empty state instead of a ranked prefix list. No test covers this because `tests/areaSearch.test.ts:24-40` only exercises the exact 4-digit → 5-digit case.

**Fix:** Keep the raw digit prefix for prefix matching and pad only for the exact lookup:

```ts
const digits = /^\d{1,5}$/.test(trimmed) ? trimmed : null;
if (digits !== null) {
  const padded = digits.padStart(5, '0');
  const exact = index.postcodes[padded];
  if (exact) addPostcode(padded, exact);
  // prefix tier uses the UN-padded digits so 01/010/8700 can rank candidates
  for (const [key, area] of Object.entries(index.postcodes)) {
    if (key.startsWith(digits) || key.startsWith(padded)) addPostcode(key, area);
  }
}
```

Add cases for `'01'`, `'010'`, `'8700'` to `tests/areaSearch.test.ts`.

### WR-02: Multi-district postcodes silently exclude shops from the chosen area

**File:** `src/lib/areas.ts:77-88` (with downstream effect in `src/App.tsx:43-45,54-55,70-72,88`)

**Issue:** `addPostcode` derives `state`/`district` from `area.premiseCodes[0]` only. Four bundled postcodes span two districts each: `87000` → `W.P. Labuan|Kawasan Bandar` + `Kawasan Luar Bandar`, `88200` → `Sabah|Putatan` + `Penampang`, `89200` → `Sabah|Tuaran` + `Kota Kinabalu`, `96000` → `Sarawak|Sibujaya` + `Sibu`. Selecting one of these rows sets a single `profile.state`/`profile.district` (Onboarding `src/components/Onboarding.tsx:80-85`, Settings `src/components/Settings.tsx:77-79`), and `districtCatalog(data, state, district)` then prices the basket from **one** district only. Half the shops in the user's chosen postcode vanish from the grocery list with no indication. AREA-03 requires every one of the 325 shops to remain reachable, and this selection path does not deliver them. Coverage-honest labels are deferred to AREA-04, but silently dropping shops is a correctness failure, not a labeling one.

**Fix:** Detect postcode records whose premises map to more than one location and emit a labeled district-level row per distinct district (each carrying that district's premise codes) instead of a single postcode row, so the selected catalog includes all of the postcode's shops. At minimum, keep the postcode row but make `choose()` in `src/components/AreaPicker.tsx:41-49` expand such a selection into multiple area results and document/test the limitation in `tests/areaSearch.test.ts`.

### WR-03: Impossible-state guard — dead error path around a total pure search function

**File:** `src/components/AreaPicker.tsx:13-14,24-31,75-76`

**Category:** necessity

**Issue:** `safeSearch()` wraps `searchAreas()` in `try/catch` and drives an `error` branch plus the `ERROR_COPY` message. The guarded state cannot occur: `searchAreas` (`src/lib/areas.ts:33-152`) only calls `trim`, `toLowerCase`, `normalize('NFKD')`, a fixed `replace`, literal `startsWith`/`includes`, and `Object.entries` on committed JSON — all total for any `string` input, with no user-derived `RegExp` or numeric coercion. The implementation's own comment at line 24 concedes "Literal search cannot throw". `tests/areaSearch.test.ts:100-105` proves unusual input returns `[]` without throwing, and `tests/areapicker.test.tsx:26-34` explicitly asserts no `role="alert"` is rendered for such input. The entire error UI state is unreachable.

**Fix:** Remove `safeSearch`, `ERROR_COPY`, and the `error` ternary; render `searchAreas(query)` directly (optionally memoized) and keep only the populated/empty branches. If the UI-SPEC's error copy must remain, make it meaningful by having `searchAreas` throw on genuinely unusable input — but the literal-search design deliberately rules that out, so deletion is the coherent choice.

### WR-04: `isCheatLog` type guard accepts structurally invalid persisted state

**File:** `src/lib/storage.ts:103-106`

**Issue:** The guard claims `value is Record<Weekday, number>` but only checks that *present* values are finite numbers. `Object.values({}).every(...)` is vacuously `true`, so `cheatLog: {}` passes; a log with seven valid weekdays plus an arbitrary extra key also passes. This contradicts the documented invariant that `isAppState` discards "structurally invalid payloads" (`src/lib/storage.ts:108-117`, AGENTS.md Error Handling). `tests/storage.test.ts:139` only rejects an array, so the gap is untested. The corrupt shape is then re-persisted by any non-regenerating settings save (`src/App.tsx:82`).

**Fix:** Validate the closed key set, not just the values:

```ts
function isCheatLog(value: unknown): value is Record<Weekday, number> {
  return isRecord(value) &&
    WEEKDAYS.every(day => {
      const kcal = value[day];
      return typeof kcal === 'number' && Number.isFinite(kcal);
    }) &&
    Object.keys(value).every(key => (WEEKDAYS as readonly string[]).includes(key));
}
```

### WR-05: `aria-label` overrides the visible label, violating WCAG "Label in Name"

**File:** `src/components/AreaPicker.tsx:63-71`

**Issue:** The input has both a visible `<label htmlFor="area-search">Grocery area</label>` and `aria-label="Search area by postcode or town"`. Per the accessible-name computation, `aria-label` wins, so the accessible name does not contain the visible label text. Voice-control users who say "click Grocery area" cannot target the field, and screen-reader users hear a name that differs from what is on screen (WCAG 2.5.3). The UI-SPEC requires an `aria-label`, so removing the visible label is not an option.

**Fix:** Make the accessible name include the visible text, e.g. `aria-label="Grocery area — search by postcode or town"`, and update the two test queries that use `/search area by postcode or town/i` (`tests/areapicker.test.tsx:15`, `tests/app.test.tsx:70` etc.).

## Info

### IN-01: Unused `STATES` and `districtsFor` left behind by the removed dropdowns

**File:** `src/components/Settings.tsx:12` and `src/components/Settings.tsx:30-32`

**Issue:** Both declarations are dead — neither is referenced anywhere in Settings (grep confirms only their definitions). They are remnants of the state/district selects replaced by the picker in D-01. `tsconfig.json` does not enable `noUnusedLocals`, so `tsc -b` does not catch them.

**Fix:** Delete both declarations. The `prices` / `PriceData` imports stay because the provenance panel uses `data.meta`.

### IN-02: Duplicated constants and helpers between Onboarding and Settings

**File:** `src/components/Onboarding.tsx:11-27` and `src/components/Settings.tsx:11-32`

**Issue:** `STATES`, `ACTIVITIES`, `WEEKDAYS`, `districtsFor` and the title-casing idiom are duplicated verbatim (Onboarding inlines `day.charAt(0).toUpperCase() + day.slice(1)` at line 142; Settings wraps the same expression in `titleCase` at line 26). AGENTS.md lists "Duplicated constants and helper logic" as an explicit anti-pattern. The two option lists can drift silently.

**Fix:** Extract the shared option arrays and `districtsFor`/`titleCase` into a small shared module (e.g. `src/lib/formOptions.ts`) or a shared form-field component, and import from both.

### IN-03: Impossible-state guard — `areaKey` handles a null that cannot reach it

**File:** `src/components/Settings.tsx:34-37`

**Category:** necessity

**Issue:** `areaKey(area: SelectedArea | null)` special-cases `null` ("an absent area reads as an empty string"), but `Profile.area` is non-nullable (`src/lib/types.ts:58`) and both call sites at line 69 pass `draft.area` and `profile.area`, which are `SelectedArea`. No instantiation ever supplies `null`.

**Fix:** Collapse to `function areaKey(area: SelectedArea): string { return area.key; }` or use `draft.area.key !== profile.area.key` directly and delete the helper.

### IN-04: Schema version duplicated as a literal instead of importing `STATE_VERSION`

**File:** `src/App.tsx:47` and `src/App.tsx:81`

**Issue:** Both `persist` call sites write `version: 2` while the single source of truth is `STATE_VERSION = 2` in `src/lib/storage.ts:4`. The two values agree today, but a future version bump that updates `STATE_VERSION` and the guards would leave new saves stamped with the old version, causing them to be misread or migrated on reload — a silent data-shape defect.

**Fix:** `import { loadState, saveState, STATE_VERSION } from './lib/storage';` (value import) and use `version: STATE_VERSION` at both sites.

---

_Reviewed: 2026-11-27T07:18:09Z_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: standard_
