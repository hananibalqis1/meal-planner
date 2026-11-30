---
phase: 03-area-shop-list-store-chooser
plan: 11
subsystem: ui
tags: [react, store-chooser, coverage-disclosure, empty-state-copy, vitest, ui-spec, deferred-v2]

requires:
  - phase: 03-area-shop-list-store-chooser
    provides: "Approved 03-UI-SPEC contract plus the StoreChooser and both hosts built by plans 01-10"
provides:
  - "Visible selection instruction stating rows are unselected options to tick"
  - "Visible disclosure that the offline snapshot holds up to 2 best-covered shops per area"
  - "Coverage-aware empty-state copy that points to a nearby town or district instead of blaming the area choice"
  - "UI-SPEC Copywriting Contract rows for the instruction, disclosure and revised empty state"
  - "STATE.md deferred-item record for DATA-03 targeted expansion with the cap unchanged"
affects: [03-area-shop-list-store-chooser, 03-UAT.md, phase-04-basket-pricing]

actuals:
  tokens: 709
  tasks: 2
  commits: 2

commits: 2
plan_head_before: 921f16b01baa7a2973e4085451cf0352e6efc9fd
plan_head_after: 77ff45c5da628d4d188a3c01a2501c268eb93027

tech-stack:
  added: []
  patterns:
    - "Static explanatory copy is defined as module-level UPPER_SNAKE_CASE constants and rendered as plain React text, never derived from addresses or user input"
    - "Copy regressions are locked by asserting the exact phrases and their document order relative to the first shop checkbox"

key-files:
  created: []
  modified:
    - src/components/StoreChooser.tsx
    - tests/storechooser.test.tsx
    - .planning/phases/03-area-shop-list-store-chooser/03-UI-SPEC.md
    - .planning/STATE.md

key-decisions:
  - "SELECTION_HINT and COVERAGE_NOTE are static React text in the populated branch — no runtime fetch, display limit, pagination, dependency or per-row district detail was added."
  - "The empty state now explains that this area has no shops in the offline snapshot and suggests a nearby town or district, rather than implying the user chose the wrong area."
  - "The disclosure describes the ruled-on build-time cap honestly while DATA-03 targeted expansion stays a deferred v2 option; PREMISES_PER_DISTRICT = 2 and the generated snapshot are untouched."

patterns-established:
  - "Disclosure copy appears between the count and the bulk toggle, and between the toggle and the list, so it is visible at zero selected without changing the list itself."

requirements-completed: [STORE-01, STORE-02]

coverage:
  - id: D1
    description: "At zero selected, the populated chooser visibly says the listed shops are unselected options the user ticks."
    requirement: STORE-02
    verification:
      - kind: unit
        ref: "tests/storechooser.test.tsx#labels rows as unselected options and discloses the offline coverage before the list"
        status: pass
    human_judgment: false
  - id: D2
    description: "The chooser discloses that the offline snapshot contains up to 2 best-covered shops per area before the shop list."
    requirement: STORE-01
    verification:
      - kind: unit
        ref: "tests/storechooser.test.tsx#labels rows as unselected options and discloses the offline coverage before the list"
        status: pass
    human_judgment: false
  - id: D3
    description: "The empty state explains offline snapshot coverage and suggests a nearby town or district instead of blaming the user's area choice."
    requirement: STORE-01
    verification:
      - kind: unit
        ref: "tests/storechooser.test.tsx#shows the documented empty state for zero valid shops, never a raw error; tests/storechooser.test.tsx#shows the same empty state for an area whose premise codes all go unresolved"
        status: pass
    human_judgment: false
  - id: D4
    description: "The approved UI-SPEC Copywriting Contract records the selection instruction, coverage disclosure and honest empty-state body."
    requirement: STORE-01
    verification:
      - kind: other
        ref: "grep -cF 'up to 2 best-covered shops' .planning/phases/03-area-shop-list-store-chooser/03-UI-SPEC.md (2)"
        status: pass
    human_judgment: true
    rationale: "Grep proves the copy rows exist, but contract wording and checker enforceability need human review."
  - id: D5
    description: "STATE.md records DATA-03 targeted expansion as deferred v2 with PREMISES_PER_DISTRICT still 2 and the generated snapshot unchanged."
    verification:
      - kind: other
        ref: "grep -cF 'targeted expansion' .planning/STATE.md (1); grep -qF 'PREMISES_PER_DISTRICT = 2' scripts/refresh-data.mjs (found); diff excludes all generated JSON and pipeline files"
        status: pass
    human_judgment: false
  - id: D6
    description: "Chooser/host tests, neighbour suites, the full suite and the TypeScript/Vite build stay green with no new dependency or storage change."
    verification:
      - kind: other
        ref: "npm test -- tests/storechooser.test.tsx tests/onboarding.test.tsx tests/settings.test.tsx tests/app.test.tsx (42 passed); npm test (198 passed); npm run build (tsc -b and Vite clean)"
        status: pass
    human_judgment: false
  - id: D7
    description: "The added copy actually dispels the 'are these suggestions?' and 'why only two shops?' confusion at zero selected."
    verification: []
    human_judgment: true
    rationale: "Whether the wording reads as honest and explanatory to a user is a UX judgment; automated tests only prove the copy is present and correctly placed."

