---
phase: 03-area-shop-list-store-chooser
plan: 03
subsystem: ui
tags: [react, vitest, localStorage, store-chooser, ephemeral-state, offline]

# Dependency graph
requires:
  - phase: 03-01
    provides: "StoreChooser component, shopsForArea resolution and the App-owned selectedCodes pair"
  - phase: 03-02
    provides: "Full store-chooser component contract suite and approved-token chooser CSS"
provides:
  - "Settings host renders the same inline shop chooser with draft-aware selection reset"
  - "App-level proof that shop selection never enters the version-2 storage shape or survives a reload"
affects: [04-basket-pricing-from-selected-stores, 05-pwa-offline-proof]

# Actuals (#2632) — chars/4 over the realized diff, same scale as the plan estimate
actuals:
  tokens: 2421
  tasks: 2
  commits: 2

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Ephemeral selection stays in App React state and is forwarded as controlled props to both hosts"
    - "Exact-key-set assertions on JSON.parse(localStorage) guard the version-2 schema against selection leaks"

key-files:
  created: []
  modified:
    - src/components/Settings.tsx
    - src/App.tsx
    - tests/settings.test.tsx
    - tests/app.test.tsx

key-decisions:
  - "Made selectedCodes/onSelectionChange required on SettingsProps, mirroring Onboarding, so TypeScript forces both hosts to pass the same controlled pair"
  - "Reset the draft selection with onSelectionChange([]) inside selectArea (D-08) while keeping the set out of draft Profile entirely (D-04)"
  - "Derived Settings and App shop fixtures from committed district records via shopsForArea instead of hardcoding premise names"
  - "Added only assertions in Task 2 — src/lib/storage.ts, STATE_VERSION and both version-2 persist payloads are byte-for-byte unchanged"

patterns-established:
  - "compareDocumentPosition proves inline placement after the picker without a visual snapshot"
  - "Spy on Storage.prototype.setItem and assert the exact persisted key set to detect accidental selection persistence"

requirements-completed: [STORE-01, STORE-02]

# Coverage metadata (#1602)
coverage:
  - id: D1
    description: "Settings renders StoreChooser inline directly after its AreaPicker with the same controlled selection props as Onboarding"
    requirement: STORE-02
    verification:
      - kind: unit
        ref: "tests/settings.test.tsx#renders the chooser inline after the picker with an initial 0 selected count"
        status: pass
    human_judgment: false
  - id: D2
    description: "A draft area change clears the selection, never alters the saved Profile shape, and leaves provenance plus the confirm dialog intact"
    requirement: STORE-02
    verification:
      - kind: unit
        ref: "tests/settings.test.tsx#Settings shop chooser (4 cases, including the area-only confirmation case)"
        status: pass
    human_judgment: false
  - id: D3
    description: "App keeps shop selection ephemeral: no setItem on selection, an exact version-2 payload with no selection field, and no checked shop after reload"
    requirement: STORE-02
    verification:
      - kind: unit
        ref: "tests/app.test.tsx#App shop-selection ephemerality (3 cases)"
        status: pass
    human_judgment: false

plan_head_before: 7a4d7d3ca4802465f563ec9021ea6402b1b563bd
plan_head_after: 31050ef964bd1deb844196ce800d35af2825ec74

# Metrics
duration: 5 min
completed: 2026-11-27
status: complete
---

# Phase 03 Plan 03: Area Shop List & Store Chooser Summary

**Settings hosts the same premise-code store chooser with draft-aware selection reset, backed by App-level tests proving the selection never enters the version-2 localStorage schema or survives a reload**

## Performance

- **Duration:** 5 min (4 min 32 s)
- **Started:** 2026-11-27T08:17:28Z
- **Completed:** 2026-11-27T08:22:00Z
- **Tasks:** 2 of 2
- **Files modified:** 4
- **Test totals:** 183 passed (160-test baseline + 23 Phase 3 cases); three host suites 29 passed; settings suite 12 passed; app suite 8 passed

## Accomplishments

