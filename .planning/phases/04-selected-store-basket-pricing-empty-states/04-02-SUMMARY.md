---
phase: 04-selected-store-basket-pricing-empty-states
plan: 02
subsystem: pricing
tags: [basket, selected-store, estimates, vitest, typescript, react, clipboard]
requires:
  - phase: 04-01
    provides: "Four-argument buildBasket, derived App basket, per-store rendering and arithmetic contract"
provides:
  - "Reachable D-02 selected-source estimate for strict ticked-subset ingredients (closes WR-01 Option A)"
  - "Exact D-02/D-03 labels in DOM and clipboard plus a neutral unknown-source fallback (closes IN-01)"
  - "Named buildBasket and ShoppingList tests pinning the estimate ladder, labels and clipboard parity"
affects: [04-selected-store-basket-pricing-empty-states]
actuals:
  tokens: 1937
  tasks: 2
  commits: 3
tech-stack:
  added: []
  patterns:
    - "confirm an ingredient only when every ticked shop stocks it; strict subsets take the D-02 pack-average ladder"
    - "text-first estimate labels with a neutral fallback so an unknown source never asserts an area claim"
key-files:
  created: []
  modified:
    - src/lib/basket.ts
    - src/components/ShoppingList.tsx
    - tests/basket.test.ts
    - tests/shoppinglist.test.tsx
key-decisions:
  - "WR-01 Option A: a strict subset of ticked stockers is no longer confirmed; it is priced from the averaged selected stockers and emits estimateSource 'selected', while all-ticked stockers still confirm at the cheapest stocker."
  - "The D-02 estimate stays counted once on one ticked host (stores[0]) with no new store section, preserving sum(subtotals) = grandTotal and confirmed + estimated = grandTotal."
  - "IN-01: an unknown or missing estimateSource renders the neutral 'estimated — average price' label instead of falsely claiming an area average."
  - "An obsolete full-coverage host test was rewritten to the D-02 contract because its 'every store has a line' assertion contradicted the locked stores[0] host."
patterns-established:
  - "Named domain tests assert estimateSource plus round2 arithmetic invariants directly against production buildBasket"
  - "Clipboard parity is asserted against every estimate label actually rendered in the DOM"
requirements-completed: [BASKET-01]
coverage:
  - id: D1
    description: "A ticked shop lacking an ingredient while another ticker stocks it emits a labelled selected-source estimate from production buildBasket"
    requirement: BASKET-01
    verification:
      - kind: unit
        ref: "tests/basket.test.ts#estimated: a strict ticked subset yields a D-02 selected-source estimate, counted once"
        status: pass
      - kind: unit
        ref: "tests/basket.test.ts#estimated: a D-02 average is taken per identical real pack across selected stockers"
        status: pass
    human_judgment: false
  - id: D2
    description: "All-ticked stockers still confirm at the cheapest stocker; D-03 area fallback and unpriced reporting remain intact"
    requirement: BASKET-01
    verification:
      - kind: unit
        ref: "tests/basket.test.ts#confirmed: when every ticked shop stocks it, the cheapest stocker hosts a confirmed line"
        status: pass
      - kind: unit
        ref: "tests/basket.test.ts#estimate: an unticked area shop yields a labelled area average, counted once"
        status: pass
      - kind: unit
        ref: "tests/basket.test.ts#reports ingredients with no priced alias and never invents a line for them"
        status: pass
    human_judgment: false
  - id: D3
    description: "Subtotals, grand total, confirmed and estimated totals stay round2-exact, finite and non-negative after the classification change"
    requirement: BASKET-01
    verification:
      - kind: unit
        ref: "tests/basket.test.ts#sums: subtotals, grand total, confirmed and estimated all round exactly"
        status: pass
    human_judgment: false
  - id: D4
    description: "Exact approved D-02/D-03 labels render text-first on the tinted row with per-store notes and a single summary after all stores"
    requirement: BASKET-01
    verification:
      - kind: automated_ui
        ref: "tests/shoppinglist.test.tsx#estimated: labels the row, tints it, notes it per store and copies the label"
        status: pass
      - kind: automated_ui
        ref: "tests/shoppinglist.test.tsx#estimated: renders the selected-shops label verbatim (D-02 source)"
        status: pass
      - kind: automated_ui
        ref: "tests/shoppinglist.test.tsx#summary: one section per ticked store with the summary after all stores"
        status: pass
    human_judgment: false
  - id: D5
    description: "An unknown estimate source renders the neutral label and clipboard text mirrors every rendered estimate label and the confirmed/estimated/grand rows"
    requirement: BASKET-01
    verification:
      - kind: automated_ui
        ref: "tests/shoppinglist.test.tsx#estimated: an unknown source uses the neutral label and clipboard matches every rendered label"
        status: pass
    human_judgment: false
  - id: D6
    description: "Wave gate: full suite and strict TypeScript/Vite build stay green with no new dependency or schema change"
    requirement: BASKET-01
    verification:
      - kind: other
        ref: "npm test — 24 files / 240 tests passed"
        status: pass
      - kind: other
        ref: "npm run build — tsc -b && vite build succeeded"
        status: pass
    human_judgment: false
