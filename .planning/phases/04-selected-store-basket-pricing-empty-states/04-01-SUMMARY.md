---
phase: 04-selected-store-basket-pricing-empty-states
plan: 01
subsystem: ui
tags: [react, typescript, vitest, basket-pricing, estimates, empty-states]
requires:
  - phase: 03-area-shop-list-store-chooser
    provides: "Ephemeral selectedCodes/onSelectionChange, shopsForArea/shopsForCodes resolution, committed areas.json + prices.json snapshot"
provides:
  - "Four-arg selected-store basket pricing with per-store subtotals and exact totals"
  - "Labelled D-02/D-03 estimates averaged from real packs, never invented"
  - "Ordered non-crashing empty/error states with no misleading total"
affects: [05-coverage-size-attribution-offline-hardening]
actuals:
  tokens: 17066
  tasks: 2
  commits: 2
plan_head_before: 209cd53ab66398ddb360e09136ddebe838c823a0
plan_head_after: b60e09842096e610037b8f30bf95e665023f3918
tech-stack:
  added: []
  patterns:
    - "useMemo-derived basket: render-time derivation, no stale closure"
    - "additive-optional domain contract: no persisted schema change"
    - "pack-average estimate ladder D-02 -> D-03 with round2, never invent a pack"
    - "render-all-ticked store sections, single summary after stores"
key-files:
  created: []
  modified:
    - src/lib/types.ts
    - src/lib/basket.ts
    - src/App.tsx
    - src/components/ShoppingList.tsx
    - src/styles.css
    - tests/basket.test.ts
    - tests/shoppinglist.test.tsx
    - tests/app.test.tsx
    - tests/coverage.test.ts
    - tests/settings.test.tsx
key-decisions:
  - "Pool = areaShops ∩ selectedCodes in selection order; never catalog.premises, never default-all (D-01)"
  - "D-02 selected-source order retained; arithmetic-safe model assigns ticked-stocked items as confirmed (research A1 flagged assumption)"
  - "Estimates average identical real packs, round2 each figure, host on one ticked store, include them in subtotals/grand and split them into estimatedTotal (D-03/D-04)"
  - "App derives basket via useMemo; selection changes persist nothing and leave plan/cheat/planVersion intact (D-07)"
  - "safeBasket keeps the persisted basket schema-compatible; STATE_VERSION stays 2 and isBasket is unchanged"
  - "Summary moved after store sections; estimate labels are text-first with the #f1f8e9 tint; no new palette or dependency"
patterns-established:
  - "Pure four-arg buildBasket with a restricted pool and deterministic cheapest-ticked assignment"
  - "Ordered empty-state gating with role=status / role=alert and no total in any empty state"
requirements-completed: [BASKET-01, BASKET-02]
coverage:
  - id: D1
    description: "Basket priced only from ticked shops; unselected shops never rendered or counted"
    requirement: BASKET-01
    verification:
      - kind: unit
        ref: "tests/basket.test.ts#selected"
        status: pass
    human_judgment: false
  - id: D2
    description: "Labelled D-02/D-03 estimates averaged from real packs, included in totals and split out separately"
    requirement: BASKET-01
    verification:
      - kind: unit
        ref: "tests/basket.test.ts#estimate"
        status: pass
      - kind: unit
        ref: "tests/shoppinglist.test.tsx#estimated"
        status: pass
    human_judgment: false
  - id: D3
    description: "Per-store subtotals and confirmed+estimated exactly equal the grand total across all 165 districts"
    requirement: BASKET-01
    verification:
      - kind: unit
        ref: "tests/basket.test.ts#sums"
        status: pass
      - kind: unit
        ref: "tests/coverage.test.ts#all districts"
        status: pass
    human_judgment: false
  - id: D4
    description: "Shop-only changes recompute the basket without persisting or touching plan, cheat day or log"
    requirement: BASKET-01
    verification:
      - kind: integration
        ref: "tests/app.test.tsx#App basket recomputation"
        status: pass
    human_judgment: false
  - id: D5
    description: "Ordered non-crashing empty states and defensive error with no misleading total"
    requirement: BASKET-02
    verification:
      - kind: component
        ref: "tests/shoppinglist.test.tsx#ShoppingList"
        status: pass
    human_judgment: false
  - id: D6
    description: "Provenance, pack size, as-of dates, CC BY 4.0 and clipboard parity preserved with estimate labels"
    requirement: BASKET-01
    verification:
      - kind: component
        ref: "tests/shoppinglist.test.tsx#copies the whole list"
        status: pass
    human_judgment: false
  - id: D7
    description: "No persisted schema or version change; STATE_VERSION stays 2, isBasket stays shallow, no new key"
    requirement: BASKET-01
    verification:
      - kind: other
        ref: "tests/app.test.tsx#persists the exact version-2 shape"
        status: pass
    human_judgment: false
  - id: D8
    description: "Basket tables and long labels do not clip or cause horizontal scroll at narrow widths"
    verification: []
    human_judgment: true
    rationale: "Visual backstop from the approved 04-UI-SPEC; jsdom cannot measure overflow or layout."
duration: 10min
completed: 2026-12-01
status: complete
---

# Phase 04: Selected-Store Basket Pricing & Empty States — Plan 01 Summary

**Weekly basket priced only from ticked shops with pack-averaged labelled estimates, exact confirmed/estimated totals, and ordered non-crashing empty states.**

## Performance

- **Duration:** 10 min (579 seconds)
- **Started:** 2026-12-01T08:42:48Z
- **Completed:** 2026-12-01T08:52:27Z
- **Tasks:** 2 of 2
- **Files modified:** 10 (5 source, 5 test)

## Accomplishments

