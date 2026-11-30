---
phase: 03-area-shop-list-store-chooser
plan: 08
subsystem: ui
tags: [display-boundary, comma-spacing, titleCaseLabel, vitest, react, clipboard]
requires:
  - phase: 03-area-shop-list-store-chooser
    provides: "titleCaseLabel display formatter introduced by 03-05 and shared by StoreChooser, ShoppingList and AreaPicker"
provides:
  - "One pure display-boundary normalizer that inserts exactly one space after every comma, including lowercase-only labels"
  - "Committed-snapshot contract test proving comma spacing plus preservation of digits, hyphens, acronyms and idempotence"
  - "Shopping-list proof that visual and clipboard text carry the same spacing, with data and storage untouched"
affects: [area-shop-list-store-chooser, shopping-list, store-chooser, area-picker]
actuals:
  tokens: 1342
  tasks: 2
  commits: 2
plan_head_before: 1dc13b73f73aeb3953567295fc1790cc0d16fdad
plan_head_after: 142afb517fce2a41a81b05eb11dac319d79f2c8f
tech-stack:
  added: []
  patterns:
    - "Pure display-boundary formatter shared by visual text, accessible names and clipboard output"
    - "Formatter contracts derived from committed snapshot fixtures rather than hardcoded labels"
key-files:
  created: []
  modified:
    - src/lib/display.ts
    - tests/display.test.ts
    - tests/shoppinglist.test.tsx
    - tests/storechooser.test.tsx
    - tests/settings.test.tsx
key-decisions:
  - "Comma normalization runs before the uppercase guard so lowercase-only labels are covered, while generated JSON, searchAreas results, stored labels and search capitalization stay verbatim."
  - "Kept the specified /,\\s*/ -> ', ' rule literally; a final comma therefore gains one trailing space, which DOM accessible-name computation trims."
  - "No component source edits: StoreChooser, ShoppingList and AreaPicker all inherit the fix through the single titleCaseLabel call."
patterns-established:
  - "Snapshot-derived fixtures assert display contracts; tests never hardcode premise names or addresses"
  - "Accessible-name expectations trim formatter output to match DOM whitespace normalization"
requirements-completed: [STORE-01, STORE-02]
coverage:
  - id: D1
    description: "titleCaseLabel inserts exactly one space after every comma, including on uppercase-free addresses"
    requirement: STORE-01
    verification:
      - kind: unit
        ref: "tests/display.test.ts#space after each comma"
        status: pass
      - kind: unit
        ref: "tests/display.test.ts#returns a lowercase-only free-text string unchanged"
        status: pass
    human_judgment: false
  - id: D2
    description: "Digit runs, hyphenated runs, non-comma separators and idempotence survive formatter changes"
    requirement: STORE-01
    verification:
      - kind: unit
        ref: "tests/display.test.ts#is idempotent on real premise, address and item strings"
        status: pass
    human_judgment: false
  - id: D3
    description: "Shopping-list address cell and copied clipboard text both carry the normalized comma spacing"
    requirement: STORE-02
    verification:
      - kind: integration
        ref: "tests/shoppinglist.test.tsx#spaces commas in the visual address and the copied clipboard text"
        status: pass
    human_judgment: false
  - id: D4
    description: "StoreChooser and AreaPicker inherit the fix with no component source edits; derived-expectation consumers stay green"
    requirement: STORE-02
    verification:
      - kind: integration
        ref: "npm test -- tests/storechooser.test.tsx tests/areapicker.test.tsx tests/onboarding.test.tsx tests/settings.test.tsx"
        status: pass
    human_judgment: false
  - id: D5
    description: "Data snapshot, search, storage and pipeline stay verbatim; full suite and production build pass"
    verification:
      - kind: other
        ref: "npm test (195 passed) && npm run build (tsc -b && vite build)"
        status: pass
    human_judgment: false
duration: 5min
completed: 2026-11-30
status: complete
---

# Phase 03 Plan 08: Comma Spacing Gap Closure Summary

**Single display-boundary comma normalizer in `titleCaseLabel` fixes visual, accessible and clipboard text across all three surfaces while leaving the generated snapshot and storage verbatim**

## Performance

- **Duration:** 5 min
- **Started:** 2026-11-30T07:06:55Z
- **Completed:** 2026-11-30T07:12:38Z
- **Tasks:** 2 completed
- **Files modified:** 5
- **Commits:** 2 (measured from `plan_head_before`)

## Accomplishments

