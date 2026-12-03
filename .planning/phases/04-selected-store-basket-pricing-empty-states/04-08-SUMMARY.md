---
phase: 04-selected-store-basket-pricing-empty-states
plan: 08
subsystem: ui
tags: [basket, sticky-column, rowheader, nowrap, overflow-wrap, css, vitest, typescript, react, gap-closure]
requires:
  - phase: 04-selected-store-basket-pricing-empty-states
    provides: "04-07 sticky first-column mechanics (scroll wrapper, sticky thead cell z-index 2, sticky rowheader z-index 1, 44rem min-width, scoped #f1f8e9 estimated tint) carried forward unchanged"
  - phase: 03-area-shop-list-store-chooser
    provides: "Week-table source pattern where nowrap is scoped to thead th only so sticky Day rowheaders wrap"
provides:
  - "Basket rowheaders now wrap inside a deliberate 10rem pinned Item column; the shared nowrap declaration reaches only thead cells"
  - "A source-level regression test plus a DOM guard that fail if nowrap returns to rowheaders or the narrow-width/wrapping/tint/min-width mechanisms disappear"
  - "G-04-9 gap closure with no planning document, price data, arithmetic, palette, dependency or estimate-label copy change"
affects: [04-selected-store-basket-pricing-empty-states, STATE.md, ROADMAP.md]
actuals:
  tokens: 446
  tasks: 2
  commits: 2
tech-stack:
  added: []
  patterns:
    - "Align the basket shared header rule with the week-table source pattern: scope nowrap to thead th only"
    - "Give a sticky rowheader an explicit narrow width plus overflow-wrap:anywhere so long text wraps inside the pinned cell"
    - "Fail-detect a CSS-mechanism regression from stylesheet source in the same test file that guards the DOM structure"
key-files:
  created:
    - .planning/phases/04-selected-store-basket-pricing-empty-states/04-08-SUMMARY.md
  modified:
    - src/styles.css
    - tests/phase04-presentation.test.tsx
    - tests/shoppinglist.test.tsx
key-decisions:
  - "Chosen pinned Item column width is **10rem** — a deliberate column width that makes price columns reachable with a short sideways scroll at 375px; it is not a spacing token, and the spacing scale is unchanged."
  - "The exact three CSS replacements were applied literally: (1) `.basket-table th,` → `.basket-table thead th,` at the head of the shared background/nowrap rule (body byte-identical); (2) `width: 10rem;` inserted before the background line in `.basket-table thead th[scope='col']:first-child`; (3) `width: 10rem;` and `overflow-wrap: anywhere;` inserted before the background line in `.basket-table th[scope='row']`."
  - "Autonomous mechanism-level closure needs no amendment: UI-SPEC rows 129/130 (already amended by AM-04-04) already require a pinned, wrapping, readable Item column and a 44rem minimum, so no UI-SPEC row, CONTEXT decision, AM-04-04 text, 04-UAT.md entry or other planning document was rewritten."
  - "Two named regression tests added: source-level `scopes nowrap to thead headers so the pinned Item rowheader wraps` and DOM-level `keeps wrap-first content in the pinned Item rowheader`; the DOM test asserts only structure and absence of inline nowrap and quotes no estimate-label copy."
  - "The 375px visual outcome is an explicit end-of-phase human backstop because jsdom cannot measure column width or sticky layout."
  - "No palette value, dependency, price data, basket arithmetic, estimate label string, component source, other test file or planning document changed; the 04-05/04-06/04-07 amendments remain intact."
patterns-established:
  - "Keep a shared header/rowheader background rule authoritative at thead th only; rowheaders inherit cell borders and padding from the all-th/all-td rule, never nowrap"
  - "Pin a first column by combining position:sticky; left:0 with an explicit narrow width and overflow-wrap:anywhere on the rowheader, leaving z-index order and scoped tint overrides untouched"
  - "Verify CSS-mechanism fixes with source assertions that fail on each individual reverted edit, proved here by temporarily reversing all three replacements"
