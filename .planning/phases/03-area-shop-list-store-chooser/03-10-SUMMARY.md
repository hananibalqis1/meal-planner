---
phase: 03-area-shop-list-store-chooser
plan: 10
subsystem: ui
tags: [react, week-table, sticky-header, aria-pressed, rollup, vitest, css, accessibility]

requires:
  - phase: 03-area-shop-list-store-chooser
    provides: "The semantic week table and cheat-day logging built by 03-06 plus the diagnosis in .planning/debug/weekly-table-clarity.md"
provides:
  - "Sticky Day column header and suggested meal times in all four slot headers"
  - "A derived aria-pressed selected state on the cheat-bucket CTAs and a concise daily kcal cell"
  - "A self-explanatory weekly roll-up with a Met/Over/Under legend matching the +/-1% tolerance"
affects: [03-area-shop-list-store-chooser, 03-UAT.md]

actuals:
  tokens: 2145
  tasks: 3
  commits: 3

commits: 3
plan_head_before: eed7c9b8612c4675211ff28e895b70137e78410d
plan_head_after: cc0aae64b4f67edca54aecf55ecd22faac8e0a37

tech-stack:
  added: []
  patterns:
    - "Static display-only label map (SLOT_TIME: Record<MealSlot, string>) keeps presentation copy out of recipe/plan data"
    - "A derived activeBucket from loggedKcal drives aria-pressed and a selected class without new state"

key-files:
  created: []
  modified:
    - src/components/WeekPlan.tsx
    - src/styles.css
    - tests/weekplan.test.tsx

key-decisions:
  - "Meal times are new static copy in a SLOT_TIME label map; no time field was added to recipes, plan data or generated JSON."
  - "Only the first thead column header is pinned with z-index 2 above the z-index 1 day row headers; the thead is not vertically sticky and print rules are untouched."
  - "activeBucket is declared immediately after buckets (its dependency) rather than directly after loggedKcal, avoiding a block-scoped use-before-declaration while still deriving solely from loggedKcal."
  - "The selected bucket reuses the approved #1b5e20 / #f1f8e9 tokens with a transparent 2px base border so selection causes no layout shift."
  - "The daily kcal cell is the bare number under an already-labelled column; targetKcal and all roll-up figures stay byte-for-byte."
  - "Roll-up status assertions read only the [data-status] pill so the new legend cannot satisfy /under/i or /over/i on its own."

patterns-established:
  - "Presentation-only clarity fixes are verified by exact header/cell strings plus source-level CSS grep gates, with domain-math files asserted absent from the diff."

requirements-completed: [STORE-01, STORE-02]

coverage:
  - id: D1
    description: "Slot headers carry the requested suggested times in SLOTS order and Day remains the first column header."
    verification:
      - kind: unit
        ref: "tests/weekplan.test.tsx#aligns all four meal slots in scannable columns"
        status: pass
    human_judgment: false
  - id: D2
    description: "The Day header stays pinned above the sticky day cells while the table scrolls horizontally at narrow widths."
    verification:
      - kind: other
        ref: "grep -cF \"week-table thead th[scope='col']\" src/styles.css (1); z-index 2 vs row-header z-index 1"
        status: pass
    human_judgment: true
    rationale: "Computed sticky positioning under a narrow viewport is a browser-rendering judgment; jsdom does not evaluate CSS sticky behavior."
  - id: D3
    description: "Exactly one cheat bucket exposes aria-pressed=true and the selected class after a click; a custom kcal value leaves none selected."
    verification:
      - kind: unit
        ref: "tests/weekplan.test.tsx#marks only the clicked cheat bucket selected and clears it for a custom value"
        status: pass
    human_judgment: false
  - id: D4
    description: "The pressed bucket shows the approved border/tint with no layout shift."
    verification:
      - kind: other
        ref: "grep of .cheat-buckets button[aria-pressed='true'] and transparent 2px base border in src/styles.css"
        status: pass
    human_judgment: true
    rationale: "CSS color/border rendering and layout stability are visual-affordance judgments not asserted by the DOM tests."
  - id: D5
    description: "The non-cheat daily kcal cell shows only the number for a known plan.days entry."
    verification:
      - kind: unit
        ref: "tests/weekplan.test.tsx#aligns all four meal slots in scannable columns (exact cells[4].textContent)"
        status: pass
    human_judgment: false
  - id: D6
    description: "The weekly roll-up states its purpose and defines Met, Over and Under consistently with the +/-1% tolerance, including 'more than 1% below'."
    verification:
      - kind: unit
        ref: "tests/weekplan.test.tsx#rolls planned days plus logged cheat kcal into the weekly status"
        status: pass
    human_judgment: false
  - id: D7
    description: "Status assertions are scoped to the data-status pill so the legend cannot mask a status regression; full suite and build stay green with no domain/data changes."
    verification:
      - kind: unit
        ref: "tests/weekplan.test.tsx#rolls planned days plus logged cheat kcal into the weekly status; npm test (197 passed); npm run build"
        status: pass
    human_judgment: false

