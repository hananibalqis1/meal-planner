---
phase: 03-area-shop-list-store-chooser
plan: 06
subsystem: ui
tags: [react, typescript, semantic-table, css, accessibility, vitest, gap-closure]
requires:
  - phase: 03-area-shop-list-store-chooser
    provides: "Phase 3 store chooser and week-plan presentation baseline from plans 01-05"
provides:
  - "Semantic seven-row weekly meal table with four aligned per-slot columns and a Daily kcal column"
  - "Horizontal-scrolling table shell with a sticky day column for narrow viewports"
  - "Row/cell-based regression coverage that replaces card-role assertions in weekplan and app tests"
affects:
  - "Phase 3 verification of UAT gap G-03-4"
  - "Any future week-plan presentation work"
actuals:
  tokens: 4423
  tasks: 2
  commits: 2
commits: 2
plan_head_before: 7eb897baa0cee06725b1118c8e94192459c69f3e
plan_head_after: 175147af49dd61d5d63441df17fd0fca13d5c7dc
tech-stack:
  added: []
  patterns:
    - "Semantic <table> with scope='col' headers, scope='row' day headers and a colSpan cheat cell"
    - "Shared basket-table cell/header tokens extended to the week table; sticky first column inside an overflow-x container"
key-files:
  created: []
  modified:
    - src/components/WeekPlan.tsx
    - src/styles.css
    - tests/weekplan.test.tsx
    - tests/app.test.tsx
    - .planning/codebase/ARCHITECTURE.md
    - .planning/phases/03-area-shop-list-store-chooser/03-PATTERNS.md
key-decisions:
  - "Days are rows and meal slots are columns; the cheat day stays a row with a colSpan=5 cell so its kcal input, three quick buckets and role=status overage message remain intact."
  - "The table reuses approved basket-table cell/header tokens and the existing cream/green cheat styling rather than introducing a new design system."
patterns-established:
  - "Week-plan presentation uses semantic table roles so column scannability is testable with rowheader/cell queries."
requirements-completed: [STORE-01, STORE-02]
coverage:
  - id: D1
    description: "Seven-day plan renders as a semantic table with six column headers, seven day row headers and four per-slot meal cells"
    requirement: STORE-02
    verification:
      - kind: unit
        ref: "tests/weekplan.test.tsx#renders seven Monday-to-Sunday rows with a distinct cheat row"
        status: pass
      - kind: unit
        ref: "tests/weekplan.test.tsx#aligns all four meal slots in scannable columns"
        status: pass
    human_judgment: false
  - id: D2
    description: "Cheat row retains its kcal input, three quick buckets and role=status overage message with unchanged callbacks"
    requirement: STORE-02
    verification:
      - kind: unit
        ref: "tests/weekplan.test.tsx#logs cheat kcal loosely and flags an overage without blocking"
        status: pass
      - kind: unit
        ref: "tests/app.test.tsx#keeps a moved cheat day and its log through reload and a later body-stat save"
        status: pass
    human_judgment: false
  - id: D3
    description: "Table scrolls horizontally below its 44rem minimum width with the day column sticky; print behaviour is unchanged"
    verification:
      - kind: other
        ref: "npm run build plus grep of .week-table-scroll / min-width / sticky rules in src/styles.css"
        status: pass
    human_judgment: true
    rationale: "Narrow-viewport scrolling, sticky-column visibility and print output are visual layout behaviours not asserted by jsdom tests; phase UAT must check them in a browser."
  - id: D4
    description: "Card-role assertions replaced by row/cell assertions in both suites; roll-up, dialog, cheat-log and persistence cases still pass"
    verification:
      - kind: unit
        ref: "npm test -- tests/weekplan.test.tsx tests/app.test.tsx (17 passed)"
        status: pass
    human_judgment: false
  - id: D5
    description: "Descriptive docs name the seven-row table layout and describe the retained generic grid base"
    verification:
      - kind: other
        ref: "git diff -- .planning/codebase/ARCHITECTURE.md .planning/phases/03-area-shop-list-store-chooser/03-PATTERNS.md"
        status: pass
    human_judgment: false
duration: 6 min
completed: 2026-11-30
status: complete
---

# Phase 03 Plan 06: Weekly Plan Table Gap Closure Summary

**Semantic seven-row weekly meal table with four column-aligned meal slots, a sticky day column and an intact cheat-day row, closing UAT gap G-03-4**

## Performance

- **Duration:** 6 min
- **Started:** 2026-11-30T03:09:56Z
- **Completed:** 2026-11-30T03:16:29Z
- **Tasks:** 2 of 2
- **Files modified:** 6
- **Code commits:** 2 (plan metadata committed separately with STATE/ROADMAP/REQUIREMENTS)

## Accomplishments

