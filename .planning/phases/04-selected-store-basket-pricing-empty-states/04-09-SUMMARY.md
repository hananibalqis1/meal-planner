---
phase: 04-selected-store-basket-pricing-empty-states
plan: 09
subsystem: ui
tags: [basket, estimate-label, clipboard, ui-spec, context, uat, gap-closure, vitest, typescript, react]
requires:
  - phase: 04-selected-store-basket-pricing-empty-states
    provides: "04-08 narrow wrapped pinned Item rowheader, #f1f8e9 estimated tint, WCAG 1.4.1 text-first guarantee and screen/clipboard parity carried forward unchanged"
provides:
  - "One short text-first 'estimated' label returned by estimateLabel() and used by both the DOM span and clipboard asText()"
  - "Exact AM-04-05 amendment in 04-UI-SPEC.md and 04-CONTEXT.md superseding rows 76/94/95 and narrowing D-02/D-03 to label copy only"
  - "Dated 2026-12-03 G-04-10 disposition naming the recorded amend-short-estimated-label ruling and the matching STATE.md decision note"
affects: [04-selected-store-basket-pricing-empty-states, STATE.md, ROADMAP.md]
actuals:
  tokens: 1489
  tasks: 2
  commits: 1
tech-stack:
  added: []
  patterns:
    - "A single estimateLabel() helper is the source for both screen and clipboard copy, so a copy-length amendment changes both surfaces atomically"
    - "A locked-copy change closes only with a recorded blocking-human option id plus exact dated amendment and disposition text in the owning documents"
key-files:
  created:
    - .planning/phases/04-selected-store-basket-pricing-empty-states/04-09-SUMMARY.md
  modified:
    - src/components/ShoppingList.tsx
    - tests/shoppinglist.test.tsx
    - tests/phase04-presentation.test.tsx
    - .planning/phases/04-selected-store-basket-pricing-empty-states/04-UI-SPEC.md
    - .planning/phases/04-selected-store-basket-pricing-empty-states/04-CONTEXT.md
    - .planning/phases/04-selected-store-basket-pricing-empty-states/04-UAT.md
    - .planning/STATE.md
key-decisions:
  - "Recorded blocking-human ruling: option id `amend-short-estimated-label` (user said 'Shorten it' / 'Show estimated text only'), ruled 2026-12-03. The authored amendment and disposition keep that exact date."
  - "estimateLabel(_source: EstimateSource | null | undefined) now returns the single short text-first word 'estimated'; the JSDoc and the EstimateSource type annotation are kept, and asText() plus the .estimate-label span both call it, so screen and clipboard stay in parity."
  - "Exact AM-04-05 text appended to the existing post-UAT Amendments sections of both 04-UI-SPEC.md and 04-CONTEXT.md; rows 76/94/95 carry the plan's exact short-label replacement copy."
  - "The #f1f8e9 tint, WCAG 1.4.1 text-first guarantee, 04-08 narrow wrapped rowheader, all totals arithmetic, price data, STATE_VERSION, AM-04-01/03/04, G-04-6/7/8 dispositions and the promoted deferred test-10 note are untouched."
  - "No dependency or palette value added; package.json, package-lock.json and src/styles.css remain byte-for-byte unchanged."
requirements-completed: [BASKET-01]
coverage:
  - id: D1
    description: "Every estimated line and its copied clipboard row show only the short text-first label 'estimated' from one estimateLabel() helper"
    requirement: BASKET-01
    verification:
      - kind: unit
        ref: "tests/shoppinglist.test.tsx#estimated: labels the row, tints it, notes it per store and copies the label"
        status: pass
      - kind: unit
        ref: "tests/shoppinglist.test.tsx#estimated: an unknown source uses the neutral label and clipboard matches every rendered label"
        status: pass
      - kind: unit
        ref: "tests/phase04-presentation.test.tsx#renders provenance, a text-first estimate label and a summary after the stores"
        status: pass
    human_judgment: false
  - id: D2
    description: "Selected and area estimate sources share one short text-first label with no provenance suffix on either surface"
    requirement: BASKET-01
    verification:
      - kind: unit
        ref: "tests/shoppinglist.test.tsx#estimated: selected and area sources share one short text-first label"
        status: pass
      - kind: other
        ref: "amend-branch count gates: short return 1, long provenance 0, neutral 0 in ShoppingList.tsx; long provenance 0/0 in the two pinned test files"
        status: pass
    human_judgment: false
  - id: D3
    description: "Exact dated AM-04-05 amendment mirrored in UI-SPEC and CONTEXT, dated G-04-10 disposition in 04-UAT.md and recorded ruling note in STATE.md"
    requirement: BASKET-01
    verification:
      - kind: other
        ref: "branch-aware <automated> command, unchanged: amend-branch gates OK (AM-04-05, 2026-12-03, disposition and decision note each present)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Named tests and strict build pass with no 0-passed summary; full suite stays green and the 04-08 CSS mechanism is untouched"
    requirement: BASKET-01
    verification:
      - kind: other
        ref: "npm test -- tests/shoppinglist.test.tsx tests/phase04-presentation.test.tsx (26/26); npm run build; npm test (25 files / 250 tests)"
        status: pass
    human_judgment: false
