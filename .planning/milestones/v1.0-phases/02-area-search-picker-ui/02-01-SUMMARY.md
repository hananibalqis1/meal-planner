---
phase: 02-area-search-picker-ui
plan: 01
subsystem: ui
tags: [area-search, postcode, picker, localStorage, migration, react, offline]
requires:
  - phase: 01-build-time-area-index-pipeline
    provides: "Committed areas.json index (107 postcodes, 250 towns, 165 districts) and prices.json premise-code locations"
provides:
  - "Offline searchAreas exact-postcode branch with Perlis / Kangar context for 01000"
  - "AreaPicker emitting a selected area without saving or regenerating"
  - "Version-2 persisted Profile with required SelectedArea and a lossless v1->v2 migration"
affects:
  - "02-02 — ranked town/district branches, picker states and CSS"
  - "02-03 — Settings picker and area-aware confirmation"
actuals:
  tokens: 7780
  tasks: 3
  commits: 2
tech-stack:
  added: []
  patterns:
    - "Literal startsWith/includes matching over an in-memory index; never a RegExp from user input"
    - "Versioned localStorage guard with a pre-guard migration that does not regenerate derived data"
key-files:
  created:
    - src/lib/areas.ts
    - src/components/AreaPicker.tsx
  modified:
    - src/lib/types.ts
    - src/components/Onboarding.tsx
    - src/lib/storage.ts
    - src/App.tsx
    - tests/app.test.tsx
    - tests/storage.test.ts
    - tests/onboarding.test.tsx
    - tests/profile.test.ts
    - tests/plan.test.ts
    - tests/coverage.test.ts
    - tests/weekplan.test.tsx
    - tests/settings.test.tsx
key-decisions:
  - "Checkpoint 02-01 (human): required-area — SelectedArea is required in Profile with derived state/district, validated by the version-2 storage guard, with a v1->v2 migration that synthesizes a district area"
  - "SelectedArea carries derived state/district so a selection directly updates Profile.location; AreaSearchResult extends it with premiseCodes"
  - "Tracer wires only the exact-postcode branch; ranked town/district branches stay in the same signature and are expanded in 02-02"
patterns-established:
  - "Pure offline search module with static JSON imports and an immutable premise-code location lookup"
  - "Picker components emit selection upward; only the existing Onboarding submit / Settings confirm save"
requirements-completed: [AREA-01]
coverage:
  - id: D1
    description: "searchAreas('01000') returns a postcode row keyed 01000 with Perlis / Kangar context resolved from premiseCode 1766"
    verification:
      - kind: integration
        ref: "tests/app.test.tsx#saves a leading-zero postcode selection through the existing onboarding submit"
        status: pass
    human_judgment: false
  - id: D2
    description: "AreaPicker renders a role=option row for 01000 and selecting it does not write to localStorage"
    verification:
      - kind: integration
        ref: "tests/app.test.tsx#saves a leading-zero postcode selection through the existing onboarding submit"
        status: pass
    human_judgment: false
  - id: D3
    description: "Onboarding submit persists version 2 with profile.area, state and district populated"
    verification:
      - kind: integration
        ref: "tests/app.test.tsx#saves a leading-zero postcode selection through the existing onboarding submit"
        status: pass
    human_judgment: false
  - id: D4
    description: "Legacy version 1 payload migrates to version 2 with a synthesized district-kind area and unchanged plan, basket and cheat log"
    verification:
      - kind: unit
        ref: "tests/storage.test.ts#migrates a legacy version 1 payload without losing data"
        status: pass
    human_judgment: false
  - id: D5
    description: "Version 2 guard rejects unknown versions and malformed area kinds/keys while round-tripping valid state"
    verification:
      - kind: unit
        ref: "tests/storage.test.ts#returns null when %s has the wrong type"
        status: pass
    human_judgment: false
  - id: D6
    description: "Picker visual polish, spacing and narrow-viewport behavior conform to the approved UI-SPEC"
    verification: []
    human_judgment: true
    rationale: "This tracer proves wiring only; UI-SPEC states, badges, CSS and held-out narrow-viewport checks are implemented and verified in 02-02."
