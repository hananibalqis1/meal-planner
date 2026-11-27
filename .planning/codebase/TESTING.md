---
last_mapped_commit: cd927f88b6b9d84ccad3a0b25da91be6ddd28bec
last_mapped_at: 2026-11-27
---
# Testing Patterns

**Analysis Date:** 2026-11-27

## Test Framework

**Runner:**
- Vitest ^5.1.2 (`package.json:32`), configured inside `vite.config.ts:25-28` with `environment: 'jsdom'` and `setupFiles: ['tests/setup.ts']`. `npm test` runs `vitest run` (`package.json:10`).
- A second, Node-native runner is supported for the data pipeline: `tests/pipeline.test.mjs` uses `node:test` when executed with `node --test`, and Vitest's `it` when loaded by `npm test`. It selects between them via `const test = process.env.VITEST ? vitestIt : nodeTest` (`tests/pipeline.test.mjs:4-10`). Node 24+ is required (`README.md:10`).
- `tests/smoke.test.ts` is a harness sanity check (`expect(1 + 1).toBe(2)`).

**Assertion Library:**
- Vitest's built-in `expect` for all `.test.ts`/`.test.tsx` files, extended by `@testing-library/jest-dom/vitest` (`tests/setup.ts:1`) which provides `toBeInTheDocument`, `toHaveTextContent`, `toHaveValue`, `toHaveClass`, `toHaveFocus`, `toContainElement`, `toBeVisible`, etc.
- `node:assert/strict` (`assert.ok`, `assert.equal`, `assert.match`, `assert.deepEqual`) in `tests/pipeline.test.mjs:6`.
- DOM interaction helpers: `@testing-library/react` ^16.3.3 (`render`, `screen`, `within`, `cleanup`, `fireEvent`), `@testing-library/user-event` ^14.6.13, and `jsdom` ^31.0.1 (`package.json:22-28`).

**Run Commands:**
```bash
npm test                                     # run all tests once (vitest run)
npx vitest                                   # watch mode (not a package.json script)
npx vitest run tests/plan.test.ts            # run a single file
node --test tests/pipeline.test.mjs          # pipeline tests under Node's native runner
npm run build                                # tsc -b type-check (includes tests) + vite build
```
Note: `package.json:6-12` defines no dedicated watch or coverage script.

## Test File Organization

**Location:**
- Flat `tests/` directory, separate from `src/`. One test file per source module/component, plus cross-cutting tests. Test setup is `tests/setup.ts`; pipeline CSV fixtures are under `scripts/fixtures/pricecatcher/` and consumed indirectly via `scripts/refresh-data.mjs`.

**Naming:**
- `<module>.test.ts` for lib/data modules (`tests/profile.test.ts`, `tests/nutrition.test.ts`, `tests/plan.test.ts`, `tests/basket.test.ts`, `tests/catalog.test.ts`, `tests/storage.test.ts`), `<component>.test.tsx` for React components (`tests/dashboard.test.tsx`, `tests/onboarding.test.tsx`, `tests/weekplan.test.tsx`, `tests/settings.test.tsx`, `tests/shoppinglist.test.tsx`, `tests/app.test.tsx`), and `pipeline.test.mjs` for the Node/Vitest-hybrid pipeline test.

**Structure:**
```
tests/
├── setup.ts                 # global jest-dom matchers
├── smoke.test.ts            # harness sanity check
├── profile.test.ts          # calculateBudget pure math
├── nutrition.test.ts        # nutrition data integrity + conversions
├── plan.test.ts             # generateWeekPlan invariants
├── basket.test.ts           # buildBasket pack/store optimization
├── catalog.test.ts          # districtCatalog fallback ladder
├── storage.test.ts          # versioned localStorage validation
├── coverage.test.ts         # data-wide invariant across 165 districts
├── pipeline.test.mjs        # refresh-data.mjs against CSV fixtures (dual harness)
├── dashboard.test.tsx
├── onboarding.test.tsx
├── weekplan.test.tsx
├── settings.test.tsx
├── shoppinglist.test.tsx
└── app.test.tsx             # full persistence flow through App
```

