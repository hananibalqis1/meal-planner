---
phase: 02-area-search-picker-ui
plan: 02
subsystem: ui
tags: [area-search, postcode, town, district, offline, picker, listbox, react, css]
requires:
  - phase: 02-01
    provides: "searchAreas/AreaPicker signatures, SelectedArea v2 profile and premise-code location lookup"
provides:
  - "Full ranked offline search with exact/prefix/town/district branches, dedupe and an 8-row cap"
  - "Every one of 165 districts reachable as a labeled district row inside the cap"
  - "Accessible picker with zero/one/many states, context lines, badges, leading-zero hint and keyboard selection"
  - "Wave 0 pure-logic and component test coverage"
affects:
  - "02-03 — Settings picker and area-aware confirmation"
  - "verify-work — held-out 375px viewport and long-label visual check"
actuals:
  tokens: 5591
  tasks: 2
  commits: 2
tech-stack:
  added: []
  patterns:
    - "Literal startsWith/includes matching over an in-memory index; no RegExp or numeric coercion of user input"
    - "Exact district-name tie-break preserves reachability under a capped result list"
key-files:
  created:
    - tests/areaSearch.test.ts
    - tests/areapicker.test.tsx
  modified:
    - src/lib/areas.ts
    - src/components/AreaPicker.tsx
    - src/styles.css
    - tests/areas.test.ts
key-decisions:
  - "District rows keep the district name as label; the picker renders the documented fallback copy as an extra line so persisted SelectedArea labels stay meaningful"
  - "Exact district-name matches rank first inside the district branch so W.P. Kuala Lumpur|Batu survives the 8-row cap (naive ordering put it at row 9)"
  - "Selection emits SelectedArea upward only; a defensive role=alert path renders UI-SPEC error copy instead of any raw exception text"
patterns-established:
  - "Ranked pure search module with dedupe, cap and a district-reachability backstop"
  - "Picker renders labeled listbox rows and never saves, persists or regenerates"
requirements-completed: [AREA-01, AREA-03]
coverage:
  - id: D1
    description: "01000 and the partial 1000 both resolve to a five-character Perlis / Kangar postcode row"
    requirement: AREA-01
    verification:
      - kind: unit
        ref: "tests/areaSearch.test.ts#resolves 01000 and the partial 1000 to the same Perlis / Kangar postcode"
        status: pass
    human_judgment: false
  - id: D2
    description: "Postcode context resolves from committed premise codes and ranking orders town startsWith before includes and towns before districts"
    requirement: AREA-01
    verification:
      - kind: unit
        ref: "tests/areaSearch.test.ts#ranks town startsWith ahead of town includes and towns ahead of districts"
        status: pass
    human_judgment: false
  - id: D3
    description: "Broad queries stay at eight deduplicated rows and always keep a district row reachable"
    requirement: AREA-03
    verification:
      - kind: unit
        ref: "tests/areaSearch.test.ts#caps broad queries at eight rows, deduplicates and keeps a district row"
        status: pass
    human_judgment: false
  - id: D4
    description: "Every one of the 165 district names returns its own district-kind row keyed state|district inside the cap"
    requirement: AREA-03
    verification:
      - kind: unit
        ref: "tests/areas.test.ts#returns every district name as its own labeled district row within the cap"
        status: pass
    human_judgment: false
  - id: D5
    description: "Unusual characters and partial input return an empty array without throwing or producing raw error text"
    requirement: AREA-01
    verification:
      - kind: unit
        ref: "tests/areaSearch.test.ts#returns an empty array for unusual characters and partial input without throwing"
        status: pass
    human_judgment: false
  - id: D6
    description: "Picker renders the documented empty, single-result and capped-many copy plus the leading-zero hint"
    verification:
      - kind: component
        ref: "tests/areapicker.test.tsx#shows the documented empty state for zero matches with no raw error text"
        status: pass
    human_judgment: false
  - id: D7
    description: "District fallback row stays in the same list with its fallback label, state/district context and source badges"
    requirement: AREA-03
    verification:
      - kind: component
        ref: "tests/areapicker.test.tsx#keeps a labeled district fallback row in the same result list"
        status: pass
    human_judgment: false
  - id: D8
    description: "Click and Enter select one SelectedArea without writing localStorage; rows expose role=option and aria-selected"
    verification:
      - kind: component
        ref: "tests/areapicker.test.tsx#selects a focused row with Enter and reflects aria-selected"
        status: pass
    human_judgment: false
  - id: D9
    description: "At a 375px viewport the list scrolls inside its container, long raw labels wrap and rows meet the 44px touch target"
    verification: []
    human_judgment: true
    rationale: "Held-out visual check at a narrow viewport; jsdom cannot measure computed CSS, scrolling or clipped text from styles.css."
duration: 5min
completed: 2026-11-27
status: complete
plan_head_before: 150a23ae647178fd2da63888a12ffc0bfe23775d
plan_head_after: 87bf206385a264eb065de7de30f379aa2c8627c8
---