- Added module-private `normalizeCommaSpacing` (`/,\s*/g` → `', '`) and applied it before the uppercase guard, so a lowercase-only address with `Utama,Taman` now renders `Utama, Taman` instead of being skipped.
- Replaced the byte-for-byte separator test with a committed-snapshot comma-spacing contract: no bare comma, unchanged comma count and digit runs, preserved non-comma separators, plus a lowercase-only case and normalized values in the idempotence loop.
- Proved propagation with a new shopping-list case: a premise address derived from `prices.json` is comma-spaced in both the rendered address cell and the `asText()` clipboard output.
- Kept generated JSON, `areas.json`, `src/lib/areas.ts`, `storage.ts`, `refresh-data.mjs` and every component source out of the diff; full suite green at 195 tests and `npm run build` type-checks and bundles cleanly.

## Task Commits

Each task was committed atomically:

1. **Task 1: Normalize comma spacing in the single display formatter** - `69861c0` (fix)
2. **Task 2: Prove propagation to the shopping-list surfaces and guard data fidelity** - `142afb5` (test)

Plan metadata: captured in the final `docs(03-08)` commit.

## Files Created/Modified

- `src/lib/display.ts` - single pure formatter; comma normalization before the uppercase guard with an updated JSDoc contract.
- `tests/display.test.ts` - reworked separator contract, lowercase-with-comma case, extended idempotence loop.
- `tests/shoppinglist.test.tsx` - snapshot-derived surface test for visual and clipboard comma spacing.
- `tests/storechooser.test.tsx` - accessible-name expectation trimmed for the trailing comma's added space.
- `tests/settings.test.tsx` - same accessible-name expectation trim for the derived shop fixture.

## Decisions Made

- Normalization belongs only at the display boundary; generated snapshots, `searchAreas()` results, stored labels and search capitalization stay verbatim.
- Kept the plan's literal `/,\s*/` → `', '` helper. A trailing comma gains one trailing space; DOM accessible-name computation trims it, so two derived expectations were trimmed rather than changing the formatter or component source.
- No new dependency, no component edits, no data or storage-shape change.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Case-sensitive hyphen assertion in the new comma test**
- **Found during:** Task 1 verification (`npm test -- tests/display.test.ts` failed 1/6)
- **Issue:** The new preservation assertion compared hyphenated runs case-sensitively, but the formatter legitimately lowercases letters, so `1B-6` became `1b-6`.
- **Fix:** Compare lowercased hyphenated run arrays so hyphen placement and characters are checked without asserting casing.
- **Files modified:** `tests/display.test.ts`
- **Verification:** Display suite passed 6/6; mutation against the pre-plan formatter failed 2/6 as required; `tsc -b` clean.
- **Committed in:** `69861c0`

**2. [Rule 1 - Bug] Derived accessible-name expectations in neighbour tests**
- **Found during:** Task 2 verification (2 failures across the reused neighbour suites)
- **Issue:** With comma spacing added, addresses ending in a comma now end with `', '`; Testing Library's computed accessible name trims trailing whitespace, but two expectations built directly from `titleCaseLabel(...)` retained the trailing space.
- **Fix:** Trim those two expected accessible-name strings in `tests/storechooser.test.tsx` and `tests/settings.test.tsx`, leaving component source untouched.
- **Files modified:** `tests/storechooser.test.tsx`, `tests/settings.test.tsx`
- **Verification:** Neighbour suites passed 42/42; full suite passed 195/195; build clean.
- **Committed in:** `142afb5`

---

**Total deviations:** 2 auto-fixed (2 Rule 1 bugs). **Impact:** Both fixes were required for the formatter contract to hold across derived-expectation consumers. No scope creep into components, data, storage or pipeline files.

## Issues Encountered

- The observed baseline was 194 tests at execution start (the plan noted 193); final count is 195 (194 plus the two new cases minus nothing = 195), matching the plan's `195+` success criterion.
- The Task 2 mutation check initially used `HEAD`, which already contained the Task 1 fix; it was repeated against the recorded `plan_head_before` base and correctly failed, proving the new surface test detects the original bug.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

Gap `G-03-6` (D-PUNCT) is closed: punctuation spacing is correct on all three display surfaces with data fidelity preserved. Remaining phase-03 gap plans `03-09`, `03-10` and `03-11` are ready to execute; no blockers introduced by this plan.

---
*Phase: 03-area-shop-list-store-chooser*
*Completed: 2026-11-30*

## Self-Check: PASSED

- Verified all 6 key files exist on disk (SUMMARY plus 5 modified files).
- Verified both task commits (`69861c0`, `142afb5`) are ancestors of HEAD.
- Verified full suite (195 passed), neighbour suites (42 passed), mutation proofs, `tsc -b` and `npm run build`.
- Verified no generated snapshot, search, storage, pipeline or component source file appears in the diff.
