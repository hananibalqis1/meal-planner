---
phase: 04-selected-store-basket-pricing-empty-states
plan: 03
subsystem: pricing
tags: [basket, selected-store, ephemeral-selection, useMemo, vitest, typescript, react, persistence]
requires:
  - phase: 03-area-shop-list-store-chooser
    provides: "Ephemeral selectedCodes React state and area premiseCodes shop resolution"
provides:
  - "Persisted AppState version derived from STATE_VERSION so the writer cannot drift from the loader"
  - "Named App-level tests proving shop-only isolation, regeneration preservation and D-08 stale-selection clearing"
affects: [04-selected-store-basket-pricing-empty-states]
tech-stack:
  added: []
  patterns:
    - "one storage constant (STATE_VERSION) is the only version source for both persist handlers"
    - "a selection change recomputes only the derived basket; plan, cheatLog, cheatDay and planVersion stay untouched"
key-files:
  created: []
  modified:
    - src/App.tsx
    - tests/app.test.tsx
key-decisions:
  - "The recompute-isolation and regeneration behavior was already present at the replan base; this execution verified it and closed only the version-literal and named-test assertion gaps rather than rewriting working code."
  - "STATE_VERSION replaces both hardcoded version: 2 writes (IN-02); src/lib/storage.ts keeps the single STATE_VERSION = 2 definition, so loadState and both writers share one source."
  - "The handleSettingsChange comment was reworded to avoid the literal selectedCodes identifier, so the handler body reads no selection state at all (stale-closure defense, 04-RESEARCH Pitfall 2)."
patterns-established:
  - "Isolation tests assert the exact version-2 key set, zero setItem calls, no dialog, unchanged plan/cheat/profile/budget and a rendered total that changes on toggle"
  - "Regeneration tests separate a cheat-day move (remount, log reset, planVersion bump) from kcal logging (no remount, plan.days unchanged) and a non-regenerating save (log preserved)"
requirements-completed: [BASKET-01]
coverage:
  - id: D1
    description: "Persisted AppState version comes from the imported STATE_VERSION constant in both start and handleSettingsChange writers"
    requirement: BASKET-01
    verification:
      - kind: other
        ref: "grep -nF 'version: STATE_VERSION' src/App.tsx (2 lines: 77, 116) + npm test -- tests/app.test.tsx"
        status: pass
    human_judgment: false
  - id: D2
    description: "A shop-only toggle writes nothing, opens no dialog, keeps the exact version-2 key set and leaves plan/cheatDay/cheatLog/profile/budget intact while the rendered total changes"
    requirement: BASKET-01
    verification:
      - kind: integration
        ref: "tests/app.test.tsx#selection recomputes only the basket: no setItem, no dialog, no plan/cheat change"
        status: pass
    human_judgment: false
  - id: D3
    description: "Regeneration keeps meals, cheat day and logged kcal intact while the derived basket recomputes from the current plan; kcal logging does not remount WeekPlanView or mutate plan.days"
    requirement: BASKET-01
    verification:
      - kind: integration
        ref: "tests/app.test.tsx#regeneration keeps meal plan, cheat day and logged kcal while totals recompute"
        status: pass
    human_judgment: false
  - id: D4
    description: "An area change clears old-area ticked codes and renders no old-area store article"
    requirement: BASKET-01
    verification:
      - kind: integration
        ref: "tests/app.test.tsx#an area change clears the stale shop selection (D-08)"
        status: pass
    human_judgment: false
actuals:
  tokens: 2349
  tasks: 2
  commits: 2
duration: 3min
completed: 2026-12-02
status: complete
plan_head_before: d9bb4eb3ae54a70fba345933556f92f2a8b7b09c
plan_head_after: d2943b8301b2bfea577349db8141ac3c22532efc
---

# Phase 04 Plan 03: Recompute Isolation & Regeneration Summary

**STATE_VERSION-backed persistence plus App-level proof that shop toggles write nothing, regeneration preserves meals/cheat/kcal, and area changes clear stale selection**

## Performance

- **Duration:** 3 min
- **Started:** 2026-12-02T05:16:19Z
- **Completed:** 2026-12-02T05:19:35Z
- **Tasks:** 2 of 2
- **Files modified:** 2 (`src/App.tsx`, `tests/app.test.tsx`)

## Accomplishments