duration: 3min
completed: 2026-12-02
status: complete
plan_head_before: 5da15ed7eae594aee7fe357f5fe96a65999677cd
plan_head_after: 040d5512ff5d8378e8a4e6bb1b983c384688cbd6
---

# Phase 04 Plan 02: Selected-Store Estimate Ladder & Honest Estimate Labels Summary

**Reachable D-02 selected-source averages for strict ticked subsets, exact estimate labels in DOM and clipboard, and a neutral label for unknown sources — with the locked arithmetic intact**

## Performance

- **Duration:** 3 min
- **Started:** 2026-12-02T05:10:02Z
- **Completed:** 2026-12-02T05:13:49Z
- **Tasks:** 2 of 2
- **Files modified:** 4 (2 production, 2 test)

## Accomplishments

- Closed code-review WR-01 Option A: `buildBasket` now confirms an ingredient only when **every** ticked shop stocks it; a strict subset falls through to the existing D-02→D-03 ladder, so `estimateSource: 'selected'` is reachable from production code instead of being a dead branch.
- Proved the D-02 average per identical real pack (`itemCode`/`unit`/`item`/`grams`) with a named domain test: two selected stockers at RM 6 and RM 8 produce one round2 RM 7 estimated line, counted once on one ticked host; a single stocker yields its real price with the same label.
- Kept the all-ticked-stock case confirmed at the cheapest stocker, the no-ticked-stock case area-estimated, and the no-pool case unpriced with no invented line.
- Closed IN-01: `estimateLabel` now has three explicit branches — `'selected'`, `'area'`, and a neutral `'estimated — average price'` for null/unknown sources — so an unknown source never makes a false area claim.
- Clipboard text is asserted against every estimate label rendered on screen plus the Confirmed/Estimated/Grand total rows; provenance (pack size, `Price date`, `Prices as of`, source note, CC BY 4.0 footer) is unchanged.
- Wave gate green: `npm test` → 24 files / 240 tests; `npm run build` → strict TypeScript + Vite/PWA build succeeded. No package, storage key, `STATE_VERSION` or schema change.

## Task Commits

Each task was committed atomically:

1. **Task 1 (tdd, RED): failing D-02 selected-source tests** - `6ac8427` (test)
2. **Task 1 (tdd, GREEN): strict confirmed classification + contract-consequent test update** - `79e3e47` (fix)
3. **Task 2: neutral estimate label and clipboard parity test** - `040d551` (feat)

**Plan metadata:** committed separately after this summary.

## Files Created/Modified

- `src/lib/basket.ts` - `confirmedNames` now uses `every` instead of `some`; stale dead-branch comments replaced with the live D-02 explanation.
- `src/components/ShoppingList.tsx` - `estimateLabel` gained the neutral third branch (IN-01).
- `tests/basket.test.ts` - strict-subset D-02 test, two-stocker pack-average test, all-ticked confirm test, and the rewritten full-coverage test.
- `tests/shoppinglist.test.tsx` - unknown-source neutral-label + clipboard-parity test and `EstimateSource` type import.

## Decisions Made

