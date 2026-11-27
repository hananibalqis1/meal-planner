---
last_mapped_commit: cd927f88b6b9d84ccad3a0b25da91be6ddd28bec
last_mapped_at: 2026-11-27
---
# Codebase Structure

**Analysis Date:** 2026-11-27

## Directory Layout

```text
meal-planner/
├── index.html                 # Vite entry HTML; mounts /src/main.tsx into #root
├── package.json               # Scripts: dev, build, preview, test, refresh-data
├── package-lock.json          # Committed npm lockfile (npm ci)
├── tsconfig.json              # Strict TS, ES2022, bundler resolution, react-jsx, noEmit
├── vite.config.ts             # Vite + React plugin + VitePWA + Vitest config
├── README.md                  # Setup, data-refresh, budget rules, PWA/offline notes
├── .gitignore                 # Ignores node_modules/, dist/, .superpowers/
├── src/                       # All browser application code
│   ├── main.tsx               # React root mount
│   ├── App.tsx                # Orchestrator: state, pipeline, persistence, views
│   ├── styles.css             # Global stylesheet (all component styles)
│   ├── vite-env.d.ts          # Vite client type reference
│   ├── components/            # React UI components (one concern per file)
│   │   ├── Dashboard.tsx
│   │   ├── Dialog.tsx
│   │   ├── Onboarding.tsx
│   │   ├── Settings.tsx
│   │   ├── ShoppingList.tsx
│   │   └── WeekPlan.tsx
│   ├── lib/                   # Pure domain logic and shared types
│   │   ├── types.ts
│   │   ├── storage.ts
│   │   ├── profile.ts
│   │   ├── plan.ts
│   │   ├── basket.ts
│   │   ├── catalog.ts
│   │   ├── nutrition.ts
│   │   └── packs.ts
│   └── data/                  # Static, immutable inputs
│       ├── recipes.ts
│       ├── nutrition.ts
│       ├── item-aliases.ts
│       └── generated/
│           └── prices.json    # Committed ~1.7 MB snapshot; do not hand-edit
├── scripts/                   # Build-time Node tooling (not in browser bundle)
│   ├── refresh-data.mjs       # PriceCatcher CSV → snapshot pipeline CLI
│   ├── csv.mjs                # Dependency-free CSV parser
│   └── fixtures/
│       └── pricecatcher/      # Sample/committed CSVs for pipeline tests
│           ├── lookup_item.csv
│           ├── lookup_premise.csv
│           └── pricecatcher_2026-11.csv
├── tests/                     # Vitest unit + component tests, plus pipeline tests
│   ├── setup.ts               # jest-dom matchers registration
│   ├── *.test.ts / *.test.tsx # Domain and component tests
│   └── pipeline.test.mjs      # Node-side tests for scripts/
├── public/                    # Static assets copied verbatim to dist/
│   ├── favicon.svg
│   ├── icon-192.png
│   └── icon-512.png
├── dist/                      # Generated PWA build output (gitignored)
│   ├── index.html
│   ├── manifest.webmanifest
│   ├── sw.js
│   ├── registerSW.js
│   ├── workbox-*.js
│   ├── assets/                # Hashed JS/CSS bundles
│   └── favicon.svg / icon-*.png
├── .planning/                 # GSD planning artifacts (this document lives here)
│   └── codebase/
└── .superpowers/              # Prior SDD task briefs/reports/review diffs (gitignored)
    └── sdd/meal-planner-implementation-plan/
```

## Directory Purposes

**`src/`:**
- Purpose: entire browser application.
- Contains: entry point, orchestrator, UI components, domain logic, static data.
- Key files: `src/main.tsx`, `src/App.tsx`, `src/styles.css`, `src/vite-env.d.ts`.

**`src/components/`:**
- Purpose: presentation layer; one React component per file, read-only rendering plus callbacks.
- Contains: six `.tsx` components, each with a named export and a default export.
- Key files: `src/components/WeekPlan.tsx` (largest, 241 lines), `src/components/Dialog.tsx`
  (shared modal), `src/components/ShoppingList.tsx`.

**`src/lib/`:**
- Purpose: business rules, independent of React; the functional core.
- Contains: pure functions plus the `localStorage` boundary and all shared TypeScript types.
- Key files: `src/lib/types.ts` (contract), `src/lib/plan.ts` (planner), `src/lib/basket.ts`
  (shopping list), `src/lib/storage.ts` (persistence).

**`src/data/`:**
- Purpose: curated, version-controlled inputs bundled at build time.
- Contains: recipe templates, nutrition reference values, alias tables, generated price snapshot.
- Key files: `src/data/recipes.ts`, `src/data/nutrition.ts`, `src/data/item-aliases.ts`,
  `src/data/generated/prices.json`.

