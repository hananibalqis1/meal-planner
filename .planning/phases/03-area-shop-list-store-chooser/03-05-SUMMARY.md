---
phase: 03-area-shop-list-store-chooser
plan: 05
subsystem: ui
tags: [display, title-case, accessibility, clipboard, areapicker, offline, gap-closure]

# Dependency graph
requires:
  - phase: 03-01
    provides: "AreaPicker search rows and StoreChooser fixtures derived from the committed area/price indexes"
  - phase: 03-04
    provides: "Shared AreaPicker with the Enter guard extended here without touching its selection or submit paths"
provides:
  - "Pure titleCaseLabel display formatter with unit proof against committed snapshot strings"
  - "Formatted premise, address and item text in chooser, shopping list, accessible names and clipboard"
  - "Render-only title casing for town rows with verbatim search API and persisted labels"
affects: [04-basket-pricing-from-selected-stores, 05-pwa-offline-proof]

# Actuals (#2632) — chars/4 over the realized diff, same scale as the plan estimate
actuals:
  tokens: 3246
  tasks: 3
  commits: 4

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "One pure display-boundary formatter imported at every snapshot-label render surface"
    - "Render-only changes are proved by pairing formatted DOM text with verbatim data-layer assertions"

key-files:
  created:
    - src/lib/display.ts
    - tests/display.test.ts
  modified:
    - src/components/StoreChooser.tsx
    - src/components/ShoppingList.tsx
    - src/components/AreaPicker.tsx
    - tests/storechooser.test.tsx
    - tests/shoppinglist.test.tsx
    - tests/areapicker.test.tsx
    - tests/onboarding.test.tsx
    - tests/app.test.tsx
    - tests/settings.test.tsx

key-decisions:
  - "Casing is normalized only at the display boundary: generated JSON, searchAreas() results and persisted SelectedArea.label stay verbatim; 'verbatim' means value fidelity with no injected markup, not uppercase styling."
  - "titleCaseLabel returns byte-for-byte no-ops for empty, numeric and uppercase-free strings, then lowercases and capitalises the first character of each alphanumeric run, preserving every separator exactly and staying idempotent."
  - "Accessible names and clipboard text are formatted together with visual text, so screen readers and pasted lists match what the user sees; a CSS-only fix would have left both in capitals."
  - "Downstream App/Settings checkbox-name assertions were updated to the new contract rather than softening the aria-label change; version-2 storage shape and STATE_VERSION are untouched."

patterns-established:
  - "Snapshot-sourced label text flows through titleCaseLabel at render/aria/clipboard time; prices, pack units, dates, provenance and curated ingredient names are never formatted."
  - "A render-only boundary is tested twice: formatted output in the DOM and unchanged raw values from the data or selection API."

requirements-completed: [STORE-01, STORE-02]

# Coverage metadata (#1602)
coverage:
  - id: D1
    description: "Pure titleCaseLabel formatter with snapshot-derived unit proof of casing, separator preservation, no-ops and idempotence"
    requirement: STORE-01
    verification:
      - kind: unit
        ref: "tests/display.test.ts#titleCaseLabel (6 cases) and grep 'export function titleCaseLabel'"
        status: pass
    human_judgment: false
  - id: D2
    description: "Store chooser rows and checkbox accessible names show formatted premise and address; ids, counts and bulk actions stay unchanged"
    requirement: STORE-01
    verification:
      - kind: unit
        ref: "tests/storechooser.test.tsx (9 cases)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Shopping list premise, address and item show formatted text in JSX, aria-labels and clipboard while prices, units and license stay exact"
    requirement: STORE-02
    verification:
      - kind: unit
        ref: "tests/shoppinglist.test.tsx#copies the whole list and offers a print action"
        status: pass
    human_judgment: false
  - id: D4
    description: "Area-picker town rows display title-case labels while searchAreas and the selected label remain verbatim"
    requirement: STORE-01
    verification:
      - kind: unit
        ref: "tests/areapicker.test.tsx#title-cases town labels at display time without changing search results"
        status: pass
    human_judgment: false
  - id: D5
    description: "App and Settings hosts keep their ephemeral-selection and version-2 persistence contracts with the formatted aria-labels"
    requirement: STORE-02
    verification:
      - kind: unit
        ref: "tests/app.test.tsx tests/settings.test.tsx tests/storage.test.ts (Phase 3 guards)"
        status: pass
    human_judgment: false
  - id: D6
    description: "The title-cased labels are actually readable and non-distracting to a user in the running app"
    verification: []
    human_judgment: true
    rationale: "Automated assertions prove exact casing and separator fidelity but cannot judge visual readability or whether the reported distraction is resolved in a real browser."

plan_head_before: 00c15fd30dd41d4e0d28bad4056addb3a2fc7097
plan_head_after: 6f645d4e5c3624287d3065bb342f0d044a6e0635

# Metrics
duration: 7 min
completed: 2026-11-30
status: complete
---

# Phase 03 Plan 05: Display-Time Title Casing Summary

**Pure titleCaseLabel formatter applied to chooser, shopping list, accessible names, clipboard and area-picker town rows while generated snapshots and persisted labels stay verbatim**

## Performance