- Replaced the seven `<article class="day-card">` blocks with a labelled `<table class="week-table">`: six `scope="col"` headers (`Day`, four meal slots, `Daily kcal`) and seven `scope="row"` day headers, so a meal or kcal figure can be scanned down a column.
- Mapped the planner's fixed slot order into four predictable cells per non-cheat day, showing each meal name with a `<span class="meal-kcal">` figure and an em dash for an empty slot; the daily total line is unchanged.
- Kept the cheat day as a table row with a single `colSpan={5}` cell containing the verbatim badge, labelled kcal input, three quick-bucket buttons and conditional `role="status"` overage message; `logCheat`, `confirmMove`, the dialog, warnings and weekly roll-up are untouched.
- Added `.week-table-scroll` (`overflow-x: auto`, capped width) and `.week-table` (`min-width: 44rem`) with a sticky `th[scope='row']` day column, reusing approved `.basket-table` cell/header tokens and the cream/green cheat-row treatment.
- Removed only dead `.day-card`, `.cheat-card`, `.meals` and `.day-cards` rules while preserving `.cards`, `.store-list`, unpriced lists, source URLs and the `@media print` block.
- Rewrote the weekplan card test into two row/cell tests and switched all three app cheat-card assertions to the Wednesday rowheader's `tr`; updated ARCHITECTURE.md and 03-PATTERNS.md to describe the shipped layout.

## Task Commits

Each task was committed atomically:

1. **Task 1: Replace day cards with a semantic seven-row meal table** - `98b5f4f` (feat)
2. **Task 2: Style the table for narrow widths and refresh the descriptive docs** - `175147a` (style)

**Plan metadata:** committed together with STATE.md, ROADMAP.md and REQUIREMENTS.md after this summary.

## Files Created/Modified

- `src/components/WeekPlan.tsx` - semantic table markup, local `SLOTS` constant and `MealSlot` type import; presentation only.
- `src/styles.css` - week-table scroll container, sticky day column, reused cell tokens; dead card rules removed.
- `tests/weekplan.test.tsx` - row/column alignment and cheat-row assertions replace card-role assertions.
- `tests/app.test.tsx` - Wednesday cheat row asserted via `rowheader` + `closest('tr')` after move, reload and body-stat save.
- `.planning/codebase/ARCHITECTURE.md` - WeekPlanView row now names a seven-row weekly table.
- `.planning/phases/03-area-shop-list-store-chooser/03-PATTERNS.md` - generic grid base and `.week-table` sticky-row-header pattern described.

## Decisions Made

- Days-as-rows / slots-as-columns mirrors `src/lib/plan.ts:19` slot order, giving deterministic column alignment without changing the plan pipeline.
- The cheat row uses a single `colSpan={5}` cell instead of being split into slot columns, preserving the interface verbatim and avoiding a misleading meal grid for the cheat day.
- CSS reuses the approved `.basket-table` tokens and the existing cream/green palette; no new design system, dependency or generated-data edit.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Incorrect documentation] Corrected stale component JSDoc**
- **Found during:** Task 1 (semantic table refactor)
- **Issue:** The plan instructed leaving everything outside the day-cards block untouched, but the component JSDoc still read "Seven meal cards in week order. The cheat card collects...", which became factually wrong after the conversion.
- **Fix:** Changed two words to "Seven meal rows" / "The cheat row" — comment-only; no runtime behaviour touched.
- **Files modified:** `src/components/WeekPlan.tsx`
- **Verification:** `npm test -- tests/weekplan.test.tsx tests/app.test.tsx` (17 passed), `npm run build` green.
- **Committed in:** `98b5f4f` (Task 1 commit)

---

**Total deviations:** 1 auto-fixed (1 incorrect-documentation correction).
**Impact on plan:** Comment-only accuracy fix; no scope creep, no data/state/callback change.

## Issues Encountered

- The plan cited `.planning/codebase/ARCHITECTURE.md:171`, but in the current file the "seven day cards" sentence is at line 58; the same descriptive sentence was updated there. No locked decision, requirement or UAT record was altered.
- `npm run build` emits the repository's pre-existing >500 kB chunk-size warning for the committed price snapshot; the build still succeeds.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- UAT gap G-03-4 is addressed: the weekly plan is a scannable table and the earlier Enter-navigation and ALL-CAPS sub-gaps are covered by their own gap plans.
- 186/186 tests pass and `npm run build` is green; no storage, plan, generated-data or package file changed.
- Phase 3 verification should include a browser check that the table scrolls horizontally below 44rem with the day column visible and that print output is unchanged (deliverable D3).

---
*Phase: 03-area-shop-list-store-chooser*
*Completed: 2026-11-30*

## Self-Check: PASSED

- All 7 created/modified files verified present on disk.
- Both task commits (`98b5f4f`, `175147a`) verified as ancestors of HEAD.
- Frontmatter metrics, coverage block and `status: complete` verified in SUMMARY.md.