- Replaced both hardcoded `version: 2` writes in `src/App.tsx` with the imported `STATE_VERSION` constant (IN-02); `src/lib/storage.ts` retains the single `STATE_VERSION = 2` definition and no other version literal exists in App.
- Strengthened the named isolation test so a shop toggle is proved side-effect-free: a `Storage.prototype.setItem` spy records zero calls, no `role="dialog"` appears, the persisted payload has exactly `basket/budget/cheatLog/plan/profile/version`, no `selectedCodes` or `shops` key appears at any level, `plan`/`cheatDay`/`cheatLog`/`profile`/`budget` compare equal to the pre-toggle snapshot, and the rendered grand total goes from absent to a positive value.
- Strengthened the named regeneration test: a cheat-day move regenerates the week and resets only the log (planVersion bump/remount), four keystrokes of cheat kcal leave `plan.days` byte-equal and the input intact (no remount), a shop-only change leaves plan and log untouched, and a body-stat-only save preserves logged kcal and cheat day while the derived basket keeps rendering a positive total from the current plan.
- Strengthened the D-08 area-change test: the old-area store article is visible before the change, then both the ticked codes and every store article are gone after selecting a different area.
- Removed the literal `selectedCodes` identifier from the `handleSettingsChange` comment so the handler body contains no selection-state read at all, matching research Pitfall 2.
- Verified all acceptance criteria directly and ran both wave gates: `npm test -- tests/app.test.tsx` → 15 passed; full `npm test` → 24 files / 240 tests passed; `npm run build` → strict TypeScript + Vite/PWA build succeeded.

## Task Commits

Each task was committed atomically:

1. **Task 1: Shop-only changes recompute the basket without persisting anything (D-07)** - `e51a898` (fix)
2. **Task 2: Regeneration keeps meals, cheat day and logged kcal while recomputing totals** - `d2943b8` (test)

**Plan metadata:** committed separately after this summary in two `docs(04-03)` commits (summary, then completion state).

## Files Created/Modified

- `src/App.tsx` - imports `STATE_VERSION` and uses it in both persisted writers; comment in `handleSettingsChange` no longer names the selection state.
- `tests/app.test.tsx` - strengthened the three named tests (isolation, regeneration, D-08 area change) with exact key-set, zero-`setItem`, no-dialog, plan/cheat invariance, kcal-no-remount and stale-selection assertions.

No new file path: both modified files are git-tracked. No dependency, schema, snapshot or storage-version change.

## Decisions Made

- Kept the pre-existing recompute, regeneration and safe-basket implementations intact: the plan's "keep" clauses describe the committed replan base, so the only production gap was the duplicated version literal.
- Interpreted "rendered total changes" as the total going from absent (no shops selected) to a positive derived figure on toggle; this is the only deterministic change available because a second ticked shop may price identically to the first.
- In the regeneration test, "meals intact" is proved for the shop-only recompute step (plan compared byte-for-byte); a body-stat save legitimately regenerates `plan.days`, so that step asserts cheat day and logged kcal preservation plus a still-derived total instead of byte-equal meals.

## Deviations from Plan

None - plan executed exactly as written. The comment reword in `handleSettingsChange` is a documentation-only adjustment that makes the literal "no `selectedCodes` identifier in its body" acceptance criterion hold without any behavior change.

## Issues Encountered

None. The pre-existing Vite chunk-size warning (>500 kB bundled price snapshot) is unrelated to this plan and was already recorded in `deferred-items.md`; no new warning, stub, skipped test or unrun verification was introduced.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Shop-only changes are provably side-effect-free and ephemeral: no `localStorage` write, no dialog, no plan/cheat/planVersion mutation, exact version-2 key set.
- Regeneration preserves the meal plan, cheat day and logged kcal while the derived basket recomputes; area changes clear stale selection (D-08).
- Persisted version now comes from `STATE_VERSION`, so loader and writers cannot drift.
- Ready for the remaining Phase 04 plan (04-04) and phase verification; no blockers from this plan.

## Self-Check: PASSED

- `src/App.tsx` and `tests/app.test.tsx` exist on disk and contain the named tests and `version: STATE_VERSION` writers.
- Task commits `e51a898` and `d2943b8` are ancestors of HEAD.
- All `<acceptance_criteria>` for both tasks re-run and pass; `npm test -- tests/app.test.tsx`, full `npm test` (240 tests) and `npm run build` all green.
- No `.planning/debug/` or `.planning/ui-reviews/` untracked file was staged.
