# Phase 2: Area Search & Picker UI - Research

**Researched:** 2026-11-27
**Domain:** Offline-first React 19 PWA — client-side ranked search over a committed area index, accessible picker UI, versioned profile persistence
**Confidence:** HIGH for repo-grounded stack/contracts; MEDIUM for the ranking/UX defaults (approved UI-SPEC prescribes them but they were planner discretion in CONTEXT.md); LOW for the W3C combobox reference fetched via webfetch (seam-classified LOW)

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

Verbatim from `.planning/phases/02-area-search-picker-ui/02-CONTEXT.md` `<decisions>`:

#### Picker placement

- **D-01:** The area picker lives in Onboarding and Settings, replacing the existing state and district dropdowns. — **Reversibility:** one-way — the persisted `Profile` location fields change shape, so restoring the dropdowns later requires a `STATE_VERSION` migration.
- **D-02:** District fallback is a labeled result inside the same picker; there is no separate fallback dropdown. — **Reversibility:** reversible — presentation concern only.
- **D-03:** Selecting an area sets the profile's location; regeneration uses the existing save flow (Onboarding submit, Settings confirmation), not an immediate rebuild on selection. — **Reversibility:** reversible — the save flow already exists in `src/App.tsx`.
- **D-04:** The chosen area persists as part of the saved profile across sessions. Store-selection persistence remains v2 (STORE-03) and is not in this phase. — **Reversibility:** costly — depends on the D-01 profile shape change and its migration.

### the agent's Discretion

Verbatim from CONTEXT.md:

> Result ranking, exact row labels, result limits, empty/no-result wording and unusual-input handling were offered but not selected for discussion. The planner has discretion within the locked constraints below.

### Deferred Ideas (OUT OF SCOPE)

Verbatim from CONTEXT.md `<deferred>`:

> None. Result ranking, display labels, empty states and unusual-input handling are left to the planner's discretion under the locked constraints; store-selection persistence is explicitly v2 (STORE-03).

**Additional locked constraints from the invocation prompt (treat as decisions):** no map/GPS, no runtime network, no new runtime dependencies; literal string matching only, never `RegExp` from user input; normalize for matching but preserve raw labels. The approved `02-UI-SPEC.md` supplies prescriptive defaults for all discretion items (result count cap, labels, copy, focus states) — treat it as the design contract, not as re-opened questions.

</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| AREA-01 | "User can search for a grocery area by postcode or town name using a build-time index, offline, without a backend or geocoder" | Pure search module design (Pattern 1), postcode→context resolution (Pattern 2), offline/static import evidence (Standard Stack, Environment Availability), unit + component tests (Validation Architecture). |
| AREA-03 | "User can still reach shops with no reliable postcode/town through a labeled district-level fallback result" | District record contract (Pattern 1), labeled-fallback row and copy (UI-SPEC Copywriting Contract), reachability under the 8-row cap (Pitfall 4, Validation Architecture). |

</phase_requirements>

## Project Constraints (from AGENTS.md)

Actionable directives extracted verbatim from `/home/hanan/projects/meal-planner/AGENTS.md` (treat with the authority of locked decisions):

- **Offline-first:** "no runtime network calls; all area/store data must be bundled or derived at build time" (line 13).
- **Data shape:** "only `state`, `district`, `premise` and free-text `address` are available from PriceCatcher" (line 14).
- **Size:** "the committed snapshot was kept under ~2 MB; expanding shop coverage must be balanced against install size" (line 15).
- **Halal:** "all recipes and priced items remain halal-filtered" (line 16).
- **Attribution:** "CC BY 4.0 data.gov.my attribution must stay in UI and README" (line 17).
- **Quality:** "114 automated tests currently pass; changes must keep the suite green" (line 18) — **stale count**: this session measured **132/132 passing** after Phase 1 (see Environment Availability); the live baseline governs.
- **Runtime deps:** only `react`/`react-dom`; "No backend framework, ORM, HTTP client, state-management library or CSS framework is present" (lines 55-63).
- **Code style:** two-space indent, single quotes for TS, semicolons, trailing commas, strict equality, double quotes for JSX attributes, explicit return types, `import type` for type-only imports (lines 109-121).
- **Naming:** components PascalCase `.tsx` in `src/components/`, lib modules camelCase `.ts` in `src/lib/`, tests `<basename>.test.ts/.tsx` in `tests/`, props interfaces `<Component>Props` in the same file, guards prefixed `is` (lines 87-106).
- **Error handling:** validation errors are actionable `Error`s; UI renders status/error text with `role="alert"`/`role="status"`; corrupt persisted state resets silently via guards (lines 123-136).
- **Architecture:** pure domain functions in `src/lib/`, single storage boundary in `src/lib/storage.ts`, one `AppState` in `src/App.tsx`, no module-level mutable singletons, no circular imports (lines 274-283).
- **Workflow:** "Before using Edit, Write, or other file-changing tools, start work through a GSD command" (lines 315-325) — the planner/executor owns this; research only writes the RESEARCH.md artifact.

## Summary

Phase 2 is a **client-side UI and pure-logic phase** on top of a finished, committed artifact — no build-time pipeline changes, no new runtime dependency, and no backend. Phase 1 already committed `src/data/generated/areas.json` (55,864 bytes) and the shared `AreaIndex` TypeScript contract `[VERIFIED: src/data/generated/areas.json:1; node analysis 2026-11-27; src/lib/types.ts:125-166]`. The index has `meta` (fixed `schemaVersion: 1`, counts 325 premises / 107 postcodes / 250 towns / 165 districts), `postcodes` keyed by 5-character strings, `towns` keyed by `normalizedTown|state|district`, and `districts` keyed by `state|district`. Every one of the 325 `premiseCodes` referenced by the index resolves into `prices.json`, and every district record's `state`/`district` matches its premises exactly (node cross-check this session) `[VERIFIED: node analysis of committed src/data/generated/areas.json + src/data/generated/prices.json 2026-11-27]`.

The central implementation fact: **postcode records carry only `premiseCodes`** — no state or district. Verbatim: `"01000":{"premiseCodes":[1766,17563]}` and `"11700":{"premiseCodes":[2034]}` `[VERIFIED: src/data/generated/areas.json:1 — node analysis resolved 1766/17563 to Perlis/Kangar and 2034 to Pulau Pinang/Barat Daya]`. A postcode search row therefore needs a `premiseCode → {state, district}` lookup against the already-imported `prices.json`; town and district records already carry their own context. All 16 state spellings in `areas.json` match `prices.json` verbatim, so the existing `districtCatalog` (`resolveKey` exact/case-insensitive matching) needs no change `[VERIFIED: src/lib/catalog.ts:17-23; node analysis 2026-11-27]`.

**Primary recommendation:** Build a pure `src/lib/areas.ts` (normalize → literal `startsWith`/`includes` ranking → cap) over static imports of `areas.json` and `prices.json`; render one reusable `src/components/AreaPicker.tsx` inside both Onboarding and Settings; persist a selected-area record **plus derived `state`/`district`** in `Profile`, bump `STATE_VERSION` to 2 with a v1→v2 migration in `src/lib/storage.ts`, and let the existing Onboarding submit / Settings confirm flow do the regeneration (D-03). Add pure-logic tests, component tests, and a data-wide "every district searchable" invariant; update the four existing test files whose dropdown interactions or fixture shapes change.

