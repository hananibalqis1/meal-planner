---
phase: 03-area-shop-list-store-chooser
plan: 02
subsystem: ui
tags: [react, vitest, css, store-chooser, accessibility, offline]

# Dependency graph
requires:
  - phase: 03-01
    provides: "StoreChooser component, shopsForArea resolution and the tracer Onboarding integration"
provides:
  - "Dedicated Vitest contract suite for every observable store-chooser state and interaction"
  - "Plain-CSS chooser styling reusing approved tokens: capped scroll, 44px rows, selected tint and focus ring"
affects: [04-basket-pricing-from-selected-stores, 05-pwa-offline-proof]

# Actuals (#2632) — chars/4 over the realized diff, same scale as the plan estimate
actuals:
  tokens: 2582
  tasks: 2
  commits: 2

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Component contract tests derive fixtures from committed JSON instead of hardcoding premise codes or names"
    - "New chooser CSS extends existing .area-picker__* rules instead of adding a design system or dependency"

key-files:
  created:
    - tests/storechooser.test.tsx
  modified:
    - src/styles.css

key-decisions:
  - "Authored the suite against the already-implemented StoreChooser from plan 01, so the test file itself is the deliverable; no production behavior was changed in Task 1"
  - "Derived the area fixture by scanning committed areas.json districts for one resolving at least two priced premises — no hardcoded premise code, name or address"
  - "Styled both .store-chooser__address (the class the component actually emits) and the plan's .store-chooser__meta alias with the same long-text backstop"
  - "Overrode the inherited .area-picker__row column layout with a flex row plus a 0.25rem (4px) checkbox-to-label gap, keeping the 44px minimum row target"

patterns-established:
  - "Module-namespace spying on shopsForArea injects thrown values and partial result sets into a controlled component test"
  - "Chooser CSS reuses approved colors (#1b5e20, #c8e6c9, #f1f8e9, #ff8f00) and on-scale spacing only"

requirements-completed: [STORE-01, STORE-02]

# Coverage metadata (#1602)
coverage:
  - id: D1
    description: "Every observable store-chooser state and interaction is asserted by a dedicated component suite with exact UI-SPEC copy and native controls"
    requirement: STORE-02
    verification:
      - kind: unit
        ref: "tests/storechooser.test.tsx#10 cases: empty, unresolved, populated rows, count, bulk, toggles, partial, error, no-persistence"
        status: pass
    human_judgment: false
  - id: D2
    description: "Chooser CSS caps the list at 18rem with 44px rows, selected border/tint, #ff8f00 focus ring and long-text wrapping within approved tokens"
    requirement: STORE-02
    verification:
      - kind: other
        ref: "npm run build (tsc -b && vite build); src/styles.css .store-chooser__* rules"
        status: pass
    human_judgment: true
    rationale: "jsdom does not lay out CSS; overflow behavior, focus-ring contrast and long-text wrapping are documented UI-SPEC visual backstops requiring human sign-off."

plan_head_before: 0e32d61eae19c995a5baaa8ad1d263252068a32d
plan_head_after: 250f9dd49fb2e270e5bd06b1951f0097e5252d16

# Metrics
duration: 4min
completed: 2026-11-27
status: complete
---

# Phase 03 Plan 02: Area Shop List & Store Chooser Summary

**Ten-case Vitest contract suite for the inline store chooser plus plain-CSS capped-scroll rows, selected tint and focus rings built only from approved tokens**

## Performance

- **Duration:** 4 min (3 min 30 s)
- **Started:** 2026-11-27T08:11:44Z
- **Completed:** 2026-11-27T08:15:14Z
- **Tasks:** 2 of 2
- **Files modified:** 2
- **Test totals:** 176 passed (160-test baseline + 16 Phase 3 cases); chooser suite alone 10 passed; host suites 22 passed

## Accomplishments

- `tests/storechooser.test.tsx` pins the full observable contract: documented empty copy with no raw alert, one native labelled checkbox per row with premise and address text only (D-02, D-03), zero/one/many `role="status"` counts (D-06, D-07), exact select-all/clear payloads, checkbox and label toggles, partial resolution, defensive error copy with no exception text, and no localStorage writes (D-04).
- Fixtures are derived from committed `areas.json` / `prices.json`: the suite picks a district resolving at least two real premises, so no assertion depends on a hardcoded premise code, name or address.
- `src/styles.css` adds `.store-chooser__*` rules reusing the approved plain-CSS tokens: 18rem capped scroll, 44px minimum rows, 4px checkbox gap, `#1b5e20` selected border and check accent, `#f1f8e9` selected tint, `#ff8f00` focus ring, and `overflow-wrap: anywhere` on long names and addresses.
- No new dependency, font, icon, off-scale spacing value or color outside the approved table was introduced; the build type-checks and bundles successfully.

## Task Commits

Each task was committed atomically:

1. **Task 1: Cover the full store-chooser state and interaction contract** — `a7a41ef` (test)
2. **Task 2: Style the chooser within the approved design tokens** — `250f9dd` (feat)

**Plan metadata:** recorded in the final `docs(03-02)` commit (SUMMARY, STATE and ROADMAP only; requirement IDs stay open until sibling plan 03-03 finishes).

## Files Created/Modified

- `tests/storechooser.test.tsx` — new 10-case component contract suite derived from the committed snapshot
- `src/styles.css` — 77 lines of chooser classes reusing approved tokens; existing `.card`, `.area-picker__*` and provenance rules unchanged

## Decisions Made

- The task carries `tdd="true"`, but `init.execute-phase` reports `tdd_mode: false` and plan 01 already shipped the working `StoreChooser`. There was no missing implementation to make a test fail, so the RED phase was inapplicable; the test suite is the deliverable and was committed under the `test(03-02)` convention, with all 10 cases passing.
- Styled `.store-chooser__address` because that is the class the component emits, and kept `.store-chooser__meta` as the plan-named alias for the same long-text treatment.
- Added `.store-chooser__empty` heading/body margins and a `store-chooser h2` top-margin reset so every emitted class has a rule without touching existing selectors.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

- The production build emits its pre-existing "chunk larger than 500 kB" advisory for the bundled 1.7 MB price snapshot. It is unrelated to this plan's test and CSS changes and was left untouched per the scope boundary.
- No authentication gates, blocked preconditions or checkpoints were encountered.

## User Setup Required

None - no external service configuration required; all data is bundled JSON.

## Next Phase Readiness

- Ready for 03-03: the chooser now has a full component contract suite and styling in both hosts' shared CSS. Plan 03 owns the Settings integration and draft/ephemeral coverage.
- Wave-boundary verification is green: host suites 22 passed, full suite 176 passed, `npm run build` succeeded. No blockers.

---
*Phase: 03-area-shop-list-store-chooser*
*Completed: 2026-11-27*

## Self-Check: PASSED

- `tests/storechooser.test.tsx` and `src/styles.css` exist on disk; both task commits (`a7a41ef`, `250f9dd`) are ancestors of HEAD.
- Measured 2 commits from the persisted plan ledger; `npm test` → 176 passed; `npm run build` succeeded.
- All task acceptance criteria verified; no stubs, skipped tests or unrun `<verify>` commands.
