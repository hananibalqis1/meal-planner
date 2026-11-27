<!-- GSD:project-start source:PROJECT.md -->

## Project

**Meal Planner**

An offline-first Progressive Web App for Malaysian adults that turns body stats into a safe weekly calorie budget, seven days of halal meals, and a priced, store-grouped grocery list. The current app (built and tested) already computes a daily target and weekly budget with one relaxed cheat day, generates six days of four meals, and prices the resulting basket at shops in the user's state and district using a bundled snapshot of data.gov.my PriceCatcher data. This project's next increment is a better way for users to choose their exact grocery area and the stores they actually shop at, so the list reflects local prices more precisely.

**Core Value:** A Malaysian adult can turn body stats into a safe weekly calorie budget, seven days of halal meals, and a priced, store-grouped grocery list at shops they actually visit.

### Constraints

- **Offline-first**: no runtime network calls; all area/store data must be bundled or derived at build time
- **Data shape**: only `state`, `district`, `premise` and free-text `address` are available from PriceCatcher
- **Size**: the committed snapshot was kept under ~2 MB; expanding shop coverage must be balanced against install size
- **Halal**: all recipes and priced items remain halal-filtered
- **Attribution**: CC BY 4.0 data.gov.my attribution must stay in UI and README
- **Quality**: 114 automated tests currently pass; changes must keep the suite green

<!-- GSD:project-end -->

<!-- GSD:stack-start source:codebase/STACK.md -->

## Technology Stack

## Languages

- TypeScript 7.0.2 (`package.json` devDependencies, installed version confirmed in `node_modules/typescript/package.json`) — all application code under `src/` (`src/main.tsx`, `src/App.tsx`, `src/components/*.tsx`, `src/lib/*.ts`, `src/data/*.ts`). Strict mode is on (`tsconfig.json`).
- JavaScript (ESM, `.mjs`) — build-time tooling and test harness: `scripts/refresh-data.mjs`, `scripts/csv.mjs`, `tests/pipeline.test.mjs`. `"type": "module"` in `package.json` makes all `.js`/`.mjs` files ESM.
- HTML — `index.html` (single `#root` mount point, loads `/src/main.tsx` as a module).
- CSS — `src/styles.css` (plain CSS, no preprocessor or CSS framework).
- JSON — `src/data/generated/prices.json` (committed build-time data snapshot, ~1.7 MB), `package.json`, `package-lock.json`, `tsconfig.json`.

## Runtime

- Node.js 24+ required per `README.md` ("Requires Node 24+ and npm"); active environment is Node v24.22.3 / npm 11.19.1.
- Browser runtime: any modern browser with ES2022, `localStorage`, Service Workers and PWA install support. There is no server-side runtime in production — the app is a static bundle.
- No `.nvmrc` or `.node-version` file present; the version floor is documented only in `README.md`.
- npm (lockfileVersion 3 at `package-lock.json`; committed).
- Install command documented in `README.md`: `npm ci` (or `npm install` on a fresh checkout).

## Frameworks

