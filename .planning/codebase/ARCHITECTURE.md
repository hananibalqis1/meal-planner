---
last_mapped_commit: cd927f88b6b9d84ccad3a0b25da91be6ddd28bec
last_mapped_at: 2026-11-27
---
<!-- refreshed: 2026-11-27 -->
# Architecture

**Analysis Date:** 2026-11-27

## System Overview

An offline-first React SPA with no backend, no account, and no runtime network calls. A single
`App` component orchestrates a synchronous pure-function pipeline over a bundled price snapshot;
all user state lives in one versioned `localStorage` payload. A separate, build-time Node script
generates the snapshot that the app consumes as static JSON.

```text
┌─────────────────────────────────────────────────────────────────────────────┐
│                    Browser entry / PWA shell                                │
│  `index.html`  →  `src/main.tsx`  →  `src/App.tsx`                          │
└─────────────────────────────────┬───────────────────────────────────────────┘
                                  │ owns AppState, orchestrates pipeline
                                  ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                       UI layer (`src/components/`)                          │
│  `Onboarding.tsx` · `Dashboard.tsx` · `WeekPlan.tsx` · `ShoppingList.tsx`   │
│  `Settings.tsx` · `Dialog.tsx`                                              │
└─────────────────────────────────┬───────────────────────────────────────────┘
                                  │ props down / callbacks up
                                  ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                    Domain logic (`src/lib/`, pure functions)                │
│  `profile.ts` → `catalog.ts` → `plan.ts` → `basket.ts`                      │
│  `nutrition.ts` · `packs.ts` · `storage.ts` · `types.ts`                    │
└─────────────────────────────────┬───────────────────────────────────────────┘
                                  │ reads
                                  ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                  Static data (`src/data/`)                                  │
│  `recipes.ts` · `nutrition.ts` · `item-aliases.ts` · `generated/prices.json`│
└─────────────────────────────────────────────────────────────────────────────┘
                                  ▲ written at build time
                                  │
┌─────────────────────────────────────────────────────────────────────────────┐
│            Offline pipeline (`scripts/refresh-data.mjs`, `csv.mjs`)         │
│  bulk data.gov.my CSVs  →  filtered/aggregated snapshot JSON                │
└─────────────────────────────────────────────────────────────────────────────┘
```

## Component Responsibilities

| Component | Responsibility | File |
|-----------|----------------|------|
| Browser mount | Creates React root in `#root`, installs `StrictMode`, imports global CSS | `src/main.tsx` |
| App orchestrator | Owns the single `AppState`, runs the pipeline, persists state, remounts `WeekPlanView` via a key | `src/App.tsx` |
| Onboarding form | Collects every `Profile` field with a live BMI preview and validation | `src/components/Onboarding.tsx` |
| Dashboard | Renders headline metrics, the Met/Over/Under status ring, and all safety/planning caveats | `src/components/Dashboard.tsx` |
| WeekPlanView | Renders a seven-row weekly table, cheat-day kcal logging, weekly roll-up, and confirmed cheat-day moves | `src/components/WeekPlan.tsx` |
| ShoppingList | Renders store-grouped basket, provenance, copy-to-clipboard and print | `src/components/ShoppingList.tsx` |
| Settings | Edits saved profile with a live BMI preview, price provenance, and confirm dialog for regenerating changes | `src/components/Settings.tsx` |
| Dialog | Reusable accessible modal (Escape, Tab focus trap, focus restoration) | `src/components/Dialog.tsx` |
| Budget math | Mifflin–St Jeor BMR, TDEE, 80% weekly budget, safety floor, maintenance detection | `src/lib/profile.ts` |
| Catalog resolution | District fallback ladder and meal-slot coverage checks | `src/lib/catalog.ts` |
| Planner | Deterministic six-day template selection, protein rotation, gram scaling | `src/lib/plan.ts` |
| Basket | Ingredient aggregation, pack selection, one/two-store comparison, totals | `src/lib/basket.ts` |
| Nutrition | kcal-per-gram, cooked→raw yield conversion, non-weight pack unit grams | `src/lib/nutrition.ts` |
| Pack conversion | Parse weight units and determine priceable canonical ingredients | `src/lib/packs.ts` |
| Persistence | Versioned `localStorage` load/save with full-shape runtime guards | `src/lib/storage.ts` |
| Shared types | All domain interfaces and unions used across layers | `src/lib/types.ts` |
| Curated recipes | Halal recipe templates; kcal derived at load via `recipeKcal` | `src/data/recipes.ts` |
| Nutrition table | Curated kcal/100 g, grams-per-unit and yield overrides | `src/data/nutrition.ts` |
| Aliases | Canonical ingredient → priced item codes and non-weight unit gram overrides | `src/data/item-aliases.ts` |
| Price snapshot | Committed generated state → district → premise → item JSON (~1.7 MB) | `src/data/generated/prices.json` |
| Data pipeline | Build-time join/filter/median of PriceCatcher CSVs into the snapshot | `scripts/refresh-data.mjs` |
| CSV reader | Dependency-free quoted-CSV parser for the pipeline | `scripts/csv.mjs` |

