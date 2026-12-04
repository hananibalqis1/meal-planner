---
phase: 02-area-search-picker-ui
plan: 03
subsystem: ui
tags: [area-search, picker, settings, confirmation-gate, persistence, react, vitest, offline]
requires:
  - phase: 02-02
    provides: "Ranked offline AreaPicker with role=option rows, SelectedArea v2 Profile and premise-code location lookup"
provides:
  - "Settings hosts the same AreaPicker as Onboarding with no state or district selects"
  - "Area-key-aware regeneration confirmation in Settings so an area-only edit cannot save silently"
  - "Wave 0 picker, default-area and simulated-reload coverage in settings, onboarding and app tests"
affects:
  - "verify-work — held-out 375px picker layout check carried over from 02-02"
  - "03-store-selection — both form hosts now emit a stable SelectedArea"
actuals:
  tokens: 2840
  tasks: 2
  commits: 2
tech-stack:
  added: []
  patterns:
    - "Both form hosts render the shared AreaPicker; selection emits upward and only submit/confirm persist"
    - "Change detection compares the area key as well as derived state/district to close a silent-save gap"
key-files:
  created: []
  modified:
    - src/components/Settings.tsx
    - tests/settings.test.tsx
    - tests/onboarding.test.tsx
    - tests/app.test.tsx
key-decisions:
  - "Settings selects an area with the same picker as Onboarding; picking a row updates draft area plus derived state/district and only submit/confirm call onChange (D-01/D-03)"
  - "changesLocationOrCheatDay compares the area key, proved with postcode 47500 in Selangor|Petaling where state and district stay identical to the fixture"
  - "The deterministic Johor|Batu Pahat district default keeps a fresh Onboarding submit valid with no typed query"
patterns-established:
  - "Area-only confirmation is tested at constant state/district so the area-key comparison alone must open the dialog"
  - "Reload coverage asserts both the persisted version-2 payload and the UI's restored aria-selected area row"
requirements-completed: [AREA-01, AREA-03]
coverage:
  - id: D1
    description: "Settings renders the shared AreaPicker and exposes no state or district select elements"
    requirement: AREA-01
    verification:
      - kind: component
        ref: "tests/settings.test.tsx#uses the shared picker in place of state and district selects"
        status: pass
    human_judgment: false
  - id: D2
    description: "An area-only edit opens the regeneration dialog before onChange and confirmation saves the new area key with derived state and district"
    requirement: AREA-01
    verification:
      - kind: component
        ref: "tests/settings.test.tsx#requires confirmation for an area-only change and saves its derived location"
        status: pass
    human_judgment: false
  - id: D3
    description: "The dialog names area alongside cheat day, state and district while the existing cheat-day confirmation and provenance remain intact"
    verification:
      - kind: component
        ref: "tests/settings.test.tsx#applies a cheat-day change only after confirmation"
        status: pass
    human_judgment: false
  - id: D4
    description: "Onboarding submits the deterministic default area with no typed query and role=option selection updates the derived location"
    requirement: AREA-01
    verification:
      - kind: component
        ref: "tests/onboarding.test.tsx#submits the deterministic default area when no query is typed"
        status: pass
    human_judgment: false
  - id: D5
    description: "A fresh Start my plan persists a version-2 profile with a non-null area and non-empty derived state and district"
    requirement: AREA-01
    verification:
      - kind: integration
        ref: "tests/app.test.tsx#persists the deterministic default area on a fresh Start my plan"
        status: pass
    human_judgment: false
  - id: D6
    description: "After unmount and re-render the chosen area key, state and district are restored from the persisted payload and survive a later body-stat save"
    requirement: AREA-03
    verification:
      - kind: integration
        ref: "tests/app.test.tsx#restores the chosen area, state and district from the persisted payload after reload"
        status: pass
    human_judgment: false
  - id: D7
    description: "Settings layout with the picker replacing two selects still fits a 375px viewport without clipping or horizontal scroll"
    verification: []
    human_judgment: true
    rationale: "jsdom cannot measure computed CSS, scrolling or clipped text; the held-out narrow-viewport visual check is deferred to verify-work, as in 02-02."
duration: 3min
completed: 2026-11-27
status: complete
plan_head_before: 1499115c3d5585210a2dcaa72d94c4398cce2841
plan_head_after: ab1aef6c74e5abc96be0fcb8a18867f81def159a
---

# Phase 02 Plan 03: Area Search Picker UI Summary