## Test Structure

**Suite Organization:**
```typescript
// tests/profile.test.ts
import { describe, it, expect } from 'vitest';
import { calculateBudget } from '../src/lib/profile';
import type { Profile } from '../src/lib/types';

const base: Profile = { sex: 'male', age: 30, weightKg: 80, heightCm: 175,
  activity: 'moderate', cheatDay: 'sunday', state: 'Selangor', district: 'Petaling' };

describe('calculateBudget', () => {
  it('computes BMR, TDEE and the seven-day budget', () => {
    const b = calculateBudget(base);
    expect(b.bmr).toBe(1749);
    expect(b.tdee).toBe(2711);
    // ...
  });
  it('rejects implausible inputs without producing NaN', () => {
    expect(() => calculateBudget({ ...base, heightCm: 0 })).toThrow(/height/i);
  });
});
```

**Patterns:**
- Explicit named imports from `vitest` in every test file (`import { describe, it, expect }`, plus `vi`, `afterEach`, `beforeEach` as needed), even though `tsconfig.json:13` also registers `vitest/globals`.
- `describe` names the module/function under test (`describe('buildBasket')` in `tests/basket.test.ts:88`, `describe('districtCatalog')` in `tests/catalog.test.ts:58`, `describe('App state persistence')` in `tests/app.test.tsx:25`). `it` names are plain-language behavior descriptions, often with "never"/"reports"/"keeps" phrasing.
- Module-scope typed fixtures and factory helpers are declared above `describe` blocks (`budget`, `plan`, `basket` in `tests/storage.test.ts:7-48`; `base`, `budget`, `catalog` in `tests/plan.test.ts:12-20`; `basket` in `tests/shoppinglist.test.tsx:15-57`).
- Table-driven tests use `it.each`: `it.each<[string, unknown]>([...])('returns null when %s has the wrong type', ...)` validates each persisted field type (`tests/storage.test.ts:90-108`).
- Assertion messages are passed as the second argument to `expect` inside loops, so the failing case is identifiable: `expect(day.meals, `${state}/${district}/${day.day}`).toHaveLength(4)` (`tests/coverage.test.ts:46-49`), `expect(nutrition[i.name], `${r.id}: ${i.name}`).toBeDefined()` (`tests/nutrition.test.ts:53-55`).
- Data integrity tests derive expectations from the committed snapshot so a data refresh cannot leave stale copies behind (`AVAILABLE_CODES` in `tests/nutrition.test.ts:9-15`), while validation fixtures are deliberately hand-written (`tests/storage.test.ts:12`).
- Component tests query by accessible role/label rather than test IDs: `screen.getByRole('region', { name: /^BMI$/ })`, `screen.getByLabelText(/cheat kcal/i)`, scoped with `within(...)` (`tests/dashboard.test.tsx:23-31`, `tests/weekplan.test.tsx:36-41`, `tests/app.test.tsx:21-23`).

## Mocking

**Framework:** Vitest `vi` (`vi.fn`, `vi.spyOn`, `mockImplementationOnce`, `mockRestore`, `restoreAllMocks`) plus direct `Object.defineProperty` for browser globals. No module-level `vi.mock` is used anywhere in the suite.

**Patterns:**
```typescript
// tests/storage.test.ts:110-122 — spy with try/finally cleanup
const spy = vi.spyOn(Storage.prototype, 'setItem')
  .mockImplementationOnce(() => { throw new DOMException('full', 'QuotaExceededError'); });
try {
  expect(() => saveState(state)).toThrow(/could not save.*storage is full/i);
} finally {
  spy.mockRestore();
}

// tests/shoppinglist.test.tsx:97-102 — stub a browser API + spy on window
const writeText = vi.fn().mockResolvedValue(undefined);
Object.defineProperty(navigator, 'clipboard', {
  configurable: true, value: { writeText },
});
const print = vi.spyOn(window, 'print').mockImplementation(() => {});

// tests/onboarding.test.tsx:14 — callback spy
const fn = vi.fn();
render(<Onboarding onComplete={fn} />);
expect(fn).toHaveBeenCalledWith(expect.objectContaining({ cheatDay: 'wednesday', weightKg: 80 }));
```