- React 19.3.1 (`package.json` dependencies) — UI library. Entry via `createRoot` + `StrictMode` in `src/main.tsx`. Components live in `src/components/` (`Dashboard.tsx`, `Onboarding.tsx`, `Settings.tsx`, `ShoppingList.tsx`, `WeekPlan.tsx`, `Dialog.tsx`).
- React DOM 19.3.1 (`package.json` dependencies) — browser rendering (`react-dom/client` in `src/main.tsx`).
- Vitest 5.1.2 (`package.json` devDependencies) — runner for unit and component tests. Configured in `vite.config.ts` (`test.environment: 'jsdom'`, `setupFiles: ['tests/setup.ts']`); globals typed via `types: ["vitest/globals", ...]` in `tsconfig.json`.
- @testing-library/react 16.3.3, @testing-library/user-event 14.6.13, @testing-library/jest-dom 8.0.0 (`package.json` devDependencies) — component rendering, interaction and DOM assertions. `@testing-library/jest-dom/vitest` imported in `tests/setup.ts`.
- jsdom 31.0.1 (`package.json` devDependencies) — DOM environment for tests.
- node:test / node:assert — used by `tests/pipeline.test.mjs`; that file aliases `test` to Vitest's `it` when `process.env.VITEST` is set so the same test file works under both harnesses.
- Vite 8.3.8 (`package.json` devDependencies) — dev server and production bundler. Config in `vite.config.ts`; `defineConfig` is imported from `vitest/config` so test and build config share one file.
- @vitejs/plugin-react 6.3.0 (`package.json` devDependencies) — React JSX transform / Fast Refresh, registered in `vite.config.ts`.
- vite-plugin-pwa 2.0.0 (`package.json` devDependencies) — generates `dist/manifest.webmanifest` and `dist/sw.js` with `registerType: 'autoUpdate'`. Manifest values (name, icons, theme) are defined inline in `vite.config.ts`.
- TypeScript compiler via `tsc -b` — `npm run build` type-checks before Vite builds. Compiler options in `tsconfig.json`: `target: ES2022`, `module: ESNext`, `moduleResolution: bundler`, `jsx: react-jsx`, `strict: true`, `noEmit: true`, `skipLibCheck: true`, incremental build info at `node_modules/.tmp/tsconfig.tsbuildinfo`.

## Key Dependencies