requirements-completed: [BASKET-01]
coverage:
  - id: D1
    description: "nowrap reaches only the basket and week thead cells; the pinned first thead cell and the Item rowheader each carry a 10rem width, the rowheader wraps with overflow-wrap:anywhere, and the scoped #f1f8e9 tint and 44rem table minimum survive"
    requirement: BASKET-01
    verification:
      - kind: unit
        ref: "tests/phase04-presentation.test.tsx#scopes nowrap to thead headers so the pinned Item rowheader wraps"
        status: pass
      - kind: other
        ref: "grep count gates 1/2/9/2/1 -> narrow-rowheader gates OK (baselines 0/0/8/2/1)"
        status: pass
    human_judgment: false
  - id: D2
    description: "A rendered estimated line keeps 'Item' as the first thead cell and a th[scope=row] pinned cell with no inline nowrap, containing its .ingredient and .estimate-label spans; no estimate-label copy is quoted"
    requirement: BASKET-01
    verification:
      - kind: unit
        ref: "tests/shoppinglist.test.tsx#keeps wrap-first content in the pinned Item rowheader"
        status: pass
    human_judgment: false
  - id: D3
    description: "Each of the three CSS reversions makes the named source test fail (mutation check), proving the regression guard is fail-detectable"
    requirement: BASKET-01
    verification:
      - kind: other
        ref: "temporary single-edit reversions: rc=1 for selector, width and overflow-wrap mutations; styles.css restored byte-identical"
        status: pass
    human_judgment: false
  - id: D4
    description: "Named tests (26 passed) and strict build pass; full suite stays green at 25 files / 250 tests"
    requirement: BASKET-01
    verification:
      - kind: other
        ref: "npm test -- tests/shoppinglist.test.tsx tests/phase04-presentation.test.tsx; npm run build; npm test"
        status: pass
    human_judgment: false
  - id: D5
    description: "At 375px the Item column stays in view as a narrow pinned rowheader, long names and the ingredient line wrap inside it, price columns are reachable with a short sideways scroll, there is no horizontal page scroll, and estimated rows keep the tinted pinned cell with a visible text-first label"
    requirement: BASKET-01
    verification: []
    human_judgment: true
    rationale: "jsdom cannot measure column width, wrapping or sticky layout; the plan routes this 375px visual outcome to end-of-phase human verification."
plan_head_before: e50e21f89ff41c1a309fde82aac1fb44706d3567
plan_head_after: 8904bdf8992e1a560d0ffaa5044c460ed2c34b14
duration: 2min
completed: 2026-12-03
status: complete
---

# Phase 04 Plan 08: G-04-9 Gap Closure Summary

**The basket Item column now wraps inside a deliberate 10rem pinned width so the price columns are reachable with a short sideways scroll at 375px, while nowrap stays scoped to thead cells and the 44rem min-width, sticky order and #f1f8e9 tint are unchanged**

## Performance

- **Duration:** 2 min
- **Started:** 2026-12-03T03:49:51Z
- **Completed:** 2026-12-03T03:52:31Z
- **Tasks:** 2 of 2 (both autonomous; no checkpoint)
- **Files modified:** 3 production/test files plus this summary (4 total)

## Accomplishments

- Closed UAT gap G-04-9 at the mechanism level: `.basket-table th, .week-table thead th` became `.basket-table thead th, .week-table thead th`, so the shared `white-space: nowrap` reaches header cells only and basket rowheaders can wrap like the week-table Day rowheaders.
- Gave the pinned first thead cell and the `th[scope=row]` Item rowheader an explicit `width: 10rem`, and added `overflow-wrap: anywhere` to the rowheader, so long item names and the ingredient line break inside the pinned column instead of widening it.
- Added a named source-level regression test that requires the exact two-selector thead nowrap rule, forbids nowrap on the rowheader, and asserts the 10rem width, anywhere wrapping, scoped estimated-row tint and 44rem minimum; proved each of the three CSS reversions makes it fail.
- Added a named DOM guard that the first thead cell reads "Item", the estimated line's first cell is a `th[scope=row]` with no inline nowrap, and its `.ingredient` and `.estimate-label` spans stay inside the pinned cell — with no estimate-label copy quoted.
- Left the `#f1f8e9` tints, `#ffffff` opaque pinned background, sticky positions and z-index order, `.basket-table td:nth-child(n+3)` nowrap, `.ingredient` rule, all `@media` blocks, component sources, price data, basket arithmetic, estimate-label strings, all other tests and every planning document byte-identical.