**What to Mock:**
- Browser APIs whose behavior cannot otherwise be controlled: `localStorage.setItem` throwing a quota error (`tests/storage.test.ts:110-122`, `tests/app.test.tsx:68-78`), `navigator.clipboard.writeText` (`tests/shoppinglist.test.tsx:97-102`), `window.print` (`tests/shoppinglist.test.tsx:102`).
- Callbacks whose invocation arguments need assertion: `vi.fn()` for `onChange`/`onComplete` (`tests/onboarding.test.tsx:14`, `tests/settings.test.tsx:33`, `tests/weekplan.test.tsx:45`).
- Reset mocks between tests with `cleanup()` plus `vi.restoreAllMocks()` (`tests/shoppinglist.test.tsx:8-11`), `localStorage.clear()` (`tests/app.test.tsx:10-13`, `tests/settings.test.tsx:25-28`, `tests/storage.test.ts:50-51`), or an explicit `spy.mockRestore()` in `finally`.

**What NOT to Mock:**
- Domain modules and data. Tests import the real `calculateBudget` (`src/lib/profile.ts`), `districtCatalog` (`src/lib/catalog.ts`), `generateWeekPlan` (`src/lib/plan.ts`), `buildBasket` (`src/lib/basket.ts`), `RECIPES` (`src/data/recipes.ts`) and the committed `src/data/generated/prices.json` — including in component tests (`tests/settings.test.tsx:7-15`, `tests/weekplan.test.tsx:6-13`).
- Network or external services: the app has none; `tests/pipeline.test.mjs` runs the real `scripts/refresh-data.mjs` against local CSV fixtures in `scripts/fixtures/pricecatcher/`.

## Fixtures and Factories

**Test Data:**
```typescript
// tests/plan.test.ts:22-33 — minimal builder for degenerate-catalogue cases
function tinyRecipe(id: string, slot: MealSlot, proteinFamily: ProteinFamily, grams: number): Recipe {
  return { id, name: id, slots: [slot], proteinFamily,
    ingredients: [{ name: 'oats', grams }], note: 'test fixture',
    tags: ['test'], kcalPerServing: 0 };
}

// tests/basket.test.ts:18-81 — composable fixture factories
function ing(name: string, grams: number): IngredientAmount { return { name, grams }; }
function planWith(days: IngredientAmount[][]): WeekPlan { /* ... */ }
function item(itemCode: number, name: string, unit: string, price: number): PriceRecord { /* ... */ }
function premise(premiseCode: number, name: string, items: PriceRecord[]): PremisePrice { /* ... */ }
function catalogOf(premises: PremisePrice[], note = 'Prices from Selangor — Petaling.'): DistrictCatalog { /* ... */ }
```
Hand-written domain-typed fixtures appear in `tests/storage.test.ts:7-48`, `tests/dashboard.test.tsx:9-18`, `tests/settings.test.tsx:17-23`, `tests/shoppinglist.test.tsx:15-57`; legacy/malformed shapes are simulated with `as unknown as WeekPlan` (`tests/dashboard.test.tsx:56`) or by writing raw JSON directly to `localStorage` (`tests/storage.test.ts:69-104`).

**Location:**
- Fixtures and helpers are module-scope consts/functions inside each test file; there is no shared fixtures directory for unit tests. `tests/setup.ts` only imports global matchers. `scripts/fixtures/pricecatcher/` holds the CSV inputs used by `tests/pipeline.test.mjs` through `scripts/refresh-data.mjs`, which writes a temporary JSON file to `/tmp/opencode/meal-planner-prices-test.json` (`tests/pipeline.test.mjs:12-15`).

## Coverage

