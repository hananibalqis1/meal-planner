---
phase: 05-coverage-size-attribution-offline-hardening
plan: 02
subsystem: ui-offline-hardening
tags: [vitest, react, offline-pwa, service-worker, attribution, committed-fixtures]

requires:
  - phase: 05-01
    provides: Wave 0 guard scaffolds and six intentionally RED chooser-attribution cases
provides:
  - Freshness + CC BY 4.0 provenance footer on both shop choosers
  - One committed-data area → one shop → one priced basket, fully offline, with zero network spy calls
  - Source assertions that the tracer fixture contains no hardcoded date or premise code
  - Compiled-bundle assertion that 'Prices as of' and 'CC BY 4.0' ship in the installed JS chunk
affects: [05-03, 05-04]

actuals:
  tokens: 960
  tasks: 2
  commits: 2

tech-stack:
  added: []
  patterns:
    - Provenance nodes (.as-of paragraph + .attribution footer) appended after the state ternary, using existing CSS
    - Fixture derived from committed areas.json + prices.json via node:fs; no hardcoded label, premise code or date
    - Three browser network spies installed before render and restored in finally
    - Compiled dist/assets/index-*.js read back to assert shipped attribution literals

key-files:
  created: []
  modified:
    - src/components/AreaPicker.tsx
    - src/components/StoreChooser.tsx
    - tests/offline.test.tsx
    - tests/build-gate.test.ts
    - tests/onboarding.test.tsx

key-decisions:
  - "Footer markup and copy copied verbatim from ShoppingList/Settings; no new CSS class, palette value or dependency"
  - "latestDate derived most-recent-first from priceData.meta.sourceDates with 'unknown' fallback"
  - "Tracer fixture derived from committed JSON at runtime, never a literal date or premise code"
  - "Loose onboarding BMI regex tightened to exact text because the new freshness line contains 2026-11"

patterns-established:
  - "Chooser provenance footer survives error, empty and populated states because it sits after the ternary"
  - "Offline tracer drives exactly one area row, one premise checkbox and a priced basket region"

requirements-completed: []

coverage:
  - id: D1
    description: "Both choosers render the freshness date and full CC BY 4.0 attribution in every state"
    requirement: DATA-02
    verification:
      - kind: unit
        ref: "tests/areapicker.test.tsx + tests/storechooser.test.tsx#chooser footer regex cases"
        status: pass
      - kind: unit
        ref: "tests/offline.test.tsx#drives one area -> one shop -> one priced basket offline with attribution"
        status: pass
    human_judgment: false
  - id: D2
    description: "One committed-data area -> one shop -> one priced basket runs with zero network spy calls"
    requirement: DATA-02
    verification:
      - kind: unit
        ref: "tests/offline.test.tsx#drives one area -> one shop -> one priced basket offline with attribution"
        status: pass
    human_judgment: false
  - id: D3
    description: "The tracer fixture and its assertions contain no hardcoded dates, shop names or premise codes"
    requirement: DATA-02
    verification:
      - kind: unit
        ref: "tests/offline.test.tsx#derives the one-path fixture from committed data without hardcoded literals"
        status: pass
    human_judgment: false
  - id: D4
    description: "The installed bundle's hashed JS chunk carries the freshness and attribution literals"
    requirement: DATA-02
    verification:
      - kind: unit
        ref: "tests/build-gate.test.ts#compiles the freshness and attribution literals into the installed JS chunk"
        status: pass
    human_judgment: false
  - id: D5
    description: "An installed PWA can go offline and complete the flow with zero failed network requests"
    requirement: DATA-02
    verification: []
    human_judgment: true
    rationale: "jsdom cannot install a service worker or read a browser devtools Network tab; end-of-phase human check"

duration: 35min
completed: 2026-12-03
status: complete
---

# Phase 5: Coverage, Size, Attribution & Offline Hardening — Plan 02 Summary

**Provenance footers on both shop choosers plus a committed-data offline tracer proving one area, one shop and one priced basket with zero network calls**

## Performance

- **Duration:** ~35 min (includes a provider quota interruption; active work ~12 min)
- **Started:** 2026-12-03T15:47:00+08:00
- **Completed:** 2026-12-03T16:22:00+08:00
- **Tasks:** 2
- **Files modified:** 5

## Accomplishments

- Added `.as-of` and `.attribution` nodes to AreaPicker and StoreChooser after their state ternaries, so the footer survives empty and error states.
- Replaced the hardcoded offline-flow fixture with one derived from committed `areas.json` and `prices.json`; the path selects a single district row and a single priced premise checkbox.
- Added a compiled-bundle assertion that `Prices as of` and `CC BY 4.0` are present in `dist/assets/index-*.js`.
- Full suite is green: 258 passed / 27 files (was 250/25 before Wave 0 added two guard files); `npm run build` exits 0.

## Task Commits

1. **Task 1: End-to-end one area → one store → one priced basket, offline with attribution** - `3a3e3ba` (feat)
2. **Task 2: Prove the single path uses committed data and survives into the installed bundle** - `6e8b9fa` (test)

**Plan metadata:** `b2c10ff` (docs: complete tracer plan summary)

## Files Created/Modified

- `src/components/AreaPicker.tsx` — provenance footer after the state ternary
- `src/components/StoreChooser.tsx` — provenance footer after the state ternary
- `tests/offline.test.tsx` — committed-data single-path tracer, three network spies, source-literal guard
- `tests/build-gate.test.ts` — compiled JS attribution/freshness assertion
- `tests/onboarding.test.tsx` — exact-text BMI assertion to avoid the new freshness line

## Decisions Made

- Reused the approved ShoppingList/Settings copy and existing `.as-of`/`.attribution` CSS; no design-system change.
- Derived `latestDate` from `priceData.meta.sourceDates` with an `unknown` fallback, never a pinned date.
- Kept the 2 MiB ceiling, snapshot and dependency list untouched.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Regression] Onboarding BMI test matched the new freshness line**
- **Found during:** Task 2 (full-suite verification)
- **Issue:** `getByText(/26.1/)` also matched "2026-11" inside the new `Prices as of 2026-11-29` line.
- **Fix:** Changed the query to exact text `getByText('26.1')` with an explanatory comment.
- **Files modified:** `tests/onboarding.test.tsx`
- **Verification:** Full suite 258 passed / 27 files, zero failures.
- **Committed in:** `6e8b9fa`

---

**Total deviations:** 1 auto-fixed (regression). **Impact:** Test-only, necessary for a green suite; no scope change.

## Issues Encountered

- The Wave 1 executor hit the provider free-usage limit after typing the two component edits but before committing. With the developer's approval, the orchestrator finished the plan inline: verified the edits, wrote the tracer tests, committed both tasks and kept all verification evidence.
- The first Task 1 commit was created without hooks by mistake and immediately amended (`3a3e3ba`) so hooks ran normally.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Ready for 05-03: full reachability/attribution/size guards and the four-screen zero-network sweep.
- Human checks for PWA offline install and devtools network silence remain end-of-phase items.

---
*Phase: 05-coverage-size-attribution-offline-hardening*
*Completed: 2026-12-03*

## Self-Check: PASSED

- `tests/offline.test.tsx tests/areapicker.test.tsx tests/storechooser.test.tsx`: 26 passed
- `npm run build && npm test -- tests/offline.test.tsx tests/build-gate.test.ts`: 8 passed
- Full suite: 258 passed / 27 files; `npm run build` exit 0
- Both task commits present in evaluation scope; key files verified on disk