**`src/data/generated/`:**
- Purpose: holds the machine-generated price snapshot consumed by the app.
- Contains: `prices.json` only.
- Key files: `src/data/generated/prices.json` — regenerate with `npm run refresh-data`, never edit by hand.

**`scripts/`:**
- Purpose: build-time data preparation using Node, outside the Vite browser graph.
- Contains: CLI pipeline and a small CSV parser, plus fixture CSVs under `scripts/fixtures/pricecatcher/`.
- Key files: `scripts/refresh-data.mjs`, `scripts/csv.mjs`.

**`tests/`:**
- Purpose: all automated tests, kept separate from `src/` (not co-located).
- Contains: Vitest domain tests, `@testing-library/react` component tests, one Node/pipeline test,
  and the shared setup file.
- Key files: `tests/setup.ts`, `tests/pipeline.test.mjs`, `tests/coverage.test.ts`.

**`public/`:**
- Purpose: assets served verbatim and referenced by `index.html` and the PWA manifest.
- Contains: PWA icons and favicon.
- Key files: `public/favicon.svg`, `public/icon-192.png`, `public/icon-512.png`.

**`dist/`:**
- Purpose: generated, gitignored deployment artifact from `npm run build`.
- Contains: hashed bundles, service worker, manifest, copied icons.
- Key files: `dist/index.html`, `dist/sw.js`, `dist/manifest.webmanifest`.

**`.planning/`:**
- Purpose: GSD planning and codebase documentation.
- Contains: `codebase/` analysis documents.
- Key files: `.planning/codebase/ARCHITECTURE.md`, `.planning/codebase/STRUCTURE.md`.

**`.superpowers/`:**
- Purpose: gitignored history of a prior SDD implementation plan (task briefs/reports and review
  diffs); not part of the application.
- Contains: `meal-planner-implementation-plan/`.
- Key files: none needed for application work.

## Key File Locations

**Entry Points:**
- `index.html`: static HTML shell with `#root` and the module script `/src/main.tsx`.
- `src/main.tsx`: React root creation and `StrictMode` wrapper.
- `src/App.tsx`: application orchestrator and state owner.
- `scripts/refresh-data.mjs`: build-time data pipeline CLI.

**Configuration:**
- `package.json`: scripts and dependencies.
- `tsconfig.json`: TypeScript compiler options (strict, ES2022, bundler resolution, Vitest/jest-dom types).
- `vite.config.ts`: Vite plugins (React, VitePWA), manifest, and Vitest `jsdom` environment with
  `tests/setup.ts`.
- `README.md`: user-facing setup and domain documentation.
- `.gitignore`: ignores `node_modules/`, `dist/`, `.superpowers/`.

**Core Logic:**
- `src/lib/profile.ts`: budget math.
- `src/lib/catalog.ts`: district fallback and recipe coverage.
- `src/lib/plan.ts`: week-plan generation.
- `src/lib/basket.ts`: shopping-list construction.
- `src/lib/nutrition.ts` and `src/lib/packs.ts`: unit and kcal conversions.
- `src/lib/storage.ts`: versioned persistence with runtime guards.
- `src/lib/types.ts`: all shared domain types.

**Data:**
- `src/data/recipes.ts`, `src/data/nutrition.ts`, `src/data/item-aliases.ts`.
- `src/data/generated/prices.json`: committed price snapshot.

**Testing:**
- `tests/setup.ts`: global test setup (jest-dom matchers).
- `tests/pipeline.test.mjs`: tests `scripts/csv.mjs` and `scripts/refresh-data.mjs`.
- All other `tests/*.test.ts` / `tests/*.test.tsx`: domain and component tests.

## Naming Conventions

**Files:**
- React components: PascalCase `.tsx` named after the component, e.g. `src/components/WeekPlan.tsx`
  exports `WeekPlanView`; `src/components/ShoppingList.tsx` exports `ShoppingList`.
- Domain modules: lowercase singular `.ts` in `src/lib/`, named after the concept, e.g.
  `src/lib/basket.ts`, `src/lib/catalog.ts`, `src/lib/nutrition.ts`.
- Data modules: lowercase `.ts` in `src/data/`, e.g. `src/data/recipes.ts`,
  `src/data/item-aliases.ts`; generated data under `src/data/generated/prices.json`.
- Tests: `<subject>.test.ts` for logic, `<subject>.test.tsx` for components, all in `tests/`,
  e.g. `tests/basket.test.ts`, `tests/weekplan.test.tsx`.
- Build scripts: lowercase `.mjs` in `scripts/`, e.g. `scripts/refresh-data.mjs`.
- Static config: conventional names at root — `package.json`, `tsconfig.json`, `vite.config.ts`,
  `index.html`.

