---
phase: 03-area-shop-list-store-chooser
plan: 16
subsystem: ui
tags: [wcag, contrast, accessibility, pressed-state, css, vitest, gap-closure, offline]
requires:
  - phase: 03-area-shop-list-store-chooser
    provides: Plans 12-15 shipped the store chooser, week-plan cheat buckets and their UI contract; this gap closure fixes the pressed-state cascade shared by both
provides:
  - Both pressed affordances use the existing #1b5e20 foreground on the #f1f8e9 tint (7.25:1) with aria-pressed as the sole style hook
  - tests/contrast.test.ts computes both ratios from the stylesheet source and fails below the WCAG AA 4.5:1 floor
  - Phase 3 UI-SPEC records the locked accessibility pair and ratio for the toggle and the cheat buckets
affects: [03-area-shop-list-store-chooser, 03-17, 05 verification, G-03-12, G-03-13, future button-state colors]
actuals:
  tokens: 1004
  tasks: 2
  commits: 2
  plan_head_before: 987c1a0e49377172137f790c49abb0924f1e2943
  plan_head_after: b88c31b
  note: "chars/4 over the realized 4,017-byte +/- diff across five files. The 34k estimate assumed a larger refactor; this closure was two CSS declarations, one dead-class removal, one new test and a contract note."
tech-stack:
  added: []
  patterns:
    - Computed WCAG contrast guard reads the stylesheet source rather than the jsdom cascade, so a background-only override cannot silently reintroduce white-on-light
    - Pressed affordance driven solely by aria-pressed; no shadow class, :disabled rule or opacity dim
key-files:
  created:
    - tests/contrast.test.ts
  modified:
    - src/styles.css
    - src/components/WeekPlan.tsx
    - tests/weekplan.test.tsx
    - .planning/phases/03-area-shop-list-store-chooser/03-UI-SPEC.md
key-decisions:
  - "Pressed text is #1b5e20 on the approved #f1f8e9 selected tint: 7.25:1 by WCAG 2.x relative-luminance math, using an already-locked palette token rather than a new color or the #436b47 alternative."
  - "aria-pressed is the only pressed-style hook. The cheat-bucket--selected className had no matching CSS rule and was removed; the test now guards against its return."
  - "The regression test reads stylesheet source directly with readFileSync because jsdom does not compute the cascade; a single @ts-expect-error covers the missing @types/node so no package is installed and package.json stays unchanged (T-3-SC)."
  - "Default (#ffffff on #1b5e20 = 7.87:1) and hover (#ffffff on #2e7d32 = 5.13:1) states were already compliant and were left untouched, as were border tokens, the focus ring and all copy."
requirements-completed: [STORE-02, DATA-02]
coverage:
  - id: D1
    description: "Both pressed button rules explicitly set #1b5e20 on #f1f8e9 (7.25:1), replacing white-on-light at 1.09:1"
    requirement: STORE-02
    verification:
      - kind: other
        ref: "anchored grep gate: grep -A3 \"aria-pressed='true'\" src/styles.css | grep -cE '^[[:space:]]+color: #1b5e20;' = 2"
        status: pass
      - kind: unit
        ref: "tests/contrast.test.ts#keeps .store-chooser__actions button[aria-pressed='true'] at or above WCAG AA 4.5:1; tests/contrast.test.ts#keeps .cheat-buckets button[aria-pressed='true'] at or above WCAG AA 4.5:1"
        status: pass
    human_judgment: false
  - id: D2
    description: "A computed-ratio regression guard fails below 4.5:1 and when either pressed selector block or its background/color declaration disappears"
    requirement: DATA-02
    verification:
      - kind: unit
        ref: "npm test -- tests/contrast.test.ts tests/storechooser.test.tsx tests/weekplan.test.tsx (3 files / 24 tests passed); grep -cF '4.5' tests/contrast.test.ts = 1"
        status: pass
    human_judgment: false
  - id: D3
    description: "Quick-log buckets have no dead cheat-bucket--selected class; aria-pressed alone drives the pressed style and all existing behavior and assertions stay intact"
    requirement: STORE-02
    verification:
      - kind: unit
        ref: "tests/weekplan.test.tsx#marks only the clicked cheat bucket selected and clears it for a custom value; grep -cF 'cheat-bucket--selected' src/components/WeekPlan.tsx = 0"
        status: pass
    human_judgment: false
  - id: D4
    description: "Phase 3 UI-SPEC records the locked #1b5e20 on #f1f8e9 pair and 7.25:1 ratio for both affordances with no token, copy or sign-off changes"
    verification:
      - kind: other
        ref: "grep -cF '7.25' .planning/phases/03-area-shop-list-store-chooser/03-UI-SPEC.md = 2; scoped diff touches only the new Accessibility Contract section"
        status: pass
    human_judgment: false
  - id: D5
    description: "No new color, :disabled rule or opacity dim; full suite and strict TypeScript/Vite build stay green"
    requirement: DATA-02
    verification:
      - kind: unit
        ref: "npm test (23 files / 204 tests passed); npm test -- tests/areapicker.test.tsx tests/plan.test.ts tests/display.test.ts (35 passed)"
        status: pass
      - kind: other
        ref: "npm run build (tsc -b + Vite PWA build, 40 modules) passed; package.json/package-lock.json diff = 0; added-line scan for :disabled/opacity = none"
        status: pass
    human_judgment: false
  - id: D6
    description: "Pressed labels on the bulk toggle and cheat buckets are legible to a sighted user in a real browser"
    verification: []
    human_judgment: true
    rationale: "WCAG math and source assertions prove the declared token pair, but rendered legibility, anti-aliasing and perceived contrast need a human browser check. Carried into UAT for G-03-12 and G-03-13."
