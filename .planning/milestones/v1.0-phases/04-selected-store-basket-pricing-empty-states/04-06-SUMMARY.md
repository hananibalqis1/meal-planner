---
phase: 04-selected-store-basket-pricing-empty-states
plan: 06
subsystem: ui
tags: [basket, clipboard, summary, conditional-display, vitest, typescript, react, gap-closure]
requires:
  - phase: 04-selected-store-basket-pricing-empty-states
    provides: "Approved UI-SPEC summary/clipboard rows and D-04/D-06 locked transparency that this recorded amendment supersedes"
provides:
  - "Summary Estimated figure and its note rendered only when estimatedTotal > 0, on screen and in clipboard text"
  - "Screen/clipboard parity preserved for zero and non-zero baskets while Confirmed and Grand total stay unconditional"
  - "Recorded amend-hide-zero-estimate ruling with the exact AM-04-03 amendment appended to UI-SPEC and CONTEXT"
affects: [04-selected-store-basket-pricing-empty-states, 04-UAT.md, STATE.md, ROADMAP.md]
actuals:
  tokens: 4500
  tasks: 2
  commits: 1
tech-stack:
  added: []
  patterns:
    - "one estimated total derived from basket.estimatedTotal with the existing sumLines fallback gates only the summary figure/note in both JSX and asText"
    - "append-only dated amendment preserves historically approved D-04/D-06 lines and UI-SPEC rows verbatim"
key-files:
  created:
    - .planning/phases/04-selected-store-basket-pricing-empty-states/04-06-SUMMARY.md
  modified:
    - src/components/ShoppingList.tsx
    - tests/shoppinglist.test.tsx
    - .planning/phases/04-selected-store-basket-pricing-empty-states/04-UI-SPEC.md
    - .planning/phases/04-selected-store-basket-pricing-empty-states/04-CONTEXT.md
    - .planning/phases/04-selected-store-basket-pricing-empty-states/04-UAT.md
    - .planning/STATE.md
key-decisions:
  - "Recorded user ruling for G-04-7: amend-hide-zero-estimate (user said 'Hide it') — hide only the zero-value summary estimate figure and note, never per-line estimate information."
  - "AM-04-03 appended verbatim to 04-UI-SPEC.md and 04-CONTEXT.md; original D-04/D-06 lines and approved rows were not rewritten in place."
  - "The authored 2026-12-02 date is preserved in the exact amendment text; the actual ruling date 2026-12-03 is recorded in the 04-UAT.md disposition and the STATE.md decision note."
  - "Confirmed, Grand total, per-line estimate labels, the .estimated row tint and per-store notes remain unconditional; totals arithmetic, STATE_VERSION and the deferred test-10 idea are untouched."
patterns-established:
  - "Derive a single component-level estimated value with ?? and the existing sumLines fallback, then gate the summary figure and its note in both DOM and clipboard with one estimated > 0 check each"
  - "Record a locked-decision supersession as an append-only dated amendment plus a separate dated UAT disposition rather than rewriting approved copy"
requirements-completed: [BASKET-01]
coverage:
  - id: D1
    description: "A basket with no estimated lines shows no summary Estimated figure or explanatory note in either the DOM or clipboard text"
    requirement: BASKET-01
    verification:
      - kind: unit
        ref: "tests/shoppinglist.test.tsx#copies the whole list and offers a print action"
        status: pass
      - kind: unit
        ref: "tests/shoppinglist.test.tsx#summary: one section per ticked store with the summary after all stores"
        status: pass
    human_judgment: false
  - id: D2
    description: "A non-zero estimate keeps its summary figure, note, per-line text-first label, row tint, per-store note and clipboard parity"
    requirement: BASKET-01
    verification:
      - kind: unit
        ref: "tests/shoppinglist.test.tsx#summary: a non-zero estimate keeps its figure, note and clipboard parity"
        status: pass
      - kind: unit
        ref: "tests/shoppinglist.test.tsx#estimated: labels the row, tints it, notes it per store and copies the label"
        status: pass
    human_judgment: false
  - id: D3
    description: "Conditional summary gate count and strict build pass with unchanged verification command"
    requirement: BASKET-01
    verification:
      - kind: other
        ref: "grep -cF 'estimated > 0' src/components/ShoppingList.tsx >= 2; npm test -- tests/shoppinglist.test.tsx; npm run build"
        status: pass
    human_judgment: false
  - id: D4
    description: "AM-04-03 exact amendment text appended to both UI-SPEC and CONTEXT with D-04/D-06 originals intact"
    verification: []
    human_judgment: true
    rationale: "Documentation exact-text and append-only criteria are verified by file inspection, not by an automated test."