## Pattern Overview

**Overall:** Layered, unidirectional, functional-core / imperative-shell. The domain layer is a
set of pure, synchronous, deterministic functions taking plain data and returning plain data;
React components form a thin shell that calls them and renders results.

**Key Characteristics:**
- No backend, no HTTP client, no runtime fetch: all price data arrives as a bundled JSON import.
- Pure domain functions in `src/lib/` with no React or DOM awareness (except `storage.ts`, the
  deliberate browser boundary).
- Single top-level state object (`AppState` in `src/lib/storage.ts:5`) persisted as one atomic
  versioned `localStorage` value under key `meal-planner`.
- Deterministic planning: recipes selected by offsets and cached gram-scaling options; the same
  profile always yields the same plan and basket.
- Data provenance is propagated through the result objects (`DistrictCatalog.note`,
  `Basket.sourceNote`) and surfaced in `src/components/ShoppingList.tsx` and
  `src/components/Settings.tsx`.

## Layers

**Entry / shell layer:**
- Purpose: Mount React and own all application state.
- Location: `index.html`, `src/main.tsx`, `src/App.tsx`
- Contains: HTML mount point, React root, single `useState` for `AppState`, orchestration callbacks.
- Depends on: components, `src/lib/` functions, `src/data/recipes.ts`, `src/data/generated/prices.json`.
- Used by: the browser only.

**UI layer:**
- Purpose: Render read-only projections of domain results and forward user intent upward.
- Location: `src/components/`
- Contains: functional React components with local `useState`/`useEffect`, typed `*Props` interfaces,
  and default exports.
- Depends on: `src/lib/types.ts`, `src/lib/profile.ts` (BMI preview), `src/lib/plan.ts` and
  `src/data/recipes.ts` (cheat-day regeneration), raw `prices.json` (state/district lists, license).
- Used by: `src/App.tsx`.

**Domain layer:**
- Purpose: All business rules — budget, catalogue selection, planning, basket, persistence, types.
- Location: `src/lib/`
- Contains: pure functions plus the `storage.ts` browser boundary.
- Depends on: `src/data/` tables and its own `types.ts`.
- Used by: `src/App.tsx`, UI components, and the test suite.

**Static data layer:**
- Purpose: Curated, immutable inputs bundled into the client.
- Location: `src/data/`
- Contains: recipe templates, nutrition table, item aliases, generated price snapshot.
- Depends on: `src/lib/nutrition.ts` and `src/lib/types.ts` (`src/data/recipes.ts` imports
  `recipeKcal` — see Anti-Patterns).
- Used by: domain layer and several UI components.

**Build-time pipeline layer:**
- Purpose: Turn the large public CSV datasets into the committed compact snapshot.
- Location: `scripts/`
- Contains: `refresh-data.mjs` (Node CLI, not part of the browser bundle) and `csv.mjs`.
- Depends on: local CSV files supplied via `--input-dir`.
- Used by: `npm run refresh-data` only; output is `src/data/generated/prices.json`.

## Data Flow

### Primary Request Path (fresh onboarding → plan → basket)

1. `index.html` loads `/src/main.tsx`; `createRoot(...).render(...)` mounts `<App />`
   (`src/main.tsx:6`).