## Architectural Responsibility Map

This app has no SSR/backend tier; the tiers below are Browser/Client, static data, and the localStorage boundary `[VERIFIED: AGENTS.md:190-224]`.

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Query normalization + literal ranked search | Browser / Client (`src/lib/areas.ts`, pure) | CDN / Static (committed `areas.json` import) | Few hundred strings; synchronous, deterministic, no async/loading state (UI-SPEC "loading" dismissed) |
| Postcode → state/district resolution | Browser / Client (`src/lib/areas.ts`) | CDN / Static (`prices.json` import) | Postcode area records hold only `premiseCodes`; the context must come from the already-bundled snapshot |
| Area picker UI (input, results, keyboard, selection) | Browser / Client (`src/components/AreaPicker.tsx`) | Browser / Client (`Onboarding.tsx`, `Settings.tsx` hosts) | Presentation only; emits a selected area upward, never regenerates on its own (D-03) |
| Profile shape + persistence + migration | Database / Storage (`src/lib/storage.ts`) | Browser / Client (`App.tsx`) | Single storage boundary; versioned guard must accept v2 and migrate v1 |
| Regeneration / plan + basket recompute | Browser / Client (`App.tsx` existing `start` / `handleSettingsChange`) | Database / Storage (`districtCatalog`) | Existing save flow already calls `calculateBudget` → `districtCatalog` → `generateWeekPlan` → `buildBasket`; no new pipeline |
| Offline delivery of new modules + JSON | CDN / Static (Vite bundle + `vite-plugin-pwa`) | — | `registerType: 'autoUpdate'` precaches imported assets; no SW config change needed `[VERIFIED: vite.config.ts:5-24]` |
| Shop list / store selection / basket pricing | Database / Storage (`prices.json`, `src/lib/catalog.ts`) | Browser / Client (later phases 3–4) | Out of scope here; keep `state`/`district` derived so downstream code is untouched |

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| React | 19.3.1 | Picker component, controlled input, result rows, callbacks | Only runtime UI dependency; existing components use function components + hooks `[VERIFIED: package.json:17-20; AGENTS.md:44]` |
| TypeScript | 7.0.2 (`strict`, `noEmit`, `target: ES2022`) | Extend `Profile`, add search/result types, type guards | `npm run build` runs `tsc -b` as the sole static gate `[VERIFIED: AGENTS.md:28,53,117]` |
| Vitest | 5.1.2 | Pure search unit tests + jsdom component tests | Config in `vite.config.ts` (`environment: 'jsdom'`, `setupFiles: ['tests/setup.ts']`) `[VERIFIED: vite.config.ts:25-28]` |
| @testing-library/react + user-event + jest-dom | 16.3.3 / 14.6.13 / 8.0.0 | Render picker, type queries, assert roles/labels | Already used in `tests/onboarding.test.tsx`, `tests/settings.test.tsx` `[VERIFIED: package.json:22-24; tests/onboarding.test.tsx:2-3]` |
| Committed `areas.json` + `prices.json` | generated Phase 1 / existing | Static imports; the entire offline search corpus | No runtime fetch; SW precaches both `[VERIFIED: src/data/generated/areas.json:1; AGENTS.md:32,72]` |
| Plain CSS in `src/styles.css` | — | Picker panel, result rows, badges, focus ring | No CSS framework; UI-SPEC reuses `.field`, `.card`, `role="alert"`, existing tokens `[VERIFIED: 02-UI-SPEC.md:17-30; AGENTS.md:31]` |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `String.prototype.normalize('NFKD')` + combining-mark strip | ES2022 built-in | Normalize town/queries for matching, preserve raw display label | Reuse Phase 1 D-08 contract; `[ASSUMED]` — built-in behavior, not doc-verified this session |
| `districtCatalog` | local, `src/lib/catalog.ts:64` | Convert derived `state`/`district` into the existing price catalog | Call from `App.tsx` save flow only; never reimplement the fallback ladder `[VERIFIED: src/lib/catalog.ts:57-83]` |
| `Dialog` | local, `src/components/Dialog.tsx` | Settings regeneration confirm (reused unchanged) | Already handles Escape/Tab/focus restoration `[VERIFIED: src/components/Dialog.tsx:17-20]` |
| `vite-plugin-pwa` | 2.0.0 | Offline precache of the new module/JSON imports | No config change `[VERIFIED: vite.config.ts:5-24]` |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Literal `startsWith`/`includes` over ~250 towns + 107 postcodes + 165 districts | Fuse.js / MiniSearch / any fuzzy library | Typo tolerance is v2/AREA-05; a library adds a runtime dependency, forbidden by locked constraints `[CITED: .planning/research/STACK.md:20,28-30]` |
| Static JSON import | `fetch('/areas.json')` / geocoder / postcode API | Breaks offline-first and the no-network rule; source data has no coordinates `[VERIFIED: AGENTS.md:13-14; .planning/REQUIREMENTS.md:54]` |
| Derived `state`/`district` retained in `Profile` | Replace them entirely with an opaque area key | Would require rewriting `App.tsx`, `districtCatalog`, `plan`/`basket` and ~6 test fixtures for no gain; locked D-01 only says the location fields change shape, not that downstream contracts must break `[VERIFIED: src/App.tsx:41-50; src/lib/catalog.ts:64-68]` |
| Hand-authored ARIA on native `<input>` + list rows | Headless UI / Radix / shadcn | No new runtime dependency, no shadcn init (`02-UI-SPEC.md` `shadcn_initialized: false`); UI-SPEC prescribes hand-authored components `[VERIFIED: 02-UI-SPEC.md:6,23]` |
| Reuse the existing Settings `Dialog` for confirm | New modal component | Dialog is already accessible and tested `[VERIFIED: tests/settings.test.tsx:44-82]` |

**Installation:** None. No package is added, removed, or upgraded. `[VERIFIED: package.json:17-33 — only react/react-dom runtime; all test tooling present]`

**Version verification:** not applicable — nothing is installed. Toolchain confirmed this session: `node --version` → `v24.22.3`, `npm --version` → `11.19.1`, `npm test` → **132/132 tests in 16 files passed** `[VERIFIED: shell probes 2026-11-27]`.

## Package Legitimacy Audit

**Not applicable — this phase installs no external packages.** The locked constraints forbid new runtime dependencies; every tool is already present. No `package-legitimacy check`, `npm view`, or `postinstall` scan is needed because `package.json` is unchanged `[VERIFIED: AGENTS.md:11-19,55-63; package.json:17-33]`.

| Package | Registry | Age | Downloads | Source Repo | Verdict | Disposition |
|---------|----------|-----|-----------|-------------|---------|-------------|
| *(none)* | — | — | — | — | — | No new packages |

**Packages removed due to SLOP verdict:** none
**Packages flagged as suspicious [SUS]:** none
**Packages discovered via WebSearch/training data needing `[ASSUMED]` + checkpoint:** none — no external packages recommended.

## Architecture Patterns

### System Architecture Diagram

