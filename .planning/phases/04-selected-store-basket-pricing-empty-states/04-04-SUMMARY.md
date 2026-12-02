---
phase: 04-selected-store-basket-pricing-empty-states
plan: 04
subsystem: pricing
tags: [basket, empty-states, typography, vitest, typescript, react, css]
requires:
  - phase: 04-02
    provides: "Exact D-02/D-03 estimate labels in DOM and clipboard with a neutral unknown-source fallback"
  - phase: 04-03
    provides: "App gating props (hasArea, areaShopCount, selectedCount, planEmpty) and the derived basket"
provides:
  - "Ordered exact-copy empty/error states with role=status/alert and no total, pinned by named tests"
  - "UI-SPEC basket typography and a long-text wrapping backstop with provenance and clipboard parity preserved"
affects: [04-selected-store-basket-pricing-empty-states]
actuals:
  tokens: 978
  tasks: 2
  commits: 2
commits: 2
plan_head_before: 2b7c85c3fa0cf019164b6e1197da09ec11911a53
plan_head_after: c1dbe40f2f01cb59b8516b782f4b4507d1ff5a66
tech-stack:
  added: []
  patterns:
    - "Verbatim UI-SPEC copy pinned as exact string constants in named component tests"
    - "Summary figures rendered as text-first label/value spans; .grand-total remains the sole 700 weight"
key-files:
  created: []
  modified:
    - src/components/ShoppingList.tsx
    - src/styles.css
    - tests/shoppinglist.test.tsx
key-decisions:
  - "Kept the already-committed ordered empty/error branches intact; strengthened the six named tests to assert the approved copy verbatim rather than rewriting working production code."
  - "Split Confirmed/Estimated summary figures into .label and .value spans while leaving asText() unchanged, so clipboard text still mirrors the screen line-for-line."
  - "Fixed 04-VERIFICATION.md Gap 1 with a standalone .store-address rule plus overflow-wrap:anywhere inside the existing .store-card h2 and .ingredient blocks; no new palette value, component, dependency or runtime fetch."
  - "Reused existing tokens only: #1b5e20 headings, #436b47 muted labels, #f1f8e9 tint, #ff8f00 focus ring and the inherited 1.3rem/700 grand total."
patterns-established:
  - "Exact-copy constants in tests/shoppinglist.test.tsx make UI-SPEC wording drift a failing test."
  - "Typography rules are scoped per element; the grand total stays the single visual anchor and only 700 weight."
