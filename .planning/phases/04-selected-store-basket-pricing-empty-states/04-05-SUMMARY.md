---
phase: 04-selected-store-basket-pricing-empty-states
plan: 05
subsystem: ui
tags: [onboarding, area-gate, role-status, vitest, typescript, react, gap-closure]
requires:
  - phase: 02-area-search-picker-ui
    provides: "SelectedArea contract and the deterministic Johor|Batu Pahat district area"
  - phase: 03-area-shop-list-store-chooser
    provides: "Controlled selectedCodes / onSelectionChange pair and ephemeral shop selection"
  - phase: 04-selected-store-basket-pricing-empty-states
    provides: "Ordered ShoppingList empty states and the D5 coverage entry repaired here"
provides:
  - "Start my plan gated on an explicitly chosen area, with the deterministic default demoted to a BMI-preview-only fallback"
  - "role=status no-area prompt immediately after AreaPicker and a 'Choose your area' disabled-button label"
  - "Recorded AM-04-01 amendment, dated UAT disposition and a named end-to-end D5 App test"
affects: [04-selected-store-basket-pricing-empty-states, 04-UAT.md, STATE.md]
actuals:
  tokens: 5995
  tasks: 2
  commits: 1
tech-stack:
  added: []
  patterns:
    - "nullable SelectedArea draft; Profile assembled only after the area guard passes"
    - "existing submit button is the only gated CTA; its disabled label carries the next user action"
    - "end-to-end App test documents reachable empty states instead of forced ShoppingList props"
key-files:
  created:
    - .planning/phases/04-selected-store-basket-pricing-empty-states/04-05-SUMMARY.md
  modified:
    - src/components/Onboarding.tsx
    - tests/onboarding.test.tsx
    - tests/app.test.tsx
    - .planning/phases/04-selected-store-basket-pricing-empty-states/04-CONTEXT.md
    - .planning/phases/04-selected-store-basket-pricing-empty-states/04-01-SUMMARY.md
    - .planning/phases/04-selected-store-basket-pricing-empty-states/04-UAT.md
    - .planning/STATE.md
key-decisions:
  - "Recorded user ruling for G-04-6: amend-area-only (selected option id quoted verbatim) — supersede only the deterministic default-area assumption; leave shop selection pricing-only."
  - "DEFAULT_AREA remains the live BMI-preview fallback but never reaches a submitted Profile; area state starts null."
  - "The user's additional instruction changes copy on the existing submit button only: 'Choose your area' while disabled, 'Start my plan' when enabled — no new CTA."
  - "D5 is repaired with a named real-App integration test rather than a forced-props unit assertion; the fourth, no-shops-found, empty-plan and defensive error remain defensive-only in this branch."
patterns-established:
  - "Gate the existing CTA with a role=status prompt placed adjacent to the control it explains"
  - "Document reachability in App-level tests; reserve ShoppingList prop-driven tests for copy/branch contracts"
requirements-completed: [BASKET-02]
coverage:
  - id: D1
    description: "Start my plan is disabled until an area is explicitly chosen; DEFAULT_AREA is a preview-only fallback"
    requirement: BASKET-02
    verification:
      - kind: unit
        ref: "tests/onboarding.test.tsx#gates submit until an area is chosen; the default area is preview-only"
        status: pass
      - kind: e2e
        ref: "tests/app.test.tsx#gates Start my plan without an area and documents G-04-6 reachable empty states"
        status: pass
    human_judgment: false
  - id: D2
    description: "The disabled submit reads 'Choose your area' and the enabled submit keeps 'Start my plan'"
    requirement: BASKET-02
    verification:
      - kind: unit
        ref: 'tests/onboarding.test.tsx#labels the disabled submit "Choose your area" until an area is chosen, then "Start my plan"'
        status: pass
    human_judgment: false
  - id: D3
    description: "No-area role=status prompt with the approved heading and body appears immediately after AreaPicker"
    requirement: BASKET-02
    verification:
      - kind: unit
        ref: "tests/onboarding.test.tsx#gates submit until an area is chosen; the default area is preview-only"
        status: pass
    human_judgment: false
  - id: D4
    description: "AM-04-01 and the dated superseding decision are recorded without rewriting original locked lines"
    verification: []
    human_judgment: true
    rationale: "Documentation is verified by exact-text inspection of 04-CONTEXT.md and STATE.md, not by an automated test."
  - id: D5
    description: "D5 cites a named end-to-end App case documenting which empty states are reachable under amend-area-only"
    requirement: BASKET-02
    verification:
      - kind: integration
        ref: "tests/app.test.tsx#gates Start my plan without an area and documents G-04-6 reachable empty states"
        status: pass
    human_judgment: false