- react 19.3.1 / react-dom 19.3.1 — the only two runtime dependencies in `package.json`; the entire UI depends on them.
- vite 8.3.8 — powers `npm run dev`, `npm run build` and `npm run preview`.
- vite-plugin-pwa 2.0.0 — responsible for the offline/installable behavior described in `README.md` ("Offline / PWA notes"); changing its config changes caching and update semantics.
- typescript 7.0.2 — `strict` type checking gates every build.
- vitest 5.1.2 + jsdom 31.0.1 + @testing-library/* — the complete test stack; there is no separate assertion library beyond Vitest's built-in `expect` and jest-dom matchers.
- Node built-ins only for the data pipeline: `node:fs`, `node:path` in `scripts/refresh-data.mjs`; `node:child_process`, `node:assert/strict`, `node:test` in `tests/pipeline.test.mjs`. `scripts/csv.mjs` is a hand-written, dependency-free CSV parser.
- No backend framework, ORM, HTTP client, state-management library or CSS framework is present.

## Configuration

- No `.env`, `.env.*` or other environment-config files exist; the app needs no secrets or runtime env vars. `README.md` documents that there is "no backend, no account and no runtime price API".
- Key user-facing configuration is persisted at runtime in `localStorage` under key `meal-planner` (version 1) by `src/lib/storage.ts`, not via environment variables.
- Data-refresh configuration is CLI-flag based in `scripts/refresh-data.mjs`: `--input-dir` (default `data/pricecatcher`), `--output` (default `src/data/generated/prices.json`), `--window-days` (default `30`), plus `--help`. Example invocation in `README.md`.
- `package.json` scripts: `dev` = `vite`, `build` = `tsc -b && vite build`, `preview` = `vite preview`, `test` = `vitest run`, `refresh-data` = `node scripts/refresh-data.mjs`.
- `tsconfig.json`, `vite.config.ts`, `index.html`. No ESLint, Prettier, Biome or other lint/format config detected. No CI/CD or deployment config detected.
- `src/vite-env.d.ts` provides Vite client typings. `.gitignore` excludes `node_modules/`, `dist/` and `.superpowers/`; the generated price snapshot is deliberately committed.

## Platform Requirements

- Node 24+, npm (`README.md`); Node v24.22.3 / npm 11.19.1 in the current environment.
- No database, service credentials, API keys or network access needed for normal development/tests — `src/data/generated/prices.json` is committed. Refreshing price data requires manually downloading three ~40 MB bulk CSVs (see `README.md`, `scripts/refresh-data.mjs`); the script never downloads them itself.
- Static hosting for the contents of `dist/`: `index.html`, `manifest.webmanifest`, icons (`favicon.svg`, `icon-192.png`, `icon-512.png`), generated `sw.js` and bundled JS/CSS. No server, backend, database or runtime API is required; any static file host works.
- HTTPS is needed for Service Worker / PWA install in real browsers (standard browser constraint; not enforced by repo config).

<!-- GSD:stack-end -->

<!-- GSD:conventions-start source:CONVENTIONS.md -->

## Conventions

## Naming Patterns

- React components: PascalCase `.tsx` in `src/components/` — `src/components/Dashboard.tsx`, `src/components/Dialog.tsx`, `src/components/Onboarding.tsx`, `src/components/Settings.tsx`, `src/components/ShoppingList.tsx`, `src/components/WeekPlan.tsx`. App shell is `src/App.tsx`; browser entry is `src/main.tsx`.
- Library modules: camelCase `.ts` in `src/lib/` — `src/lib/basket.ts`, `src/lib/catalog.ts`, `src/lib/nutrition.ts`, `src/lib/packs.ts`, `src/lib/plan.ts`, `src/lib/profile.ts`, `src/lib/storage.ts`, `src/lib/types.ts`.
- Data modules: lowercase or kebab-case `.ts` in `src/data/` — `src/data/recipes.ts`, `src/data/nutrition.ts`, `src/data/item-aliases.ts`, plus the committed generated snapshot `src/data/generated/prices.json` (generated by `scripts/refresh-data.mjs`; do not hand-edit).
- Scripts: kebab-case `.mjs` in `scripts/` — `scripts/refresh-data.mjs`, `scripts/csv.mjs`.
- Tests: `<basename>.test.ts` for lib/data modules (`tests/plan.test.ts`, `tests/basket.test.ts`, `tests/storage.test.ts`, `tests/nutrition.test.ts`, `tests/catalog.test.ts`, `tests/profile.test.ts`), `<basename>.test.tsx` for components (`tests/dashboard.test.tsx`, `tests/weekplan.test.tsx`, `tests/onboarding.test.tsx`, `tests/settings.test.tsx`, `tests/shoppinglist.test.tsx`, `tests/app.test.tsx`), and cross-cutting tests `tests/coverage.test.ts`, `tests/smoke.test.ts`, `tests/pipeline.test.mjs`. Global test setup lives in `tests/setup.ts`.
- camelCase, verb-first, descriptive: `calculateBudget` (`src/lib/profile.ts:31`), `generateWeekPlan` (`src/lib/plan.ts:283`), `buildBasket` (`src/lib/basket.ts:208`), `districtCatalog` (`src/lib/catalog.ts:64`), `slotCoverage` (`src/lib/catalog.ts:34`), `saveState`/`loadState` (`src/lib/storage.ts:104`, `src/lib/storage.ts:120`), `packGrams` (`src/lib/packs.ts:14`).
- Module-private helpers are plain `function` declarations kept unexported: `eligible`, `chooseMains`, `buildVariants`, `scaleDay`, `scoreWeek` (`src/lib/plan.ts:54-275`); `collectNeeds`, `collectOffers`, `bestChoice`, `candidateFor` (`src/lib/basket.ts:39-205`); `validate` (`src/lib/profile.ts:13`); `resolveKey`, `eligible` (`src/lib/catalog.ts:18`, `src/lib/catalog.ts:26`).
- Type guards prefixed `is`: `isRecord`, `hasNumbers`, `isNullableString`, `isEnum`, `isInRange`, `isProfile`, `isBudget`, `isWeekPlan`, `isBasket`, `isCheatLog`, `isAppState` (`src/lib/storage.ts:16-101`).
- Small pure helpers use `const` arrow functions: `normalise` (`src/lib/nutrition.ts:35`), `wrap`/`cheaper`/`round2` (`src/lib/basket.ts:34`, `src/lib/basket.ts:117`, `src/lib/basket.ts:50`), `titleCase` (`src/components/Settings.tsx:25`, `src/components/WeekPlan.tsx:22`), `asText`/`money` (`src/components/ShoppingList.tsx:12`, `src/components/ShoppingList.tsx:7`).
- React handlers/callbacks prefixed `handle`/`on`: `handlePlanChange`, `handleSettingsChange`, `persist`, `start` (`src/App.tsx:30-67`); prop callbacks `onChange`, `onComplete`, `onCancel`, `onConfirm` (`src/components/Dialog.tsx:3-12`, `src/components/Onboarding.tsx:26-28`).
- camelCase locals and state: `dayTarget`, `plannedDays`, `chosen`, `targetMiss` (`src/lib/plan.ts:299-360`); `bestSingle`, `bestPair`, `unpricedSet`, `priceable` (`src/lib/basket.ts:213-254`); `viewPlan`, `cheatDay`, `cheatLog`, `kcalInput`, `pendingDay` (`src/components/WeekPlan.tsx:47-59`).
- Module-level constants use UPPER_SNAKE_CASE: `STORAGE_KEY`, `STATE_VERSION` (`src/lib/storage.ts:3-4`), `ACTIVITY_FACTORS` (`src/lib/profile.ts:4`), `WEEKDAYS`, `SLOTS`, `BASE_FACTORS`, `WIDE_FACTORS`, `MAX_VARIANTS`, `TOLERANCE`, `SUPPER_CAP`, `STEP_LIMIT` (`src/lib/plan.ts:16-25`), `MIXED_DISCOUNT`, `EPSILON` (`src/lib/basket.ts:31-32`), `NO_DATA_NOTE` (`src/lib/catalog.ts:7`), `ITEM_ALIASES` (`src/data/item-aliases.ts:7`), `RECIPES` (`src/data/recipes.ts:447`), `EMPTY_CHEAT_LOG` (`src/App.tsx:18`), `STATUS_LABEL` (`src/components/Dashboard.tsx:6`, `src/components/WeekPlan.tsx:12`), `CHEAT_STYLE`, `FOCUSABLE` (`src/components/Dialog.tsx:14`, `src/components/Dialog.tsx:17`), `TARGET_BMI` (`src/components/Dashboard.tsx:4`).
- Fixed literal arrays use `as const`: `SEXES`, `ACTIVITIES`, `WEEKDAYS` (`src/lib/storage.ts:32-36`), `DAYS` (`tests/basket.test.ts:14-16`). Mutable domain lists are typed arrays: `const WEEKDAYS: Weekday[]` (`src/lib/plan.ts:16`, `src/components/Onboarding.tsx:18`).
- PascalCase names. Closed sets are unions of string literals: `Sex`, `ActivityLevel`, `Weekday`, `MealSlot`, `ProteinFamily`, `WeekPlanStatus` (`src/lib/types.ts:1-27`, `src/lib/types.ts:86`). Multi-word members are camelCase (`'veryActive'` in `src/lib/types.ts:8`, `'redMeat'` in `src/lib/types.ts:27`).
- Data shapes are interfaces: `Profile`, `Budget`, `IngredientAmount`, `Recipe`, `PlannedMeal`, `PlannedDay`, `WeekPlan`, `PriceRecord`, `PremisePrice`, `PriceData`, `DistrictCatalog`, `BasketLine`, `StoreBasket`, `Basket` (`src/lib/types.ts`), plus `AppState` (`src/lib/storage.ts:7`) and `SlotCoverage` (`src/lib/catalog.ts:10`).
- Component props are `<Component>Props` interfaces declared in the same file: `DashboardProps` (`src/components/Dashboard.tsx:21`), `DialogProps` (`src/components/Dialog.tsx:3`), `OnboardingProps` (`src/components/Onboarding.tsx:26`), `SettingsProps` (`src/components/Settings.tsx:33`), `ShoppingListProps` (`src/components/ShoppingList.tsx:37`), `WeekPlanViewProps` (`src/components/WeekPlan.tsx:32`).
- Internal algorithm state uses non-exported interfaces: `MealOption`, `DayResult`, `WeekResult`, `Template` (`src/lib/plan.ts:27-48`); `Offer`, `Choice`, `Assignment`, `Candidate` (`src/lib/basket.ts:8-29`).
- Keyed maps use `Record<K, V>`: `Record<ActivityLevel, number>` (`src/lib/profile.ts:4`), `Record<Weekday, number>` (`src/lib/storage.ts:13`), `Record<MealSlot, Recipe[]>` (`src/lib/plan.ts:291`), `Record<WeekPlanStatus, string>` (`src/components/Dashboard.tsx:6`).
- Use `import type` for type-only imports, kept separate from value imports — `src/App.tsx:14-15`, `src/lib/basket.ts:4-6`, `src/lib/catalog.ts:3-5`, `src/components/WeekPlan.tsx:5-7`. Use utility types `Pick<>`/`Omit<>` where appropriate: `recipeKcal(recipe: Pick<Recipe, 'ingredients'>)` (`src/lib/nutrition.ts:27`), `RecipeTemplate = Omit<Recipe, 'kcalPerServing'>` (`src/data/recipes.ts:4`).

## Code Style

- No Prettier, ESLint, Biome, or EditorConfig config exists in the repo; formatting is hand-maintained but consistent.
- Two-space indentation; single quotes for TypeScript strings; semicolons; trailing commas in multiline literals and parameter lists; strict equality (`===`, `!==`); double quotes for JSX attributes.
- Long messages are built with `+` string concatenation across lines (`src/lib/profile.ts:54-61`, `src/lib/plan.ts:123-135`, `src/lib/plan.ts:355-359`, `src/components/Dialog.tsx:14-15`). Boolean guards are chained across lines with `&&` (`src/lib/storage.ts:46-56`).
- Most lines are ≤100 characters; JSX and test assertions occasionally run longer.
- Explicit return type annotations on exported functions and most helpers — `export function calculateBudget(profile: Profile): Budget` (`src/lib/profile.ts:31`), `export function gramsForUnit(name: string, unit: string): number | null` (`src/lib/nutrition.ts:43`), `export function saveState(state: AppState): void` (`src/lib/storage.ts:104`).
- `??` for defaults, `?.` for optional access, `!` for non-null assertions where an earlier check guarantees presence (`src/lib/basket.ts:177`, `src/lib/plan.ts:342`), `as` casts for `Object.fromEntries` results (`src/lib/plan.ts:289-291`, `src/lib/catalog.ts:39-41`).
- No lint script or config. `npm run build` (`package.json:8`) runs `tsc -b && vite build`; strict type-checking is the only automated static gate. `tsconfig.json:8` sets `"strict": true`, with `"noEmit": true`, `"target": "ES2022"`, `"jsx": "react-jsx"`, `"moduleResolution": "bundler"`, and `"types": ["vitest/globals", "@testing-library/jest-dom"]` so test globals and jest-dom matchers type-check.

## Import Organization

- None. Every import is relative (`./`, `../`); `tsconfig.json` defines no `paths` aliases.

## Error Handling

- Domain validation throws `new Error` with field-specific, actionable messages. `validate` in `src/lib/profile.ts:13-24` throws `Invalid age: expected 18-59, got ...`, `Invalid heightCm: ...`, `Invalid weightKg: ...`; `calculateBudget` throws `Invalid activity: ...` (`src/lib/profile.ts:34-37`).
- Missing lookup data throws explicitly: `ingredientKcal` and `purchaseGrams` throw `No nutrition entry for ingredient: ...` (`src/lib/nutrition.ts:6-24`); `scaleDay` throws `No gram scaling options available for a planned day` (`src/lib/plan.ts:258`).
- Persistence failures are wrapped with cause chaining: `saveState` throws `Could not save your plan locally: ...`, distinguishing `QuotaExceededError`/code 22 from blocked storage, via `new Error(message, { cause })` (`src/lib/storage.ts:104-117`).
- Unparseable pack units are not errors: `packGrams` (`src/lib/packs.ts:14-21`) and `gramsForUnit` (`src/lib/nutrition.ts:43-58`) return `null`; `bestChoice` (`src/lib/basket.ts:126-127`), `candidateFor` (`src/lib/basket.ts:186-205`) and `buildBasket` (`src/lib/basket.ts:215-225`) return `null`/populate `unpriced` so the UI can report skipped ingredients rather than guessing a price.
- Corrupt, stale or structurally invalid persisted state resets silently: `loadState` returns `null` for missing, unparseable or invalid payloads, guarded by `isAppState` (`src/lib/storage.ts:92-131`).
- UI normalizes thrown values with `cause instanceof Error ? cause.message : String(cause)` (`src/App.tsx:37`, `src/components/Onboarding.tsx:74`, `src/components/Settings.tsx:77`).
- Expected validation failure during live previews uses an empty `catch {}` with an explanatory comment — BMI preview in `src/components/Onboarding.tsx:53-58` and `src/components/Settings.tsx:51-56`.
- Fail-soft behavior is deliberate: clipboard failure sets a status message (`src/components/ShoppingList.tsx:49-60`); exceeding the cheat limit is reported in a `role="status"` message, never blocked (`src/components/WeekPlan.tsx:71-86`, `src/components/WeekPlan.tsx:172-176`).

## Logging

- User-facing status/error text is rendered into React elements with `role="alert"` or `role="status"`: storage error (`src/App.tsx:90`), validation errors (`src/components/Onboarding.tsx:147`, `src/components/Settings.tsx:161`), copy/print status (`src/components/ShoppingList.tsx:135`), cheat overage and weekly warnings (`src/components/WeekPlan.tsx:173`, `src/components/WeekPlan.tsx:215`).
- Validation messages clear as soon as a field is edited: `edited()` (`src/components/Onboarding.tsx:60-61`) and `update()` (`src/components/Settings.tsx:63-66`).

## Comments

- JSDoc block comments capture domain rules, invariants and the "why" rather than restating code. Examples: budget derivation (`src/lib/profile.ts:26-30`), backtracking rotation and step cap (`src/lib/plan.ts:62-67`), deterministic templates (`src/lib/plan.ts:161`), gram scaling (`src/lib/plan.ts:199`), fallback ladder and provenance (`src/lib/catalog.ts:57-63`), basket coverage rule (`src/lib/basket.ts:121-125`, `src/lib/basket.ts:181-185`, `src/lib/basket.ts:221-222`), persistence rationale (`src/lib/storage.ts:6`, `src/lib/storage.ts:92`, `src/lib/storage.ts:103`, `src/lib/storage.ts:119`), curated nutrition (`src/data/nutrition.ts:1-5`), verbatim price display (`src/components/ShoppingList.tsx:11`, `src/components/ShoppingList.tsx:41-44`), dialog accessibility (`src/components/Dialog.tsx:17-20`).
- Inline `//` comments explain subtle decisions: no-overshoot proof for pack combination (`src/lib/basket.ts:145-146`), `targetMiss` wording (`src/lib/plan.ts:321`), view remount rationale (`src/App.tsx:25-26`, `src/App.tsx:61-62`), stale-closure prevention with `cancelRef` (`src/components/Dialog.tsx:26-27`), reload-as-source-of-truth in tests (`tests/app.test.tsx:41`).
- Test files open with a short header comment identifying the file or its purpose (`tests/profile.test.ts:1`, `tests/dashboard.test.tsx:1`, `tests/coverage.test.ts:1-3`, `tests/app.test.tsx:1`, `tests/settings.test.tsx:1`) and document why fixtures are derived from the committed snapshot (`tests/nutrition.test.ts:9-10`, `tests/shoppinglist.test.tsx:13-14`, `tests/storage.test.ts:12`).
- JSDoc is used on exported functions and non-obvious helpers, not on trivial code — e.g. `/** Throws an actionable message so the UI can explain why persistence failed. */` (`src/lib/storage.ts:103`), `/** BMI 22 is the planner's target, per the Malaysian RNI reference weight. */` (`src/components/Dashboard.tsx:3`), `/** Same 1% tolerance as the planner, applied to planned kcal + the cheat log. */` (`src/components/WeekPlan.tsx:26`).
- Inline field docs inside interfaces: `/** Non-calorie planning limitations ... */` (`src/lib/types.ts:95`), `/** Raw/purchased grams needed per gram of edible prepared food (default 1). */` (`src/data/nutrition.ts:9`), `/** At least one fully priceable template exists for every meal slot. */` (`src/lib/catalog.ts:13`).

## Function Design

## Module Design

<!-- GSD:conventions-end -->

<!-- GSD:architecture-start source:ARCHITECTURE.md -->

## Architecture

## System Overview

```text