**Settings now hosts the same offline area picker as Onboarding with an area-key-aware regeneration dialog, and version-2 profiles restore the chosen area and derived location across reloads**

## Performance

- **Duration:** 3 min
- **Started:** 2026-11-27T07:08:33Z
- **Completed:** 2026-11-27T07:12:15Z
- **Tasks:** 2 (both auto, no checkpoints)
- **Files modified:** 4

## Accomplishments

- Replaced Settings' state and district `<select>` elements with the shared `AreaPicker`; a row selection updates the draft's `area` plus derived `state`/`district` and never writes to `localStorage` directly.
- Added the module-private `areaKey` helper and extended `changesLocationOrCheatDay` so switching between two areas in the same state/district still opens the existing cancel/confirm dialog. Dialog copy now names the area alongside cheat day, state and district.
- Added Settings coverage for picker placement, no-dropdown assertions and the area-only gate: selecting postcode `47500` (Selangor / Petaling, same location as the fixture) opens the dialog with `onChange` untouched until **Regenerate plan**, then saves the new area key with derived state and district.
- Extended Onboarding tests with the deterministic district default (`Johor|Batu Pahat`), a no-query submit and a `role=option` selection flowing into `onComplete`'s derived location.
- Extended App tests with a fresh default-area version-2 persistence case and a simulated reload that asserts the chosen area row is `aria-selected`, the persisted key/state/district match, and a later body-stat-only save keeps them intact.

## Task Commits

Each task was committed atomically:

1. **Task 1: Give Settings the shared picker and an area-only confirmation gate** — `998147b` (feat)
2. **Task 2: Update onboarding and app tests for picker defaults and reload persistence** — `ab1aef6` (test)

**Plan metadata:** included in the final `docs(02-03)` commit together with this SUMMARY, STATE.md, ROADMAP.md and REQUIREMENTS.md.

## Files Created/Modified

- `src/components/Settings.tsx` — shared `AreaPicker` in place of state/district selects; `areaKey` gate; updated dialog copy
- `tests/settings.test.tsx` — picker placement and area-only confirm-and-save cases
- `tests/onboarding.test.tsx` — deterministic default-area submit and `role=option` selection cases
- `tests/app.test.tsx` — default-area persistence and simulated-reload restoration cases

## Decisions Made

- Selection from either form host emits a `SelectedArea` upward only; the existing Onboarding submit and Settings submit/confirm remain the sole paths to `onChange` and regeneration (D-01/D-03).
- Area-only detection uses the area key, not just derived state/district. The `47500` test keeps state and district identical to the fixture so the gate is exercised by the key comparison alone (T-2-06).
- The deterministic `Johor|Batu Pahat` default proves a fresh submit is valid before the user types a query, matching the picker's empty initial query state.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None. Plan-level verification passes: `npm test -- tests/settings.test.tsx tests/onboarding.test.tsx tests/app.test.tsx` → 21 passed; `npm test` → 160 passed across 18 files (154 from prior waves + 6 new); `npm run build` → clean strict type-check and PWA build; `npm test -- tests/areas.test.ts && npm test` → green (6 + 160). The pre-existing Vite chunk-size warning (~2 MB bundled snapshot) is unchanged and out of scope.

## Known Stubs

None. A scan of the four changed files found no TODO/FIXME, placeholder text, hardcoded empty values flowing to UI, or unwired data sources.

## Threat Flags

None. The only production change renders the already-vetted `AreaPicker` and adds a string comparison in change detection; no `fetch`, user-derived `RegExp`, injection surface, new dependency or schema change was introduced. T-2-06 is mitigated by the area-key gate and proved by the `47500` test; T-2-07 is exercised by the reload case; T-2-SC holds (no package installs).

## User Setup Required

None - no external services or environment configuration are needed.

## Next Phase Readiness

Both form hosts now use the shared picker, area-only edits require confirmation, and the chosen area survives reload through the version-2 profile. Ready for `verify-work`: the only deferred item is the held-out 375px visual check carried from 02-02 (D7). The manual offline install/reload check remains deferred to Phase 5 per 02-VALIDATION.md.

## Self-Check: PASSED

- All four created/modified files exist on disk.
- Task commits `998147b` and `ab1aef6` are ancestors of HEAD; evaluation scope resolves both commits on this branch.
- Measured `commits: 2` from the persisted plan-head ledger; `plan_head_before` / `plan_head_after` recorded.
- All task acceptance criteria and the plan-level full suite plus strict build pass.

---
*Phase: 02-area-search-picker-ui*
*Completed: 2026-11-27*