duration: 3min
completed: 2026-12-03
status: complete
plan_head_before: f3874b064f8b8ac05213804fd895fb9c1a883670
plan_head_after: cfee5e46f58a1d4ba57a9b2606da2d80770063d0
---

# Phase 04 Plan 06: G-04-7 Gap Closure Summary

**The summary "Estimated: RM 0.00" figure and its note are now hidden on screen and in clipboard text when the basket has no estimated lines, under the recorded amend-hide-zero-estimate ruling**

## Performance

- **Duration:** 3 min
- **Started:** 2026-12-03T01:37:12Z
- **Completed:** 2026-12-03T01:39:51Z
- **Tasks:** 2 of 2 (Task 1 decision resolved by the user before this continuation; Task 2 implemented here)
- **Files modified:** 6 production/planning files plus this summary (7 total)

## Recorded Ruling and Exact Amendment

Selected option id, quoted verbatim: **amend-hide-zero-estimate** (the user answered "Hide it" to the question "Should the basket hide the 'Estimated: RM 0.00' summary line when there are no estimated prices?").

Exact amendment applied, appended verbatim to both `04-UI-SPEC.md` (under `## Amendments (post-UAT)` after the Checker Sign-Off block) and `04-CONTEXT.md` (under its existing `## Amendments (post-UAT)` heading, after AM-04-01):

> AM-04-03 (supersedes UI-SPEC rows 92/140/144/156 and narrows 04-CONTEXT.md D-04/D-06): the summary estimate figure and its explanatory note, and the matching clipboard rows, are shown only when estimatedTotal > 0. Rationale: UAT G-04-7, explicit user ruling recorded 2026-12-02. Per-line estimate labels, row tint, per-store notes and the text-first WCAG 1.4.1 rule at rows 76/153 are unchanged.

The authored 2026-12-02 date is kept verbatim to satisfy the plan's exact-text criterion; the actual ruling date 2026-12-03 is recorded separately in the `04-UAT.md` disposition and the `STATE.md` decision note.

## Accomplishments

- Closed the blocking Task 1 decision with the user's recorded selection: **amend-hide-zero-estimate** — hide only the zero-value summary estimate, not per-line estimate information.
- Replaced `04-UI-SPEC.md:92` with the exact conditional row text, appended the clipboard-rule sentence to `:144`, replaced the `:156` accessibility cell with the exact text from the plan, and appended AM-04-03 after the Checker Sign-Off block.
- Appended the same exact AM-04-03 entry to `04-CONTEXT.md` without altering the original D-04 or D-06 lines.
- Computed one estimated total inside `asText()` from `basket.estimatedTotal` with the existing `sumLines` fallback; the `Estimated:` row and its note are pushed only when `estimated > 0`, while Confirmed and Grand total rows, per-line labels and per-store notes stay unchanged.
- Wrapped only the JSX `Estimated:` label/value paragraph and the following `.estimate-note` paragraph in an `estimated > 0` conditional; Confirmed, Grand total, the `.as-of` line and every store card are unchanged. No CSS `:empty` rule or new palette value was added.
- Rewrote the two pinned zero-estimate assertions in `tests/shoppinglist.test.tsx` (clipboard at :189-190, DOM at :336-342) to require absence of the figure and note, and added the named non-zero regression test `summary: a non-zero estimate keeps its figure, note and clipboard parity`.
- Appended a dated `## Gap Closure Dispositions` entry to `04-UAT.md` naming G-04-7, the selected option id and a one-sentence rationale; recorded the ruling in `STATE.md`.

## Task Commits

Each task was committed atomically:

1. **Task 1 (checkpoint:decision): rule on the locked unconditional-summary decision behind G-04-7** — resolved by the user before this continuation (no commit; no file was modified while the checkpoint was open).
2. **Task 2: Apply the recorded G-04-7 ruling to the summary and clipboard** — `cfee5e4` (feat)

**Plan metadata:** committed separately after this summary.

## Files Created/Modified

- `src/components/ShoppingList.tsx` — `asText()` and JSX summary both gate only the estimated figure/note on `estimated > 0`; all other summary rows and per-line/per-store estimate text untouched.
- `tests/shoppinglist.test.tsx` — two rewritten zero-estimate assertions plus one named non-zero DOM/clipboard parity regression test.
- `.planning/phases/04-selected-store-basket-pricing-empty-states/04-UI-SPEC.md` — exact rows 92/144/156 replacement and appended AM-04-03 amendment section.
- `.planning/phases/04-selected-store-basket-pricing-empty-states/04-CONTEXT.md` — appended AM-04-03 entry; original D-04/D-06 lines intact.
- `.planning/phases/04-selected-store-basket-pricing-empty-states/04-UAT.md` — dated G-04-7 `amend-hide-zero-estimate` disposition; deferred test-10 idea untouched.
- `.planning/STATE.md` — dated G-04-7 superseding-decision note.
- `.planning/phases/04-selected-store-basket-pricing-empty-states/04-06-SUMMARY.md` — this summary.

## Decisions Made

- **amend-hide-zero-estimate** (selected option id quoted verbatim): only the summary estimate figure and its note are gated; Confirmed and Grand total remain unconditional and every per-line estimate label, row tint and per-store note stays text-first and visible.
- The exact authored AM-04-03 text (including "ruling recorded 2026-12-02") is appended rather than rewritten in place, so previously approved copy remains auditable.
- The count gate proves the conditional exists (`estimated > 0` appears twice in `ShoppingList.tsx`, up from 0 at HEAD); the plan's verification command, `<fails_when>` and `[VALIDATED: bash -n exit 0]` record were not changed.
- Clipboard parity is kept for both zero and non-zero baskets: the same conditional controls the screen paragraph pair and the clipboard row pair, with no change to totals arithmetic or `STATE_VERSION`.

## Deviations from Plan

None - the plan executed exactly as written under the recorded amend-hide-zero-estimate branch.

## Issues Encountered

- The combined verification emitted Vite's pre-existing chunk-size warning for the bundled price snapshot. It is unrelated to this plan and already logged in `deferred-items.md`; no action taken.
- The `:156` accessibility row in the real file wrapped `<p>` in backticks; the plan's exact replacement text does not, so the dictated text was applied verbatim. No behavior or meaning was lost.

## User Setup Required

None - no external service configuration required.

## Threat Flags

None. No new network endpoint, auth path, file access pattern or schema change was introduced. The `estimatedTotal → summary DOM/clipboard` boundary (T-04-20) is mitigated by the blocking-human ruling, the two `estimated > 0` gates that touch only the summary figure/note, untouched totals arithmetic, and named zero/non-zero clipboard and DOM tests.

## Known Stubs

None.

## Next Phase Readiness

- G-04-7 is closed under the recorded amend-hide-zero-estimate ruling; the zero-value summary reading load is removed without weakening the text-first WCAG 1.4.1 per-line contract.
- `basket.ts`, its arithmetic, all other test files, `STATE_VERSION` and the deferred test-10 idea in `04-UAT.md` are unchanged. G-04-8 remains for its own plan; Phase 4 is at 6/7 plans with 04-07 outstanding.

## Self-Check: PASSED

- All six modified production/planning files and this summary exist on disk with the expected content.
- Task 2 commit `cfee5e4` is HEAD and an ancestor of HEAD.
- Combined plan verification passed unchanged: `conditional summary gate OK` (count 2 ≥ 2), 19/19 shoppinglist tests, strict `npm run build`.
- Full suite: 25 files / 246 tests passed.
- No `.planning/debug/` or `.planning/ui-reviews/` file was staged or modified; the pre-existing `.planning/state.json` change was left untouched.

---
*Phase: 04-selected-store-basket-pricing-empty-states*
*Completed: 2026-12-03*
