---
phase: 03-area-shop-list-store-chooser
plan: 12
subsystem: data-pipeline
tags: [pricecatcher, columnar-encoding, offline-pwa, decode, vitest, typescript]
requires:
  - phase: 03-area-shop-list-store-chooser
    provides: Phase 1 area index and committed domain-shaped price snapshot migrated here
provides:
  - Cap-free columnar price pipeline emitting every priced premise within the 2 MiB gate
  - Compact committed prices.json artifact with one global catalog and [catalog index, sen] pairs
  - Pure module-load decodePriceData restoring the unchanged PriceData contract
  - All app/lib consumers reading decoded priceData with no runtime fetch or new dependency
affects: [03-area-shop-list-store-chooser, 03-14 full-CSV refresh, 05 verification]
tech-stack:
  added: []
  patterns:
    - Global item catalog + per-premise [catalogIndex, priceSen] pairs, decoded once at module load
    - Static JSON import inside the precached JS chunk (no lazy asset, no network)
key-files:
  created:
    - src/lib/price-data.ts
    - tests/price-data.test.ts
  modified:
    - scripts/refresh-data.mjs
    - tests/pipeline.test.mjs
    - src/data/generated/prices.json
    - src/data/generated/areas.json
    - src/lib/shops.ts
    - src/lib/areas.ts
    - src/App.tsx
    - src/components/Onboarding.tsx
    - src/components/Settings.tsx
    - src/components/ShoppingList.tsx
    - tests/shops.test.ts
    - tests/areas.test.ts
    - tests/areaSearch.test.ts
    - tests/catalog.test.ts
    - tests/coverage.test.ts
    - tests/display.test.ts
    - tests/nutrition.test.ts
    - tests/plan.test.ts
    - tests/settings.test.tsx
    - tests/shoppinglist.test.tsx
    - tests/weekplan.test.tsx
key-decisions:
  - Removed the top-2-per-district cap at the writer rather than the UI; the chooser already renders every returned premise
  - Stored each distinct item once in a numeric-code catalog and each premise price as an integer sen pair to fit the unchanged 2 MiB gate
  - Decoded compact JSON back to the existing PriceData contract at module load, keeping catalog.ts, basket.ts, storage.ts and all markup untouched
  - Migrated the committed snapshot offline with a one-off node conversion; no CSVs were read and no premise was invented (full-CSV refresh remains plan 14)
patterns-established:
  - Columnar build-time artifact plus pure synchronous decoder at the data/domain boundary
  - Tests derive fixtures from the committed snapshot instead of hardcoding premise codes
requirements-completed: [STORE-01, DATA-01, DATA-02]
coverage:
  - id: D1
    description: Pipeline emits every priced premise columnarly with no per-district cap and stays under the offline byte gate
    requirement: DATA-01
    verification:
      - kind: other
        ref: "npm test -- tests/pipeline.test.mjs (19 passed) and node byte-gate check (335304 bytes <= 2097152)"
        status: pass
    human_judgment: false
  - id: D2
    description: Committed prices.json carries a global catalog plus flat premise pairs with all 325 premises preserved verbatim
    requirement: DATA-01
    verification:
      - kind: other
        ref: "node decode-equivalence check: 325/325 premises, 0 mismatches, byte-identical reconversion"
        status: pass
    human_judgment: false
  - id: D3
    description: Pure decodePriceData restores itemCode/item/unit/price and premise metadata for shops and area resolution
    verification:
      - kind: unit
        ref: "tests/price-data.test.ts#inflates a catalog-indexed fixture into the exact PriceData shape (13 tests across decoder/shops/areas suites passed)"
        status: pass
    human_judgment: false
  - id: D4
    description: App, Onboarding, Settings and ShoppingList price and render from decoded priceData with no runtime fetch
    requirement: STORE-01
    verification:
      - kind: e2e
        ref: "npm test (22 files / 201 tests passed) and npm run build (tsc -b + Vite PWA build passed); no fetch or package change in diff"
        status: pass
    human_judgment: false
actuals:
  tokens: 504837
  tasks: 3
  commits: 3
  plan_head_before: 140d60476428cc7fda619eeaa8d6363ba60f6c3f
  plan_head_after: 5962ae21d83d9a4f327f3a842cbefd4dccc5c799
  note: "Realized diff chars/4; the regenerated 1.7 MB -> 279 KB snapshot dominates. Source-and-test-only diff is ~10,240 tokens."
duration: 10min
completed: 2026-11-30
status: complete
---

# Phase 03 Plan 12: Compact price pipeline and module-load decode Summary

**Removed the two-premises-per-district cap by re-serializing prices as a global catalog plus [index, sen] pairs and inflating them to PriceData at module load, keeping all 201 tests and the offline build green**

## Performance

- **Duration:** 10 min (9m 41s)
- **Started:** 2026-11-30T09:32:07Z
- **Completed:** 2026-11-30T09:41:48Z
- **Tasks:** 3/3
- **Files modified:** 22
- **Commits:** 3

## Accomplishments

