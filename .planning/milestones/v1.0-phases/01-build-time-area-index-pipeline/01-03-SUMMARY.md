---
phase: 01-build-time-area-index-pipeline
plan: 03
subsystem: build-time data pipeline
tags: [node, esm, area-index, vitest, determinism, reachability, offline]
requires:
  - phase: 01-build-time-area-index-pipeline
    provides: "Pure parseAddress/deriveAreaIndex helpers, --from-snapshot CLI mode and the AreaIndex TypeScript contract from 01-01/01-02"
provides:
  - "Committed src/data/generated/areas.json derived from the 325-premise, 165-district committed prices.json snapshot"
  - "Data-wide invariant test suite proving every shop is reachable through its own district fallback with no phantom postcode or timestamp"
affects: [02-area-search-picker-ui, 03-area-shop-list-store-chooser, 05-offline-attribution-size-gate]
actuals:
  tokens: 15121
  tasks: 2
  commits: 2
plan_head_before: 5428c1da0d1d43a56f2d99a3a9d742b7f052e10c
plan_head_after: 4c31a5a5d363dfe69b0aaef78331ac03f671739e
tech-stack:
  added: []
  patterns:
    - "Committed generated artifact derived only from the committed snapshot; no raw CSV or network at build/test time"
    - "Data-wide invariants asserted against the real artifact, not fixtures or mocks"
    - "Sorted premiseCode references and tuple-shaped keys keep rebuilds byte-stable"
key-files:
  created:
    - src/data/generated/areas.json
    - tests/areas.test.ts
  modified:
    - scripts/refresh-data.mjs
key-decisions:
  - "The offline artifact is committed like prices.json so the existing vite-plugin-pwa precache needs no change"
  - "--from-snapshot reports premises/districts counts so the acceptance gate can verify derivation without touching CSVs"
  - "Reachability is asserted per district (state|district fallback), so a premise appearing only under another area key still fails"
patterns-established:
  - "Full-snapshot scans complement fixture tests: rules proved in pipeline.test.mjs, coverage proved in areas.test.ts"
  - "No runtime address parser, fetch, server or new dependency; all work stays in build-time scripts and data"
requirements-completed: [DATA-01, AREA-02]
coverage:
  - id: D1
    description: 'Committed areas.json with meta/postcodes/towns/districts, fixed schemaVersion 1, no generatedAt, 165 district keys and all 325 shops referenced'
    requirement: DATA-01
    verification:
      - kind: other
        ref: "node --input-type=module -e artifact probe → 'areas.json OK: 165 districts, 325 shops'"
        status: pass
      - kind: integration
        ref: 'node scripts/refresh-data.mjs --from-snapshot src/data/generated/prices.json (combined 1.67 MB / 2.00 MB ceiling)'
        status: pass
    human_judgment: false
  - id: D2
    description: 'Every snapshot state|district pair has a fallback record listing exactly its own premiseCodes, so all 325 shops stay reachable via their own district'
    requirement: DATA-01
    verification:
      - kind: unit
        ref: "tests/areas.test.ts#references exactly the snapshot shops and covers each district fallback exactly"
        status: pass
      - kind: other
        ref: "node --input-type=module district-coverage probe → 'district fallback covers every snapshot premise'"
        status: pass
    human_judgment: false
  - id: D3
    description: 'Exactly 165 district keys and only real five-character postcodes referencing real premiseCodes, with lot identifiers 37087/81995 absent'
    requirement: AREA-02
    verification:
      - kind: unit
        ref: "tests/areas.test.ts#has exactly the snapshot state|district pairs as district keys"
        status: pass
      - kind: unit
        ref: "tests/areas.test.ts#only indexes real five-character postcodes, never identifier values"
        status: pass
    human_judgment: false
  - id: D4
    description: 'Town keys use the normalizedTown|state|district tuple with a non-empty raw display token, and metadata is timestamp-free'
    requirement: AREA-02
    verification:
      - kind: unit
        ref: "tests/areas.test.ts#uses normalizedTown|state|district tuple keys with a raw display token"
        status: pass
      - kind: unit
        ref: "tests/areas.test.ts#keeps rebuild-stable metadata: fixed schemaVersion and no wall-clock timestamp"
        status: pass
    human_judgment: false
duration: 3min
completed: 2026-11-27
status: complete
---

# Phase 01: Build-Time Area Index Pipeline (Plan 03) Summary

**Committed `areas.json` derived from the 325-shop snapshot with 165 district fallbacks, plus data-wide invariants proving reachability, tuple keys and no phantom postcodes**

## Performance

- **Duration:** 3 min (166 s)
- **Started:** 2026-11-27T05:00:04Z
- **Completed:** 2026-11-27T05:02:50Z
- **Tasks:** 2 completed
- **Files modified:** 3
- **Tests:** `npm test -- tests/areas.test.ts` 5/5; full suite `npm test` 132/132; `npm run build` clean (pre-existing large-chunk warning only)

## Accomplishments