2. `App` initialises state from `loadState()` (`src/App.tsx:23`, `src/lib/storage.ts:120`); with no
   saved state it renders `<Onboarding onComplete={start} />` (`src/App.tsx`).
3. On submit, `Onboarding` builds a `Profile` and calls `start(profile)`
   (`src/components/Onboarding.tsx:31`, `src/App.tsx:41`).
4. `calculateBudget(profile)` computes `Budget` (`src/lib/profile.ts:31`).
5. `districtCatalog(data, profile.state, profile.district)` resolves a `DistrictCatalog`
   (`src/lib/catalog.ts:64`) with the district fallback ladder.
6. `generateWeekPlan(profile, budget, catalog, RECIPES)` builds a `WeekPlan`
   (`src/lib/plan.ts:283`).
7. `buildBasket(plan, catalog)` builds a `Basket` (`src/lib/basket.ts:208`).
8. `persist(...)` sets React state and calls `saveState(...)` to write the versioned
   `localStorage` key (`src/App.tsx:30`, `src/lib/storage.ts:104`).
9. `App` renders `Dashboard`, `WeekPlanView`, `ShoppingList` and `Settings` from that one state
   object (`src/App.tsx`).

### Secondary Flow: cheat-day kcal logging

1. `WeekPlanView` holds local `cheatLog`, `kcalInput` and `viewPlan` state; typing or clicking a
   quick bucket calls `logCheat(...)` (`src/components/WeekPlan.tsx:46`).
2. `logCheat` recomputes `cheatLogKcal`, `weeklyActualKcal` and status locally, then calls
   `onChange(nextPlan, nextLog)`.
3. `App.handlePlanChange` (`src/App.tsx:52`) rebuilds the basket via `buildBasket`, updates the
   saved profile if the cheat day moved, and persists.
4. A real cheat-day move regenerates the week through `generateWeekPlan` inside `confirmMove`
   (`src/components/WeekPlan.tsx`), and `planVersion` is bumped so the remount key
   `` `${cheatDay}-${planVersion}` `` resets the component's local input state (`src/App.tsx`).

### Secondary Flow: settings regeneration

1. `Settings` edits a local `draft`; changes to cheat day, state or district set `pending` and
   require confirmation through `Dialog` (`src/components/Settings.tsx:44`).
2. Confirmation calls `onChange(profile)` → `App.handleSettingsChange` (`src/App.tsx:67`).
3. `App` recomputes budget, catalog, plan and basket; it resets `cheatLog` and bumps `planVersion`
   only when cheat day or location changed.

### Secondary Flow: build-time data refresh

1. `npm run refresh-data` invokes `scripts/refresh-data.mjs:main()` (`scripts/refresh-data.mjs:313`).
2. `parseArgs` reads `--input-dir`, `--output`, `--window-days`; `parseCsv` from `scripts/csv.mjs:6`
   parses the bulk CSVs.
3. `buildSnapshot` (`scripts/refresh-data.mjs:108`) filters grocery/halal rows, takes the median
   price over the window per `(premise, item)`, and writes the compact snapshot plus a console
   report; the app later imports it from `src/data/generated/prices.json`.

**State Management:**
- One persisted `AppState` in `src/App.tsx`, versioned via `STATE_VERSION = 1` and guarded field
  by field in `src/lib/storage.ts`.
- Transient component-local state in `src/components/WeekPlan.tsx`, `Settings.tsx`,
  `Onboarding.tsx` and `ShoppingList.tsx`.
- No global store, context, reducer library, or server cache; callbacks are the only upward channel.

## Key Abstractions

**`AppState` and its guards:**
- Purpose: define and validate the entire offline-restorable snapshot.
- Examples: `src/lib/storage.ts`, `src/App.tsx`.
- Pattern: discriminated version field plus `isProfile`/`isBudget`/`isWeekPlan`/`isBasket`/
  `isCheatLog` type guards; invalid payloads are discarded for a clean start.

**Domain types as the contract between layers:**
- Purpose: name every shape exchanged between UI, domain and data.
- Examples: `Profile`, `Budget`, `Recipe`, `PlannedDay`, `WeekPlan`, `PriceData`,
  `DistrictCatalog`, `Basket` in `src/lib/types.ts`.