# Phase 02 Plan 02: Area Search Picker UI Summary

**Ranked offline postcode/town/district search with all 165 districts reachable under an 8-row cap, plus an accessible picker with labeled fallback rows and keyboard selection**

## Performance

- **Duration:** 5 min
- **Started:** 2026-11-27T06:58:54Z
- **Completed:** 2026-11-27T07:04:22Z
- **Tasks:** 2
- **Files modified:** 6

## Accomplishments

- Expanded `searchAreas` from the tracer's exact-postcode branch to the full approved ranking: exact postcode → postcode prefix → town `startsWith` → town `includes` → district name, deduplicated and capped at 8 rows with literal string matching only.
- Kept every one of the 165 districts reachable: exact district-name matches rank first in the district branch, and a reachability backstop preserves a district row whenever a district matched. `W.P. Kuala Lumpur|Batu` would otherwise fall at row 9.
- Added `tests/areaSearch.test.ts` (8 cases) and the data-wide 165-district invariant in `tests/areas.test.ts`, keeping the existing 325/107/250/165 count assertions intact.
- Expanded `AreaPicker` into a labelled listbox with `role=option` rows, state·district context, Postcode/Town/District area badges, the district fallback copy, documented zero/one/many states and Enter/click selection that persists nothing.
- Added `.area-picker` CSS reusing existing tokens: capped scroll list, 44px touch targets, 16px padding, 8px meta gap, `overflow-wrap: anywhere` and the #ff8f00 focus ring on rows.
- Added `tests/areapicker.test.tsx` (7 cases) for states, copy, badges, keyboard selection, `aria-selected` and no `localStorage` writes.

## Task Commits

Each task was committed atomically:

1. **Task 1: Complete ranked offline search and the 165-district reachability invariant** — `6b62753` (feat)
2. **Task 2: Render the picker's documented states, labels and keyboard selection** — `87bf206` (feat)

**Plan metadata:** included in the final `docs(02-02)` commit together with this SUMMARY, STATE.md, ROADMAP.md, REQUIREMENTS.md and WINDOWS.md.

## Files Created/Modified

- `src/lib/areas.ts` *(modified)* — full ranked literal search, dedupe, cap and district-reachability backstop
- `tests/areaSearch.test.ts` *(new)* — leading zeros, branch order, premise context, cap, unusual input
- `tests/areas.test.ts` *(modified)* — data-wide 165-district reachability invariant
- `src/components/AreaPicker.tsx` *(modified)* — labelled listbox rows, badges, fallback copy, states and selection
- `src/styles.css` *(modified)* — picker panel, scroll container, touch targets, long-text wrap and focus ring
- `tests/areapicker.test.tsx` *(new)* — component states, copy, labels, keyboard selection and no-persistence checks

## Decisions Made

- District search results carry the district name as their `label` (matching the 02-01 migration and research contract), while the picker shows `District area — includes shops without a reliable postcode` as an extra row line so the fallback is labelled without losing the chosen area's meaning.
- Exact normalized district-name matches are ordered first inside the district branch; a naive prefix ordering pushed `W.P. Kuala Lumpur|Batu` beyond the 8-row cap, breaking the 165-district invariant.
- Selection remains side-effect free (D-03); a `try/catch` wrapper renders the UI-SPEC error copy in `role="alert"` only if literal search unexpectedly throws, so raw exception text never reaches the DOM.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None. Plan-level verification passes: `npm test -- tests/areaSearch.test.ts tests/areas.test.ts tests/areapicker.test.tsx` → 21 passed; `npm test` → 154 passed across 18 files (132 baseline + 6 from 02-01 + 16 new); `npm run build` → clean strict type-check and PWA build.

The 02-01 WINDOWS.md `todo` for the deferred ranked branches (`src/lib/areas.ts:80`) is now resolved and marked `fixed`.

## Known Stubs

None. A scan of all six changed files found no TODO/FIXME, placeholder text, hardcoded empty values or unwired data sources.

## Threat Flags

None. All results come from static committed JSON imports with literal string comparisons; no `fetch`, no user-derived `RegExp`, no `Number`/`parseInt` on postcodes, no `dangerouslySetInnerHTML` and no new dependency. The scroll/list cap and long-label wrap implement the registered T-2-04 backstop; T-2-05 and T-2-SC are unchanged.

## User Setup Required

None - no external services or environment configuration are needed.

## Next Phase Readiness

Ready for `02-03`: `searchAreas` and `AreaPickerProps` signatures remain stable, and the picker now supplies ranked rows with labels, badges and selection for the Settings picker and area-aware confirmation. The held-out 375px visual check (D9) is the only verification deferred to `verify-work`.

## Self-Check: PASSED

- All six created/modified files exist on disk.
- Task commits `6b62753` and `87bf206` are ancestors of HEAD.
- Measured `commits: 2` from the persisted plan-head ledger; `plan_head_before` / `plan_head_after` recorded.

---
*Phase: 02-area-search-picker-ui*
*Completed: 2026-11-27*
