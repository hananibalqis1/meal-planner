---
phase: 05-coverage-size-attribution-offline-hardening
plan: 01
subsystem: testing
tags: [vitest, jsdom, offline-pwa, service-worker, byte-gate, attribution]
requires: []
provides:
  - Zero-network source guard plus spy-driven area→store→basket flow guard
  - dist/ byte budget and sw.js current-hash service-worker gate
  - Six intentionally RED chooser freshness/attribution invariant cases
affects: [05-02, 05-03, 05-04]
tech-stack:
  added: []
  patterns:
    - Node fs source guards with a single @ts-expect-error (@types/node deliberately absent)
    - vi.spyOn zero-network observation around a real App render
    - statSync byte summation of dist/ against the exact 2097152-byte ceiling
    - regex-only freshness/attribution invariants with no pinned dates or premise codes
key-files:
  created:
    - tests/offline.test.tsx
    - tests/build-gate.test.ts
  modified:
    - tests/areapicker.test.tsx
    - tests/storechooser.test.tsx
key-decisions:
  - "Wave 0 adds guards only: no production component, CSS, dependency, snapshot or ceiling change"
  - "Chooser footer matchers stay intentionally RED until Wave 1 adds the provenance footers"
  - "jsdom has no fetch/sendBeacon, so observable stand-ins are installed before spying and removed afterwards"
  - "The 2097152-byte ceiling is unchanged; dist/ and sw.js are read only as generated build output"
patterns-established:
  - "Recursive src/ .ts/.tsx enumeration with a non-empty guard before the banned-API assertion"
  - "dist/ statSync walk plus sw.js current-hash assertion instead of a fixed precache-entry count"
requirements-completed: [DATA-02]
coverage:
  - id: D1
    description: "Offline source guard and zero-network area→store→basket flow spy"
    requirement: DATA-02
    verification:
      - kind: unit
        ref: "tests/offline.test.tsx#offline hardening source guard / zero-network flow (3 passed)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Installed dist/ byte budget and service-worker precache freshness gate"
    requirement: DATA-02
    verification:
      - kind: unit
        ref: "tests/build-gate.test.ts#build artifact gate (3 passed after npm run build)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Chooser freshness and CC BY 4.0 attribution invariants across empty, populated and error states"
    requirement: DATA-02
    verification:
      - kind: unit
        ref: "tests/areapicker.test.tsx + tests/storechooser.test.tsx#chooser footer invariants (6 intentionally RED)"
        status: fail
    human_judgment: true
    rationale: "Wave 0 RED by design: Wave 1 adds .as-of/.attribution to both choosers; verify-work must re-run these matchers after that change."
actuals:
  tokens: 2819
  tasks: 3
  commits: 3
duration: 5min
completed: 2026-12-03
status: complete
plan_head_before: be522d08c7dc990e1c781791d5b662df3b667488
plan_head_after: 96aaaed2d2d0363165550f8611ff1262983d2aa5
---

# Phase 05 Plan 01: Wave 0 Invariant Scaffolds Summary

**Wave 0 guard scaffold: zero-network source+spy harness, exact 2 MiB dist/SW freshness gate, and six intentionally RED chooser attribution matchers**

## Performance

- **Duration:** 5 min
- **Started:** 2026-12-03T07:36:24Z
- **Completed:** 2026-12-03T07:42:11Z
- **Tasks:** 3
- **Files modified:** 4 (2 created, 2 extended)

## Accomplishments

- `tests/offline.test.tsx` enumerates every `src/` `.ts`/`.tsx` file (non-empty guard first), rejects all three banned network APIs per file, retains `registerType: 'autoUpdate'`, and drives the real area→store→basket flow under `fetch`/`XHR.open`/`sendBeacon` spies that stay at zero calls.
- `tests/build-gate.test.ts` sums all `dist/` files with `statSync` against the unchanged 2097152-byte ceiling, asserts `sw.js` references the current non-CSS `index-*.js` hash, and confirms `skipWaiting()`/`clientsClaim()` plus the retained autoUpdate config.
- Both chooser test files now assert `/Prices as of/` and `/CC BY 4\.0/i` in six states (AreaPicker empty + populated; StoreChooser two empty variants + populated + role=alert error), with the raw-exception sentinel guard untouched.
- No ceiling, snapshot, dependency, CSS token, service-worker config or production component was changed.

## Task Commits

1. **Task 1: Offline zero-network and source-guard scaffold** - `d00d9a7` (test)
2. **Task 2: dist/SW build-artifact gate scaffold** - `428f40c` (test)
3. **Task 3: RED chooser attribution invariant cases** - `96aaaed` (test)

## Files Created/Modified

- `tests/offline.test.tsx` - NEW: recursive source guard + three-spy zero-network flow
- `tests/build-gate.test.ts` - NEW: dist byte total + sw.js current-hash/lifecycle gate
- `tests/areapicker.test.tsx` - EXTENDED: two footer invariant cases
- `tests/storechooser.test.tsx` - EXTENDED: four footer invariant cases, raw sentinel preserved

## Decisions Made

- Guards only in Wave 0; the production footers belong to Wave 1, so the six chooser matchers are the sole expected RED.
- No exact freshness date or premise literal is pinned anywhere in the new/extended tests; fixtures stay derived from the committed snapshot.
- The byte ceiling remains exactly 2097152 bytes and the current `dist/` snapshot is 1,842,847 bytes.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

- jsdom 31 does not define `fetch` or `navigator.sendBeacon`, so observable stand-ins are installed before `vi.spyOn` and removed in `finally`; the spies therefore remain installable and fail-detectable without any network call.
- The full suite reports 250 passed / 6 failed; all six failures are the intentionally RED chooser footer matchers, with zero unexpected failures across the other 25 test files.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

Ready for Wave 1 (`05-02`): add `.as-of` and `.attribution` footers to `AreaPicker` and `StoreChooser` so the six RED matchers flip green. DATA-02 remains open until all four phase-5 plans have summaries (shared-ID gate), and the end-of-phase human offline/PWA check remains a backstop.

## Self-Check: PASSED

- Files: all four named test files present on disk.
- Commits: `d00d9a7`, `428f40c`, `96aaaed` all ancestors of HEAD.

---
*Phase: 05-coverage-size-attribution-offline-hardening*
*Completed: 2026-12-03*