requirements-completed: [BASKET-02, BASKET-01]
coverage:
  - id: D1
    description: "Five ordered empty states and the defensive error render verbatim approved copy with role=status/alert and no grand total"
    requirement: BASKET-02
    verification:
      - kind: automated_ui
        ref: "tests/shoppinglist.test.tsx#area: shows the exact no-area copy with no total"
        status: pass
      - kind: automated_ui
        ref: "tests/shoppinglist.test.tsx#no shops found: shows the exact area copy with a nearby-town next step"
        status: pass
      - kind: automated_ui
        ref: "tests/shoppinglist.test.tsx#no shops selected: shows the exact copy with no total and no silent add"
        status: pass
      - kind: automated_ui
        ref: "tests/shoppinglist.test.tsx#plan empty: shows the exact copy with no total"
        status: pass
      - kind: automated_ui
        ref: "tests/shoppinglist.test.tsx#error: a null basket renders the documented alert, never raw exception text"
        status: pass
    human_judgment: false
  - id: D2
    description: "Unpriced ingredients render in the Not priced from your shops group and stay outside every total"
    requirement: BASKET-02
    verification:
      - kind: automated_ui
        ref: "tests/shoppinglist.test.tsx#unpriced: uses the shops wording, keeps the group out of the total"
        status: pass
    human_judgment: false
  - id: D3
    description: "One card per ticked store with subtotal, then one summary after all stores with label/value figure spans and a last grand total"
    requirement: BASKET-01
    verification:
      - kind: automated_ui
        ref: "tests/shoppinglist.test.tsx#summary: one section per ticked store with the summary after all stores"
        status: pass
      - kind: automated_ui
        ref: "tests/shoppinglist.test.tsx#summary: a ticked store with no lines still renders Subtotal: RM 0.00"
        status: pass
    human_judgment: false
  - id: D4
    description: "Pack size, Price date, Prices as of, Catalog source, CC BY 4.0 and clipboard parity remain intact after the markup change"
    requirement: BASKET-01
    verification:
      - kind: automated_ui
        ref: "tests/shoppinglist.test.tsx#copies the whole list and offers a print action"
        status: pass
      - kind: automated_ui
        ref: "tests/shoppinglist.test.tsx#keeps pack size, price date, catalog source and license verbatim"
        status: pass
      - kind: automated_ui
        ref: "tests/shoppinglist.test.tsx#estimated: labels the row, tints it, notes it per store and copies the label"
        status: pass
    human_judgment: false
  - id: D5
    description: "Approved typography: 1rem/600 store headings, .9rem/400 meta/address/date, .9rem/600 summary labels, 1rem/600 values, sole 1.3rem/700 grand total"
    requirement: BASKET-01
    verification:
      - kind: other
        ref: "awk/grep source gates on src/styles.css + npm test -- tests/shoppinglist.test.tsx tests/contrast.test.ts (20 passed)"
        status: pass
    human_judgment: false
  - id: D6
    description: "Long-text backstop mechanism exists on .store-card h2, .store-address and .ingredient; table containment stays inside .table-scroll"
    requirement: BASKET-01
    verification:
      - kind: other
        ref: "three awk count gates each print 1 (were 0 at HEAD) + .table-scroll overflow-x:auto source gate"
        status: pass
    human_judgment: false
  - id: D7
    description: "At 375px a populated basket shows no clipped tables and no horizontal page scroll around long premise, address and ingredient labels"
    requirement: BASKET-01
    verification: []
    human_judgment: true
    rationale: "jsdom cannot measure layout; 04-04-PLAN.md explicitly defers this visual backstop to an end-of-phase human check. The CSS mechanism is proven by source gates (D6)."
  - id: D8
    description: "Full suite and strict TypeScript/Vite build stay green"
    requirement: BASKET-01
    verification:
      - kind: other
        ref: "npm test — 24 files / 240 tests passed; npm run build — tsc -b && vite build succeeded"
        status: pass
    human_judgment: false
duration: 3min
completed: 2026-12-02
status: complete
---

# Phase 04 Plan 04: Shopping List Empty States & Basket Presentation Summary

**Exact-copy empty/error states and an approved-typography basket summary with a long-text wrapping backstop, pinned by named component tests**

## Performance

- **Duration:** 3 min
- **Started:** 2026-12-02T06:28:26Z
- **Completed:** 2026-12-02T06:31:39Z
- **Tasks:** 2 of 2
- **Files modified:** 3 (`src/components/ShoppingList.tsx`, `src/styles.css`, `tests/shoppinglist.test.tsx`)

## Accomplishments

- Verified every Task 1 acceptance criterion directly against the replan base: the five ordered empty states and the defensive error already render the approved copy with `role="status"`/`role="alert"` and no total, and the unpriced group stays outside every calculation.
- Strengthened all six named Task 1 tests to assert the verbatim 04-UI-SPEC strings as exact constants, so a wording regression is now a failing test instead of a silent drift.
- Split the Confirmed and Estimated summary figures into scoped `.label` and `.value` spans while keeping the plain-text `asText()` output byte-for-byte, preserving clipboard/screen parity.
- Added the approved typography: 1rem/600 store headings, .9rem/400 store meta/address/price date, .9rem/600 summary labels and 1rem/600 values; `.grand-total` remains the only 700 weight and the `@media print` rules are untouched.
- Closed 04-VERIFICATION.md Gap 1: `overflow-wrap: anywhere` now appears inside `.store-card h2`, `.store-address` and `.ingredient`; the three previously-zero source gates each print 1.
- Wave gates green: `npm test` → 24 files / 240 tests; `npm run build` → strict TypeScript + Vite/PWA build succeeded. No dependency, palette value, component, fetch or storage-schema change.