- `buildBasket(plan, catalog, selectedCodes, areaShops)` now restricts the pricing pool to ticked shops resolved against the chosen area; empty selection is an empty basket, never default-all and never `catalog.premises`.
- A D-02→D-03 estimate ladder averages identical real packs, rounds to RM 0.01, labels each estimate with its source and hosts it on one ticked store; ingredients with no pack anywhere are reported as `unpriced`.
- Arithmetic holds exactly: `Σ store.subtotal = grandTotal`, `confirmedTotal + estimatedTotal = grandTotal`, every line rounded, no `NaN`, no negative, empty-safe; verified in unit tests and across all 165 districts.
- `ShoppingList` renders one card per ticked store (including `Subtotal: RM 0.00`), then one Confirmed/Estimated/Grand summary after the stores, with text-first estimate labels, parity in clipboard text and preserved CC BY 4.0 provenance.
- Five ordered, non-crashing states (defensive error, no area, no shops found, no shops selected, empty plan) show documented copy with `role="alert"`/`role="status"` and never a misleading total.
- App derives the basket with `useMemo`; shop-only changes write nothing, open no dialog and leave plan, cheat day, cheat log and `planVersion` untouched. `safeBasket` keeps the persisted basket schema-compatible without changing `STATE_VERSION` or `isBasket`.
- Full suite green at 235 tests (209 baseline + 26 new) and `npm run build` (`tsc -b && vite build`) green.

## Task Commits

Each task was committed atomically:

1. **Task 1 — Tracer: end-to-end selected-store pricing** — `42d1ed4` (feat)
2. **Task 2 — Expand: exhaustive contract + invariant tests** — `b60e098` (test)

**Plan metadata:** committed separately after this summary (docs commit).

## Files Created/Modified

- `src/lib/types.ts` — additive `EstimateSource`, optional `BasketLine.estimated`/`estimateSource`, optional `Basket.confirmedTotal`/`estimatedTotal`.
- `src/lib/basket.ts` — four-arg pool-restricted `buildBasket`, estimate ladder with pack averaging, arithmetic split, render-all-ticked seeding, `safeBasket` wrapper; legacy 5% two-store path removed.
- `src/App.tsx` — `useMemo` derivation of `areaShops`/`catalog`/`selectedShops`/`basket`/`planEmpty`; derived basket rendered; no persistence on selection.
- `src/components/ShoppingList.tsx` — ordered empty/error states, estimated rendering and labels, summary after stores, unpriced reword, clipboard parity.
- `src/styles.css` — `.estimated` row tint, `.estimate-label`, `.estimate-note`, summary placement and 24px grand-total separation using existing tokens.
- `tests/basket.test.ts` — 4-arg contract, selected-subset/no-widening, estimate ladder, pack averaging, arithmetic invariants, render-all-ticked, purity/idempotency.
- `tests/shoppinglist.test.tsx` — additive fixtures, estimates + labels + clipboard, summary reorder, four empty states, defensive alert, unpriced reword.
- `tests/app.test.tsx` — D-07 isolation, derived basket, regeneration isolation, area-change selection reset, rapid-toggle concurrency.
- `tests/coverage.test.ts` — 4-arg call and 165-district selected-only + arithmetic invariants.
- `tests/settings.test.tsx` — 4-arg persisted schema-compat basket, no stale selection read.

## Decisions Made

- Locked D-01…D-07 and the approved 04-UI-SPEC copy were followed verbatim; no scope reduction and no new file, dependency, fetch or storage key.
- Research A1 (flagged, not silently resolved): a literal extra estimated line per lacking ticked shop would break `Σ subtotals = grand`, `confirmed + estimated = grand` and X-counted-once. Ticked-stocked ingredients are therefore assigned once as confirmed; `estimateSource='selected'` and its label are retained and tested at the render boundary.
- Research A3/A4: one deterministic hosting ticked store (`pool[0]`); estimates average prices per identical pack (`itemCode + unit + item + grams`) before `bestChoice`, with `packGrams === null` excluded and no fabricated pack, code, unit or date.
- App uses render-time derivation (Approach B) so `handleSettingsChange` never reads a stale `selectedCodes`; persisted basket is schema-compat only and is never rendered as a stale total.
- Verification: tracer gate `npx vitest run tests/app.test.tsx` re-run green after commit; quick suite and phase gate (`npm test && npm run build`) green.

## Deviations from Plan

None - plan executed exactly as written. (Iterations while authoring the new tests were ordinary implementation fixes, not plan deviations.)

## TDD Gate Compliance

Task 1 carries `tdd="true"`, but the plan explicitly defines it as a **source-only tracer** whose contract tests are written together in Task 2. `workflow.tdd_mode` is false, so the runtime RED-commit gate was not enforced. No RED `test(...)` commit was produced for Task 1 by plan design; Task 1 was verified by its `<automated>` gate (`npx vitest run tests/app.test.tsx`, green, re-run after commit) and Task 2 added the full test evidence. No gate violation is claimed.

## Issues Encountered

None. No authentication gates, package installs or blockers occurred. A stub scan of all 10 changed files found no placeholders, TODO/FIXME markers, empty hardcoded values or unwired data sources.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

Phase 04 plan 01 is complete. Ready for phase verification (`/gsd-verify-work 4`); Phase 5 follows after verification. Two UI backstop checks from the approved UI-SPEC remain human-held: narrow-width overflow in basket tables and long-label wrapping.

## Self-Check: PASSED

- All 10 declared files found on disk.
- Task commits `42d1ed4` and `b60e098` are ancestors of HEAD.
- Measured ledger base `209cd53` → `plan_head_after b60e098`, 2 commits.
- Quick verify, full suite (235 tests) and strict build all exited 0.

---
*Phase: 04-selected-store-basket-pricing-empty-states*
*Completed: 2026-12-01*