**Directories:**
- Lowercase, plural where natural: `src/components/`, `src/lib/`, `src/data/`, `scripts/`, `tests/`,
  `public/`, `dist/`.
- Nested generated/fixture data uses dedicated subdirectories: `src/data/generated/`,
  `scripts/fixtures/pricecatcher/`.

**Code identifiers (observed, use these):**
- Functions and variables: camelCase — `calculateBudget`, `generateWeekPlan`, `buildBasket`,
  `districtCatalog`, `cheatLog`, `plannedDayTarget`.
- Types/interfaces: PascalCase — `Profile`, `Budget`, `WeekPlan`, `DistrictCatalog`, `Basket`.
- Constants: UPPER_SNAKE_CASE — `STORAGE_KEY`, `STATE_VERSION`, `ITEM_ALIASES`, `MIXED_DISCOUNT`.
- Module pattern: named exports plus a `export default` for every component; `import type` for
  type-only imports.

## Where to Add New Code

**New feature (end-to-end):**
- Domain rule/logic: add a pure function in `src/lib/` (or extend the relevant existing module)
  and its types in `src/lib/types.ts`.
- Planner or basket changes: `src/lib/plan.ts` or `src/lib/basket.ts`.
- Orchestration/wiring: `src/App.tsx`.
- Tests: a new `tests/<feature>.test.ts` (logic) and/or `tests/<feature>.test.tsx` (UI).

**New UI component:**
- Implementation: `src/components/<ComponentName>.tsx` with a named export, a default export and
  an exported `*Props` interface, following `src/components/Dashboard.tsx`.
- Styles: add the rules to `src/styles.css` (there is no per-component CSS file).
- Wire it in `src/App.tsx` and add `tests/<component>.test.tsx`.

**New static data:**
- Curated recipe/nutrition/alias data: `src/data/recipes.ts`, `src/data/nutrition.ts` or
  `src/data/item-aliases.ts`. Compute kcal via `recipeKcal` rather than hardcoding.
- Price data: regenerate `src/data/generated/prices.json` with `npm run refresh-data`; do not
  hand-edit. If the CSV schema changes, update `scripts/refresh-data.mjs` and `scripts/csv.mjs`.

**Utilities / shared helpers:**
- Shared types or cross-cutting constants: `src/lib/types.ts` (preferred home for shared constants
  to avoid the duplicated arrays described in `ARCHITECTURE.md`).
- Conversion helpers: `src/lib/nutrition.ts` (kcal/yield/unit grams) or `src/lib/packs.ts` (pack
  parsing and priceable-ingredient detection).
- Persistence changes: `src/lib/storage.ts` — bump `STATE_VERSION` and extend the type guards if
  the `AppState` shape changes.

**Tests:**
- Logic: `tests/<module>.test.ts`; components: `tests/<component>.test.tsx`; pipeline:
  `tests/pipeline.test.mjs` with CSV fixtures in `scripts/fixtures/pricecatcher/`.
- All tests run through `npm test` using the Vitest config in `vite.config.ts`.

**PWA / build config:**
- Manifest, icons, service-worker behaviour: `vite.config.ts` and files in `public/`.

## Special Directories

**`src/data/generated/`:**
- Purpose: generated price snapshot consumed as a static import.
- Generated: Yes (`npm run refresh-data` → `scripts/refresh-data.mjs`).
- Committed: Yes (a fresh checkout works without downloading data).

**`dist/`:**
- Purpose: built PWA deployment artifact.
- Generated: Yes (`npm run build`).
- Committed: No (listed in `.gitignore`).

**`node_modules/`:**
- Purpose: npm dependencies.
- Generated: Yes (`npm ci`).
- Committed: No (listed in `.gitignore`).

**`public/`:**
- Purpose: static assets copied verbatim into `dist/`.
- Generated: No.
- Committed: Yes.

**`tests/`:**
- Purpose: all tests, intentionally separate from `src/` (no co-located test files).
- Generated: No.
- Committed: Yes.

**`scripts/fixtures/pricecatcher/`:**
- Purpose: committed sample CSV inputs used by the pipeline tests.
- Generated: No.
- Committed: Yes.

**`.superpowers/`:**
- Purpose: legacy SDD plan/task/review artifacts, not application source.
- Generated: Yes (prior workflow).
- Committed: No (listed in `.gitignore`).

**`.planning/codebase/`:**
- Purpose: GSD codebase analysis documents.
- Generated: Yes (by the codebase mapper).
- Committed: No (untracked `.planning/` at analysis time).

---

*Structure analysis: 2026-11-27*