duration: 5min
completed: 2026-12-03
status: complete
plan_head_before: c78c897c784e295e074c4e6a1fef97877d5ae201
plan_head_after: 6fd7921ee4c9c4a84be1fe7d3f3a53d56592b5fd
---

# Phase 04 Plan 05: G-04-6 Gap Closure Summary

**Start my plan is gated on an explicitly chosen area with a role=status prompt and a "Choose your area" disabled label, under the recorded amend-area-only ruling**

## Performance

- **Duration:** 5 min
- **Started:** 2026-12-03T01:26:00Z
- **Completed:** 2026-12-03T01:30:44Z
- **Tasks:** 2 of 2 (Task 1 decision resolved by the user before this continuation; Task 2 implemented here)
- **Files modified:** 7 production/test files plus this summary (8 total)

## Accomplishments

- Closed the blocking Task 1 decision with the user's recorded selection: **amend-area-only** — supersede only the deterministic default-area assumption, never the pricing-only shop rule.
- Changed the Onboarding area draft to a nullable `SelectedArea` starting at `null`; `DEFAULT_AREA` is now used only to compute the BMI preview and is never submitted.
- Moved `Profile` construction into `submit` behind an explicit area guard; body-stat validation stays in `role="alert"`, and the no-area guidance is a `role="status"` prompt directly after `AreaPicker`.
- Set the existing submit button's `disabled` attribute to the area-only gate and, per the user's additional instruction, changed its visible label to "Choose your area" while disabled while keeping "Start my plan" when enabled — no new CTA was added.
- Kept `selectArea` clearing the ticked shop set on area change; zero shops still never blocks plan generation.
- Appended the exact AM-04-01 amendment to `04-CONTEXT.md` (authored date 2026-12-02 preserved verbatim) and recorded the actual 2026-12-03 ruling in `04-UAT.md` and `STATE.md` without rewriting historical locked lines.
- Repaired `04-01-SUMMARY.md` D5 with a named real-App integration test (`tests/app.test.tsx#gates Start my plan without an area and documents G-04-6 reachable empty states`) that documents which empty states are reachable in this branch.

## Task Commits

Each task was committed atomically:

1. **Task 1 (checkpoint:decision): rule on the locked-decision conflict behind G-04-6** — resolved by the user before this continuation (no commit; no file was modified while the checkpoint was open).
2. **Task 2: Implement the recorded G-04-6 ruling and repair D5 coverage** — `6fd7921` (feat)

**Plan metadata:** committed separately after this summary.

## Files Created/Modified

- `src/components/Onboarding.tsx` — nullable area draft, display-only default, guarded submit, role=status no-area prompt, area-only disabled button with dual label.
- `tests/onboarding.test.tsx` — gated-submit test, both-button-label test, and updated field/validation tests that now choose an area explicitly.
- `tests/app.test.tsx` — gated-submit + reachable-empty-states end-to-end test; all Start-my-plan flows now choose an area through the real picker.
- `.planning/phases/04-selected-store-basket-pricing-empty-states/04-CONTEXT.md` — appended `## Amendments (post-UAT)` with the exact AM-04-01 text.
- `.planning/phases/04-selected-store-basket-pricing-empty-states/04-01-SUMMARY.md` — D5 verification replaced with a real App-flow integration reference.
- `.planning/phases/04-selected-store-basket-pricing-empty-states/04-UAT.md` — dated `## Gap Closure Dispositions` entry naming G-04-6 and the selected option id.
- `.planning/STATE.md` — dated superseding decision under Accumulated Context/Decisions.
- `tests/shoppinglist.test.tsx` — intentionally untouched; the four ordered empty states and their exact copy remain green.