- Deleted `PREMISES_PER_DISTRICT`, the `droppedPremises` counter and the `.slice` cap; every priced premise from the pipeline is now emitted and feeds the area index, including in `--from-snapshot` mode.
- Rewrote the writer and the committed snapshot into one numeric-code `catalog` plus flat `premises` with sorted `[catalogIndex, priceSen]` pairs and no nested `states`; combined generated bytes are 335,304 of 2,097,152.
- Added pure, synchronous `decodePriceData` with a module-load `priceData` export; shops/areas and all four app/form hosts now consume it through static imports only.
- Verified all 325 committed premises survive verbatim (0 mismatches, byte-identical reconversion), the full 201-test suite passes, `npm run build` succeeds, and no `fetch`, lazy asset import or package change appears in the diff.

## Task Commits

Each task was committed atomically:

1. **Task 1: Columnar writer and compact committed artifacts** - `8864a26` (feat)
2. **Task 2: Pure decoder and decoded lib/test consumers** - `7e725fb` (feat)
3. **Task 3: App and form hosts repointed to priceData** - `5962ae2` (feat)

**Plan metadata:** pending final docs commit

## Files Created/Modified

- `scripts/refresh-data.mjs` - cap-free columnar writer and compact-aware snapshot path
- `src/data/generated/prices.json` - compact catalog + 325 premise price-pair rows
- `src/lib/price-data.ts` - pure decoder and module-load `priceData` export
- `src/lib/shops.ts`, `src/lib/areas.ts` - premise lookup over decoded data
- `src/App.tsx`, `src/components/{Onboarding,Settings,ShoppingList}.tsx` - decoded-data hosts
- `tests/price-data.test.ts`, `tests/pipeline.test.mjs` - decoder contract and compact-shape pipeline tests
- `tests/{shops,areas,areaSearch,catalog,coverage,display,nutrition,plan,settings,shoppinglist,weekplan}.test.*` - reused suites rewired to the decoded object

## Decisions Made

- Kept `MAX_GENERATED_BYTES = 2 * 1024 * 1024` unchanged; compact encoding leaves ~1.76 MB headroom for the later full-CSV refresh.
- Preserved `meta`, premise metadata, rounded prices and `areas.json` byte-for-byte; only the on-disk price encoding changed.
- Did not touch `catalog.ts`, `basket.ts`, `plan.ts`, `storage.ts`, `STATE_VERSION`, markup or copy.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Rewired nine additional test files to the decoded object**
- **Found during:** Task 2 (`npm run build` gate)
- **Issue:** The plan only listed two reused test files, but nine other tests cast raw `prices.json` to `PriceData` and walked `data.states`; the compact artifact has no `states`, so `tsc -b` and those suites failed.
- **Fix:** Replaced each raw import/cast with the named `priceData` import, keeping assertions and fixtures unchanged.
- **Files modified:** tests/areaSearch.test.ts, catalog.test.ts, coverage.test.ts, display.test.ts, nutrition.test.ts, plan.test.ts, settings.test.tsx, shoppinglist.test.tsx, weekplan.test.tsx (plus shops.test.ts and areas.test.ts explicitly named in the plan)
- **Verification:** Full 201-test suite and `npm run build` pass.
- **Committed in:** `7e725fb`

**2. [Rule 3 - Plan sequencing] Task 2's full-build gate could not pass before Task 3**
- **Found during:** Task 2 verification
- **Issue:** The plan requires `npm run build` in Task 2 but assigns four source hosts that still cast raw JSON to Task 3, so a project-wide type-check cannot pass mid-plan.
- **Fix:** Verified Task 2 with its three suites plus a scoped strict `tsc --ignoreConfig` check of the decoder/lib surface, then ran the unmodified plan-level full build after Task 3.
- **Files modified:** none beyond the plan's own Task 3 files.
- **Verification:** Scoped strict type-check passed at Task 2; `npm run build` passed at Task 3 and at plan close-out.
- **Committed in:** `7e725fb`, `5962ae2`

---

**Total deviations:** 2 auto-fixed (2 blocking). **Impact:** Both were required by the single atomic schema migration; no scope creep, no behavior or UI change.

## Issues Encountered

- The pre-existing >500 kB Vite chunk advisory remains (noted in codebase docs); unchanged by this plan.
- Requirements STORE-01/DATA-01/DATA-02 are declared by several sibling plans in this phase, so `requirements.ready-ids` blocked all three; marking is deferred to the last declaring plan per the shared-ID gate.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- 03-14 can now refresh from the raw CSVs using the cap-free columnar writer; the 2 MiB gate has ~1.76 MB headroom.
- StoreChooser copy/scroll behavior with a full premise list is still for the downstream plan to verify in a real browser; this plan kept the on-disk and domain contracts green only.

---
*Phase: 03-area-shop-list-store-chooser*
*Completed: 2026-11-30*

## Self-Check: PASSED

- Created files found: `src/lib/price-data.ts`, `tests/price-data.test.ts`, `03-12-SUMMARY.md`
- Task commits `8864a26`, `7e725fb`, `5962ae2` are ancestors of HEAD
- Full suite 201/201, `npm run build`, byte gate, decode equivalence and no-fetch/no-dependency diff scan all passed