**Requirements:** None enforced. There is no `@vitest/coverage-*` dependency in `package.json`, no `coverage` block in `vite.config.ts`, and no thresholds. Coverage is effectively exercised through exhaustive invariants rather than metrics — e.g. `tests/coverage.test.ts` sweeps all 165 districts, and `tests/storage.test.ts:90-108` parameterizes every persisted field type.

**View Coverage:**
```bash
# Not available out of the box: no coverage provider is installed.
# Would require: npm i -D @vitest/coverage-v8
npx vitest run --coverage
```

## Test Types

**Unit Tests:**
- Pure math/data: `tests/profile.test.ts` (BMR/TDEE/budget/validation), `tests/nutrition.test.ts` (kcal, conversions, data integrity), `tests/plan.test.ts` (rotation, tolerance, supper cap, determinism, warnings), `tests/basket.test.ts` (pack selection, store comparison, coverage), `tests/catalog.test.ts` (fallback ladder, provenance), `tests/storage.test.ts` (schema validation).
- Data-wide invariant sweep: `tests/coverage.test.ts` asserts every district yields a fully priced four-meal week and non-empty basket or an explicit no-data note.

**Integration Tests:**
- `tests/app.test.tsx` — full onboarding → cheat-day move → reload → body-stat save flow relying on real `localStorage` as the only source of truth, plus a quota-exceeded persistence failure.
- `tests/settings.test.tsx` — Settings component in isolation (validation and confirm dialog) and through `App` with a pre-seeded persisted state.
- `tests/pipeline.test.mjs` — executes the real `scripts/refresh-data.mjs` against fixture CSVs and verifies filtering, median pricing, `asOf`, license metadata, and `parseCsv` from `scripts/csv.mjs`.

**Component Tests:**
- `tests/dashboard.test.tsx`, `tests/onboarding.test.tsx`, `tests/weekplan.test.tsx`, `tests/shoppinglist.test.tsx` render components with React Testing Library and assert via roles/labels, including keyboard behavior (Escape to cancel, Tab focus trapping in `Dialog`) verified in `tests/weekplan.test.tsx:72-88` and `tests/settings.test.tsx:57-69`.

**E2E Tests:**
- Not used — no Playwright/Cypress/framework installed. A manual offline/PWA check is documented in `README.md:110-113`.

## Common Patterns

**Async Testing:**
```typescript
// tests/app.test.tsx:26-39 — userEvent for realistic interaction flows
const user = userEvent.setup();
const { unmount } = render(<App />);
await user.click(screen.getByRole('button', { name: /start my plan/i }));
await user.selectOptions(week.getByLabelText(/cheat day/i), 'wednesday');
await user.click(week.getByRole('button', { name: /move and reset log/i }));
await user.type(week.getByLabelText(/cheat kcal/i), '2500');
expect(savedState().cheatLog.wednesday).toBe(2500);
unmount();
render(<App />); // simulate a browser reload
```
Simpler form interactions still use `fireEvent.change` directly (`tests/onboarding.test.tsx:16-25`). Component tests register `afterEach(cleanup)` (`tests/dashboard.test.tsx:7`, `tests/weekplan.test.tsx:15`) or a combined teardown that also clears `localStorage` (`tests/app.test.tsx:10-13`).

**Error Testing:**
```typescript
// tests/profile.test.ts:23-27 — thrown validation errors
expect(() => calculateBudget({ ...base, age: 0 })).toThrow(/age/i);

// tests/app.test.tsx:66-78 — surfaced persistence error via DOM
const spy = vi.spyOn(Storage.prototype, 'setItem')
  .mockImplementationOnce(() => { throw new DOMException('full', 'QuotaExceededError'); });
try {
  render(<App />);
  await user.click(screen.getByRole('button', { name: /start my plan/i }));
  expect(screen.getByRole('alert')).toHaveTextContent(/storage is full/i);
} finally { spy.mockRestore(); }
```
`tests/pipeline.test.mjs` asserts errors/data shape with `node:assert/strict`, e.g. `assert.ok(!premises.some(p => /Restoran/i.test(p.premiseType)))` (`tests/pipeline.test.mjs:17-23`).

---

*Testing analysis: 2026-11-27*
