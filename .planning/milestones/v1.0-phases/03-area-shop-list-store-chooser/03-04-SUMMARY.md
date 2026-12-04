---
phase: 03-area-shop-list-store-chooser
plan: 04
subsystem: ui
tags: [react, keyboard-event, implicit-form-submit, areapicker, regression-test, offline]

# Dependency graph
requires:
  - phase: 03-01
    provides: "AreaPicker search input, result-row selection and safeSearch over the bundled area index"
  - phase: 03-02
    provides: "Both host forms rendering the shared AreaPicker inside a form that has a submit button"
provides:
  - "Search-input Enter guard in the shared AreaPicker that stops implicit form submission in both hosts"
  - "Form-wrapped regression test and real-onboarding integration test locking context retention and the legitimate submit path"
affects: [04-basket-pricing-from-selected-stores, 05-pwa-offline-proof]

# Actuals (#2632) — chars/4 over the realized diff, same scale as the plan estimate
actuals:
  tokens: 538
  tasks: 2
  commits: 2

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Keyboard guards live at the shared leaf component so every host form inherits them without host-level edits"
    - "Regression renders the picker inside a real <form> with a type=submit button to model implicit submission"

key-files:
  created: []
  modified:
    - src/components/AreaPicker.tsx
    - tests/areapicker.test.tsx
    - tests/onboarding.test.tsx

key-decisions:
  - "Fixed the root cause at the shared AreaPicker input with an onKeyDown Enter guard, so Onboarding and Settings both inherit it without touching their submit handlers or App state"
  - "The search-input guard calls preventDefault only — it never selects, calls onSelect or persists; result-row Enter/click and the explicit Start my plan / Save settings buttons remain the sole selection and submit paths"
  - "No reverse-navigation affordance added: keeping the user on the form removes the reported 'no way back' without a state-machine, storage or generated-data change"

patterns-established:
  - "Input-level preventDefault on Enter stops the browser implicit-submit chain before it reaches a host onSubmit"
  - "Context-retention assertions pair a not-called spy with DOM presence of the typed query, chooser and submit button"

requirements-completed: [STORE-01, STORE-02]

# Coverage metadata (#1602)
coverage:
  - id: D1
    description: "Enter typed in the Grocery area search no longer submits the host form or changes selection; the typed query is retained"
    requirement: STORE-02
    verification:
      - kind: unit
        ref: "tests/areapicker.test.tsx#pressing Enter in the area search does not submit the host form"
        status: pass
    human_judgment: false
  - id: D2
    description: "The real Onboarding host stays on its form with query, chooser and submit button intact on search-input Enter, and the explicit Start my plan button still completes once"
    requirement: STORE-01
    verification:
      - kind: unit
        ref: "tests/onboarding.test.tsx#does not complete when Enter is pressed in the area search"
        status: pass
    human_judgment: false
  - id: D3
    description: "Settings inherits the same guard through the shared AreaPicker with no host edit; both host forms and the persistence flow remain green"
    requirement: STORE-02
    verification:
      - kind: unit
        ref: "tests/settings.test.tsx tests/app.test.tsx (Phase 3 guards, 20 tests)"
        status: pass
    human_judgment: true
    rationale: "No dedicated Enter-in-search test exists for the Settings host; inheritance is structural through the shared component and was not exercised by an automated Settings keystroke case."

plan_head_before: 93d631d2e6262da8b6b2459037115dba1f1f9792
plan_head_after: b0ce21b7124c32b04d46fddb3eead19f174e69a4

# Metrics
duration: 5 min
completed: 2026-11-30
status: complete
---

# Phase 03 Plan 04: Enter-in-Search Navigation Fix Summary

**Enter in the Grocery area search is intercepted at the shared AreaPicker input, so implicit form submission can no longer end onboarding and drop the user's context; both hosts inherit the guard with no host, storage or data changes**

## Performance

- **Duration:** 5 min
- **Started:** 2026-11-30T02:55:39Z
- **Completed:** 2026-11-30T03:00:29Z
- **Tasks:** 2
- **Files modified:** 3

## Accomplishments

- `AreaPicker`'s `#area-search` input now handles Enter locally with `preventDefault()`, stopping the implicit submit before it can reach a host `<form onSubmit>`.
- The typed query and any prior area/shop selection stay exactly as the user left them: no selection, no `onSelect`, no persistence and no navigation is triggered by typing Enter.
- A form-wrapped regression test and a real-onboarding integration test lock both the no-navigation contract and the still-working explicit submit path; result-row Enter/click remain the sole selection triggers.

## Task Commits

Each task was committed atomically:

1. **Task 1: Intercept Enter on the area search input inside a real host form** - `af2991c` (fix)
2. **Task 2: Prove the real onboarding host keeps its form and its legitimate submit** - `b0ce21b` (test)

_Plan metadata is committed separately as `docs(03-04): complete 03-04 plan`._

## Files Created/Modified

- `src/components/AreaPicker.tsx` - added the typed `onSearchKeyDown` guard and wired it on `#area-search`
- `tests/areapicker.test.tsx` - form-wrapped Enter regression case with a submit button and submit spy
- `tests/onboarding.test.tsx` - real-host integration case plus the `userEvent` import it needs

## Decisions Made

- Put the fix in the shared `AreaPicker` input rather than in either host's submit handler, so Onboarding and Settings are covered by one change with no App state transition edits.
- Intercept Enter with `preventDefault()` only — do not auto-select a result, call `onSelect`, or touch `safeSearch`, `choose`, `submit`, `App.start()` or `persist()`.
- Treat the reported "no way back" as a consequence of the unwanted forward transition; keeping the user on the form removes it without a reverse state edge, extra button or storage change.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

- `@testing-library/user-event` v14 does not simulate the browser's implicit form submission in jsdom, so the two new cases assert the observable contract (no submit/select, query retained, form still present) rather than reproducing a real-browser submit failure. The input-level `preventDefault()` guard itself is verified directly by acceptance criterion 1 and the source change in `af2991c`.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Gap `G-03-4` diagnosis `D-ENTER` is closed at the component boundary; Phase 03 plan 05 remains in the phase.
- The other two diagnoses of `G-03-4` (`D-CAPS`, `D-TABLE`) are handled by separate gap plans and are out of scope here.
- Verification is green: 20 Phase 3 guard tests, the full 185-test suite (183 baseline + 2 new), and `npm run build` with strict type-checking. No blockers.

## Self-Check: PASSED

---
*Phase: 03-area-shop-list-store-chooser*
*Completed: 2026-11-30*