- Chose WR-01 Option A over deleting the D-02 promise: the approved UI-SPEC label stays meaningful because production code now emits it.
- Hosted the D-02 estimate on `stores[0]` exactly as locked, keeping one counted line per ingredient and all arithmetic invariants; no per-lacking-shop extra lines were added.
- Used a neutral text label for unknown sources rather than a discriminated union or a default claim: the rendered basket type stays additive/optional and backward-compatible.
- Updated the one obsolete test assertion instead of weakening the new classification: the old "every store has a line" expectation described the superseded cheapest-full-coverage host rule.

## TDD Gate Compliance

Task 1 is `tdd="true"` and followed RED → GREEN with no REFACTOR commit (the GREEN was a two-line classification change plus comments; no cleanup remained). The RED commit `6ac8427` precedes the GREEN commit `79e3e47` in ancestry.

- RED evidence: `.gsd/tdd-evidence/04-02/` (self-ignored). `npx vitest run tests/basket.test.ts --reporter=tap-flat` reported `1..24` with `not ok 16` and `not ok 17` on exactly the two new D-02 assertions and 22 passing tests; the plan verify `npm test -- tests/basket.test.ts` exited 1 with `2 failed | 22 passed`. Both failures were the planned `estimated: true` / `estimateSource: 'selected'` assertions, not load, syntax or fixture errors.
- Machine check `gsd-tools check tdd-red-evidence` returned `INVALID_RED / invalid_record`: vitest's TAP diagnostics contain multi-line quoted strings that its parser reports as malformed YAML. This is a reporter-format limitation, not evidence of an unexpected green; the semantic RED was inspected and accepted. `workflow.tdd_mode` is `false`, so no orchestrator gate enforces RED commits here.
- GREEN: `npm test -- tests/basket.test.ts` → 24 passed; every Task 1 acceptance grep and named test re-run passed.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Rewrote an obsolete full-coverage host test**
- **Found during:** Task 1 GREEN verification
- **Issue:** `tests/basket.test.ts` test `requires full coverage before comparing store cost` asserted `every store has lines`, which contradicts the plan-locked `stores[0]` host for a strict-subset D-02 estimate. After the classification change the stocking store rendered an empty RM 0.00 section and this test failed.
- **Fix:** Rewrote the test to assert the new contract: every ingredient still appears exactly once, the strict-subset ingredient is a labelled `selected` estimate hosted on the first ticked store, no unselected section is added, and confirmed/estimated/grand totals are exact.
- **Files modified:** `tests/basket.test.ts`
- **Verification:** `npm test -- tests/basket.test.ts` → 24 passed; full suite 240 tests; strict build green.
- **Committed in:** `79e3e47`

---

**Total deviations:** 1 auto-fixed (1 blocking test-contract update)
**Impact on plan:** No production scope creep and no change to the locked arithmetic; the update aligns one pre-existing test with the D-02 behavior the plan explicitly requires.

## Issues Encountered

- The TDD RED classifier could not parse vitest's TAP diagnostic YAML (`INVALID_RED / invalid_record`). The failing target tests were verified semantically from the raw reporter output; `tdd_mode` is off, so this is advisory only.
- The pre-existing Vite chunk-size warning for the embedded price snapshot persists and is already logged in `deferred-items.md`; this plan introduced no new warning. The React duplicate-key warning logged in 04-01 did not recur in this run.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- WR-01 and IN-01 are closed: the D-02 label is produced by `buildBasket`, and no unknown source can claim an area average.
- Arithmetic invariants, D-03 area fallback, unpriced reporting and provenance are unchanged; `STATE_VERSION` and persisted basket shape remain compatible.
- Ready for the remaining Phase 04 presentation/empty-state plans; no blockers from this plan.

## Self-Check: PASSED

- All four modified files exist on disk.
- Task commits `6ac8427`, `79e3e47`, `040d551` are ancestors of HEAD.
- Full suite (24 files / 240 tests) and strict build pass; no `.planning/debug/` or `.planning/ui-reviews/` file was staged.

---
*Phase: 04-selected-store-basket-pricing-empty-states*
*Completed: 2026-12-02*