duration: 6 min
completed: 2026-11-30
status: complete
---

# Phase 03 Plan 10: Weekly Table Clarity Gap Closure Summary

**Sticky Day header, timed meal-slot labels, a derived selected cheat CTA, a concise kcal cell and a self-explanatory roll-up legend — all five G-03-9 presentation gaps closed without changing domain math**

## Performance

- **Duration:** 6 min
- **Started:** 2026-11-30T07:26:15Z
- **Completed:** 2026-11-30T07:32:04Z
- **Tasks:** 3
- **Files modified:** 3

## Accomplishments

- Added `SLOT_TIME` static labels so the four headers read `Breakfast (8-10am)`, `Lunch (12-2pm)`, `Dinner (7-9pm)` and `Supper (light)` in `SLOTS` order, with `Day` still first.
- Pinned the first thead column header with `position: sticky; left: 0; z-index: 2` above the existing `z-index: 1` day row headers; scroll container, 44rem minimum width and print rules untouched.
- Derived `activeBucket` from `loggedKcal` and exposed `aria-pressed` plus a selected class on the three cheat-bucket buttons, styled with the approved `#1b5e20` / `#f1f8e9` tokens over a transparent 2px base border.
- Shortened the non-cheat sixth cell to `{planned.totalKcal}` and removed the now-dead `.day-kcal` selector from the grouped CSS rule.
- Added a roll-up purpose sentence and a visible `Met = within 1% … Over = more than 1% above … Under = more than 1% below your weekly budget.` legend, while keeping the equation, numbers, labels, `data-status` and maintenance note byte-for-byte.
- Scoped the roll-up status assertions to `[data-status]` and added focused tests for timed headers, bucket selection, exact kcal cell text and the legend copy.

## Task Commits

Each task was committed atomically:

1. **Task 1: Pin the Day header and add suggested meal times to slot headers** - `70a9244` (feat)
2. **Task 2: Show a selected cheat bucket and shorten the daily kcal cell** - `ae2532a` (feat)
3. **Task 3: Explain the weekly roll-up and define the status tags** - `cc0aae6` (feat)

**Plan metadata:** `docs(03-10): complete weekly table clarity gap closure plan`

## Files Created/Modified

- `src/components/WeekPlan.tsx` - `SLOT_TIME` labels, sticky Day column header markup, derived selected bucket state, concise kcal cell, roll-up purpose and legend.
- `src/styles.css` - sticky first-column thead rule (z-index 2), transparent 2px bucket base border, pressed-bucket styling, `.day-kcal` removal.
- `tests/weekplan.test.tsx` - timed header array and Day-first assertion, bucket selection/custom-value test, exact kcal cell text, status-pill-scoped roll-up assertions and legend/purpose checks.

## Decisions Made

- Meal times are presentation copy only: no time field exists in recipes, plan data or generated JSON, and no such field was introduced.
- Only the first thead cell is pinned horizontally; making the whole thead vertically sticky was explicitly out of scope, as were `.week-table-scroll`, the 44rem minimum width and print rules.
- `activeBucket` sits after its `buckets` dependency to respect JavaScript declaration order while remaining derived solely from `loggedKcal` (a custom typed value matches no bucket, so all three buttons read false).
- The selected-state styling reuses the same approved tokens as the 03-09 toggle; a transparent base border prevents a 2px layout shift on selection.
- The roll-up legend describes the same ±1% tolerance implemented by `weeklyStatus()`; no `title`/`aria-label` was added, so the region's accessible name is unchanged.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None. Verification: the three task grep gates were all measured at 0 before the change and non-zero after; `tests/weekplan.test.tsx` 10 passed; neighbour suites (`app`, `onboarding`, `settings`) 30 passed; full `npm test` 197 passed (196 baseline + 1 new test); `npm run build` clean (`tsc -b` and Vite). The Vite chunk-size advisory is pre-existing and unrelated. `src/lib/plan.ts`, `src/lib/basket.ts`, `src/lib/storage.ts`, `package.json` and generated JSON are absent from the diff. No authentication gates were hit.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

Gap G-03-9 (D-TABLE2) is closed: the weekly table is scannable at narrow widths, cheat-day selection is unambiguous, and the roll-up explains itself without altering any domain result. Remaining round-2 work is tracked by 03-11. `STATE_VERSION`, the v2 storage shape and all generated data remain untouched.

## Self-Check: PASSED

- All 3 modified files exist on disk.
- All three task commits (`70a9244`, `ae2532a`, `cc0aae6`) are ancestors of HEAD; `git rev-list --count eed7c9b..HEAD` = 3.
- Focused suite 10 passed, neighbour suites 30 passed, full suite 197 passed, `npm run build` succeeded, all grep gates non-zero, no stub patterns, and no forbidden files in the diff.

---
*Phase: 03-area-shop-list-store-chooser*
*Completed: 2026-11-30*