```text
  committed static data                    browser / client (no network)
  ─────────────────────                    ────────────────────────────
  areas.json ──import──┐
   · postcodes         │      ┌── user types query ──► AreaPicker input
   · towns             ├─────►│       │
   · districts         │      │       ▼  normalize (case-fold, trim, NFKD, collapse ws)
  prices.json ─import──┤      │       │  numeric 1–5 digits → padStart(5,'0')
   · premiseCode →     │      │       ▼
     {state,district} ─┘      │  src/lib/areas.ts (pure, synchronous)
                              │   ├─ exact postcode → prefix → town startsWith
                              │   ├─ → town includes → district name
                              │   └─ cap 8, dedupe, attach state·district + source badge
                              │       │
                              │       ▼  ranked rows (Postcode / Town / District area)
                              │  ┌─ "No areas found" empty state
                              │  └─ error copy only for unusable input (never raw exception)
                              │       │
                              │       ▼  click / Enter on a row  [selection ≠ regenerate, D-03]
                              │  selected area → Profile { area, state, district }
                              │       │
                              │       ▼  Onboarding submit | Settings confirm save flow
                              │  App.start / handleSettingsChange (existing)
                              │       │
                              │       ▼  calculateBudget → districtCatalog → plan → basket
                              └───────►  persist via src/lib/storage.ts (v2 + migration)
                                          │
                                          ▼  localStorage 'meal-planner' → reload restores area

  vite-plugin-pwa (registerType autoUpdate) precaches the bundle + imported JSON — no fetch()
```

Entry points: `index.html` → `src/main.tsx` → `src/App.tsx` → `Onboarding` (fresh) or `Settings` (saved) → `AreaPicker`. No SSR, no API tier, no geocoder.

### Recommended Project Structure

```text
src/
├── components/
│   ├── AreaPicker.tsx      # NEW: reusable labelled input + results list + row selection
│   ├── Onboarding.tsx      # MODIFY: replace state/district <select>s with <AreaPicker/>
│   └── Settings.tsx        # MODIFY: replace state/district <select>s with <AreaPicker/>
├── lib/
│   ├── areas.ts            # NEW: pure normalize/search/rank/resolve; no React, no DOM, no fetch
│   ├── types.ts            # MODIFY: SelectedArea + search result type; extend Profile
│   └── storage.ts          # MODIFY: STATE_VERSION 2, v1→v2 migration, isProfile guard
├── styles.css              # MODIFY: .area-picker panel, row, badge, list states
└── App.tsx                 # MINIMAL: pass saved area/default into hosts; save flow unchanged
tests/
├── areaSearch.test.ts      # NEW: pure ranking + normalization + unusual input + reachability
├── areapicker.test.tsx     # NEW: component states, labels, keyboard, callback
├── areas.test.ts           # EXISTING: keep data-wide invariants; add search-reachability case
├── storage.test.ts         # UPDATE: v2 shape, migration, new-field guard
├── onboarding.test.tsx     # UPDATE: no state/district dropdowns; picker selection
├── settings.test.tsx       # UPDATE: picker selection + confirm-dialog trigger
└── app.test.tsx            # UPDATE: default onboarding area still submits & persists
```

`src/data/generated/areas.json` and `prices.json` are **not** edited — they are generated/committed inputs `[VERIFIED: AGENTS.md:91,186]`.

### Pattern 1: Pure search module over the committed index

**What:** `src/lib/areas.ts` imports `areas.json` and `prices.json` once, exposes `searchAreas(query: string): AreaSearchResult[]` and `resolveArea(selection): {state, district}`. No React, no `fetch`, no address parsing. **When to use:** every query keystroke in the picker; the component holds only query text and selected result in local state.

Verbatim contract the module consumes — `[VERIFIED: src/lib/types.ts:137-166]`:

> ```
> export interface PostcodeArea {
>   premiseCodes: number[];
> }
> export interface TownArea {
>   /** Canonical key part: normalizedTown|state|district (D-07). */
>   normalized: string;
>   /** Address-derived token preserved for display (D-08). */
>   raw: string;
>   state: string;
>   district: string;
>   premiseCodes: number[];
> }
> export interface DistrictArea {
>   state: string;
>   district: string;
>   premiseCodes: number[];
> }
> /** Contract for the committed areas.json artifact consumed in Phase 2. */
> export interface AreaIndex {
>   meta: AreaIndexMeta;
>   /** Key = 5-character postcode string, including leading zeros (D-04). */
>   postcodes: Record<string, PostcodeArea>;
>   /** Key = normalizedTown|state|district (D-07). */
>   towns: Record<string, TownArea>;
>   /** Key = state|district; covers every shop even without a postcode. */
>   districts: Record<string, DistrictArea>;
> }
> ```

Recommended ranking (UI-SPEC "Picker interaction rules", approved default — treat as prescriptive) `[VERIFIED: 02-UI-SPEC.md:119-123]`:

| Rank | Source | Match | Row label | Context | Badge |
|------|--------|-------|-----------|---------|-------|
| 0 | postcode | key === padded query (exact 5 chars) | postcode string | resolved state · district | Postcode |
| 1 | postcode | key.startsWith(padded) | postcode string | resolved state · district | Postcode |
| 2 | town | `normalized.startsWith(q)` | `raw` (verbatim) | `state` · `district` | Town |
| 3 | town | `normalized.includes(q)` | `raw` (verbatim) | `state` · `district` | Town |
| 4 | district | district name startsWith/includes `q` | district name | `state` · `district` | District area |

Cap at 8 rows; dedupe by area key; keep district rows in the same list (D-02). `[ASSUMED]` — the ordering is an approved default, not a repo-derived constant; the planner may refine tie-breaks but must keep every district reachable.

**Normalization:** case-fold, trim, collapse whitespace, NFKD + strip combining marks; pure digit strings of length 1–5 get `padStart(5, '0')` before postcode lookup so `1000` and `01000` reach `01000` (Phase 1 D-04) `[VERIFIED: .planning/phases/01-build-time-area-index-pipeline/01-CONTEXT.md:19]`. Never call `Number()`/`parseInt()` on a postcode. `[ASSUMED]` — NFKD mechanics are built-in knowledge, not Context7-verified this session.

### Pattern 2: Resolve postcode rows to state/district from `prices.json`

**What:** `PostcodeArea` has no location fields, so build a lookup from the imported snapshot: for each `state → district → PremisePrice[]`, map `premiseCode → {state, district}`. Verbatim shape — `[VERIFIED: src/lib/types.ts:106-123]`:

> ```
> export interface PremisePrice {
>   premiseCode: number;
>   premise: string;
>   address: string;
>   premiseType: string;
>   asOf: string;
>   items: PriceRecord[];
> }
> export interface PriceData {
>   meta: {
>     generatedAt: string;
>     sourceDates: string[];
>     sourceUrls: string[];
>     license: string;
>   };
>   states: Record<string, Record<string, PremisePrice[]>>;
> }
> ```

Cross-check performed this session: all premise codes in `index.postcodes`, `index.towns`, and `index.districts` exist in `prices.json`; every district record's `state`/`district` equals its premises' location; `01000`'s codes `[1766, 17563]` both resolve to `Perlis / Kangar` `[VERIFIED: node analysis of committed JSON 2026-11-27]`. Example resolution:

```ts
// Source: derived from src/lib/types.ts:106-123 + verified node analysis 2026-11-27.
// Shape of values below is [ASSUMED — proposed helper, not existing repo code].
interface PremiseLocation { state: string; district: string }
const locations: Record<number, PremiseLocation> = Object.fromEntries(
  Object.entries(data.states).flatMap(([state, districts]) =>
    Object.entries(districts).flatMap(([district, premises]) =>
      premises.map(premise => [premise.premiseCode, { state, district }]),
    ),
  ),
);
// Postcode row context = locations[postcodeRecord.premiseCodes[0]] ?? { state: '', district: '' }.
```

Use a frozen/`const` lookup or a pure scan; avoid a mutable module-level singleton per `AGENTS.md:279` `[VERIFIED: AGENTS.md:274-283]`. Fields `{ state, district }` above are verbatim from `src/lib/types.ts:36-37`; the helper name and fallback literal are `[ASSUMED — proposed]`.

### Pattern 3: Profile shape + versioned storage migration

**What:** the picker writes a selected-area record and derived `state`/`district` into `Profile`; `storage.ts` bumps the version and migrates old payloads instead of discarding them (D-01/D-04). Verbatim current shapes — `[VERIFIED: src/lib/types.ts:29-38; src/lib/storage.ts:3-14]`:

> ```
> export interface Profile {
>   sex: Sex;
>   age: number;
>   weightKg: number;
>   heightCm: number;
>   activity: ActivityLevel;
>   cheatDay: Weekday;
>   state: string;
>   district: string;
> }
> ```
> ```
> export const STORAGE_KEY = 'meal-planner';
> export const STATE_VERSION = 1;
> /** Everything needed to restore the app offline, pinned to a schema version. */
> export interface AppState {
>   version: 1;
>   profile: Profile;
>   budget: Budget;
>   plan: WeekPlan;
>   basket: Basket;
>   cheatLog: Record<Weekday, number>;
> }
> ```

Current guard requires non-empty `state`/`district` — `[VERIFIED: src/lib/storage.ts:46-57]`:

> ```
>   typeof value.state === 'string' && value.state.trim().length > 0 &&
>   typeof value.district === 'string' && value.district.trim().length > 0 &&
> ```

Recommended migration shape (`[ASSUMED — proposed; planner decides optionality]`):

- Add to `Profile`: `area: { kind: 'postcode' | 'town' | 'district'; key: string; label: string } | null` while keeping `state`/`district` derived and required. Keys are the verbatim index keys from `src/lib/types.ts:160-165` (5-char postcode, `normalizedTown|state|district`, `state|district`).
- `AppState.version: 2`; `STATE_VERSION = 2`. `loadState` must accept a v1 payload, synthesize `area` from its existing `state`/`district` as a `district` selection (`key = `${state}|${district}``), set `version: 2`, then re-run `isAppState`. Continue to reject unknown/newer versions and structurally invalid payloads.
- Keep `isProfile` validation strict for the new field; do **not** regenerate plan/basket at load (the migrated profile keeps the same location, so the persisted plan stays valid).
- Lower-churn alternative: make `area` optional in the TS interface so domain fixtures in `tests/plan.test.ts`, `tests/coverage.test.ts`, `tests/nutrition.test.ts`, etc. compile unchanged, while the v2 guard requires it on persisted payloads. `[ASSUMED — planner decision; both satisfy D-04]`

### Pattern 4: Reusable picker + "selection is not regeneration"

**What:** one `AreaPicker` rendered by both hosts; it owns query text, result list, highlight/selection, and calls an `onSelect(area)` callback. Hosts update their local form state; only the existing submit/confirm writes to `App` and rebuilds. **When to use:** always — two duplicated pickers would drift.

`src/App.tsx:41-50` already owns the regeneration path; verbatim — `[VERIFIED: src/App.tsx:41-50]`:

> ```
>   const start = (profile: Profile): void => {
>     const budget = calculateBudget(profile);
>     const catalog = districtCatalog(data, profile.state, profile.district);
>     const plan = generateWeekPlan(profile, budget, catalog, RECIPES);
>     const basket = buildBasket(plan, catalog);
>     persist({
>       version: 1, profile, budget, plan, basket,
>       cheatLog: { ...EMPTY_CHEAT_LOG },
>     });
>   };
> ```

`handleSettingsChange` currently detects location changes only via `state`/`district` — verbatim `[VERIFIED: src/App.tsx:73-78]`:

> ```
>     // The dialog promises a log reset only for cheat-day/location changes.
>     const regenerates =
>       profile.cheatDay !== state.profile.cheatDay ||
>       profile.state !== state.profile.state ||
>       profile.district !== state.profile.district;
> ```

**Integration trap:** selecting a different postcode/town inside the *same* `state|district` leaves all three comparisons false, so no confirm dialog and no recompute. Add the area key to this check (and to `Settings.changesLocationOrCheatDay` at `src/components/Settings.tsx:58-61`) so any chosen-area change follows the documented save path (D-03). `[VERIFIED: src/App.tsx:73-78; src/components/Settings.tsx:58-61]`

### Anti-Patterns to Avoid

- **`new RegExp(query)` or regex built from user input** — ReDoS/crash risk and explicitly locked out; use literal `startsWith`/`includes` on normalized strings `[VERIFIED: 02-CONTEXT.md:65; 02-UI-SPEC.md:119]`.
- **Runtime address re-parsing or postcode API fetch** — Phase 1 already derived the answer; re-parsing contradicts DATA-01 and offline-first `[CITED: .planning/phases/01-build-time-area-index-pipeline/01-RESEARCH.md:243]`.
- **`Number(postcode)` / `parseInt`** — `01000` becomes `1000`, breaking the leading-zero success criterion `[VERIFIED: .planning/phases/01-build-time-area-index-pipeline/01-CONTEXT.md:19]`.
- **Regenerating on row click** — violates D-03; selection only updates form state `[VERIFIED: 02-CONTEXT.md:19]`.
- **A separate fallback dropdown** — D-02 requires the district fallback inside the same result list `[VERIFIED: 02-CONTEXT.md:17]`.
- **Silently dropping v1 profiles** — `loadState` currently returns `null` for wrong versions; v1→v2 migration must be added or D-04 persistence regresses `[VERIFIED: src/lib/storage.ts:92-101,120-131]`.
- **Duplicating address strings into new state** — use area keys + `premiseCodes`; raw label is display-only `[VERIFIED: src/lib/types.ts:141-155]`.
- **Mutable module-level cache** — architecture forbids module-level mutable singletons `[VERIFIED: AGENTS.md:279]`.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Fuzzy/typo-tolerant search | Fuse.js / MiniSearch / Levenshtein | Literal `startsWith`/`includes` on normalized strings | AREA-05 is v2; no new dependency, no ReDoS surface `[VERIFIED: .planning/REQUIREMENTS.md:34; 02-UI-SPEC.md:119]` |
| Postcode/town/district data source | Runtime parse or geocoder | Committed `areas.json` + `prices.json` static imports | Offline-first, no coordinates available `[VERIFIED: AGENTS.md:13-14]` |
| District fallback ladder / price provenance | New catalog logic | `districtCatalog(data, state, district)` | Already tested across all 165 districts `[VERIFIED: src/lib/catalog.ts:64-68; tests/coverage.test.ts:20-38]` |
| Confirm dialog + focus trap | New modal | `Dialog` component | Already implements Escape/Tab/focus restore `[VERIFIED: src/components/Dialog.tsx:17-20]` |
| Persistence validation / migration | Hand-written JSON parsing in components | `loadState`/`saveState` + `isAppState` guards in `src/lib/storage.ts` | Single storage boundary; fail-soft on corrupt payloads `[VERIFIED: src/lib/storage.ts:92-131]` |
| Icons / design system | Icon package or shadcn | Text labels / Unicode glyphs, plain CSS, existing tokens | `02-UI-SPEC.md` locks no icon library and no shadcn init `[VERIFIED: 02-UI-SPEC.md:23-27]` |
| Error/status messaging | Raw exception text | `role="alert"` with the UI-SPEC error copy | Established pattern; avoids leaking internals `[VERIFIED: 02-UI-SPEC.md:86; AGENTS.md:130-136]` |