## Decisions Made

- **amend-area-only** (selected option id quoted verbatim): the only locked decision superseded is the deterministic default-area assumption. Shop selection remains pricing-only; "No shops selected" is the only empty state reachable end-to-end in this branch.
- The user's extra copy instruction ("Choose your area") changes the existing button's disabled label only — it is not a new CTA, so 04-UI-SPEC.md:88 needed no amendment.
- The authored AM-04-01 text keeps its 2026-12-02 date verbatim to satisfy the plan's exact-text criterion; the actual ruling date 2026-12-03 is recorded separately in the UAT disposition and STATE.md.
- The `persists the deterministic default area on a fresh Start my plan` test name was retained per the plan's `contains` requirement, but its body now selects the deterministic area through the picker before submitting — the ungated fresh submit no longer exists.

## Deviations from Plan

### User-directed copy addition (Task 2)

- **Found during:** Task 2 (resume instruction)
- **Issue:** The user asked that the disabled submit button read "Choose your area" — copy not specified in the original plan branch.
- **Fix:** Rendered the exact string as the button's label only while `area === null`; the enabled button keeps "Start my plan". Added a named onboarding test asserting both label states. No new CTA was introduced.
- **Files modified:** `src/components/Onboarding.tsx`, `tests/onboarding.test.tsx`
- **Verification:** `npm test -- tests/onboarding.test.tsx tests/app.test.tsx tests/shoppinglist.test.tsx` → 3 files / 45 tests passed; strict build passed.
- **Commit:** `6fd7921`

### D5 integration ref accuracy

- **Found during:** Task 2 (D5 repair)
- **Issue:** A purely unit-level reference would not prove real-App reachability under the selected branch.
- **Fix:** Added a named real-App test that drives onboarding → area selection → submit → shopping list and documents that only "No shops selected" is reachable; D5 now points to it with `kind: integration`.
- **Files modified:** `tests/app.test.tsx`, `04-01-SUMMARY.md`
- **Verification:** D5 gate printed `D5 end-to-end gate OK` (count ≥ 1).
- **Commit:** `6fd7921`

---

**Total deviations:** 2 documented (1 user-directed copy addition, 1 coverage-reference strengthening). **Impact:** Both are within the declared file list; no schema, STATE_VERSION, ephemeral-selection or ShoppingList copy change.

## Issues Encountered

- The combined verification emitted Vite's pre-existing chunk-size warning for the bundled price snapshot. It is unrelated to this plan and logged already in `deferred-items.md`; no action taken.
- Existing tests that clicked Start my plan without an area had to be updated to select the deterministic district through the real picker. They now exercise the gated flow explicitly rather than relying on the removed implicit default.

## Threat Flags

None. No new network endpoint, auth path, file access pattern or schema change was introduced; the submit gate derives `Profile.area` from a guarded non-null draft and keeps `selectedCodes` ephemeral (T-04-19 mitigated).

## Known Stubs

None.

## Next Phase Readiness

- G-04-6 is closed under the recorded amend-area-only ruling; D5 now cites real end-to-end evidence.
- STATE_VERSION stays 2, `selectedCodes` remains React state only, and all four ordered ShoppingList empty states plus the defensive error keep their approved copy, roles and no-total guarantee.
- The 04-UAT.md deferred test-10 idea remains untouched and out of scope; remaining gaps G-04-7 and G-04-8 stay for their own plans.

## Self-Check: PASSED

- `src/components/Onboarding.tsx`, `tests/onboarding.test.tsx`, `tests/app.test.tsx` and all four modified planning artifacts exist on disk with the expected content.
- Task 2 commit `6fd7921` is an ancestor of HEAD.
- Combined plan verification passed: 3 files / 45 tests, strict `npm run build`, and `D5 end-to-end gate OK`.
- Full suite: 25 files / 245 tests passed.
- No `.planning/debug/` or `.planning/ui-reviews/` file was staged or modified.

---
*Phase: 04-selected-store-basket-pricing-empty-states*
*Completed: 2026-12-03*