plan_head_before: 54cdf7ee69cc0040dc8af0b81f420515b52e2cde
plan_head_after: ad67ebac293bb19eb319173528c52646602394f0
duration: 2min
completed: 2026-12-03
status: complete
---

# Phase 04 Plan 09: G-04-10 Gap Closure Summary

**The recorded `amend-short-estimated-label` ruling replaced the three long provenance strings with one short text-first "estimated" label on both screen and clipboard, with exact dated AM-04-05 amendments in UI-SPEC and CONTEXT**

## Performance

- **Duration:** 2 min
- **Started:** 2026-12-03T04:00:21Z
- **Completed:** 2026-12-03T04:02:54Z
- **Tasks:** 2 of 2 (Task 1 blocking decision ruled by the user before this continuation; Task 2 applied only that branch)
- **Files modified:** 7 production/test/planning files plus this summary

## Accomplishments

- Recorded the user's blocking-human ruling — option id **`amend-short-estimated-label`** (user said "Shorten it"; the UAT request is "Show estimated text only") — dated 2026-12-03, and applied only that branch; the `keep-long-provenance-label` branch was not used.
- Collapsed `estimateLabel()` in `src/components/ShoppingList.tsx` to the single `return 'estimated';` line with parameter renamed to `_source`, keeping the `EstimateSource` type annotation and the JSDoc. `asText()` and the `.estimate-label` span both call this one function, so screen and clipboard stay in parity.
- Updated all pinned label assertions in both Phase 4 test files to the short copy, including the rewritten selected/area sharing test and the `/^estimated$/` clipboard parity loop, while leaving the 04-08 narrow-rowheader tests structurally untouched.
- Replaced UI-SPEC rows 76/94/95 with the plan's exact short-label copy and appended the exact AM-04-05 entry dated 2026-12-03 to the existing post-UAT Amendments sections of both UI-SPEC and CONTEXT, narrowing only the label-copy aspect of D-02/D-03.
- Appended the exact dated G-04-10 disposition to 04-UAT.md and the exact decision note to STATE.md; no previously closed disposition, promoted deferred idea, price data, arithmetic, palette value or dependency changed.

## Task Commits

1. **Task 1: Rule on the locked estimate-label copy behind G-04-10** — resolved by the user's recorded blocking-human ruling before this continuation; no file edited and no commit made while the checkpoint was open.
2. **Task 2: Apply the recorded G-04-10 ruling** — `ad67eba` (feat)

**Plan metadata:** committed separately after this summary.

## Files Created/Modified

- `src/components/ShoppingList.tsx` — `estimateLabel(_source)` now returns the single short label used by DOM and clipboard.
- `tests/shoppinglist.test.tsx` — eight pinned label occurrences updated to the short copy, including the rewritten selected/area test and parity regex.
- `tests/phase04-presentation.test.tsx` — the selected-source label assertion now expects `estimated`.
- `.planning/phases/04-selected-store-basket-pricing-empty-states/04-UI-SPEC.md` — rows 76/94/95 replaced; exact AM-04-05 appended.
- `.planning/phases/04-selected-store-basket-pricing-empty-states/04-CONTEXT.md` — exact AM-04-05 mirrored in the existing Amendments (post-UAT) section.
- `.planning/phases/04-selected-store-basket-pricing-empty-states/04-UAT.md` — dated G-04-10 closure disposition appended.
- `.planning/STATE.md` — dated G-04-10 decision note appended under Decisions.
- `.planning/phases/04-selected-store-basket-pricing-empty-states/04-09-SUMMARY.md` — this summary.

