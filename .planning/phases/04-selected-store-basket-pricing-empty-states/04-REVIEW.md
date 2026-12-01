---
phase: 04-selected-store-basket-pricing-empty-states
reviewed: 2026-12-01T09:00:47Z
depth: standard
files_reviewed: 10
files_reviewed_list:
  - src/App.tsx
  - src/components/ShoppingList.tsx
  - src/lib/basket.ts
  - src/lib/types.ts
  - src/styles.css
  - tests/app.test.tsx
  - tests/basket.test.ts
  - tests/coverage.test.ts
  - tests/settings.test.tsx
  - tests/shoppinglist.test.tsx
findings:
  critical: 0
  warning: 1
  info: 4
  total: 5
  necessity: 1
status: issues_found
---

# Phase 4: Code Review Report

**Reviewed:** 2026-12-01T09:00:47Z
**Depth:** standard
**Files Reviewed:** 10
**Status:** issues_found

## Summary

Reviewed all 10 in-scope files against the locked decisions D-01…D-07 in `04-CONTEXT.md` and the approved `04-UI-SPEC.md`, cross-referencing the imported modules (`shops.ts`, `storage.ts`, `catalog.ts`, `nutrition.ts`, `packs.ts`, `display.ts`, `price-data.ts`) and the real 2,137-premise snapshot. `npx vitest run` is green (24 files, 235 tests) and `npx tsc -b` passes, but neither gates the two issues below: the D-02 selected-source estimate branch cannot be reached from any production code path, and the rendered-basket legacy fallbacks guard state that no caller can supply. No security issues, crashes, or data-loss risks were found — all state writes go through `saveState` under one key, all external labels are React-escaped text, there is no `eval`/network/`innerHTML`, and the empty/error states are ordered so no misleading total is shown. Necessity review was performed at standard depth.

## Narrative Findings (AI reviewer)

## Warnings

### WR-01: D-02 "average from your selected shops" estimate can never be emitted

**File:** `src/lib/basket.ts:304-347` (supporting: `src/lib/basket.ts:137-138`, `src/components/ShoppingList.tsx:32-36`)
**Issue:** Locked decision D-02 (`04-CONTEXT.md:18`) and the approved contract (`04-UI-SPEC.md:94,126,138`; `04-VALIDATION.md:56`) require that when a ticked shop lacks an ingredient, the app shows an estimate averaged across the *selected* shops that stock it, labelled `estimated — average from your selected shops` (`estimateSource: 'selected'`). `buildBasket` makes that branch unreachable:

- `confirmedNames` (`:304-307`) classifies any ingredient with a usable pack at **any** ticked shop as confirmed, and `candidateFor` (`:307-316`) assigns it to the cheapest ticked stocker. `bestChoice` returns non-null whenever `offers.length > 0 && need > 0` (`:138`), so an ingredient stocked by even one selected shop is never estimated.
- The estimate loop (`:318-331`) therefore only sees ingredients that **no** ticked shop stocks, so `selectedPool` (`:325-326`) is empty and `estimateSource` is unconditionally `'area'` (`:330`). The only other case, `need <= 0`, makes `bestChoice` return `null` at both `:138` and `:336`, so no `'selected'` line is produced there either. The comment at `:322-324` explicitly concedes this.
- A runtime probe confirms all three reachable cases: both ticked → confirmed at the stocking shop; only the stocking shop ticked → confirmed; only the non-stocking shop ticked → `estimated: true, estimateSource: 'area'`.

The D-02 label is exercised only by a hand-built component fixture (`tests/shoppinglist.test.tsx:252-267`); no `buildBasket` test asserts a `'selected'` source. Users therefore never see a state the phase's validation map lists as required. This is a deliberate reconciliation in `04-RESEARCH.md` A1 (preserving `Σ subtotals = grand total` and X-counted-once), so the arithmetic itself is sound — the gap is that the approved UI promise is not implemented and the dead branch is retained as if it were.

**Fix:** Pick one and make code, spec, and tests agree:
```ts
// Option A — actually emit D-02 within the arithmetic-safe model:
// when only a strict subset of ticked shops stocks the ingredient, keep it
// counted once on the deterministic host store, but price it from the
// selected stockers' average and set estimateSource = 'selected'.
// Then add a buildBasket test with shops [stocks, lacks] both ticked that
// asserts estimateSource === 'selected' (not just a ShoppingList fixture).

// Option B — accept A1 and stop promising D-02:
// delete the unreachable selectedPool/estimateSource='selected' branch
// (basket.ts:325-326,330) and amend 04-CONTEXT.md D-02 / 04-UI-SPEC.md:94,138
// and 04-VALIDATION.md:56 so the UI does not advertise a label the app
// can never render.
```

