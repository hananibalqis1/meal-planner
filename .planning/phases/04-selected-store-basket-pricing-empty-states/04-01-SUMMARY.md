---
phase: 04-selected-store-basket-pricing-empty-states
plan: 01
subsystem: pricing
tags: [basket, selected-store, useMemo, vitest, typescript, react]
requires:
  - phase: 03-area-shop-list-store-chooser
    provides: "Ephemeral selectedCodes and area premiseCodes resolution (shopsForCodes/shopsForArea)"
provides:
  - "Four-argument buildBasket restricted to selectedCodes ∩ areaShops with confirmed/estimated totals"
  - "Render-derived basket in App and one store section plus summary in ShoppingList"
  - "Named end-to-end and domain contract tests pinning D-01, D-04, D-06 and D-07"
affects: [04-selected-store-basket-pricing-empty-states]
actuals:
  tokens: 832
  tasks: 2
  commits: 2
tech-stack:
  added: []
  patterns:
    - "derive the rendered basket in useMemo from plan/catalog/selectedCodes/areaShops"
    - "additive optional Basket/BasketLine fields so isBasket and STATE_VERSION stay unchanged"
    - "price only the ticked premise codes resolved against the chosen area's shops"
key-files:
  created: []
  modified:
    - tests/app.test.tsx
    - tests/basket.test.ts
key-decisions:
  - "The replan base already carried the production implementation and most named tests; this execution verified the full contract and closed only the two missing named-test gaps."
  - "TDD RED was not fabricated for Task 2 because the behavior already shipped in the baseline; the fail-fast rule treats an unexpected GREEN as an existing feature."
  - "Reset the per-plan commit ledger to c9a9dd7 because the persisted ledger was stale from the superseded pre-replan run."
patterns-established:
  - "End-to-end pricing proof ticks exactly one shop and compares the rendered grand total with the rendered subtotal"
  - "Four-input immutability is pinned by frozen arrays and byte-for-byte JSON comparison"
requirements-completed: [BASKET-01]
coverage:
  - id: D1
    description: "buildBasket derives its pricing pool only from selectedCodes resolved against areaShops"
    requirement: BASKET-01
    verification:
      - kind: unit
        ref: "tests/basket.test.ts#selected: prices only the ticked subset and never widens (D-01)"
        status: pass
      - kind: unit
        ref: "tests/basket.test.ts#widen: a districtCatalog-widened premises list never feeds the pool (D-01)"
        status: pass
    human_judgment: false
  - id: D2
    description: "One ticked shop renders one store section whose subtotal equals a non-zero grand total"
    requirement: BASKET-01
    verification:
      - kind: integration
        ref: "tests/app.test.tsx#one ticked shop prices the basket end to end"
        status: pass
    human_judgment: false
  - id: D3
    description: "Store subtotals, grand total, confirmed and estimated totals are round2-exact, finite and non-negative"
    requirement: BASKET-01
    verification:
      - kind: unit
        ref: "tests/basket.test.ts#sums: subtotals, grand total, confirmed and estimated all round exactly"
        status: pass
    human_judgment: false
  - id: D4
    description: "Pure builder leaves plan, catalog, selectedCodes and areaShops unchanged and propagates unknown-ingredient errors"
    requirement: BASKET-01
    verification:
      - kind: unit
        ref: "tests/basket.test.ts#leaves plan, catalog, selectedCodes and areaShops byte-for-byte unchanged"
        status: pass
      - kind: unit
        ref: "tests/basket.test.ts#propagates a purchaseGrams failure for the App to catch"
        status: pass
    human_judgment: false
  - id: D5
    description: "Every ticked store is seeded with a subtotal and provenance survives ShoppingList rendering"
    requirement: BASKET-01
    verification:
      - kind: unit
        ref: "tests/basket.test.ts#renders every ticked store, including one with no assigned lines (RM 0.00)"
        status: pass
      - kind: unit
        ref: "npm test — 24 files / 237 tests passed"
        status: pass
    human_judgment: false
duration: 5min
completed: 2026-12-02
status: complete
plan_head_before: c9a9dd7011b78a2b4f150221bdd12765622ff986
plan_head_after: 79d34d26a8c155659b64e1fdf48573bbca6b50b7
---

# Phase 04 Plan 01: Selected-Store Basket Pricing Summary

**Four-argument `buildBasket` restricted to ticked premise codes, a render-derived basket in App, and named tests proving one shop's subtotal equals a non-zero grand total**

## Performance

- **Duration:** 5 min
- **Started:** 2026-12-02T13:02:00Z
- **Completed:** 2026-12-02T13:05:16Z
- **Tasks:** 2 of 2
- **Files modified:** 2 (tests only; production files already satisfied the replan contract)

## Accomplishments

- Added the tracer's named end-to-end test: start a plan, tick exactly one shop via the controlled checkbox, assert one `<article>` whose store subtotal equals a non-zero grand total, and assert no article for any unticked area shop.
- Added a domain test pinning the four-input purity contract: `plan`, `catalog`, `selectedCodes` and `areaShops` stay byte-for-byte unchanged across repeated frozen-input invocations.
- Verified every plan acceptance criterion directly: `buildBasket` four-argument signature at `src/lib/basket.ts:256`, `EstimateSource` at `src/lib/types.ts:200`, `STATE_VERSION = 2` at `src/lib/storage.ts:4`, and all additive `Basket`/`BasketLine` fields optional.
- Verified the named contract tests pass (selected-subset pool, no default-all, empty plan, exact arithmetic, every ticked store seeded, thrown-error propagation) and that every `buildBasket` call site uses the four-argument form.
- Wave gates green: `npm test` → 24 files / 237 tests; `npm run build` → strict TypeScript + Vite/PWA build succeeded. No persistence key, schema change or dependency was added.