duration: 4min
completed: 2026-11-30
status: complete
---

# Phase 03 Plan 16: Pressed-State WCAG Contrast Summary

**Both pressed button affordances now use #1b5e20 on #f1f8e9 (7.25:1) with a computed-ratio regression guard, one aria-pressed style hook and a recorded Phase 3 accessibility contract**

## Performance

- **Duration:** 4 min (265 s)
- **Started:** 2026-11-30T10:07:24Z
- **Completed:** 2026-11-30T10:11:49Z
- **Tasks:** 2/2
- **Files modified:** 5
- **Task commits:** 2

## Accomplishments

- Added the explicit `color: #1b5e20` foreground to both `#f1f8e9` pressed rules — the bulk toggle in `src/styles.css` and the cheat-bucket rule — turning 1.09:1 white-on-light into the documented 7.25:1 pair without a new palette value, `:disabled` rule, opacity dim or focus-ring change.
- Created `tests/contrast.test.ts`, which reads the stylesheet source, asserts exactly one block per selector and one `background`/`color` declaration each, and computes both WCAG 2.x ratios against a 4.5:1 floor; deleting either rule or changing either token fails the test.
- Removed the `cheat-bucket--selected` class from the quick-log bucket button (it had no matching CSS rule), leaving `aria-pressed` as the sole pressed-style hook, and replaced the three stale class assertions with one focused no-dead-class guard while keeping every `aria-pressed` and custom-value assertion intact.
- Added a Phase 3 UI-SPEC `## Accessibility Contract` section recording the locked pair and ratio for both affordances, the computed test and the single-hook rule, with no change to any color token, spacing rule, copy row or checker sign-off.
- Verified the anchored color gate prints 2, `cheat-bucket--selected` is gone from `WeekPlan.tsx`, the spec records 7.25:1 twice, and the full suite (23 files / 204 tests), neighbour suites (35 tests) and strict `tsc -b` + Vite PWA build all pass.

## Task Commits

Each task was committed atomically:

1. **Task 1: Add compliant foreground to both pressed rules and a computed contrast guard** - `060fef7` (fix)
2. **Task 2: Remove the dead pressed class and record the accessibility contract** - `b88c31b` (refactor)

**Plan metadata:** bundled in the final docs commit (SUMMARY + STATE + ROADMAP).

## Files Created/Modified

- `tests/contrast.test.ts` - Computed WCAG 2.x contrast guard for both pressed rules, reading stylesheet source
- `src/styles.css` - `color: #1b5e20` added inside both `[aria-pressed='true']` blocks
- `src/components/WeekPlan.tsx` - Dead `cheat-bucket--selected` className removed from the quick-log bucket
- `tests/weekplan.test.tsx` - Stale class assertions replaced by one focused no-dead-class guard; aria-pressed assertions unchanged
- `.planning/phases/03-area-shop-list-store-chooser/03-UI-SPEC.md` - New `## Accessibility Contract` section with the locked pair and ratio

## Decisions Made