- Generated and committed `src/data/generated/areas.json` solely from the committed `prices.json` snapshot using `--from-snapshot`; no raw CSV, network call or hand-edit involved.
- The artifact has top-level `meta`, `postcodes`, `towns`, `districts`; fixed `schemaVersion: 1`; no `generatedAt`; 107 postcodes, 250 towns and 165 district fallbacks referencing all 325 shops.
- Combined generated data is 1.67 MB against the 2.00 MiB ceiling; the artifact is a minified single line and is precached by the existing PWA config without any change.
- Added five data-wide Vitest invariants that read the committed artifact directly: shop-set reachability, exact per-district fallback coverage, 165 district keys, five-digit postcodes with real premiseCode references and no lot identifiers, and tuple-shaped town keys with raw display tokens.
- The full suite rose from 127 to 132 passing tests with no `failed` in the summary line; no runtime parser, fetch, server or new dependency was introduced.

## Task Commits

Each task was committed atomically:

1. **Task 1: Generate and commit the areas.json artifact from the snapshot** - `5bbdd0f` (feat)
2. **Task 2: Add data-wide reachability and no-phantom-postcode invariants** - `4c31a5a` (test)

**Plan metadata:** committed separately with this SUMMARY.md, STATE.md, ROADMAP.md and REQUIREMENTS.md.

## Files Created/Modified

- `src/data/generated/areas.json` — committed, minified, sorted offline area index (meta/postcodes/towns/districts).
- `tests/areas.test.ts` — data-wide reachability, district-coverage, postcode/town-key and determinism invariants.
- `scripts/refresh-data.mjs` — `--from-snapshot` report now prints the derived `premises`/`districts` counts required by the Task 1 acceptance gate.

## Decisions Made

- Kept the artifact derived only from the committed snapshot; `prices.json`, `PREMISES_PER_DISTRICT`, `package.json`, `vite.config.ts` and all `src/` runtime code are untouched.
- Asserted reachability per `state|district` fallback record rather than only via the union of all area keys, so a premise missing from its own district fails even if a postcode or town key references it.
- Used the existing `AreaIndex`/`PriceData` casts and header-comment style from `tests/coverage.test.ts`; no mocks, network or address parsing in the test.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing Critical] `--from-snapshot` report lacked the required premises/districts counts**
- **Found during:** Task 1 (acceptance-criteria verification)
- **Issue:** The acceptance criterion requires the `--from-snapshot` report to print `premises=325` and `districts=165`, but the Plan 02 implementation of that branch only printed the output path and the combined byte ceiling.
- **Fix:** Added one `kept: premises=<n>, districts=<n>` line to the `--from-snapshot` branch, sourced from `areas.meta.counts`, so the report proves the derivation without touching CSVs or the generated file.
- **Files modified:** `scripts/refresh-data.mjs`
- **Verification:** Re-ran `node scripts/refresh-data.mjs --from-snapshot src/data/generated/prices.json` → exit 0 with `kept: premises=325, districts=165`; `tests/pipeline.test.mjs` assertions on the CLI report and snapshot mode still pass in the 132/132 full suite.
- **Committed in:** `5bbdd0f`

---

**Total deviations:** 1 auto-fixed (1 missing critical). **Impact on plan:** Required to satisfy the stated acceptance gate; report-only change to a build-time script, no product behavior, artifact shape or runtime code affected.

## Issues Encountered

- None. The artifact probe, both automated verifies, all acceptance criteria and the plan-level verification passed on the first complete run after the report-line fix.
- `npm run build` emits the repository's pre-existing large-chunk-size warning; unrelated to this plan and out of scope.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Phase 1 is complete: the committed area index and its invariants are in place for Phase 2's postcode/town search picker to import via the `AreaIndex` contract.
- No runtime parser, network call, service-worker change or new dependency was introduced; CC BY 4.0 license text lives in `areas.json.meta.license`.
- Remaining phase concerns (all-premises candidate correctness for arbitrary selected store sets, and re-checking the service-worker precache after the data rebuild) are tracked in STATE.md for Phases 4 and 5.

---
*Phase: 01-build-time-area-index-pipeline*
*Completed: 2026-11-27*

## Self-Check: PASSED

- Created files `src/data/generated/areas.json` and `tests/areas.test.ts` verified present on disk (`FOUND`).
- Task commits `5bbdd0f` and `4c31a5a` verified as ancestors of HEAD (`FOUND`).
- `npm test -- tests/areas.test.ts`: 5/5; full `npm test`: 132/132 with no `failed`; `npm run build`: clean.
- All plan-level `<verification>` commands and per-task acceptance probes passed, including the 165-district/325-shop artifact probe, the report count line, the byte ceiling and the district-coverage probe.
- Stub scan on all changed files: no TODO/FIXME/placeholder/empty-value stubs.
- Commit ledger: base `5428c1da0d1d43a56f2d99a3a9d742b7f052e10c`, measured window `BASE..4c31a5a` = 2 commits.