## Info

### IN-01: `estimateLabel` silently asserts "area" for an unknown estimate source

**File:** `src/components/ShoppingList.tsx:32-36`
**Issue:** `BasketLine.estimateSource` is optional (`src/lib/types.ts:213`), and `estimateLabel` returns the area-shops label for both `'area'` and `null`/`undefined`. Any estimated line lacking an explicit source is presented as a definite claim that the average came from area shops — potentially false. `buildBasket` always sets the field today (`src/lib/basket.ts:313,346`), so this is a latent hazard rather than a live defect.
**Fix:** Add a neutral third branch, e.g. `return source === 'selected' ? ... : source === 'area' ? ... : 'estimated — average price';`, and consider a discriminated `BasketLine` type that makes `estimateSource` mandatory whenever `estimated` is true.

### IN-02: `App.tsx` hardcodes the state version instead of using `STATE_VERSION`

**File:** `src/App.tsx:77,116`
**Issue:** Both writes use the literal `version: 2`, while `src/lib/storage.ts:4` exports `STATE_VERSION = 2` as the single source of truth used by `isAppState` (`:111`) and `migrateLegacy` (`:152`). A future version bump would leave App persisting a version the loader rejects, silently resetting user plans on reload.
**Fix:** `import { loadState, saveState, STATE_VERSION } from './lib/storage';` and write `version: STATE_VERSION` in both `persist` calls (typing `AppState.version` as `typeof STATE_VERSION` keeps them in lockstep).

### IN-03: Summary and store typography deviate from the approved UI-SPEC

**File:** `src/styles.css:34-36,66-72,383-385`
**Issue:** `04-UI-SPEC.md:60` prescribes store name 16px/600, address / `as of` / estimate notes 14px/400, and summary labels 14px/600 with figures 16px/600, with 700 reserved for the inherited `.grand-total`. Implementation: `h2` is `1.2rem` with the browser's default 700 weight (inherited by `.store-card h2`), `.store-meta`/`.store-address`/`.price-date` inherit 16px/400, and `.summary-figures p` has only a margin (so "Confirmed:" and "Estimated:" render at 16px/400). The visual contract is not met even though copy and structure are.
**Fix:** Scope tokens rather than touching global `h2`, e.g.
```css
.store-card h2 { font-size: 1rem; font-weight: 600; }
.store-meta, .store-address, .price-date { font-size: .9rem; font-weight: 400; }
.summary-figures .label { font-size: .9rem; font-weight: 600; }
.summary-figures .value { font-size: 1rem; font-weight: 600; }
```
and split the combined `<p>Confirmed: {money(confirmed)}</p>` text into labelled spans, keeping `.grand-total` as the only 700.

### IN-04: Necessity — `sumLines` legacy-total fallback guards a state no caller can produce

**File:** `src/components/ShoppingList.tsx:38-44,135-136`
**Category:** necessity
**Issue:** The helper exists for "older baskets that predate the additive optional totals," but the only production caller (`src/App.tsx:48-55`) always passes the freshly derived result of `buildBasket`, which sets `confirmedTotal` and `estimatedTotal` unconditionally in both branches (`src/lib/basket.ts:44` for empty baskets, `:366-367` for priced ones). The persisted `state.basket` is deliberately never rendered (`src/App.tsx:74,104-107`), and no other source imports `ShoppingList` (grep confirms a single call site). Even the component tests supply both fields in every fixture. The premise the fallback defends against therefore cannot occur in this stack (phantom requirement / generality without instantiation).
**Fix:** Remove `sumLines` and read the totals directly (`basket.confirmedTotal ?? 0`, `basket.estimatedTotal ?? 0`), or narrow the rendered-basket type so both fields are required while keeping them optional only in the persisted `Basket` schema. If legacy rendering is truly intended, add a test that feeds a totals-less basket through the real App path; otherwise document that all rendered baskets are freshly derived.

---

_Reviewed: 2026-12-01T09:00:47Z_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: standard_