## Task Commits

Each task was committed atomically:

1. **Task 1 (tracer): One ticked shop → one priced line → the user's grand total** - `c1d41c9` (test)
2. **Task 2: Lock the pool, arithmetic and additive type contract** - `79d34d2` (test)

**Plan metadata:** committed separately after this summary in the `docs(04-01)` metadata commit (see git log).

_Tracer feedback gate: `HUMAN_VERIFY_MODE=end-of-phase` with an automated-only `<verify>`; the verify was re-run end to end and passed — ⚡ Tracer verified end-to-end, expanding without a checkpoint._

## Files Created/Modified

- `tests/app.test.tsx` - added `one ticked shop prices the basket end to end` and a `moneyOf` helper that reads rendered money lines.
- `tests/basket.test.ts` - added `leaves plan, catalog, selectedCodes and areaShops byte-for-byte unchanged`.
- `.planning/phases/04-selected-store-basket-pricing-empty-states/deferred-items.md` - recorded out-of-scope warnings found during the full-suite gate.

Production files (`src/lib/basket.ts`, `src/lib/types.ts`, `src/App.tsx`, `src/components/ShoppingList.tsx`) were already at the replan base with the required contract and were verified, not rewritten.

## Decisions Made

- Kept the pre-existing production implementation intact rather than rewriting it: the plan's "keep" clauses describe the committed replan base, so the only missing deliverables were the two named tests.
- Did not fabricate a TDD RED commit for Task 2; the behavior and its named tests already existed, so the fail-fast rule treats the immediate green as proof the feature exists.
- Reset the stale per-plan commit ledger (from the superseded pre-replan run) to `c9a9dd7`, this execution's true base, so `commits: 2` is measured rather than narrated.

## Deviations from Plan

### Baseline already implemented

- **Found during:** Task 1 and Task 2 setup
- **Issue:** The four-argument builder, additive types, derived App basket, store-card/summary UI and all Task 2 behavior tests were already committed at the replan base (superseded pre-replan execution).
- **Fix:** Verified every acceptance criterion and added only the two genuinely missing named tests; no production file was modified.
- **Verification:** All task acceptance criteria PASS; full suite 237 tests; strict build green.
- **Impact:** No scope creep; the plan is fully covered without duplicating shipped code.

### TDD RED step not produced for Task 2

- **Found during:** Task 2
- **Issue:** The plan marks Task 2 `tdd="true"`, but every specified behavior was already implemented and tested, so no failing test could be authored without deliberately breaking working code.
- **Fix:** Added the one uncovered purity assertion as a named test and documented the immediate green; no fake RED commit was created. `workflow.tdd_mode` is false, so no orchestrator gate enforces RED commits.
- **Verification:** `npm test -- tests/basket.test.ts` → 22 passed, including the new test.
- **Impact:** Test coverage strengthened; TDD commit sequence is documented below for review.

### Stale commit ledger

- **Found during:** First task commit
- **Issue:** The persisted `gsd-plan-head-before-04-01` ledger pointed at `209cd53` from the superseded pre-replan run, which would have counted 20 unrelated commits.
- **Fix:** Reset the ledger to `c9a9dd7` (HEAD before this execution's first commit).
- **Verification:** `git rev-list --count c9a9dd7..HEAD` = 2 at summary authoring time.
- **Impact:** Summary metrics measure this execution only.

---

**Total deviations:** 3 documented (1 pre-existing implementation, 1 TDD discipline adjustment, 1 stale ledger correction)
**Impact on plan:** All are documentation/metrology adjustments; no behavior, persistence shape or dependency changed.

## TDD Gate Compliance

Task 2 is `tdd="true"` and this execution produced `test(04-01)` commits (`c1d41c9`, `79d34d2`) but no `feat(04-01)`/`fix(04-01)` COMMIT in this execution. RED was intentionally not fabricated: the target behavior and named tests already existed in the replan base (commits `42d1ed4` / `b60e098` from the superseded run), and the TDD fail-fast rule treats an unexpected green as evidence the feature exists. `workflow.tdd_mode` is false, so no orchestrator gate enforces the RED→GREEN sequence here. The original RED→GREEN commits remain in history as `42d1ed4` (feat) after `b60e098`-preceding test work; this execution's commits are verification additions.

## Issues Encountered

- React prints a duplicate-key warning (`1964-oats`) in `tests/shoppinglist.test.tsx`; it predates 04-01 and is logged in `deferred-items.md` rather than fixed outside this plan's file scope.
- Vite reports a chunk-size warning for the bundled price snapshot; pre-existing, unrelated to this plan, and logged in `deferred-items.md`.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- 04-01 core pricing contract is proven: pool restriction, one-shop end-to-end total, arithmetic invariants, purity and additive-only types.
- Ready for 04-02 (estimate ladder D-02/D-03 expansion) and later empty-state/presentation plans; no blockers from this plan.
- Persisted state remains version 2 with the exact key set; `selectedCodes` stays ephemeral React state.

## Self-Check: PASSED

- `tests/app.test.tsx` and `tests/basket.test.ts` exist on disk with the named tests.
- Task commits `c1d41c9` and `79d34d2` are ancestors of HEAD.
- Full suite and strict build pass; no `.planning/debug/` or `.planning/ui-reviews/` file was staged.

---
*Phase: 04-selected-store-basket-pricing-empty-states*
*Completed: 2026-12-02*
