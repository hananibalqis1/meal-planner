---
phase: 03-area-shop-list-store-chooser
plan: 01
subsystem: ui
tags: [react, offline, premise-codes, store-chooser, vitest]

# Dependency graph
requires:
  - phase: 02-area-search-picker-ui
    provides: "AreaIndex premiseCodes, SelectedArea and the controlled AreaPicker pattern"
provides:
  - "Pure premise-code shop resolution (shopsForCodes, shopsForArea) over committed JSON"
  - "Accessible inline StoreChooser with native checkboxes, live count and bulk actions"
  - "Onboarding integration that clears shop selection when the area changes"
affects: [04-basket-pricing-from-selected-stores, 05-pwa-offline-proof]

# Actuals (#2632) — same chars/4 scale as the plan's estimate
actuals:
  tokens: 3536
  tasks: 2
  commits: 2

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Key-based premiseCode resolution over bundled JSON, never a district-wide filter"
    - "Controlled props-in/callback-out chooser backed by ephemeral App React state"

key-files:
  created:
    - src/lib/shops.ts
    - src/components/StoreChooser.tsx
    - tests/shops.test.ts
  modified:
    - src/components/Onboarding.tsx
    - src/App.tsx
    - tests/onboarding.test.tsx

key-decisions:
  - "Resolve shops from the chosen area record's premiseCodes by verbatim key (D-01); never filter prices.json by derived district or widen to a catalog"
  - "Keep selectedCodes in App React state only — no localStorage write, no SelectedArea field, no STATE_VERSION change (D-04)"
  - "Skip premise codes absent from prices.json and deduplicate repeats, yielding the documented no-shops state (D-03)"

patterns-established:
  - "safeShops wraps synchronous resolution in try/catch and renders documented copy, never raw exception text"
  - "Native checkbox + htmlFor label rows with a role=status count mirror the AreaPicker accessibility pattern"

requirements-completed: [STORE-01, STORE-02]

# Coverage metadata (#1602)
coverage:
  - id: D1
    description: "Offline premise-code resolution returns only the chosen area's shops, skipping unknown codes"
    requirement: STORE-01
    verification:
      - kind: unit
        ref: "tests/shops.test.ts#committed premise-code resolution invariants"
        status: pass
    human_judgment: false
  - id: D2
    description: "Inline accessible shop chooser with labelled checkboxes, live selected count, bulk actions and documented empty/error states"
    requirement: STORE-02
    verification:
      - kind: unit
        ref: "tests/onboarding.test.tsx#resolves shops, clears selection on area change and never persists it"
        status: pass
    human_judgment: true
    rationale: "Visual layout, 18rem overflow, long-text wrapping, the two bulk buttons and the defensive error branch are not asserted by this plan's tests; plan 02 adds the full storechooser component suite."
  - id: D3
    description: "Onboarding renders the chooser after the picker, clears selection on area change and never writes the selection to localStorage"
    requirement: STORE-02
    verification:
      - kind: unit
        ref: "tests/onboarding.test.tsx#resolves shops, clears selection on area change and never persists it"
        status: pass
    human_judgment: false

plan_head_before: 0a0bcfe692ff3a74a6f132e6bee020c922594bfc
plan_head_after: c0fb0f355b4d2f28c767f432ff4ac685e9d04321

# Metrics
duration: 5 min
completed: 2026-11-27
status: complete
---

# Phase 03 Plan 01: Area Shop List & Store Chooser Summary

**Premise-code shop resolution plus an inline accessible store chooser wired through Onboarding, with selection kept ephemeral in App state**

## Performance

- **Duration:** 5 min (4 min 55 s)
- **Started:** 2026-11-27T08:03:36Z
- **Completed:** 2026-11-27T08:08:31Z
- **Tasks:** 2 of 2
- **Files modified:** 6
- **Test totals:** 166 passed (160-test baseline + 1 tracer case + 5 invariant cases)

## Accomplishments