- Pattern: plain TypeScript interfaces/unions imported with `import type`.

**Recipe template + derived kcal:**
- Purpose: describe halal meals without hardcoding calories.
- Examples: `templates` in `src/data/recipes.ts:13`, `recipeKcal` in `src/lib/nutrition.ts:27`.
- Pattern: `RecipeTemplate = Omit<Recipe, 'kcalPerServing'>`; kcal is computed from the nutrition
  table at module load.

**Ingredient alias → item code mapping:**
- Purpose: bridge canonical ingredient names to multiple priced pack sizes.
- Examples: `ITEM_ALIASES`, `ALIAS_GRAMS_PER_UNIT` in `src/data/item-aliases.ts`; consumed by
  `src/lib/packs.ts` and `src/lib/basket.ts`.
- Pattern: `Record<string, number[]>` plus per-unit gram overrides; unknown units are reported as
  unpriceable rather than guessed.

**Deterministic plan scoring:**
- Purpose: choose gram scalings that land near the daily target without randomness.
- Examples: `chooseMains`, `buildVariants`, `optionsFor`, `scaleDay`, `scoreWeek` in
  `src/lib/plan.ts`.
- Pattern: bounded backtracking (`STEP_LIMIT = 20000`) with caching (`Map<Recipe, MealOption[]>`)
  and a wide-bounds fallback; failures become `warnings`/`targetMiss`, not exceptions.

**District fallback ladder:**
- Purpose: always show prices with honest provenance.
- Examples: `districtCatalog` in `src/lib/catalog.ts:64`.
- Pattern: exact district → another complete district in the same state → all districts aggregated
  → explicit no-data catalogue.

## Entry Points

**Browser application:**
- Location: `index.html` → `src/main.tsx` → `src/App.tsx`
- Triggers: static hosting of `dist/` (or `npm run dev`).
- Responsibilities: mount, hydrate persisted state, run pipeline, render the four main views.

**Build-time data pipeline:**
- Location: `scripts/refresh-data.mjs` (`main()` at line 313), helper `scripts/csv.mjs`.
- Triggers: `npm run refresh-data`.
- Responsibilities: produce `src/data/generated/prices.json`.

**PWA build output:**
- Location: `vite.config.ts` (`VitePWA`, `registerType: 'autoUpdate'`), output in `dist/` including
  `dist/sw.js`, `dist/manifest.webmanifest`, icons and hashed bundles.
- Triggers: `npm run build`.

**Tests:**
- Location: `tests/*.test.ts`, `tests/*.test.tsx`, `tests/pipeline.test.mjs`, with
  `tests/setup.ts` registered in `vite.config.ts`.
- Triggers: `npm test`.

## Architectural Constraints

- **No backend / no runtime network:** prices are a build-time snapshot imported from
  `src/data/generated/prices.json`; refreshing data requires `npm run refresh-data` and a rebuild.
- **Synchronous domain core:** all functions in `src/lib/` are pure and synchronous; the only
  async operation in the app is the clipboard write in `src/components/ShoppingList.tsx`.
- **Single storage boundary:** only `src/lib/storage.ts` touches `localStorage`, under key
  `meal-planner`, version 1; the UI surfaces save failures but keeps in-memory state usable.
- **Global state:** one `AppState` in `src/App.tsx`; no module-level mutable singletons elsewhere
  (module-level constants are immutable lookup tables).
- **Circular imports:** none detected. The dependency chain `src/lib/catalog.ts` →
  `src/data/recipes.ts` → `src/lib/nutrition.ts` → `src/data/nutrition.ts` terminates; there is a
  layering inversion (data importing lib) but no cycle.
- **Determinism:** recipe choice depends only on offsets, catalogue contents and budget values;
  tests rely on this stability.
- **Offline PWA:** service worker auto-updates (`skipWaiting`/`clientsClaim`) per `vite.config.ts`;
  shell and price snapshot are cached for offline use.

## Anti-Patterns

### Data layer importing from the domain layer