```

## Component Responsibilities

| Component | Responsibility | File |
|-----------|----------------|------|
| Browser mount | Creates React root in `#root`, installs `StrictMode`, imports global CSS | `src/main.tsx` |
| App orchestrator | Owns the single `AppState`, runs the pipeline, persists state, remounts `WeekPlanView` via a key | `src/App.tsx` |
| Onboarding form | Collects every `Profile` field with a live BMI preview and validation | `src/components/Onboarding.tsx` |
| Dashboard | Renders headline metrics, the Met/Over/Under status ring, and all safety/planning caveats | `src/components/Dashboard.tsx` |
| WeekPlanView | Renders seven day cards, cheat-day kcal logging, weekly roll-up, and confirmed cheat-day moves | `src/components/WeekPlan.tsx` |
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

- No backend, no HTTP client, no runtime fetch: all price data arrives as a bundled JSON import.
- Pure domain functions in `src/lib/` with no React or DOM awareness (except `storage.ts`, the
- Single top-level state object (`AppState` in `src/lib/storage.ts:5`) persisted as one atomic
- Deterministic planning: recipes selected by offsets and cached gram-scaling options; the same
- Data provenance is propagated through the result objects (`DistrictCatalog.note`,

## Layers

- Purpose: Mount React and own all application state.
- Location: `index.html`, `src/main.tsx`, `src/App.tsx`
- Contains: HTML mount point, React root, single `useState` for `AppState`, orchestration callbacks.
- Depends on: components, `src/lib/` functions, `src/data/recipes.ts`, `src/data/generated/prices.json`.
- Used by: the browser only.
- Purpose: Render read-only projections of domain results and forward user intent upward.
- Location: `src/components/`
- Contains: functional React components with local `useState`/`useEffect`, typed `*Props` interfaces,
- Depends on: `src/lib/types.ts`, `src/lib/profile.ts` (BMI preview), `src/lib/plan.ts` and
- Used by: `src/App.tsx`.
- Purpose: All business rules — budget, catalogue selection, planning, basket, persistence, types.
- Location: `src/lib/`
- Contains: pure functions plus the `storage.ts` browser boundary.
- Depends on: `src/data/` tables and its own `types.ts`.
- Used by: `src/App.tsx`, UI components, and the test suite.
- Purpose: Curated, immutable inputs bundled into the client.
- Location: `src/data/`
- Contains: recipe templates, nutrition table, item aliases, generated price snapshot.
- Depends on: `src/lib/nutrition.ts` and `src/lib/types.ts` (`src/data/recipes.ts` imports
- Used by: domain layer and several UI components.
- Purpose: Turn the large public CSV datasets into the committed compact snapshot.
- Location: `scripts/`
- Contains: `refresh-data.mjs` (Node CLI, not part of the browser bundle) and `csv.mjs`.
- Depends on: local CSV files supplied via `--input-dir`.
- Used by: `npm run refresh-data` only; output is `src/data/generated/prices.json`.

## Data Flow

### Primary Request Path (fresh onboarding → plan → basket)

### Secondary Flow: cheat-day kcal logging

### Secondary Flow: settings regeneration

### Secondary Flow: build-time data refresh

- One persisted `AppState` in `src/App.tsx`, versioned via `STATE_VERSION = 1` and guarded field
- Transient component-local state in `src/components/WeekPlan.tsx`, `Settings.tsx`,
- No global store, context, reducer library, or server cache; callbacks are the only upward channel.

## Key Abstractions

- Purpose: define and validate the entire offline-restorable snapshot.
- Examples: `src/lib/storage.ts`, `src/App.tsx`.
- Pattern: discriminated version field plus `isProfile`/`isBudget`/`isWeekPlan`/`isBasket`/
- Purpose: name every shape exchanged between UI, domain and data.
- Examples: `Profile`, `Budget`, `Recipe`, `PlannedDay`, `WeekPlan`, `PriceData`,
- Pattern: plain TypeScript interfaces/unions imported with `import type`.
- Purpose: describe halal meals without hardcoding calories.
- Examples: `templates` in `src/data/recipes.ts:13`, `recipeKcal` in `src/lib/nutrition.ts:27`.
- Pattern: `RecipeTemplate = Omit<Recipe, 'kcalPerServing'>`; kcal is computed from the nutrition
- Purpose: bridge canonical ingredient names to multiple priced pack sizes.
- Examples: `ITEM_ALIASES`, `ALIAS_GRAMS_PER_UNIT` in `src/data/item-aliases.ts`; consumed by
- Pattern: `Record<string, number[]>` plus per-unit gram overrides; unknown units are reported as
- Purpose: choose gram scalings that land near the daily target without randomness.
- Examples: `chooseMains`, `buildVariants`, `optionsFor`, `scaleDay`, `scoreWeek` in
- Pattern: bounded backtracking (`STEP_LIMIT = 20000`) with caching (`Map<Recipe, MealOption[]>`)
- Purpose: always show prices with honest provenance.
- Examples: `districtCatalog` in `src/lib/catalog.ts:64`.
- Pattern: exact district → another complete district in the same state → all districts aggregated

## Entry Points

- Location: `index.html` → `src/main.tsx` → `src/App.tsx`
- Triggers: static hosting of `dist/` (or `npm run dev`).
- Responsibilities: mount, hydrate persisted state, run pipeline, render the four main views.
- Location: `scripts/refresh-data.mjs` (`main()` at line 313), helper `scripts/csv.mjs`.
- Triggers: `npm run refresh-data`.
- Responsibilities: produce `src/data/generated/prices.json`.
- Location: `vite.config.ts` (`VitePWA`, `registerType: 'autoUpdate'`), output in `dist/` including
- Triggers: `npm run build`.
- Location: `tests/*.test.ts`, `tests/*.test.tsx`, `tests/pipeline.test.mjs`, with
- Triggers: `npm test`.

## Architectural Constraints

- **No backend / no runtime network:** prices are a build-time snapshot imported from
- **Synchronous domain core:** all functions in `src/lib/` are pure and synchronous; the only
- **Single storage boundary:** only `src/lib/storage.ts` touches `localStorage`, under key
- **Global state:** one `AppState` in `src/App.tsx`; no module-level mutable singletons elsewhere
- **Circular imports:** none detected. The dependency chain `src/lib/catalog.ts` →
- **Determinism:** recipe choice depends only on offsets, catalogue contents and budget values;
- **Offline PWA:** service worker auto-updates (`skipWaiting`/`clientsClaim`) per `vite.config.ts`;

## Anti-Patterns

### Data layer importing from the domain layer

### UI components importing the entire price snapshot directly

### Duplicated constants and helper logic

### Local state duplicating domain state

## Error Handling

- Validation throws in `validate()` (`src/lib/profile.ts:31`) and in `ingredientKcal`/
- `saveState` throws a user-facing message distinguishing quota-exceeded from blocked storage
- `loadState` silently returns `null` for missing, corrupt, incompatible or structurally invalid
- Planner limitations become data: `WeekPlan.targetMiss`, `WeekPlan.warnings` and
- Unpriceable packs/units are skipped and reported (`Basket.unpriced`) instead of guessed

## Cross-Cutting Concerns

<!-- GSD:architecture-end -->

<!-- GSD:skills-start source:skills/ -->

## Project Skills

No project skills found. Add skills to any of: `.claude/skills/`, `.agents/skills/`, `.cursor/skills/`, `.github/skills/`, or `.codex/skills/` with a `SKILL.md` index file.
<!-- GSD:skills-end -->

<!-- GSD:workflow-start source:GSD defaults -->

## GSD Workflow Enforcement

Before using Edit, Write, or other file-changing tools, start work through a GSD command so planning artifacts and execution context stay in sync.

Use these entry points:
- `/gsd-fast` for a trivial task inline, with no subagents and no PLAN.md
- `/gsd-quick` for small fixes, doc updates, and ad-hoc tasks
- `/gsd-debug` for investigation and bug fixing
- `/gsd-execute-phase` for planned phase work

Do not make direct repo edits outside a GSD workflow unless the user explicitly asks to bypass it.
<!-- GSD:workflow-end -->

<!-- GSD:profile-start -->

## Developer Profile

> Profile not yet configured. Run `/gsd-profile-user` to generate your developer profile.
> This section is managed by `generate-claude-profile` -- do not edit manually.
<!-- GSD:profile-end -->