- Chose the already-locked #1b5e20 accent over the alternative #436b47 because both pass and the accent token keeps the pressed state visually consistent with the selected-row border and count.
- Kept the pressed affordance tint-based (`#f1f8e9`) rather than redesigning it; only the inherited foreground was wrong.
- Read the stylesheet source in the test instead of relying on jsdom cascade computation, so a future background-only edit is caught deterministically.
- No packages added; `package.json` and `package-lock.json` are byte-for-byte unchanged (threat T-3-SC). Default and hover button states, storage shape, generated data and all copy stay unchanged.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Missing Node typings broke `tsc -b` on the planned `readFileSync` approach**
- **Found during:** Task 1 verification (first `npm run build`)
- **Issue:** `tests/contrast.test.ts` imported `node:fs`, but `@types/node` is not installed and `tsconfig.json` has no `node` entry, so `tsc -b` failed with TS2591.
- **Fix:** Kept the plan's `readFileSync` mechanism and added a single commented `// @ts-expect-error` on that import line. A Vite `?raw` import was tried first but Vitest stubs CSS imports to an empty string; installing `@types/node` was rejected because the plan's locked constraint and threat T-3-SC forbid new packages.
- **Files modified:** `tests/contrast.test.ts`
- **Verification:** `npm run build` passes; `npm test -- tests/contrast.test.ts ...` passes; `git diff` of package manifests is empty.
- **Committed in:** `060fef7`

**2. [Rule 3 - Blocking] Stale test baseline asserted the dead class the plan asked to remove**
- **Found during:** Task 2 implementation
- **Issue:** PLAN.md's interfaces claimed `tests/weekplan.test.tsx:78-89` asserted `aria-pressed` only, but the current tree also had three `toHaveClass`/`not.toHaveClass('cheat-bucket--selected')` assertions. Removing the class would have left those assertions vacuous and contradicted the plan's "one focused assertion" instruction.
- **Fix:** Replaced the three stale class assertions with one focused assertion on the pressed bucket's `class` attribute; left all `aria-pressed`, custom-value-unpresses and copy assertions untouched.
- **Files modified:** `tests/weekplan.test.tsx`
- **Verification:** `npm test -- tests/weekplan.test.tsx ...` 24/24 passed; `grep -cF 'cheat-bucket--selected' src/components/WeekPlan.tsx` = 0.
- **Committed in:** `b88c31b`

---

**Total deviations:** 2 auto-fixed (2 blocking environment/baseline mismatches). **Impact:** Both were necessary for a green build and a truthful test; no scope creep, no new dependency, no behavior change.

## Issues Encountered

- `gsd_run` is not installed in this environment, so STATE.md, ROADMAP.md and the final metadata commit were handled with direct file edits and native git commands, matching 03-15's approach. STORE-02 was already `Complete`; DATA-02 is shared with the still-unsummarized 03-17 plan and remains `Pending` under Phase 5, so no requirement checkbox was flipped.
- The pre-existing Vite >500 kB chunk advisory persists (bundled snapshot ~1.81 MB / 403 kB gzip); unchanged by this plan and already accepted under the enforced 2 MiB artifact gate.

## User Setup Required

None - no external service configuration, env vars or new dependencies.

## Next Phase Readiness

- Phase 3 now has only 03-17 outstanding; the full suite (204 tests) and strict build are green for it to build on.
- UAT for gaps G-03-12 (Test 9) and G-03-13 (Test 11) should confirm in a real browser that the "Clear all selection" toggle and the selected cheat bucket show dark-green text on the light tint, with no white-on-light label (coverage item D6).
- The locked pressed pair and 7.25:1 ratio are recorded in the Phase 3 UI-SPEC and in STATE.md decisions; future button-state color changes must keep the computed guard green.

---
*Phase: 03-area-shop-list-store-chooser*
*Completed: 2026-11-30*

## Self-Check: PASSED

- All five changed files exist on disk: `src/styles.css`, `tests/contrast.test.ts`, `src/components/WeekPlan.tsx`, `tests/weekplan.test.tsx`, `.planning/phases/03-area-shop-list-store-chooser/03-UI-SPEC.md`
- Both task commits (`060fef7`, `b88c31b`) are ancestors of HEAD; ledger base `987c1a0e` is their parent
- Anchored color gate = 2; `cheat-bucket--selected` in WeekPlan.tsx = 0; `7.25` in UI-SPEC = 2; `4.5` in contrast test = 1
- `npm test` 23 files / 204 tests passed; neighbour suites 35/35 passed; `npm run build` passed
- Stub scan over the realized diff found no TODO/FIXME/placeholder/empty-value flows; no new color, `:disabled` rule or opacity dim; package manifests unchanged