duration: 5 min
completed: 2026-11-30
status: complete
---

# Phase 03 Plan 11: Coverage-Honest Store Chooser Copy Summary

**Chooser now labels rows as unselected options and discloses the up-to-2-per-area offline snapshot, with an explanatory empty state and DATA-03 targeted expansion deferred to v2**

## Performance

- **Duration:** 5 min
- **Started:** 2026-11-30T07:35:19Z
- **Completed:** 2026-11-30T07:40:42Z
- **Tasks:** 2
- **Files modified:** 4

## Accomplishments

- Added `SELECTION_HINT` and `COVERAGE_NOTE` module constants in `StoreChooser.tsx` and rendered them as static paragraphs: the instruction between the live count and the bulk toggle, the disclosure between the toggle and the shop list.
- Replaced `EMPTY_BODY` with honest copy that says no shops are included for this area in the offline snapshot, states the same up-to-two-per-area coverage, and suggests trying a nearby town or district before ticking the shops actually visited.
- Updated the two empty-state tests to assert the revised body clause and kept their no-alert/no-checkbox guards; added a focused test proving both phrases appear before the first shop checkbox in document order.
- Added `Selection instruction` and `Coverage disclosure` rows to the approved `## Copywriting Contract` and revised its `Empty state body` row; no other section, token or sign-off box changed.
- Added one `## Deferred Items` row in `STATE.md` recording DATA-03 targeted expansion as a v2 option with `PREMISES_PER_DISTRICT = 2` and the generated snapshot untouched in v1.

## Task Commits

Each task was committed atomically:

1. **Task 1: Make selection state and snapshot coverage explicit in the chooser** - `4256b31` (feat)
2. **Task 2: Update the copy contract and record targeted expansion as deferred** - `77ff45c` (docs)

**Plan metadata:** `docs(03-11): complete coverage-honest chooser copy plan` (final metadata commit, see git log for hash)

## Files Created/Modified

- `src/components/StoreChooser.tsx` - selection instruction and coverage disclosure paragraphs, honest empty-state body.
- `tests/storechooser.test.tsx` - revised empty-state assertions and a new copy-placement regression case.
- `.planning/phases/03-area-shop-list-store-chooser/03-UI-SPEC.md` - three updated Copywriting Contract rows.
- `.planning/STATE.md` - DATA-03 targeted expansion recorded as deferred v2.

## Decisions Made

- All new copy is trusted static React text; no runtime fetch, display limit, pagination, new dependency or per-row district detail was introduced (D-01/D-02/D-03 preserved).
- The disclosure names the real build-time coverage rather than hiding it, while the ruled-on cap and generated JSON stay byte-for-byte unchanged.
- Copy placement puts both explanations above the list so they are visible at zero selected; the count, checkboxes, aria-labels, error copy and bulk toggle from plan 09 remain unchanged.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None. Verification: `tests/storechooser.test.tsx` 12 passed; chooser/host suites 42 passed; neighbour suites (`areapicker`, `shoppinglist`, `weekplan`) 26 passed; full `npm test` 198 passed; `npm run build` clean (`tsc -b` and Vite, with the pre-existing chunk-size advisory only). Both grep gates printed non-zero, the cap guard found `PREMISES_PER_DISTRICT = 2`, and no forbidden file appears in the diff. No authentication gates were hit.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

Gaps G-03-8 and G-03-10 (D-COVERAGE) are closed in copy: the chooser says its rows are unselected options, discloses the up-to-two-per-area offline snapshot, and explains the empty state instead of blaming the area choice. Targeted expansion (DATA-03) is explicitly deferred to v2 with the cap unchanged, so the ~2 MB snapshot budget and locked v1 policy remain intact. `scripts/refresh-data.mjs`, `src/data/generated/*.json`, `src/lib/storage.ts` and `STATE_VERSION` are absent from the diff.

## Self-Check: PASSED

- All four modified files exist on disk.
- Both task commits (`4256b31`, `77ff45c`) are ancestors of HEAD; `git rev-list --count 921f16b..HEAD` = 2.
- No stub patterns in changed files; no new threat surface (static React text only).

---
*Phase: 03-area-shop-list-store-chooser*
*Completed: 2026-11-30*