duration: 7min
completed: 2026-11-27
status: complete
plan_head_before: 69f2c2e244f1b55ee498ecccdb1ee1018b6b3269
plan_head_after: 93408c0aa7ead7ade13f93aaffc960669b321330
---

# Phase 02 Plan 01: Area Search Picker UI Summary

**Offline `01000` postcode search to a labeled Perlis / Kangar picker row, persisted as a version-2 Profile with a lossless v1→v2 area migration**

## Performance

- **Duration:** 7 min
- **Started:** 2026-11-27T06:48:32Z
- **Completed:** 2026-11-27T06:55:37Z
- **Tasks:** 3 (decision gate + tracer + auto hardening)
- **Files modified:** 14

## Accomplishments

- Added `SelectedArea` / `AreaSearchResult` and a required `Profile.area` carrying derived state/district, per the human's `required-area` choice.
- Added `src/lib/areas.ts`: static JSON imports, an immutable premise-code → location lookup, `normalize`/`numericPostcode` helpers, and the exact-postcode branch of `searchAreas` returning `01000` → Perlis / Kangar. No fetch, no `Number`/`parseInt`, no user-derived RegExp.
- Added `src/components/AreaPicker.tsx`: labelled input (`aria-label="Search area by postcode or town"`), `role=option` rows with `aria-selected`, click and Enter selection, and no save/regeneration path.
- Replaced the Onboarding state/district dropdowns with the picker; selection updates the draft, submit persists, and a deterministic district-kind default keeps the form valid.
- Bumped persistence to version 2 with a pre-guard v1→v2 migration that synthesizes a district-kind area without regenerating plan or basket; made the guard validate the whole area shape.
- Added an end-to-end app test (type `01000` → select row → no localStorage write → submit → saved v2 profile with Perlis / Kangar) and expanded storage coverage to 26 green cases.

## Task Commits

Each task was committed atomically:

1. **Task 1: Confirm the one-way Profile shape change** — human selected `required-area`; no files changed, no commit.
2. **Task 2: End-to-end postcode → saved profile → basket tracer** — `015a3d9` (feat)
3. **Task 3: Harden the version-2 area guard and cover storage edge cases** — `93408c0` (fix)

**Plan metadata:** included in the final `docs(02-01)` commit together with this SUMMARY, STATE.md, ROADMAP.md and REQUIREMENTS.md.

## Files Created/Modified

- `src/lib/types.ts` — `AreaKind`, `SelectedArea`, `AreaSearchResult`, `Profile.area`
- `src/lib/areas.ts` *(new)* — offline search, normalization helpers, premise-code context lookup
- `src/components/AreaPicker.tsx` *(new)* — labelled listbox-style picker, selection only
- `src/components/Onboarding.tsx` — picker replaces state/district selects; default area + submit wiring
- `src/lib/storage.ts` — version 2, area guard, v1→v2 migration
- `src/App.tsx` — version-2 persistence and area-key-aware regeneration check
- `tests/app.test.tsx` — end-to-end `01000` → saved Perlis / Kangar profile test
- `tests/storage.test.ts` — v2 round-trip, migration, malformed-area and unknown-version cases
- `tests/onboarding.test.tsx` — picker-in-place-of-dropdowns assertions
- `tests/profile.test.ts`, `tests/plan.test.ts`, `tests/coverage.test.ts`, `tests/weekplan.test.tsx`, `tests/settings.test.tsx` — required-area fixture updates

## Decisions Made

