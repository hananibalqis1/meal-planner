---
phase: 03-area-shop-list-store-chooser
plan: 07
subsystem: ui
tags: [react, area-picker, copy-hierarchy, css, vitest, accessibility]

requires:
  - phase: 02-area-search-picker-ui
    provides: "Approved 02-UI-SPEC Copywriting Contract and the shared AreaPicker component"
provides:
  - "Visible 'Search by postcode or town' capability line above the grocery-area input"
  - "Placeholder example (e.g. 01000 or Batu Pahat) on the search input"
  - "Demoted leading-zero tip styled as secondary guidance"
  - "DOM-order regression test and updated Phase 2 copy contract locking the hierarchy"
affects: [03-area-shop-list-store-chooser, 02-area-search-picker-ui]

actuals:
  tokens: 1276
  tasks: 2
  commits: 2

commits: 2
plan_head_before: f4b3dea11127ccf46a76aa96765efe0813e606d0
plan_head_after: efc6cd0599a03a9131c7e68911b667b908b5924c

tech-stack:
  added: []
  patterns:
    - "Static module-level copy constants rendered as React text (no user string enters markup)"
    - "DOM-order assertions via compareDocumentPosition for visible copy hierarchy"

key-files:
  created: []
  modified:
    - src/components/AreaPicker.tsx
    - src/styles.css
    - tests/areapicker.test.tsx
    - .planning/phases/02-area-search-picker-ui/02-UI-SPEC.md

key-decisions:
  - "Placed the capability paragraph inside the field between label and input, and moved the leading-zero tip after the field as .area-picker__tip — DOM order label → capability → input → tip → states."
  - "Reused existing design tokens (1rem/600 for primary copy, 0.9rem/0.5rem grouped with .area-picker__hint/.area-picker__count); no new color, weight or off-scale spacing."
  - "Left aria-label, value/onChange/onKeyDown (Enter guard), search ranking, selection callbacks and storage byte-for-byte unchanged."

patterns-established:
  - "Visible capability copy is asserted with getByText plus compareDocumentPosition so a copy-only regression cannot pass via aria-label alone."

requirements-completed: [STORE-01]

coverage:
  - id: D1
    description: "Sighted users see 'Search by postcode or town' above the grocery-area input before typing, with the leading-zero tip visibly secondary."
    requirement: STORE-01
    verification:
      - kind: unit
        ref: "tests/areapicker.test.tsx#states both search modes visibly above the input before any search"
        status: pass
    human_judgment: true
    rationale: "The regression test proves DOM presence and order, but visual prominence/hierarchy as perceived by a sighted user (the original UAT complaint) requires a browser eye."
  - id: D2
    description: "The search input carries a placeholder example with both a postcode and a town name."
    requirement: STORE-01
    verification:
      - kind: unit
        ref: "tests/areapicker.test.tsx#states both search modes visibly above the input before any search (placeholder assertions)"
        status: pass
    human_judgment: false
  - id: D3
    description: "A regression test locks visible copy, DOM order, placeholder and the aria-label query; the full suite stays green."
    verification:
      - kind: unit
        ref: "npm test (194 passed) and npm run build"
        status: pass
    human_judgment: false
  - id: D4
    description: "The approved Phase 2 copy contract records the visible capability copy, placeholder, demoted tip and hierarchy order."
    verification:
      - kind: other
        ref: "grep -cF 'Visible search capability' .planning/phases/02-area-search-picker-ui/02-UI-SPEC.md"
        status: pass
    human_judgment: true
    rationale: "Contract wording and checker-enforceability are a human review concern; grep only confirms the row exists."

duration: 1min
completed: 2026-11-30
status: complete
---

# Phase 03 Plan 07: Area Picker Visible Copy Hierarchy Summary

**Visible 'Search by postcode or town' capability with a postcode/town placeholder and a demoted leading-zero tip, locked by DOM-order regression tests and the Phase 2 copy contract**

## Performance

- **Duration:** 1 min
- **Started:** 2026-11-30T07:02:57Z
- **Completed:** 2026-11-30T07:04:35Z
- **Tasks:** 2
- **Files modified:** 4

## Accomplishments

- Added `CAPABILITY_COPY` and `PLACEHOLDER_COPY` constants to `AreaPicker.tsx`; rendered the capability paragraph between the label and the input, and added the placeholder (`e.g. 01000 or Batu Pahat`).
- Replaced the always-visible postcode-only `.area-picker__hint` with a secondary `.area-picker__tip` placed after the field; added `.area-picker__capability` style (1rem/600) and grouped the tip with the established 0.9rem/0.5rem tokens.
- Added a regression test asserting the capability text is present before typing, precedes the input in DOM order (`compareDocumentPosition`), the placeholder cites both a postcode and a town example, the tip persists, and `getByLabelText('Search area by postcode or town')` still resolves the input.
- Updated the `## Copywriting Contract` table in `02-UI-SPEC.md` with `Visible search capability`, `Search input placeholder`, a demoted `Leading-zero hint` row and the hierarchy order line.

## Task Commits

Each task was committed atomically:

1. **Task 1: Surface the dual-mode capability line and reorder the field hierarchy** - `350675f` (feat)
2. **Task 2: Lock the visible copy hierarchy with regression tests and the Phase 2 contract** - `efc6cd0` (test)

**Plan metadata:** `docs(03-07)` commit (SUMMARY/STATE/ROADMAP)

## Files Created/Modified

- `src/components/AreaPicker.tsx` - new copy constants, capability paragraph, placeholder, demoted tip class.
- `src/styles.css` - `.area-picker__capability` rule and `.area-picker__tip` added to the de-emphasised grouped selector.
- `tests/areapicker.test.tsx` - new visible dual-mode copy / DOM-order / placeholder / aria-label regression test.
- `.planning/phases/02-area-search-picker-ui/02-UI-SPEC.md` - copy contract rows + hierarchy rule.

## Decisions Made

- Kept `aria-label="Search area by postcode or town"` byte-for-byte as an accessibility aid; it is no longer the sole source of the dual-mode claim for sighted users.
- Used only existing spacing/color/weight tokens; no new design-system value or dependency introduced.
- Did not touch `safeSearch`, `choose`, `onRowKeyDown`, `onSearchKeyDown`, `badge`, count header, listbox, fallback row, title-case call, `src/lib/areas.ts`, generated JSON, storage or `STATE_VERSION`.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None. Verification: focused `tests/areapicker.test.tsx` 10 passed; neighbour `tests/onboarding.test.tsx tests/settings.test.tsx` 22 passed; full `npm test` 194 passed (193 baseline + 1 new case); `npm run build` succeeded (`tsc -b` clean). The Vite chunk-size advisory is pre-existing and unrelated to this change.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

Gap G-03-5 (D-COPY) is closed: the area field now communicates postcode-or-town visibly with a readable hierarchy, enforced by tests and the approved contract. Remaining round-2 gaps (G-03-6 through G-03-10) are tracked by their own gap-closure plans. Ready for the next plan in Phase 3.

## Self-Check: PASSED

- All 5 key files exist on disk; both task commits (`350675f`, `efc6cd0`) are ancestors of HEAD.
- Verification: 194 tests passed, `npm run build` clean, grep gates non-zero.

---
*Phase: 03-area-shop-list-store-chooser*
*Completed: 2026-11-30*
