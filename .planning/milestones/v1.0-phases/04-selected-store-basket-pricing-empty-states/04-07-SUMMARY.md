---
phase: 04-selected-store-basket-pricing-empty-states
plan: 07
subsystem: ui
tags: [basket, sticky-column, rowheader, min-width, css, vitest, typescript, react, gap-closure]
requires:
  - phase: 03-area-shop-list-store-chooser
    provides: "Approved week-table sticky-first-column pattern (th[scope=row], min-width 44rem, z-index order) ported to the basket table"
  - phase: 04-selected-store-basket-pricing-empty-states
    provides: "Approved UI-SPEC containment/wrapping and estimate tint/label rows superseded here by the recorded user ruling"
provides:
  - "Basket table pins its Item column with a .basket-table-scroll wrapper, th[scope=row] rowheaders and an explicit 44rem min-width"
  - "Opaque pinned-cell background preserves the #f1f8e9 estimated-row tint and the text-first estimate label"
  - "Recorded amend-sticky-first-column ruling with the exact AM-04-04 amendment and a dated UAT disposition"
affects: [04-selected-store-basket-pricing-empty-states, 04-UAT.md, STATE.md, ROADMAP.md]
actuals:
  tokens: 2095
  tasks: 2
  commits: 1
tech-stack:
  added: []
  patterns:
    - "Week-table sticky pattern mirrored on the basket table with a scoped estimated-row pinned-cell override; no new hex value or dependency"
    - "Append-only dated amendment plus a separate dated UAT disposition instead of rewriting approved UI-SPEC rows"
key-files:
  created:
    - .planning/phases/04-selected-store-basket-pricing-empty-states/04-07-SUMMARY.md
  modified:
    - .planning/phases/04-selected-store-basket-pricing-empty-states/04-UI-SPEC.md
    - .planning/phases/04-selected-store-basket-pricing-empty-states/04-UAT.md
    - src/components/ShoppingList.tsx
    - src/styles.css
    - tests/shoppinglist.test.tsx
    - tests/phase04-presentation.test.tsx
key-decisions:
  - "Recorded user ruling for G-04-8: **amend-sticky-first-column** (quoted verbatim) — the user answered 'Make it like meal plan' to the question of whether the basket table should get the pinned first column."
  - "Chosen minimum width recorded explicitly as **44rem**, reusing the already-approved week-table value; no other spacing token changed."
  - "Exact AM-04-04 text appended verbatim to the existing Amendments (post-UAT) section; rows 29/47/125/129/130 carry the plan's exact appended text and the original backstop rows are replaced, not presented as if locked all along."
  - "The authored 2026-12-02 date is kept verbatim in AM-04-04 for the exact-text criterion; the actual ruling date 2026-12-03 is recorded in the 04-UAT.md disposition and the STATE.md decision note."
  - "Price data, basket arithmetic, estimate label strings, STATE_VERSION, the deferred test-10 idea and every other test file are untouched; no new palette value or dependency was introduced."
patterns-established:
  - "Mirror the approved week-table mechanics for a second table: scroll wrapper + max-width:100%, rowheader th, sticky first thead cell (z-index 2) above sticky row cells (z-index 1), and a scoped estimated-row background override on the pinned cell"
  - "Supersede a locked layout row with an append-only dated amendment and a separate dated UAT disposition, preserving the original authored date in the exact amendment text"
requirements-completed: [BASKET-01]
coverage:
  - id: D1
    description: "A populated basket renders a .basket-table-scroll wrapper and every line row begins with a th[scope=row], while the estimated row keeps its tint and the estimate label stays inside the pinned cell"
    requirement: BASKET-01
    verification:
      - kind: unit
        ref: "tests/shoppinglist.test.tsx#estimated: pins the Item column with a rowheader that keeps the tint and label"
        status: pass
    human_judgment: false
  - id: D2
    description: "styles.css contains the .basket-table-scroll max-width rule, the .basket-table min-width:44rem, sticky first thead and rowheader rules, and the scoped estimated-row pinned-cell background"
    requirement: BASKET-01
    verification:
      - kind: unit
        ref: "tests/phase04-presentation.test.tsx#pins the basket Item column with a min-width and a tinted rowheader"
        status: pass
      - kind: other
        ref: "grep count gates 1/1/4/2 -> sticky/min-width gates OK (baselines 0/0/2/1)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Exact AM-04-04 amendment text and exact rows 29/47/125/129/130 appended to 04-UI-SPEC.md; dated G-04-8 disposition added to 04-UAT.md"
    verification: []
    human_judgment: true
    rationale: "Documentation exact-text and append-only criteria are verified by file inspection, not by an automated test."
  - id: D4
    description: "Named component/CSS tests and strict build pass with the plan's verification command unchanged"
    requirement: BASKET-01
    verification:
      - kind: other
        ref: "npm test -- tests/shoppinglist.test.tsx tests/phase04-presentation.test.tsx (24 passed); npm run build; npm test (25 files / 248 tests)"
        status: pass
    human_judgment: false
  - id: D5
    description: "At a 375px viewport the pinned Item column stays in view while other columns scroll, columns are neither compacted nor stretched, long labels wrap without horizontal page scroll, and estimated rows keep a tinted pinned cell with a visible text-first label"
    requirement: BASKET-01
    verification: []
    human_judgment: true
    rationale: "jsdom cannot measure sticky positioning or perceived column width; the plan routes the 375px visual check to end-of-phase human verification."