- Human checkpoint selected **required-area** over optional-area: `Profile.area` is required at the type level and in the storage guard; old payloads are migrated rather than discarded.
- `SelectedArea` carries the derived `state`/`district`, so `AreaPicker` can emit one record that hosts use to update both `Profile.area` and `Profile.location` atomically. `AreaSearchResult` adds `premiseCodes`.
- The tracer deliberately stops at the exact-postcode branch; the ranked town/district expansion, UI-SPEC states and CSS remain 02-02 scope, and the Settings picker is 02-03 scope.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Invalid function-type syntax in `AreaPickerProps`**
- **Found during:** Task 2 (first verify run)
- **Issue:** `onSelect: (area: SelectedArea): void;` fails the TS/oxc transform (`Expected '=>' but found ':'`), so `tests/app.test.tsx` could not even load.
- **Fix:** Changed the property to `onSelect: (area: SelectedArea) => void;`.
- **Files modified:** `src/components/AreaPicker.tsx`
- **Verification:** `npm test -- tests/app.test.tsx` → 3 passed.
- **Committed in:** `015a3d9`

**2. [Rule 3 - Blocking] Required-area shape broke fixtures outside the plan's task file list**
- **Found during:** Task 2 (`npm test` and `tsc -b`)
- **Issue:** With the human-selected required `Profile.area`, six domain test fixtures plus `tests/onboarding.test.tsx` (which still queried the removed state/district selects) failed strict type-checking and/or runtime tests. Version literals also still declared `version: 1`.
- **Fix:** Added a valid district-kind area to every `Profile` literal, rewrote the two dropdown-specific onboarding tests, and bumped remaining version literals to 2.
- **Files modified:** `tests/profile.test.ts`, `tests/plan.test.ts`, `tests/coverage.test.ts`, `tests/weekplan.test.tsx`, `tests/settings.test.tsx`, `tests/storage.test.ts`, `tests/onboarding.test.tsx`
- **Verification:** `npm test` → 133 passed; `npm run build` clean after Task 2.
- **Committed in:** `015a3d9`

**3. [Rule 2 - Missing critical] Guard now validates the whole SelectedArea**
- **Found during:** Task 3 (guard hardening)
- **Issue:** The tracer's guard checked only kind/key/label, but the human-selected shape includes derived `state`/`district` that later hosts consume; a partial area could load and break regeneration.
- **Fix:** Extended `isSelectedArea` to require non-empty `state` and `district` strings in addition to the closed kind and key/label.
- **Files modified:** `src/lib/storage.ts`, `tests/storage.test.ts`
- **Verification:** `npm test -- tests/storage.test.ts` → 26 passed; full suite 138 passed.
- **Committed in:** `93408c0`

---

**Total deviations:** 3 auto-fixed (1 bug, 1 blocking fixture churn, 1 security/correctness hardening).
**Impact on plan:** All fixes were required by the human-selected `required-area` shape; no scope creep into shop selection, store filtering or network access.

## Issues Encountered

None beyond the auto-fixed deviations above. The plan-level verification commands both pass: `npm test` → 138 passed (132 baseline + 6 new cases), `npm run build` → clean strict type-check and PWA build.

## Known Stubs

- `src/lib/areas.ts:80` — `void normalize;` keeps the normalization helper live while the ranked town/district branches are intentionally deferred to 02-02 by the plan. It does not block this plan's exact-postcode goal. Recorded in `.planning/WINDOWS.md` as an open `todo`.

## Threat Flags

None. New surface is limited to static committed JSON imports, a localStorage v1→v2 migration guarded before `isAppState`, and React text interpolation of result labels — all already registered as T-2-01, T-2-02, T-2-03 and T-2-SC in the plan's threat model. No fetch, no runtime dependency and no user-derived RegExp was introduced.

## User Setup Required

None - no external services or environment configuration are needed.

## Next Phase Readiness

Ready for `02-02`: `searchAreas` and `AreaPickerProps` signatures are stable for the ranked town/district expansion, picker states, badges and CSS. The WINDOWS.md todo for the deferred branches should be closed when 02-02 lands. `02-03` will replace the Settings dropdowns with the same picker and add area-aware confirmation.

## Self-Check: PASSED

- Created files `src/lib/areas.ts` and `src/components/AreaPicker.tsx` exist on disk.
- Task commits `015a3d9` and `93408c0` are ancestors of HEAD.
- Measured `commits: 2` from the persisted plan-head ledger; `plan_head_before` / `plan_head_after` recorded.

---
*Phase: 02-area-search-picker-ui*
*Completed: 2026-11-27*
