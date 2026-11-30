---
phase: 03-area-shop-list-store-chooser
plan: 15
subsystem: ui
tags: [area-picker, copywriting, empty-state, ranking, gap-closure, vitest, react, offline, vitest, phase-2-contract]
requires:
  - phase: 03-area-shop-list-store-chooser
    provides: Plan 12/13/14 shipped the refreshed offline area index and full-premise snapshot this refinement builds on
provides:
  - Single 'Search your grocery area' field title with capability and examples only in the placeholder
  - Empty state gated on a typed query with zero matches, so no 'No areas found' appears by default
  - Town-before-postcode add order in searchAreas with matching JSDoc and Phase 2 UI-contract copy
affects: [03-area-shop-list-store-chooser, 03-16, 03-17, 05 verification, future area-picker copy changes]
tech-stack:
  added: []
  patterns:
    - Static React-text copy folded into the input placeholder instead of stacked paragraphs above it
    - Result ordering expressed by add-block order with a structural line-order gate (no behavioral fixture can produce both town and postcode rows)
key-files:
  created: []
  modified:
    - src/components/AreaPicker.tsx
    - src/styles.css
    - tests/areapicker.test.tsx
    - src/lib/areas.ts
    - .planning/phases/02-area-search-picker-ui/02-UI-SPEC.md
key-decisions:
  - "Capability and example text now live only in the placeholder; the standalone 'Search by postcode or town' paragraph and the leading-zero tip were removed, and their dead CSS selectors were deleted."
  - "The empty-state branch is gated on query.trim().length > 0 && results.length === 0, because searchAreas('') legitimately returns []; 'No areas found' is no longer a default-state message."
  - "searchAreas adds town startsWith/includes rows before the numeric postcode exact/prefix block; numeric queries still lead with postcodes because 0/250 town names contain digits, so no single query can exhibit both branches."
  - "The Phase 2 UI-SPEC copy table and locked ranking line were updated so the contract no longer contradicts the shipped DOM order; no Phase 3 spec, storage shape or generated data changed."
patterns-established:
  - "Structural ranking gate: assert the first town loop precedes the numericPostcode call and document the invariant, rather than inventing a fixture query the data cannot produce."
  - "Default-empty regression: render with an empty query and assert both 'No areas found' and role=option are absent."
requirements-completed: [AREA-01, AREA-03, STORE-01]
coverage:
  - id: D1
    description: "Area field shows a single 'Search your grocery area' title with capability and examples only in the placeholder; no standalone capability paragraph or leading-zero tip"
    requirement: AREA-01
    verification:
      - kind: unit
        ref: "tests/areapicker.test.tsx#keeps the capability and examples in the placeholder only; grep 'Search your grocery area' in AreaPicker.tsx = 1, leading-zero literal = 0"
        status: pass
      - kind: unit
        ref: "tests/areapicker.test.tsx#shows the field title and a single-result header for one match"
        status: pass
    human_judgment: false
  - id: D2
    description: "Empty state is hidden before typing and shown only after a non-empty zero-match query; error and count/list branches unchanged"
    requirement: AREA-03
    verification:
      - kind: unit
        ref: "tests/areapicker.test.tsx#hides the empty state in the default state before any query is typed; tests/areapicker.test.tsx#shows the documented empty state for zero matches with no raw error text"
        status: pass
      - kind: unit
        ref: "npm test -- tests/areapicker.test.tsx tests/areaSearch.test.ts (19 passed)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Town matches are added before postcode matches in searchAreas, with JSDoc and an inline town-first comment matching the add-order"
    requirement: AREA-01
    verification:
      - kind: other
        ref: "structural gate: first 'for (const [key, town]' line 111 < 'numericPostcode(trimmed)' line 122; 'requested town-first order' count = 1; npm test -- tests/areaSearch.test.ts tests/areapicker.test.tsx tests/areas.test.ts (25 passed)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Phase 2 UI-SPEC copy contract and locked ranking line agree with the shipped component and search order, with no leading-zero-hint row"
    verification:
      - kind: other
        ref: "grep 'Search your grocery area' = 1, 'town startsWith' = 1, 'Leading-zero hint' = 0 in 02-UI-SPEC.md; scoped diff touches only the copy table, hierarchy sentence and ranking line"
        status: pass
    human_judgment: false
  - id: D5
    description: "Full suite, strict TypeScript/Vite build and host suites stay green with the aria-label, Enter guard, selection callbacks and storage contract unchanged"
    requirement: STORE-01
    verification:
      - kind: unit
        ref: "npm test (22 files / 202 tests passed); npm test -- tests/onboarding.test.tsx tests/settings.test.tsx tests/app.test.tsx (30 passed)"
        status: pass
      - kind: other
        ref: "npm run build (tsc -b + Vite PWA build, 40 modules transformed); package.json/package-lock.json diff = 0"
        status: pass
    human_judgment: false
  - id: D6
    description: "The refined title, placeholder-only copy and hidden default empty state read naturally to a sighted user in Onboarding and Settings"
    verification: []
    human_judgment: true
    rationale: "Copy tone and perceived field hierarchy are user-judgment qualities; DOM assertions prove the exact strings and branch gating but cannot certify that the layout reads clearly in a browser. Carried into UAT for gap G-03-11."
actuals:
  tokens: 2728
  tasks: 3
  commits: 3
  plan_head_before: 7c52b79abbfab16a8f70e7ae642803d488c7a299
  plan_head_after: 69fb7949a4070cf42657b22ae51576b22a94e66c
  note: "chars/4 over the realized 10,911-byte diff across five files. The 38k estimate assumed a larger component/spec rewrite; this gap closure was copy- and line-order-only."
