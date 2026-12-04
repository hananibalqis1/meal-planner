---
phase: 05-coverage-size-attribution-offline-hardening
plan: 03
subsystem: testing
tags: [vitest, invariants, attribution, byte-gate, service-worker, offline]

requires:
  - phase: 05-02
    provides: Committed-data offline tracer and chooser provenance footers
provides:
  - Source-level guards pinning the 165-district reachability invariants and 2 MiB ceiling
  - Full attribution matrix across both choosers, ShoppingList (screen + clipboard) and Settings
  - Snapshot CLI byte gate with a loud failure at a deliberately tiny ceiling
  - Zero-network sweep across AreaPicker, StoreChooser, Settings and ShoppingList
affects: [05-04]

actuals:
  tokens: 1810
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns:
    - Source guards read invariant files with node:fs and assert exact pinned literals
    - CLI byte gate runs refresh-data.mjs --from-snapshot into /tmp/opencode only
    - Network spies installed before render, restored in finally, cleanup after each screen

key-files:
  created: []
  modified:
    - tests/areapicker.test.tsx
    - tests/storechooser.test.tsx
    - tests/shoppinglist.test.tsx
    - tests/settings.test.tsx
    - tests/build-gate.test.ts
    - tests/offline.test.tsx

key-decisions:
  - "Reachability suites and the byte ceiling were read only — no invariant was weakened or rewritten"
  - "All new assertions use regex prefixes and snapshot-derived fixtures; no pinned freshness date"
  - "The loud-failure byte assertion uses a tiny --max-bytes, never edits the committed snapshot"

patterns-established:
  - "Chooser source guard asserts the exact 165-district and all-shop assertions still exist"
  - "Four-screen network sweep reuses one spy set with cleanup between renders"

requirements-completed: []

coverage:
  - id: D1
    description: "All 165 districts and every bundled shop remain reachable with unweakened invariants"
    requirement: DATA-02
    verification:
      - kind: unit
        ref: "tests/coverage.test.ts + tests/areas.test.ts#165-district and all-shop invariants"
        status: pass
      - kind: unit
        ref: "tests/areapicker.test.tsx + tests/storechooser.test.tsx#reachability invariant guard"
        status: pass
    human_judgment: false
  - id: D2
    description: "Freshness and full CC BY 4.0 license visible in every chooser state, ShoppingList (screen and clipboard) and Settings"
    requirement: DATA-02
    verification:
      - kind: unit
        ref: "tests/areapicker.test.tsx + tests/storechooser.test.tsx + tests/shoppinglist.test.tsx + tests/settings.test.tsx#attribution matrix"
        status: pass
    human_judgment: false
  - id: D3
    description: "Snapshot and installed bundle stay within 2 MiB and the CLI gate fails loudly below the ceiling"
    requirement: DATA-02
    verification:
      - kind: unit
        ref: "tests/build-gate.test.ts#snapshot byte gate + dist total + SW hash"
        status: pass
    human_judgment: false
  - id: D4
    description: "AreaPicker, StoreChooser, Settings and ShoppingList make zero runtime network requests"
    requirement: DATA-02
    verification:
      - kind: unit
        ref: "tests/offline.test.tsx#keeps Settings, ShoppingList and both choosers at zero network calls"
        status: pass
    human_judgment: false

duration: 12min
completed: 2026-12-03
status: complete
---

# Phase 5: Coverage, Size, Attribution & Offline Hardening — Plan 03 Summary

**Full invariant guard set: 165-district reachability, four-screen attribution, dual 2 MiB byte gates and a zero-network sweep across every data-bearing screen**

## Performance

- **Duration:** ~12 min
- **Started:** 2026-12-03T16:23:00+08:00
- **Completed:** 2026-12-03T16:29:00+08:00
- **Tasks:** 3
- **Files modified:** 6

## Accomplishments

- Added source guards that prove the 165-district count, all-shop reference and `2 * 1024 * 1024` ceiling are still present; the invariant suites themselves were not edited.
- Completed the attribution matrix: chooser states, ShoppingList screen + clipboard and Settings all assert the `Prices as of` prefix and full license text.
- Added a `--from-snapshot` CLI byte-gate test that passes at 2,097,152 bytes and throws with `exceeds` at a tiny ceiling, writing only under `/tmp/opencode/`.
- Expanded the zero-network sweep to all four data-bearing screens; source scan for `fetch`/XHR/`sendBeacon` under `src/` returns zero.
- Full suite: 264 passed / 27 files; `npm run build` exit 0.

## Task Commits

1. **Task 1: Confirm reachability invariants and complete the attribution matrix** - `0db85a1` (test)
2. **Task 2: Enforce snapshot and installed-bundle byte ceilings with SW freshness** - `97dfcdf` (test)
3. **Task 3: Expand the zero-network sweep to every data-bearing screen** - `e88c4bf` (test)

**Plan metadata:** `41aa127` (docs: complete full guard set plan summary)

## Files Created/Modified

- `tests/areapicker.test.tsx` — reachability source guard
- `tests/storechooser.test.tsx` — all-shop + ceiling source guard
- `tests/shoppinglist.test.tsx` — exact provenance on screen and clipboard
- `tests/settings.test.tsx` — exact provenance in Settings
- `tests/build-gate.test.ts` — CLI success/loud-failure byte gates
- `tests/offline.test.tsx` — four-screen zero-network sweep

## Decisions Made

- Did not touch production components, snapshots, ceiling constants or PWA config — this plan is verification-only.
- Kept all new freshness assertions regex-based; only pre-existing fixtures carry exact dates.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Type check] `process` global broke strict TypeScript build**
- **Found during:** Task 2 (verification)
- **Issue:** `execFileSync(process.execPath, …)` failed `tsc -b` because `@types/node` is intentionally absent.
- **Fix:** Declared `const nodeExe: string = process.execPath;` behind a single `@ts-expect-error` and reused it in both CLI calls.
- **Files modified:** `tests/build-gate.test.ts`
- **Verification:** `npm run build` exit 0; 24 tests passed in the build-gate + pipeline suites.
- **Committed in:** `97dfcdf`

---

**Total deviations:** 1 auto-fixed (type check). **Impact:** Test-only; no scope change.

## Issues Encountered

None beyond the auto-fixed strict-type issue above.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Ready for 05-04: consolidated release gate and the end-of-phase human backstop handoff.
- PWA install/offline and devtools network silence remain human checks.

---
*Phase: 05-coverage-size-attribution-offline-hardening*
*Completed: 2026-12-03*

## Self-Check: PASSED

- Task 1 command: 68 passed / 6 files
- Task 2 command: 24 passed / 2 files, `npm run build` exit 0
- Task 3 command: 5 passed / 1 file
- Full suite: 264 passed / 27 files; `npm run build` exit 0
- Three task commits present in evaluation scope