## Task Commits

Each task was committed atomically:

1. **Task 1: Scope nowrap to header cells and narrow the pinned Item column** — `831198a` (fix)
2. **Task 2: Add fail-detectable nowrap and narrow-rowheader regression tests** — `8904bdf` (test)

**Plan metadata:** committed separately after this summary.

## Files Created/Modified

- `src/styles.css` — the three exact replacements: thead-scoped nowrap selector, 10rem widths on the pinned thead cell and rowheader, and anywhere wrapping on the rowheader.
- `tests/phase04-presentation.test.tsx` — one named stylesheet-source regression test using the existing `ruleBody` helper and untouched `@ts-expect-error` fs import.
- `tests/shoppinglist.test.tsx` — one named DOM guard for the pinned Item rowheader structure.
- `.planning/phases/04-selected-store-basket-pricing-empty-states/04-08-SUMMARY.md` — this summary.

## Decisions Made

- The narrow pinned width is exactly **10rem**: a column width, not a spacing token. It is deliberate so price columns need only a short sideways scroll at 375px; no spacing-scale or palette value changed.
- The three replacements were applied literally and one occurrence each, with every other declaration in the touched rules byte-identical; no new CSS file or dependency was added.
- No locked contract was rewritten: rows 129/130 already require a pinned, wrapping, readable Item column with a 44rem minimum under AM-04-04, so the autonomous fix honours them without editing UI-SPEC, CONTEXT, 04-UAT.md, AM-04-04 text or any estimate-label string.
- The DOM test asserts only structural facts and the absence of inline nowrap, so a future copy-length change cannot couple back to this gap closure.
- The 375px visual check is an end-of-phase human backstop; jsdom cannot measure width or sticky layout.

## Deviations from Plan

None - plan executed exactly as written. Task 2's `tdd="true"` marking was handled per the dispatch note: the CSS fix was applied in Task 1 first, so no RED commit reverted working production code; the tests were added in Task 2 and their fail-detect property was proved by temporary, fully-restored single-edit reversions.

## Issues Encountered

- The strict build emits Vite's pre-existing chunk-size warning for the bundled price snapshot. It is unrelated to this plan and already logged in `deferred-items.md`; no action taken.
- No auth gate, blocking issue, architectural change or deviation-rule fix was needed.

## User Setup Required

None - no external service configuration required.

## Threat Flags

None. No new network endpoint, auth path, file access pattern or schema change was introduced. Threat T-04-22 (shared nowrap rule re-widening the pinned column and hiding price data) is mitigated by the thead-only selector, the 10rem width with anywhere wrapping, the unchanged 44rem minimum/sticky order/scoped `#f1f8e9` tint, the fail-detectable source and DOM tests, and the 375px human visual backstop; no palette value, dependency, price data or arithmetic changed (T-04-SC).

## Known Stubs

None.

## Next Phase Readiness

- G-04-9 is closed; Phase 4 is at 8 executed plans with the 375px visual confirmation handed to end-of-phase human verification.
- The four count gates print 1/2/9/2/1 against expectations >=1/2/9/2/1, the two named tests pass (26/26 in the two named files), the strict build passes, and the full suite is green (25 files / 250 tests).
- Price data, basket arithmetic, estimate-label strings, `STATE_VERSION`, all other test files and every planning document are unchanged; plans 04-05/04-06/04-07 amendments remain intact.

## Self-Check: PASSED

- Both task commits (`831198a`, `8904bdf`) exist and are ancestors of HEAD; exactly 2 commits since `plan_head_before` e50e21f.
- All three modified files exist on disk with the expected content; all five count gates pass; named tests (26) and strict build pass; full suite 25 files / 250 tests passes.
- Fail-detect verified: reversing each of the three CSS edits individually made the named source test exit 1; `src/styles.css` was restored byte-identical and re-verified.
- No untracked `.planning/debug/` or `.planning/ui-reviews/` file was staged, and the pre-existing `.planning/state.json` modification was left untouched.

---
*Phase: 04-selected-store-basket-pricing-empty-states*
*Completed: 2026-12-03*