- `shopsForCodes` / `shopsForArea` resolve the chosen area's own `premiseCodes` from `areas.json` into real `prices.json` rows, skipping unknown codes and deduplicating while preserving input order (D-01, D-03).
- `StoreChooser` renders one native checkbox per shop with an accessible `Select {premise} — {address}` label, a live `role="status"` count, select-all/clear actions and documented empty/error copy — rows show premise and address as text only (D-02, D-06).
- Onboarding hosts the chooser directly after `AreaPicker`; picking a new area calls `onSelectionChange([])`, so no shop starts selected and area changes reset the set (D-05, D-07, D-08).
- `App.tsx` owns `selectedCodes` in React state; the v2 persist payloads, `STATE_VERSION` and `storage.ts` are untouched, and the tracer test asserts `Storage.prototype.setItem` is never called (D-04).
- Data-wide tests prove the multi-district postcode case, missing-code skip, empty state, district-key branch and a no-widening guard over every bundled area record.

## Task Commits

Each task was committed atomically:

1. **Task 1 (tracer): End-to-end chosen area → shop list → checkbox selection → App state** — `8bc506d` (feat)
2. **Task 2: Prove premise-code resolution invariants over the committed snapshot** — `c0fb0f3` (test)

**Plan metadata:** pending final commit (docs: complete 03-01 plan)

## Files Created/Modified

- `src/lib/shops.ts` — pure offline premise-code → `PremisePrice` module with `shopsForCodes` and `shopsForArea`
- `src/components/StoreChooser.tsx` — accessible inline multi-select with count, bulk actions and empty/error states
- `src/components/Onboarding.tsx` — hosts the chooser after the picker and clears selection on area change
- `src/App.tsx` — ephemeral `selectedCodes` state passed to Onboarding, excluded from persistence
- `tests/onboarding.test.tsx` — new required props on existing renders plus the end-to-end tracer case
- `tests/shops.test.ts` — new data-wide resolution invariant suite

## Decisions Made

- Resolve by verbatim area key (postcode / town / district) rather than adding `premiseCodes` to `SelectedArea`, because D-04 and the UI-SPEC forbid changing the version 2 persisted schema.
- Use `Object.fromEntries` over `states → districts → premises` to build the module-constant premise map, mirroring `src/lib/areas.ts`.
- Count = `selectedCodes.length` so the live status reflects host-owned selection; bulk actions operate only on currently listed valid shops.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Supplied the new required props to existing Onboarding test renders**
- **Found during:** Task 1 (wiring the tracer path)
- **Issue:** `tsc -b` type-checks test files, so making `selectedCodes` and `onSelectionChange` required on `OnboardingProps` broke the eight existing `<Onboarding onComplete={...} />` renders in `tests/onboarding.test.tsx`.
- **Fix:** Updated all eight renders to pass `selectedCodes={[]}` and `onSelectionChange={vi.fn()}`; production `App.tsx` already passes the real state setters.
- **Files modified:** `tests/onboarding.test.tsx`
- **Verification:** `npm run build` passed; `npm test -- tests/onboarding.test.tsx` → 9 passed.
- **Committed in:** `8bc506d` (part of Task 1)

---

**Total deviations:** 1 auto-fixed (1 blocking). **Impact on plan:** test-harness compatibility only; no production behavior or scope changed.

## Issues Encountered

- The first draft of the tracer test asserted a Batu Pahat shop *after* choosing postcode `01000` (Perlis / Kangar), so the listed row no longer matched the derived default-area shop. Reordered the case to assert the selected checkbox and `"1 selected"` count while the default area is active, then exercise the area-change reset. Final result: 9 passed.

## User Setup Required

None - no external service configuration required; all data is bundled JSON.

## Next Phase Readiness

- Ready for 03-02: the chooser already emits the `.store-chooser__*` and `.store-chooser__row--selected` class hooks, but their dedicated CSS rules and the full `tests/storechooser.test.tsx` component contract are that plan's scope (existing `.card` / `.area-picker__*` classes keep it usable today).
- Verification at wave boundary is green: `npm test` → 166 passed; `npm run build` → strict type-check and PWA build succeeded. No blockers.

---
*Phase: 03-area-shop-list-store-chooser*
*Completed: 2026-11-27*

## Self-Check: PASSED

- All six key files exist on disk, including this SUMMARY.md.
- Both task commits (`8bc506d`, `c0fb0f3`) are ancestors of HEAD.
- `gsd_run check evaluation-scope --plan 03-01 --commits-only` resolves 2 commits.
- All task acceptance criteria verified; `npm test` → 166 passed and `npm run build` succeeded.