- **Duration:** 7 min
- **Started:** 2026-11-30T03:19:42Z
- **Completed:** 2026-11-30T03:27:29Z
- **Tasks:** 3
- **Files modified:** 11

## Accomplishments

- Added `src/lib/display.ts` with a dependency-free, idempotent `titleCaseLabel` that preserves punctuation, digits and repeated separators, and left numeric/already-normal strings as byte-for-byte no-ops.
- Routed every PriceCatcher-sourced premise, address and item through the formatter in `StoreChooser` and `ShoppingList`, including checkbox/article accessible names and clipboard text; prices, units, dates, curated ingredients and CC BY 4.0 provenance stay exact.
- Title-cased only the town label span in `AreaPicker`; `searchAreas()` and persisted `SelectedArea.label` still carry the raw `ALOR GAJAH`-style token, proved by a dedicated render-only boundary test.

## Task Commits

Each task was committed atomically:

1. **Task 1: Create and unit-test the single display-time title-case formatter** - `0804544` (feat)
2. **Task 2: Apply the formatter to store chooser and shopping list surfaces including clipboard** - `d0218ca` (feat)
3. **Task 3: Title-case area-picker town labels at render time only** - `a3da266` (test)
4. **Rule 1 auto-fix: align App/Settings checkbox-name assertions** - `6f645d4` (fix)

_Plan metadata is committed separately as `docs(03-05): complete 03-05 plan`._

## Files Created/Modified

- `src/lib/display.ts` - the single pure display-boundary formatter
- `tests/display.test.ts` - six snapshot-derived formatter cases
- `src/components/StoreChooser.tsx` - formatted name/address in label spans and checkbox aria-label
- `src/components/ShoppingList.tsx` - formatted premise/address/item in JSX, article aria-label and `asText()`
- `src/components/AreaPicker.tsx` - formatted `result.label` in the result-row span only
- `tests/storechooser.test.tsx`, `tests/shoppinglist.test.tsx` - display-contract expectations, stronger clipboard case
- `tests/areapicker.test.tsx` - render-only boundary case with verbatim search/selection assertions
- `tests/onboarding.test.tsx` - formatted chooser checkbox-name expectation
- `tests/app.test.tsx`, `tests/settings.test.tsx` - downstream accessible-name assertions (Rule 1 auto-fix)

## Decisions Made

- Fix at the display boundary rather than in generated data or CSS, so snapshots, data-wide tests, aria-labels and copied text all stay correct with one formatter.
- Early-return on any string without an uppercase ASCII letter keeps numeric postcodes, pack units and already-normal copy byte-identical; lowercase-then-capitalise-first-character makes the transform idempotent.
- Format accessible names and clipboard text together with visual text so the pasted list matches what the user sees; no new dependency, network call or CSS uppercase rule was introduced.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Downstream App and Settings tests still expected raw caps aria-labels**
- **Found during:** plan-level full-suite verification, after Task 3
- **Issue:** `tests/app.test.tsx` (3 cases) and `tests/settings.test.tsx` (1 case) built the expected checkbox accessible name from raw `shop.premise`/`shop.address`; the formatted aria-labels from Task 2 made those four cases fail even though all plan-listed suites passed.
- **Fix:** Import `titleCaseLabel` in both files and derive the expected name with it; no production behavior, storage shape or assertion strength was changed.
- **Files modified:** `tests/app.test.tsx`, `tests/settings.test.tsx`
- **Verification:** Full `npm test` went from 189 passed / 4 failed to 193 passed / 21 files passed; strict `npm run build` green.
- **Committed in:** `6f645d4`

---

**Total deviations:** 1 auto-fixed (1 Rule 1 bug; no Rule 2/3/4 deviations).
**Impact on plan:** Test-only alignment required by the new accessible-name contract. No scope creep in production code; generated data, `src/lib/areas.ts`, `src/lib/storage.ts` and `STATE_VERSION` are unchanged.

## Issues Encountered

- The plan's `<files>` list did not name the two host test files that also derive shop checkbox names, so the regression surfaced only in the final full-suite gate. It was fixed inline per Rule 1 and documented above.
- Vite's pre-existing chunk-size warning (bundled snapshot > 500 kB) remains; unrelated to this plan and unchanged.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Gap `G-03-4` diagnosis `D-CAPS` is closed. The label half of UAT test 4 is corrected visually, in accessible names and in clipboard output; the other two diagnoses (`D-ENTER`, `D-TABLE`) were closed by plans 04 and 06.
- Verification is green: 48 task-suite tests, 37 Phase 3 guard tests, the full 193-test suite and `npm run build` with strict type-checking. Data diff guard, storage diff guard and the no-CSS-uppercase check all pass.
- Phase 3 is complete; ready for `/gsd-verify-work 3` and then Phase 4. One human visual check remains for D6 (readability in a real browser).

## Self-Check: PASSED

- `src/lib/display.ts` and `tests/display.test.ts` exist on disk; all four task/fix commits are ancestors of HEAD.
- Full 193-test suite, 48 task-suite tests, 37 Phase 3 guards and `npm run build` passed; generated-data, storage and no-CSS-uppercase guards passed.

---
*Phase: 03-area-shop-list-store-chooser*
*Completed: 2026-11-30*