- `Settings` renders `StoreChooser` inline directly after its `AreaPicker` with the App-owned `selectedCodes` / `onSelectionChange` pair, so both hosts expose the identical shop list and multi-select (D-05).
- `selectArea` calls `onSelectionChange([])` after the draft location update, so changing the area in the draft clears the previous area's shop selection (D-08); the set stays prop-supplied React state, never inside `draft` or `onChange(draft)` (D-04).
- `App.tsx` forwards the same ephemeral pair to `Settings` without a second `useState` and without adding a selection field to either `persist({ version: 2, ... })` payload.
- Settings tests prove inline placement, checkbox selection with a live count, a saved `Profile` with the exact unchanged key set, the area-change reset, and that provenance (`catalog.note` + `data.meta.license`) and the regeneration dialog still render.
- App tests prove no `setItem` call or storage key before submit, an exact six-key version-2 `AppState` with no selection field at any level, and no checked shop after a simulated unmount/reload.

## Task Commits

Each task was committed atomically:

1. **Task 1: Wire the shop chooser into Settings with draft-aware selection reset** — `e723031` (feat)
2. **Task 2: Prove App-level ephemerality and unchanged storage shape** — `31050ef` (test)

**Plan metadata:** recorded in the final `docs(03-03)` commit (SUMMARY, STATE and ROADMAP only).

## Files Created/Modified

- `src/components/Settings.tsx` — extended props with the controlled selection pair; renders the chooser after the picker; clears selection on area change
- `src/App.tsx` — forwards `selectedCodes` and `setSelectedCodes` to `Settings`; persist payloads untouched
- `tests/settings.test.tsx` — new required props on all renders plus four chooser/draft-isolation cases
- `tests/app.test.tsx` — three ephemerality/schema/no-restore cases with derived shop names

## Decisions Made

- Made the new `SettingsProps` fields required (as Onboarding already does) so strict TypeScript guarantees every host supplies both halves of the controlled pair; updated all seven pre-existing test renders accordingly.
- Derived the Settings shop fixture from the committed `Selangor|Petaling` district record and the App fixture from the deterministic `Johor|Batu Pahat` default via `shopsForArea`, so no assertion depends on a hardcoded premise name.
- Kept Task 2 assertion-only: `src/lib/storage.ts`, `STATE_VERSION = 2` and both version-2 payloads are unchanged, matching the T-3-05 mitigation.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Supplied the new required props to existing Settings test renders**
- **Found during:** Task 1 (wiring the chooser into Settings)
- **Issue:** `tsc -b` type-checks test files, so making `selectedCodes` and `onSelectionChange` required on `SettingsProps` broke the seven existing `<Settings ... />` renders in `tests/settings.test.tsx`.
- **Fix:** Added `selectedCodes={[]}` and `onSelectionChange={vi.fn()}` to all seven renders; production `App.tsx` already passes the real state pair.
- **Files modified:** `tests/settings.test.tsx`
- **Verification:** `npm run build` passed; `npm test -- tests/settings.test.tsx` → 12 passed.
- **Committed in:** `e723031` (part of Task 1)

---

**Total deviations:** 1 auto-fixed (1 blocking). **Impact on plan:** test-harness compatibility only; no production behavior, data shape or scope changed.

## Issues Encountered

- None. No authentication gates, blocked preconditions or checkpoints occurred; the plan is fully autonomous.
- The production build emits its pre-existing "chunk larger than 500 kB" advisory for the bundled 1.7 MB price snapshot. It is unrelated to this plan's changes and was left untouched per the scope boundary.

## User Setup Required

None - no external service configuration required; all data is bundled JSON.

## Next Phase Readiness

- Both Onboarding and Settings now expose the same inline chooser with area-change reset; Phase 4 can consume the App-owned `selectedCodes` to price the basket only from the shops the user actually visits.
- Wave-boundary verification is green: `npm test` → 183 passed and `npm run build` succeeded. No blockers.

---
*Phase: 03-area-shop-list-store-chooser*
*Completed: 2026-11-27*

## Self-Check: PASSED

- All four modified files exist on disk, including this SUMMARY.md.
- Both task commits (`e723031`, `31050ef`) are ancestors of HEAD; the plan ledger measures 2 production commits.
- All task acceptance criteria verified; combined host suites 29 passed, full suite 183 passed, `npm run build` succeeded; `src/lib/storage.ts`, `STATE_VERSION` and both persist payloads unchanged; no `fetch`, geocoder or map/GPS code in the plan diff.
- No stubs, skipped tests or unrun `<verify>` commands.