## Decisions Made

The selected option id, recorded verbatim in the summary, 04-UAT.md and STATE.md, is **`amend-short-estimated-label`**, ruled **2026-12-03**. The exact amendment applied to both 04-UI-SPEC.md and 04-CONTEXT.md is:

```text
AM-04-05 (supersedes UI-SPEC rows 76/94/95 and narrows 04-CONTEXT.md D-02/D-03): every estimated line and its matching clipboard row show only the short text-first label "estimated"; the provenance suffix is removed. Rationale: UAT G-04-10, explicit user ruling recorded 2026-12-03. The `#f1f8e9` estimated-row tint, the text-first WCAG 1.4.1 guarantee, the narrow wrapped rowheader from AM-04-04 and clipboard/screen parity are unchanged; price data, basket arithmetic, totals, STATE_VERSION and every other UI-SPEC row are untouched.
```

The exact dated disposition appended to 04-UAT.md is:

```text
2026-12-03 — G-04-10 closed with **amend-short-estimated-label** (the user's recorded ruling, "Show estimated text only"): every estimated line and its clipboard row show only the short text-first label "estimated"; UI-SPEC rows 76/94/95 and D-02/D-03 are superseded by AM-04-05 dated 2026-12-03. The `#f1f8e9` tint, WCAG 1.4.1 text-first guarantee, clipboard/screen parity, price data and totals are unchanged; the previously closed G-04-6/7/8 dispositions and the promoted deferred test-10 entry stay untouched.
```

The exact STATE.md decision note starts `[Phase 04 / G-04-10, ruled 2026-12-03]:` and names `amend-short-estimated-label` with the same 2026-12-03 ruling date.

## Deviations from Plan

None - plan executed exactly as written. Task 1's blocking-human checkpoint was resolved by the user's recorded selection before this continuation, and only the `amend-short-estimated-label` branch was applied with the plan's exact replacement strings. No deviation-rule fix, architectural change or authentication gate was needed.

## Issues Encountered

- The strict build emits Vite's pre-existing chunk-size warning for the bundled price snapshot. It is unrelated to this plan and already logged in `deferred-items.md`; no action taken.
- The pre-existing uncommitted `.planning/state.json` change and the untracked `.planning/debug/*.md` and `.planning/ui-reviews/` files are user work and were neither staged nor modified.

## User Setup Required

None - no external service configuration required.

## Threat Flags

None. No new network endpoint, auth path, file access pattern or schema change was introduced. Threat T-04-23 is mitigated by the recorded blocking-human ruling, the exact dated AM-04-05 text in both documents, the single `estimateLabel()` return that keeps DOM and clipboard in parity, and the named tests that assert the short copy and absence of the provenance suffix; T-04-SC is satisfied because no dependency, palette value, price data or arithmetic changed.

## Known Stubs

None.

## Next Phase Readiness

- G-04-10 is closed; Phase 4 is at 9/9 executed plans and ready for phase verification (`/gsd-verify-work 04`).
- The unchanged branch-aware gate printed `amend-branch gates OK`; 26/26 named tests, the strict build and the full suite (25 files / 250 tests) pass with no "0 passed" summary.
- The 375px visual outcome remains the end-of-phase human backstop carried from 04-08; this plan introduced no new human-verify item.
- All other amendments, dispositions, the 04-08 CSS/test work, price data, `STATE_VERSION` and every other test file remain intact.

## Self-Check: PASSED

- The Task 2 commit `ad67eba` exists and is HEAD; the ledger base is `54cdf7ee69cc0040dc8af0b81f420515b52e2cde` with exactly 1 measured commit at summary write time.
- All seven modified files exist on disk with the expected content; the unchanged `<automated>` command passed with `amend-branch gates OK`, 26/26 named tests and a successful strict build; the full suite passed 250/250.
- Acceptance criteria re-run: exactly one option id in the dated disposition (amend 1, keep 0); short return 1 with long/neutral strings 0 in source; long string 0/0 in the pinned test files; AM-04-05, 2026-12-03, the disposition and the decision note each present exactly once; rows 76/94/95 exact; no deletion in the task commit; `src/styles.css` unchanged.
- No untracked `.planning/debug/` or `.planning/ui-reviews/` file was staged, and the pre-existing `.planning/state.json` modification was left untouched.

---
*Phase: 04-selected-store-basket-pricing-empty-states*
*Completed: 2026-12-03*