**What happens:** `src/data/recipes.ts:1` imports `recipeKcal` from `src/lib/nutrition.ts`, and
`src/lib/catalog.ts:1` imports `RECIPES` from `src/data/recipes.ts`, so data and lib depend on each
other across the intended boundary.
**Why it's wrong:** static data is no longer independently reusable; moving nutrition logic would
force edits inside the data folder, and the layering story ("data → lib → UI") is misleading.
**Do this instead:** keep `recipes.ts` as pure data and compute kcal where consumed (or in a
dedicated derived-data module), so `src/lib/` depends on `src/data/` in one direction.

### UI components importing the entire price snapshot directly

**What happens:** `src/App.tsx`, `src/components/Onboarding.tsx`, `src/components/Settings.tsx`
and `src/components/ShoppingList.tsx` each import `src/data/generated/prices.json` and cast it to
`PriceData` just to read state keys or `meta.license`.
**Why it's wrong:** UI is coupled to the raw snapshot shape and every consumer repeats the cast;
the ~1.7 MB JSON is referenced from many files.
**Do this instead:** derive and pass the needed lists/license through props or a single typed
module, keeping raw data access in the domain layer.

### Duplicated constants and helper logic

**What happens:** `WEEKDAYS`, activity arrays, `STATUS_LABEL`, `titleCase` and `districtsFor` are
redefined in several files (`src/App.tsx`, `src/components/Onboarding.tsx`,
`src/components/Settings.tsx`, `src/components/WeekPlan.tsx`, `src/components/Dashboard.tsx`,
`src/lib/plan.ts`, `src/lib/catalog.ts`). The 1% weekly tolerance is implemented twice — in
`src/lib/plan.ts` (`status`) and `weeklyStatus` in `src/components/WeekPlan.tsx`.
**Why it's wrong:** drift risk; a change to status tolerance or weekday ordering must be applied in
multiple places.
**Do this instead:** centralize shared constants in `src/lib/types.ts` or a `src/lib/constants.ts`
and expose one `weeklyStatus` helper used by both planner and UI.

### Local state duplicating domain state

**What happens:** `src/components/WeekPlan.tsx` keeps its own `viewPlan`/`cheatLog` mirrors of the
persisted `WeekPlan`; `src/App.tsx` compensates with a `planVersion` + `key` remount trick.
**Why it's wrong:** two sources of truth require careful synchronization and non-obvious remounts.
**Do this instead:** drive the view directly from the persisted plan/cheat log, or use a reducer
so a single state transition updates both.

## Error Handling

**Strategy:** Throw with actionable messages at domain boundaries; catch and display at the shell;
degrade gracefully with warnings inside the planner.

**Patterns:**
- Validation throws in `validate()` (`src/lib/profile.ts:31`) and in `ingredientKcal`/
  `purchaseGrams` (`src/lib/nutrition.ts`); `Onboarding` and `Settings` catch these to show inline
  errors.
- `saveState` throws a user-facing message distinguishing quota-exceeded from blocked storage
  (`src/lib/storage.ts:104`); `App.persist` catches it and renders a `role="alert"` banner while
  keeping in-memory state (`src/App.tsx:30`).
- `loadState` silently returns `null` for missing, corrupt, incompatible or structurally invalid
  payloads (`src/lib/storage.ts:120`).
- Planner limitations become data: `WeekPlan.targetMiss`, `WeekPlan.warnings` and
  `Budget.warning` are rendered by `src/components/Dashboard.tsx` and `src/components/WeekPlan.tsx`
  rather than thrown.
- Unpriceable packs/units are skipped and reported (`Basket.unpriced`) instead of guessed
  (`src/lib/packs.ts`, `src/lib/basket.ts`).

## Cross-Cutting Concerns

**Logging:** None in the application (`src/` has no console calls). The build pipeline prints a
human-readable report in `printReport` (`scripts/refresh-data.mjs`).

**Validation:** Input ranges enforced in `src/lib/profile.ts` and mirrored by type guards in
`src/lib/storage.ts`; every persisted field is checked before use.

**Authentication:** Not applicable — no accounts, no server, no secrets consumed by the app.

**Accessibility:** `aria-label`/`aria-modal`/`role` attributes throughout the components;
`src/components/Dialog.tsx` implements Escape-to-cancel, Tab focus trapping and focus restoration.

---

*Architecture analysis: 2026-11-27*