plan_head_before: 4804d194cae979f64dc19efc87153af7518d96ab
plan_head_after: e074ba8068632aed633cd3fcc17b11fbe6966c8b
duration: 3min
completed: 2026-12-03
status: complete
---

# Phase 04 Plan 07: G-04-8 Gap Closure Summary

**The basket table now pins its Item column with th[scope=row] rowheaders inside a .basket-table-scroll wrapper at a 44rem min-width, preserving the #f1f8e9 estimated-row tint and text-first label**

## Performance

- **Duration:** 3 min
- **Started:** 2026-12-03T02:47:22Z
- **Completed:** 2026-12-03T02:49:54Z
- **Tasks:** 2 of 2 (Task 1 decision resolved by the user before this continuation; Task 2 implemented here)
- **Files modified:** 6 production/planning files plus this summary (7 total)

## Recorded Ruling and Exact Amendment

Selected option id, quoted verbatim: **amend-sticky-first-column**. The user answered "Make it like meal plan" to the question "Should the shopping-list table get the pinned first column (like the meal-plan table), or stay as approved?". The chosen minimum width is recorded explicitly as **44rem** — the already-approved week-table value — so the Item column is neither over-compacted nor stretched.

Exact amendment applied, appended verbatim to `04-UI-SPEC.md` under the existing `## Amendments (post-UAT)` section immediately after Checker Sign-Off (after AM-04-03):

> AM-04-04 (supersedes UI-SPEC rows 29/47/125/129/130): the basket table pins its first column while other columns scroll, with min-width:44rem and a pinned background that preserves the #f1f8e9 estimated-row tint and the text-first estimate label at rows 76/153. Rationale: UAT G-04-8, explicit user ruling recorded 2026-12-02.

The authored 2026-12-02 date is kept verbatim to satisfy the plan's exact-text criterion; the actual ruling date 2026-12-03 is recorded separately in the `04-UAT.md` disposition and the `STATE.md` decision note. The original rows 129/130 backstop status is replaced by the exact amended text rather than presented as if it had been locked all along.

## Accomplishments

- Closed the blocking Task 1 decision with the user's recorded selection, **amend-sticky-first-column**, before any file was edited.
- Replaced UI-SPEC rows 129/130 with the exact amended pinned-column/long-text text; appended the exact sentences to rows 29/47/125; appended AM-04-04 after Checker Sign-Off.
- Changed the basket wrapper to `table-scroll basket-table-scroll` and the first body cell of each line row to `th scope="row"` while keeping `titleCaseLabel(item)`, the `.ingredient` span and the conditional `.estimate-label` span byte-identical; the remaining four cells stay `td`.
- Added `.basket-table-scroll` (`overflow-x:auto; max-width:100%`), `min-width:44rem` on `.basket-table`, sticky first `thead th[scope=col]` (z-index 2) and sticky `th[scope=row]` rowheaders (z-index 1), plus `.basket-table tr.estimated th[scope=row]` to keep the `#f1f8e9` tint on the opaque pinned cell. All existing tokens and `@media print` rules are unchanged; no new hex value or dependency.
- Added a named DOM test proving the wrapper, rowheader-first semantics, `estimated` row class and in-cell estimate label, and a named source-level test proving the CSS mechanisms.
- Appended a dated G-04-8 disposition to `04-UAT.md` naming the selected option id, the 44rem choice and the meal-plan-layout rationale; the deferred test-10 idea is untouched.

## Task Commits

Each task was committed atomically:

1. **Task 1 (checkpoint:decision): rule on the locked table-layout contract behind G-04-8** — resolved by the user before this continuation (no commit; no file was modified while the checkpoint was open).
2. **Task 2: Apply the recorded G-04-8 ruling to the basket table** — `e074ba8` (feat)

**Plan metadata:** committed separately after this summary.

## Files Created/Modified

- `.planning/phases/04-selected-store-basket-pricing-empty-states/04-UI-SPEC.md` — exact rows 29/47/125/129/130 amendments plus the verbatim AM-04-04 entry.
- `.planning/phases/04-selected-store-basket-pricing-empty-states/04-UAT.md` — dated G-04-8 `amend-sticky-first-column` disposition; deferred test-10 idea untouched.
- `src/components/ShoppingList.tsx` — `basket-table-scroll` wrapper and `th[scope=row]` first body cells; all other markup unchanged.
- `src/styles.css` — scroll wrapper, 44rem min-width, sticky header/rowheader rules and the scoped estimated pinned-cell tint.
- `tests/shoppinglist.test.tsx` — one named pinned-column DOM test.
- `tests/phase04-presentation.test.tsx` — one named stylesheet-mechanism test.
- `.planning/phases/04-selected-store-basket-pricing-empty-states/04-07-SUMMARY.md` — this summary.

## Decisions Made

- **amend-sticky-first-column** (selected option id quoted verbatim): the basket table adopts the week-table pinned-first-column layout, superseding the approved containment/wrapping rows rather than closing as an expectation mismatch.
- **44rem** is chosen explicitly and recorded in UI-SPEC, 04-UAT.md, STATE.md and this summary; it reuses the approved week-table value and is a multiple of 4, with no other spacing token change.
- The exact AM-04-04 text (including "ruling recorded 2026-12-02") is appended rather than rewritten in place, so previously approved copy stays auditable; the actual 2026-12-03 ruling date lives in the UAT disposition and STATE.md note.
- The pinned cell uses an opaque `#ffffff` background with a scoped `#f1f8e9` override on estimated rows, so the tint and the text-first estimate label survive pinning without any new palette value.
- The plan's verification command, its `<fails_when>` and its `[VALIDATED: bash -n exit 0]` record were not changed; the 375px visual check is routed to end-of-phase human verification because jsdom cannot measure layout.

## Deviations from Plan

None - the plan executed exactly as written under the recorded amend-sticky-first-column branch.

## Issues Encountered

- The UI-SPEC already carried an `## Amendments (post-UAT)` section immediately after Checker Sign-Off from plan 04-06, so the AM-04-04 entry was appended there (after AM-04-03) rather than creating a duplicate heading; the exact text and append-only semantics are preserved.
- The combined verification emitted Vite's pre-existing chunk-size warning for the bundled price snapshot. It is unrelated to this plan and already logged in `deferred-items.md`; no action taken.

## User Setup Required

None - no external service configuration required.

## Threat Flags

None. No new network endpoint, auth path, file access pattern or schema change was introduced. The sticky-column/pinned-background boundary (T-04-21) is mitigated by the blocking-human ruling before any edit, the `th[scope=row]` rowheader semantics mirroring the approved week-table pattern, the explicitly recorded 44rem min-width, the scoped pinned-cell rule keeping `#f1f8e9` on estimated rows, no new palette value or dependency, the four count gates, and the 375px human visual backstop.

## Known Stubs

None.

## Next Phase Readiness

- G-04-8 is closed under the recorded amend-sticky-first-column ruling; Phase 4 is at 7/7 plans with the 375px visual confirmation handed to end-of-phase human verification.
- Price data, basket arithmetic, estimate label strings, `STATE_VERSION`, all other test files and the deferred test-10 idea in `04-UAT.md` are unchanged. The full suite passes (25 files / 248 tests).

## Self-Check: PASSED

- All six modified production/planning files and this summary exist on disk with the expected content.
- Task 2 commit `e074ba8` is HEAD and an ancestor of HEAD.
- Combined plan verification passed unchanged: `sticky/min-width gates OK` (1/1/4/2 against baselines 0/0/2/1), 24/24 named tests, strict `npm run build`.
- Full suite: 25 files / 248 tests passed.
- Acceptance checks passed: exact AM-04-04 text and all five appended UI-SPEC rows present, original backstop rows replaced, no new hex value, no dependency/schema/data change, deferred test-10 untouched.
- No `.planning/debug/` or `.planning/ui-reviews/` file was staged or modified; the pre-existing `.planning/state.json` change was left untouched.

---
*Phase: 04-selected-store-basket-pricing-empty-states*
*Completed: 2026-12-03*