duration: 3min
completed: 2026-11-30
status: complete
---

# Phase 03 Plan 15: Area-Field Copy Refinements & Town-First Ranking Summary

**Single 'Search your grocery area' title with capability and examples only in the placeholder, no default empty state, and towns ranked ahead of postcodes**

## Performance

- **Duration:** 3 min (205 s)
- **Started:** 2026-11-30T10:00:52Z
- **Completed:** 2026-11-30T10:04:17Z
- **Tasks:** 3/3
- **Files modified:** 5
- **Task commits:** 3

## Accomplishments

- Replaced the 'Grocery area' label and the 03-07 two-paragraph copy stack with one 'Search your grocery area' title; 'Search by postcode or town' and 'e.g. 01000 or Batu Pahat' now live only in the input placeholder.
- Deleted `CAPABILITY_COPY` and `LEADING_ZERO_HINT` constants, their rendered `<p>` elements, and the now-dead `.area-picker__capability` / `.area-picker__tip` CSS selectors, leaving color, spacing and focus-ring values untouched.
- Gated the empty state on `query.trim().length > 0 && results.length === 0`, so the default render shows no 'No areas found' message while a typed zero-match query still shows the documented heading and body.
- Moved the numeric postcode exact/prefix add-block after both town `startsWith`/`includes` loops in `searchAreas`, updated its JSDoc to the new order and documented why numeric queries can only produce postcode rows with the current data.
- Rewrote the two stale copy tests and added a default-state regression case; updated the Phase 2 copywriting table, hierarchy sentence and locked ranking line so the contract matches the code.
- Kept 202 tests and the strict `tsc -b` + Vite PWA build green, with the aria-label, Enter guard, selection callbacks and storage shape byte-for-byte unchanged.

## Task Commits

Each task was committed atomically:

1. **Task 1: Apply the new area-field copy, empty-state gate and test updates** - `b10df0c` (feat)
2. **Task 2: Rank town matches before postcode matches in searchAreas** - `601a7f1` (feat)
3. **Task 3: Update the Phase 2 area-picker copy and ranking contract** - `69fb794` (docs)

**Plan metadata:** pending final docs commit

## Files Created/Modified

- `src/components/AreaPicker.tsx` - New title, placeholder-only capability/examples, removed tip/capability paragraphs, empty-state gate
- `src/styles.css` - Removed the two dead CSS selectors, kept `__hint`/`__count` declarations intact
- `tests/areapicker.test.tsx` - Rewritten copy tests plus a default-state suppression regression case
- `src/lib/areas.ts` - Town-first add order, updated JSDoc and inline town-first comment
- `.planning/phases/02-area-search-picker-ui/02-UI-SPEC.md` - Copy table, hierarchy sentence and ranking line aligned with shipped behavior

## Decisions Made

- Capability text is a static React-text placeholder string, never user input or generated JSON; no new network, auth or file-access surface was introduced (threat T-3-24 mitigated).
- The default empty state is suppressed at the render branch rather than by changing `searchAreas('')`, so the search API contract and its tests stay intact.
- Town-before-postcode is enforced and verified structurally because 0/250 town names contain digits and `numericPostcode` requires an all-digit query — the two add-branches are mutually exclusive for any single query.
- No packages were added; package.json and package-lock.json are byte-for-byte unchanged (threat T-3-SC).

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

- The pre-existing Vite >500 kB chunk advisory persists (bundled snapshot ~1.81 MB / 403 kB gzip); unchanged by this plan and already accepted under the enforced 2 MiB artifact gate.
- `gsd_run` CLI is not installed in this environment, so STATE.md, ROADMAP.md and REQUIREMENTS.md were updated by direct file edits instead of the state handlers. All three requirement IDs were already `Complete` in REQUIREMENTS.md; STORE-01 is also declared by the still-unsummarized 03-17 plan, so it was not re-marked (shared-ID gate).

## User Setup Required

None - no external service configuration, env vars or new dependencies.

## Next Phase Readiness

- Phase 3 still has plans 03-16 and 03-17 outstanding; the full suite (202 tests) and strict build are green for them to build on.
- UAT for gap G-03-11 (test 8) should confirm in a real browser that the title reads naturally, the placeholder carries the capability plus example, no tip or default empty state appears, and results put town rows before postcodes (coverage item D6).
- STATE.md's earlier 03-07 decision about a visible capability paragraph and demoted leading-zero tip is superseded by this plan's decision entry.

---
*Phase: 03-area-shop-list-store-chooser*
*Completed: 2026-11-30*

## Self-Check: PASSED

- All five modified files exist on disk: `src/components/AreaPicker.tsx`, `src/styles.css`, `tests/areapicker.test.tsx`, `src/lib/areas.ts`, `.planning/phases/02-area-search-picker-ui/02-UI-SPEC.md`
- All three task commits (`b10df0c`, `601a7f1`, `69fb794`) are ancestors of HEAD
- Stub scan over the realized diff found no TODO/FIXME/placeholder stubs or empty-value flows
- Task gates passed: title = 1, leading-zero literal = 0, default-state test = 1, town loop line 111 < postcode call line 122, spec title = 1, spec town startsWith = 1, spec Leading-zero hint = 0
- `npm test` 22 files / 202 tests passed; `npm run build` passed; neighbour host suites 30/30 passed
- aria-label `Search area by postcode or town` and the Enter `preventDefault` guard are unchanged; package manifests unchanged