## Task Commits

Each task was committed atomically:

1. **Task 1: Ordered empty, unpriced and defensive error states** - `3eac597` (test)
2. **Task 2: Per-store provenance, summary placement, typography and long-text wrapping** - `c1dbe40` (feat)

**Plan metadata:** committed separately after this summary in the `docs(04-04)` commits.

## Files Created/Modified

- `src/components/ShoppingList.tsx` - Confirmed/Estimated figures split into `.label`/`.value` spans; all ordered empty/error branches, provenance and `asText()` otherwise preserved.
- `src/styles.css` - Added `.summary-figures .label`/`.value`, standalone `.store-address`, store-heading/meta/date typography and the `overflow-wrap: anywhere` long-text backstop.
- `tests/shoppinglist.test.tsx` - Exact-copy constants for the five empty states and the error; `expectFigure()` helper asserting the new label/value spans and their order.

No new file path: all three files are git-tracked. No dependency, snapshot, storage key or `STATE_VERSION` change.

## Decisions Made

- Kept the already-committed empty/error, estimate-label, per-store and provenance implementations intact; the plan's "keep" clauses describe the replan base, so Task 1's genuine gap was wording-proof, not behavior.
- Used a standalone `.store-address` rule rather than extending the grouped margin selector, so the verification awk gate has a deterministic block to inspect and the backstop is independently auditable.
- Left the clipboard string formatter unchanged: the new spans are presentation only, and the existing `Confirmed: … / Estimated: … / Grand total: …` plain-text breakdown still matches the screen.

## Deviations from Plan

### Baseline already implemented

- **Found during:** Task 1 setup
- **Issue:** The five ordered empty states, defensive error, unpriced group, per-store sections, summary placement, estimate labels and provenance were all already committed at the replan base by waves 04-01–04-03, and all six named Task 1 tests existed and passed.
- **Fix:** Verified each Task 1 acceptance criterion directly and strengthened the named tests to assert exact UI-SPEC copy; no production file was rewritten for Task 1.
- **Verification:** `npm test -- tests/shoppinglist.test.tsx` → 18 passed; full suite 240 tests; strict build green.
- **Impact:** No behavior, persistence or schema change; wording is now pinned against future drift.

---

**Total deviations:** 1 documentation/verification adjustment (baseline already implemented).
**Impact on plan:** No scope creep — all Task 1 done criteria were already satisfied and are now more strongly asserted.

## Issues Encountered

- The 375px narrow-width visual backstop remains a held-out human check, exactly as the plan specifies; the code-level mechanism is proven by the four source gates. Recorded in the coverage block and the cross-phase defect ledger.
- The pre-existing Vite chunk-size warning for the bundled price snapshot persists; unrelated to this plan and already recorded in `deferred-items.md`. No new warning, stub, skipped test or unrun automated verification was introduced.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- All eight BASKET-02 empty/error truths and the BASKET-01 presentation contract are covered; 04-VERIFICATION.md Gap 1 is closed at the code level.
- Provenance, estimate labels, arithmetic invariants and the ephemeral selection model are unchanged; `STATE_VERSION` stays 2.
- This is the last plan of Phase 04: ready for phase verification and the next step. The only outstanding item is the end-of-phase human 375px visual check.

## Self-Check: PASSED

- `src/components/ShoppingList.tsx`, `src/styles.css` and `tests/shoppinglist.test.tsx` exist on disk.
- Task commits `3eac597` and `c1dbe40` are ancestors of HEAD.
- All Task 1 and Task 2 acceptance criteria re-run and pass; full suite (24 files / 240 tests) and strict build are green.
- No `.planning/debug/` or `.planning/ui-reviews/` untracked file was staged.

---
*Phase: 04-selected-store-basket-pricing-empty-states*
*Completed: 2026-12-02*