**Key insight:** the hard part is not matching — it is keeping all 325 shops/165 districts reachable under a capped result list, resolving postcode context from `premiseCodes`, and migrating persisted profiles without losing the user's saved plan.

## Runtime State Inventory

Included because this phase performs a persisted-schema migration (D-01/D-04), which is a data migration even though the repo changes are code-only.

| Category | Items Found | Action Required |
|----------|-------------|------------------|
| Stored data | `localStorage['meal-planner']` v1 payloads with `profile.state` + `profile.district` and no `area` field — one record per browser `[VERIFIED: src/lib/storage.ts:3-14,46-57,120-131]` | Code migration: v1→v2 in `loadState`, synthesizing `area` from `state`/`district`; no external data migration |
| Live service config | None — no backend, no remote config, no accounts `[VERIFIED: AGENTS.md:11-19,67]` | None |
| OS-registered state | None — static PWA bundle; service worker config lives in `vite.config.ts` and is unchanged `[VERIFIED: vite.config.ts:5-24]` | None |
| Secrets / env vars | None — "No `.env`, `.env.*` or other environment-config files exist" `[VERIFIED: AGENTS.md:65-67]` | None |
| Build artifacts | None — `areas.json` and `prices.json` are unchanged; new TS modules are picked up by the next `npm run build`, and the SW precache is regenerated from the bundle `[VERIFIED: AGENTS.md:72,78; vite.config.ts:5-24]` | Rebuild to refresh `dist/`; no committed artifact migration |

**Nothing found in category:** Live service config, OS-registered state, secrets/env vars, and build artifacts — each verified by reading `AGENTS.md`, `vite.config.ts`, and `src/lib/storage.ts` this session as cited above.

## Common Pitfalls

### Pitfall 1: RegExp from user input

**What goes wrong:** a query containing `(`, `\\`, `[` etc. throws or causes catastrophic backtracking; unusual input crashes search. **Why it happens:** building `new RegExp(query)` instead of literal matching. **How to avoid:** `startsWith`/`includes` on normalized strings only; fixed code-authored regexes for digit detection are fine. **Warning signs:** any `RegExp(` in `src/lib/areas.ts` or `AreaPicker.tsx`; success criterion 5 fails.

### Pitfall 2: Leading-zero / numeric coercion

**What goes wrong:** `01000` becomes `1000` and the leading-zero area disappears. **Why it happens:** `Number()`/`parseInt()` on query or postcode key. **How to avoid:** keep 5-char strings; pad numeric 1–5 digit queries with `padStart(5, '0')` (Phase 1 D-04) `[VERIFIED: 02-CONTEXT.md:79; .planning/phases/01-build-time-area-index-pipeline/01-CONTEXT.md:19]`. **Warning signs:** a rendered postcode shorter than 5 characters.

### Pitfall 3: Blank state/district context on postcode rows

**What goes wrong:** a postcode result shows no "State · District" line, failing the disambiguation criterion. **Why it happens:** `PostcodeArea` contains only `premiseCodes` `[VERIFIED: src/lib/types.ts:137-139]`. **How to avoid:** resolve through the `prices.json` premise map (Pattern 2); test `01000` resolves to Perlis/Kangar. **Warning signs:** empty context string on any Postcode badge row.

### Pitfall 4: 8-row cap hides districts

**What goes wrong:** broad queries matching >8 towns/districts push every labeled district-fallback row out, so AREA-03 is nominally implemented but some shops are hard to reach. **Why it happens:** cap applied without a reachability policy. **How to avoid:** guarantee at least one district-kind row when any district matches, and add a data-wide test that each of the 165 district names returns its own district result within the cap. **Warning signs:** a district-name query whose top 8 contains no District area row. `[ASSUMED]` — the guarantee is a recommendation derived from success criterion 3, not an existing rule.

### Pitfall 5: Duplicate rows / drifted display labels

**What goes wrong:** multiple towns in the same `state|district` produce near-identical rows; normalized key shown instead of the address-derived token. **Why it happens:** forgetting D-08's raw/normalized duality. **How to avoid:** dedupe by area key, display `TownArea.raw` verbatim, keep `normalized` for matching only `[VERIFIED: src/lib/types.ts:141-149]`. **Warning signs:** all-lowercase town labels in the UI.

### Pitfall 6: Premature regeneration on selection

**What goes wrong:** clicking a row rebuilds plan/basket and resets the cheat log before the user submits. **Why it happens:** calling `onChange`/`persist` directly from the picker. **How to avoid:** picker emits selection upward only; hosts update draft state; existing submit/confirm triggers regeneration (D-03) `[VERIFIED: 02-CONTEXT.md:19; src/App.tsx:41-50,67-83]`. **Warning signs:** a `Dialog` appearing on row click.

### Pitfall 7: Settings dialog misses an area-only change

**What goes wrong:** switching from one postcode to another in the same `state|district` saves silently and leaves the catalog unchanged; the saved area and the priced area disagree. **Why it happens:** `changesLocationOrCheatDay` and `App.handleSettingsChange` compare only `state`/`district`/`cheatDay` `[VERIFIED: src/components/Settings.tsx:58-61; src/App.tsx:73-78]`. **How to avoid:** include the area key in both comparisons. **Warning signs:** no confirm dialog after changing only the selected area.

### Pitfall 8: v1 profiles discarded instead of migrated

**What goes wrong:** every existing user loses their plan on upgrade because `loadState` returns `null` for `version !== 1` and would do the same for `version !== 2` `[VERIFIED: src/lib/storage.ts:92-101,120-131]`. **Why it happens:** version bump without a migration branch. **How to avoid:** migrate v1→v2 before the version guard; add tests for round-trip v2, v1 migration, and rejection of unknown versions. **Warning signs:** onboarding screen shown to a returning user after upgrade.

### Pitfall 9: Stale component tests after removing dropdowns

**What goes wrong:** the suite breaks because tests query `getByLabelText(/state/i)` and `/district/i` selects and assert their `<option>` lists. **Evidence:** `tests/onboarding.test.tsx:21-22,35-45` `[VERIFIED: tests/onboarding.test.tsx:21-22,35-45]`; `tests/app.test.tsx:29` clicks "Start my plan" with no area chosen, so the picker needs a valid default (or the test must select one). **How to avoid:** update those tests as Wave 0 tasks; keep a deterministic default area in Onboarding.

### Pitfall 10: Raw labels treated as markup / unbounded rendering

**What goes wrong:** address-derived town text or a query string is injected as HTML, or a huge query renders unbounded nodes. **Why it happens:** `dangerouslySetInnerHTML` or rendering all matches. **How to avoid:** React text interpolation only, cap 8 rows, scroll container; UI-SPEC backstops for overflow/long-text `[VERIFIED: 02-UI-SPEC.md:110-114]`. **Warning signs:** any innerHTML usage; horizontal scroll at narrow widths.

## Code Examples

Verified patterns from this repo (plus explicitly marked proposals):

### Current area contract and data shape (verbatim)

```ts
// Source: src/lib/types.ts:125-166 (verbatim subset)
export interface AreaIndexMeta {
  /** Fixed schema version; area keys must stay stable across rebuilds. */
  schemaVersion: number;
  license: string;
  counts: {
    premises: number;
    postcodes: number;
    towns: number;
    districts: number;
  };
}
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
`[VERIFIED: src/lib/types.ts:125-166]`

Committed artifact meta (single-line JSON): `{"meta":{"schemaVersion":1,"license":"CC BY 4.0 — data.gov.my PriceCatcher (Jabatan Perangkaan Malaysia)","counts":{"premises":325,"postcodes":107,"towns":250,"districts":165}}` `[VERIFIED: src/data/generated/areas.json:1]`. Sample postcode record `"01000":{"premiseCodes":[1766,17563]}` and town record `"alor gajah|Melaka|Alor Gajah":{"normalized":"alor gajah","raw":"ALOR GAJAH","state":"Melaka","district":"Alor Gajah","premiseCodes":[21517]}` `[VERIFIED: src/data/generated/areas.json:1; node analysis 2026-11-27]`.

### Literal matching sketch (proposal)

```ts
// [ASSUMED — proposed helper; values 'postcode'|'town'|'district' are planner-discretion literals,
// not existing repo values. Repo-verified parts: types.ts:137-166, padStart rule in 01-CONTEXT.md:19.]
function normalize(query: string): string {
  return query.trim().toLowerCase().normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
}
function numericPostcode(query: string): string | null {
  const trimmed = query.trim();
  // Fixed code-authored digit check — never a RegExp built from `query`.
  if (trimmed.length >= 1 && trimmed.length <= 5 &&
      [...trimmed].every(ch => ch >= '0' && ch <= '9')) {
    return trimmed.padStart(5, '0');
  }
  return null;
}
// Rank: exact postcode → postcode prefix → town startsWith(raw-normalized)
//       → town includes → district; dedupe by key; slice(0, 8).
```

### Storage migration sketch (proposal)

```ts
// Verbatim current constants: [VERIFIED: src/lib/storage.ts:3-4]
export const STORAGE_KEY = 'meal-planner';
export const STATE_VERSION = 1;
// Proposed v2 change: STATE_VERSION = 2 and AppState.version: 2.
// [ASSUMED — proposed; the area field name/shape is planner discretion.]
// In loadState(): if parsed.version === 1 and isAppStateV1(parsed),
//   return { ...parsed, version: 2,
//            profile: { ...parsed.profile,
//                       area: { kind: 'district',
//                               key: `${parsed.profile.state}|${parsed.profile.district}`,
//                               label: parsed.profile.district } } };
// The `state`/`district` field names are verbatim from src/lib/types.ts:36-37.
```

### Component test idiom (existing pattern to extend)

```tsx
// Source: tests/onboarding.test.tsx:14-27 and tests/settings.test.tsx:30-55 (pattern, abbreviated)
const fn = vi.fn();
render(<Onboarding onComplete={fn} />);
await user.type(screen.getByRole('combobox', { name: /area/i }), '01000');
const option = await screen.findByRole('option', { name: /01000/ });
await user.click(option);
await user.click(screen.getByRole('button', { name: /start my plan/i }));
expect(fn).toHaveBeenCalledWith(expect.objectContaining({ state: 'Perlis', district: 'Kangar' }));
```
`[ASSUMED]` — the `combobox`/`option` queries and the typed `01000` flow are proposed; the repo-verified idiom is `render` + `screen.getByLabelText/getByRole` + `userEvent` from `tests/onboarding.test.tsx:14-27, tests/settings.test.tsx:30-55`. `01000 → Perlis/Kangar` is verified by node analysis this session.

W3C APG guidance for editable comboboxes (`aria-controls`, `aria-expanded`, `aria-autocomplete`, `aria-activedescendant`, Enter accepts the focused option) is available at `[CITED: https://www.w3.org/WAI/ARIA/apg/patterns/combobox/]`; the research seam classifies `webfetch` as LOW, so treat it as advisory. The approved UI-SPEC requires the simpler labelled-listbox semantics (`aria-label` on input, `role="option"`/`aria-selected` on rows) `[VERIFIED: 02-UI-SPEC.md:126-128]`.

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| State + district `<select>` dropdowns in Onboarding/Settings | Searchable area picker (postcode / town / labeled district fallback) | Phase 2 locked decisions D-01/D-02 | More precise location choice; one-way Profile shape change |
| Runtime postcode lookup / geocoder | Build-time derived `areas.json`, bundled and offline | Phase 1 (AREA-02/DATA-01) | No coordinates or network needed; index is deterministic |
| Number-typed postcodes / numeric coercion | 5-character strings + `padStart(5,'0')` | Phase 1 D-04 | `01000` survives round-trip |
| Bare town name as key | `normalizedTown|state|district` tuple; raw token preserved for display | Phase 1 D-07/D-08 | Same-named towns disambiguated; labels stay address-faithful |
| `STATE_VERSION = 1`, version mismatch = discard | v2 + v1→v2 migration | Phase 2 D-01/D-04 | Returning users keep their saved plan and area |

**Deprecated/outdated:** fuzzy-search libraries and runtime lookup APIs are explicitly out of scope (AREA-05 v2; offline-first constraint) `[VERIFIED: .planning/REQUIREMENTS.md:34,54]`.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | NFKD + combining-mark stripping is the right query normalization for these mostly-ASCII Malaysian town tokens | Pattern 1 | Low — normalization is effectively a no-op for ASCII; test with punctuation/case inputs |
| A2 | A guaranteed district-fallback row under the 8-row cap is needed to keep all shops reachable | Pitfall 4 | Medium — without it a broad query may hide the fallback; add the data-wide reachability test |
| A3 | `Profile.area` can be optional in TS while required in the v2 storage guard (lower fixture churn) | Pattern 3 | Medium — planner must choose; wrong choice causes either compile churn or unguarded persisted payloads |
| A4 | Full WAI-ARIA combobox semantics (`aria-activedescendant`) are optional; UI-SPEC's labelled listbox suffices | Code Examples, Validation Architecture | Low — UI-SPEC is approved; adding combobox attributes is an incremental accessibility improvement |
| A5 | Area-only changes (same `state|district`, different area key) should still trigger the Settings confirm dialog | Pitfall 7, Pattern 4 | Medium — if downstream pricing is still district-scoped this is harmless; if not, leads to stale prices |
| A6 | `vite-plugin-pwa` precaches the new imported JSON/module with no config change | Architecture Map | Low — Phase 5 has the explicit offline gate that would catch a miss |
| A7 | W3C combobox APG via webfetch is accurate/advisory | Code Examples | Low — seam classified webfetch LOW; UI-SPEC remains the authoritative contract |

## Open Questions (RESOLVED)

1. **Exact `Profile` area field shape/optionality and `STATE_VERSION` bump semantics.** [RESOLVED]
   - What we know: `Profile` currently has only `state`/`district` strings; `AppState.version: 1` and `loadState` discards unknown versions `[VERIFIED: src/lib/types.ts:29-38; src/lib/storage.ts:3-14,92-131]`; D-01/D-04 mandate a shape change + migration.
   - What's unclear: required vs optional `area` field; synthetic fallback label for migrated v1 profiles.
   - Recommendation: add required `area` to the v2 persisted shape, keep `state`/`district` derived; synthesize a district-kind selection on migration. If compile churn across domain fixtures is unacceptable, make `area` optional in TS only.
   - **RESOLVED:** The D-01 blocking checkpoint in 02-01-PLAN.md settles shape and optionality before implementation (required-area recommended; `state`/`district` stay derived and required). The 02-01 tracer and storage-guard tasks then deliver the version 2 guard and the v1→v2 migration that synthesizes a district-kind area with label from the validated district, per D-01/D-04.

2. **Does a district row need an explicit guarantee inside the top 8 for every district-name query?** [RESOLVED]
   - What we know: 165 districts, 8-row cap, UI-SPEC requires the fallback inside the same picker `[VERIFIED: 02-UI-SPEC.md:109,122-123; src/data/generated/areas.json:1]`.
   - What's unclear: whether tie-breaking alone is sufficient for every district name.
   - Recommendation: add a data-wide test that each district name yields its own district result; if it fails, reserve at least one district row.
   - **RESOLVED:** The 02-02 reachability task ("Complete ranked offline search and the 165-district reachability invariant") adds the data-wide test that iterates every district name and asserts a district-kind row inside the cap, and `searchAreas` reserves at least one district-kind row whenever a district matches.

3. **Should the picker expose the full combobox pattern or UI-SPEC's simpler labelled listbox?** [RESOLVED]
   - What we know: UI-SPEC locks `aria-label` + `role="option"`/`aria-selected` and Enter on a focused row; W3C APG (advisory) recommends `aria-controls`/`aria-expanded`/`aria-activedescendant` for editable comboboxes.
   - What's unclear: how much ARIA the approved contract expects beyond the minimum.
   - Recommendation: implement UI-SPEC minimum first, add combobox attributes incrementally if keyboard testing shows gaps.
   - **RESOLVED:** The approved 02-UI-SPEC.md (status: approved) locks the simpler labelled-listbox pattern — `aria-label` on the input, `role="option"`/`aria-selected` on rows, Enter on a focused row — implemented by the 02-02 picker task; the full combobox attribute set is advisory and not required by the contract.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | Test harness, build | ✓ | v24.22.3 (README floor 24+) | — |
| npm / Vitest | `npm test`, `npm run build` | ✓ | 11.19.1 / Vitest 5.1.2 (132 tests, 16 files green) | — |
| React + React DOM | Picker component | ✓ | 19.3.1 | — |
| @testing-library/react, user-event, jest-dom, jsdom | Component tests | ✓ | 16.3.3 / 14.6.13 / 8.0.0 / 31.0.1 | — |
| `areas.json` (committed) | All search results | ✓ | 55,864 bytes; 107/250/165/325 counts | — |
| `prices.json` (committed) | Postcode→context + existing catalog | ✓ | ~1.7 MB; 325 premises | — |
| Context7 / `ctx7` CLI | External doc lookup | ✗ | `ctx7` not found; seam directives returned `context7` but no MCP tool | Repo-grounded research + W3C webfetch (LOW) |
| External geocoder / postcode API / backend | — | Not required (locked out) | — | — |

**Missing dependencies with no fallback:** none — all runtime and test dependencies are installed; no new packages are needed.
**Missing dependencies with fallback:** external documentation lookup → primary repo files and prior synthesized research used.

Step 2.6 probes this session: `node --version`, `npm --version`, `npm test` (132/132), `command -v ctx7` (not found), `gsd-tools query research-plan` (returned `context7` directives that cannot be executed here) `[VERIFIED: shell probes 2026-11-27]`.

## Validation Architecture

`workflow.nyquist_validation` is explicitly `true` `[VERIFIED: .planning/config.json:21-25 — verbatim: "\"nyquist_validation\": true,"]`. Section included.

### Test Framework

| Property | Value |
|----------|-------|
| Framework | Vitest 5.1.2 (jsdom) + @testing-library/react 16.3.3 + user-event 14.6.13 + jest-dom 8.0.0 |
| Config file | `vite.config.ts` (`test.environment: 'jsdom'`, `setupFiles: ['tests/setup.ts']`) `[VERIFIED: vite.config.ts:25-28]` |
| Quick run command | `npm test -- tests/areaSearch.test.ts` (~1s target) |
| Full suite command | `npm test` — baseline **132/132 in 16 files** this session `[VERIFIED: shell probe 2026-11-27]` |
| Build gate | `npm run build` (`tsc -b && vite build`) — strict type-check includes tests `[VERIFIED: package.json:8; AGENTS.md:117]` |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| AREA-01 | `01000` and `1000` both return the Perlis/Kangar postcode area | unit | `npm test -- tests/areaSearch.test.ts` | ❌ Wave 0 — new file |
| AREA-01 | Case/whitespace/punctuation/unusual input never throws; empty state copy rendered | unit + component | `npm test -- tests/areaSearch.test.ts tests/areapicker.test.tsx` | ❌ Wave 0 — new files |
| AREA-01 | Ranked order: exact postcode → prefix → town startsWith → town includes → district | unit | `npm test -- tests/areaSearch.test.ts` | ❌ Wave 0 |
| AREA-01 | Postcode result carries resolved state·district context | unit | `npm test -- tests/areaSearch.test.ts` | ❌ Wave 0 |
| AREA-01 | No `fetch`/geocoder in search or picker (manual grep + Phase 5 gate) | manual/static | `grep -R "fetch(" src/lib/areas.ts src/components/AreaPicker.tsx` | ❌ Wave 0 — check in test or manual step |
| AREA-03 | Each of 165 district names reachable as a labeled District area result within the cap | data-wide invariant | `npm test -- tests/areas.test.ts` | ❌ Wave 0 — extend existing file |
| AREA-03 | District row rendered in same list, never a separate dropdown | component | `npm test -- tests/areapicker.test.tsx` | ❌ Wave 0 |
| AREA-01/03 | Selecting a row sets profile area + derived state/district; no regeneration until submit/confirm | component + integration | `npm test -- tests/onboarding.test.tsx tests/settings.test.tsx tests/app.test.tsx` | ❌ Wave 0 — update existing files |
| D-01/D-04 | v1 → v2 profile migration preserves plan/basket; v2 round-trips; unknown versions rejected | unit | `npm test -- tests/storage.test.ts` | ❌ Wave 0 — update existing file |

### Sampling Rate

- **Per task commit:** `npm test -- tests/areaSearch.test.ts tests/areapicker.test.tsx` (or the narrowest touched file).
- **Per wave merge:** `npm test` (full suite, must stay ≥132 green plus new tests).
- **Phase gate:** Full suite green + `npm run build` type-check before `/gsd-verify-work`; manual offline check deferred to Phase 5's cross-cutting gate.

### Wave 0 Gaps

- [ ] `tests/areaSearch.test.ts` — normalization, `padStart`, ranking order, postcode context, unusual input, 8-row cap
- [ ] `tests/areapicker.test.tsx` — empty/populated/zero-one-many, row labels/badges, Enter selection, no regeneration on selection
- [ ] `tests/areas.test.ts` — extend with "all 165 district names reachable via search" data-wide invariant
- [ ] `tests/storage.test.ts` — v2 round-trip, v1 migration, new-field type guard, unknown-version rejection
- [ ] `tests/onboarding.test.tsx` — replace `/state/`, `/district/` select assertions with picker interaction; add valid default assertion
- [ ] `tests/settings.test.tsx` — picker selection triggers confirm dialog (including area-only change); fixture shape update
- [ ] `tests/app.test.tsx` — "Start my plan" with default area persists; reload restores chosen area
- [ ] Framework install: none — all dependencies present

*(Existing infra covers none of the new picker behavior; all seven test files above need new or updated cases.)*

## Security Domain

`security_enforcement` is `true`, `security_asvs_level` is `1`, `security_block_on` is `"high"` `[VERIFIED: .planning/config.json:50-52 — verbatim: "\"security_enforcement\": true,", "\"security_asvs_level\": 1,", "\"security_block_on\": \"high\""]`. Section included.

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|------------------|
| V2 Authentication | No | No accounts or auth in this phase or the app |
| V3 Session Management | No | No sessions; single localStorage payload |
| V4 Access Control | No | No authorization boundary or multi-user data |
| V5 Input Validation | Yes | Normalize query; literal `startsWith`/`includes`; never build `RegExp` from user input; validate area field in `isProfile`/`isAppState` |
| V6 Cryptography | No | No secrets, tokens, or crypto |

### Known Threat Patterns for this stack

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| `new RegExp(userQuery)` / ReDoS or thrown error | Denial of service | Literal string matching only; unusual input yields empty state, never raw error `[VERIFIED: 02-UI-SPEC.md:114,119]` |
| Address-derived town text injected as markup | Tampering / XSS | React text interpolation only; no `dangerouslySetInnerHTML`; preserve raw label verbatim as text `[VERIFIED: src/lib/types.ts:141-149]` |
| Corrupt/old persisted profile accepted or silently lost | Tampering / data integrity | `isAppState` guard + explicit v1→v2 migration; fail-soft on unknown versions `[VERIFIED: src/lib/storage.ts:92-131]` |
| Runtime network/geocoder creep | Information disclosure / DoS | Static JSON imports only; no `fetch`; Phase 5 offline gate `[VERIFIED: AGENTS.md:13,67]` |
| Unbounded result rendering from broad query | Denial of service (UI) | 8-row cap + scroll container + long-text wrap backstops `[VERIFIED: 02-UI-SPEC.md:109,112-114]` |
| Untrusted input treated as instructions | Tampering | Query and town labels are data only; never evaluated `[VERIFIED: untrusted input boundary — labels rendered as text]` |

## Sources

### Primary (HIGH confidence)

- `02-CONTEXT.md` — locked decisions D-01..D-04, discretion, deferred ideas (read this session)
- `02-UI-SPEC.md` — approved layout/copy/accessibility/ranking/reachability contract (read this session)
- `src/lib/types.ts:29-38,106-166` — `Profile`, `PremisePrice`, `PriceData`, `AreaIndex` contracts (read this session)
- `src/lib/storage.ts:3-14,46-57,92-131` — version constant, guards, load/save behavior (read this session)
- `src/lib/catalog.ts:17-23,57-83` — `resolveKey` and district fallback ladder (read this session)
- `src/App.tsx:23-108` and `src/components/{Onboarding,Settings,Dialog}.tsx` — save flow and dropdowns to replace (read this session)
- `src/data/generated/areas.json:1` and node cross-analysis with `prices.json` — counts, keys, `01000`, premise resolution (read + verified this session)
- `tests/{areas,coverage,storage,onboarding,settings,app,smoke}.test.*`, `tests/setup.ts` — test idioms and breakage surface (read this session)
- `package.json`, `vite.config.ts`, `tsconfig` via AGENTS.md, `.planning/config.json` — stack, test config, workflow/security flags (read this session)
- `AGENTS.md` — project constraints, stack, conventions, architecture, workflow (read this session)
- Shell probes: Node v24.22.3, npm 11.19.1, `npm test` 132/132, `ctx7` not found (2026-11-27)

### Secondary (MEDIUM confidence)

- `.planning/phases/01-build-time-area-index-pipeline/01-CONTEXT.md` / `01-RESEARCH.md` — Phase 1 contract and pitfalls (read this session)
- `.planning/codebase/{STRUCTURE,TESTING}.md`, `.planning/REQUIREMENTS.md`, `.planning/ROADMAP.md`, `.planning/STATE.md` — structure, test patterns, requirement/phase scope (read this session)
- `.planning/research/STACK.md` (referenced by Phase 1 research; no-new-dependency and fuzzy-search deferral)

### Tertiary (LOW confidence — advisory only)

- `[CITED: https://www.w3.org/WAI/ARIA/apg/patterns/combobox/]` — W3C combobox keyboard/ARIA guidance; fetched via webfetch, which the seam classifies LOW. Use UI-SPEC as the authoritative contract.
- `[ASSUMED]` — NFKD normalization mechanics and proposed helper/field names, tagged inline above.

**Lookup failures (no observation, not a declared absence):** `gsd-tools query research-plan` returned `context7` fetch directives for React/Vitest docs, but no `mcp__context7__*` tool is available to this subagent and `ctx7` is not installed, so no Context7 digest was produced. This is a tooling gap, not evidence that the libraries lack documentation.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — every library/version read from `package.json` and AGENTS.md this session; nothing new installed.
- Architecture: HIGH — extends the read-and-understood `App.tsx` save flow, `catalog.ts`, `storage.ts`, and the committed index; postcode→context resolution verified by node cross-check.
- Pitfalls: HIGH for repo-derived items (test breakage, version migration, postcode context); MEDIUM for the 8-row reachability guarantee (proposed, not existing).
- UX/ARIA defaults: MEDIUM — approved UI-SPEC prescribes them, but they originated as planner discretion; W3C APG is LOW via webfetch.

**Research date:** 2026-11-27
**Valid until:** 2026-12-27 (30 days; stable repo-grounded facts, but re-check `STATE_VERSION` and test count if data refresh or Plan execution lands first).
