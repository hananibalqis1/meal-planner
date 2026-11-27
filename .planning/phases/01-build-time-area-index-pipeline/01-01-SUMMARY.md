---
phase: 01-build-time-area-index-pipeline
plan: 01
subsystem: build-time data pipeline
tags: [node, esm, postcode, area-index, vitest, typescript]
requires: []
provides:
  - Pure address parser: parseAddress, normalizeTown, normalizePostcodeQuery
  - Pure area-index derivation: deriveAreaIndex, flattenPremises, MAX_GENERATED_BYTES
  - areas.json emitted beside prices.json by the existing build-time CLI, byte-gated at 2 MiB
  - Additive AreaIndex TypeScript contract for Phase 2
affects: [02-area-search-picker-ui, 03-area-shop-list-store-chooser]
actuals:
  tokens: 7049
  tasks: 2
  commits: 2
  plan_head_before: 86ce89f83191359453791586032a77183b2686ba
  plan_head_after: 5e01d1a833d989db47d2a807c78a2e7c42009886
tech-stack:
  added: []
  patterns:
    - Pure build-time .mjs helpers with all I/O in refresh-data.mjs
    - Fail-soft parse-or-null, never guess a postcode
    - Stable tuple keys with no wall-clock field for deterministic rebuilds
    - premiseCode back-references instead of copied address strings
key-files:
  created: [scripts/address-parse.mjs, scripts/area-index.mjs]
  modified:
    - scripts/refresh-data.mjs
    - scripts/fixtures/pricecatcher/lookup_premise.csv
    - scripts/fixtures/pricecatcher/pricecatcher_2026-11.csv
    - tests/pipeline.test.mjs
    - src/lib/types.ts
key-decisions:
  - Postcodes stay 5-character strings; numeric queries normalize with padStart(5, '0') (D-04)
  - Lot/PTD/PT/TB-preceded 5-digit runs are rejected; last town-adjacent survivor wins (D-01/D-02)
  - Town key is normalizedTown|state|district with the raw token preserved for display (D-07/D-08)
  - Fixed schemaVersion 1 and no generatedAt keep areas.json byte-for-byte deterministic
patterns-established:
  - Stable generated-artifact keys consumed by later phases without parsing addresses
  - Combined prices+areas byte ceiling throws before writing an oversized snapshot
requirements-completed: [AREA-02, DATA-01]
coverage:
  - id: D1
    description: 'One fixture address yields postcode 81900 and raw town KOTA TINGGI for premise 10; lot 37087 is never indexed as a postcode'
    requirement: AREA-02
    verification:
      - kind: unit
        ref: 'tests/pipeline.test.mjs#indexes 81900 KOTA TINGGI for premise 10, never lot 37087'
        status: pass
    human_judgment: false
  - id: D2
    description: 'areas.json carries 5-digit postcode keys, two-separator town keys, one-separator district keys and no generatedAt timestamp'
    requirement: DATA-01
    verification:
      - kind: unit
        ref: 'tests/pipeline.test.mjs#area keys are stable and timestamp-free'
        status: pass
      - kind: other
        ref: 'node --input-type=module -e tuple-key acceptance check on /tmp/opencode/areas.json'
        status: pass
    human_judgment: false
  - id: D3
    description: 'refresh-data.mjs writes areas.json beside prices.json, reports its byte size, and fails loudly above 2 MiB'
    requirement: DATA-01
    verification:
      - kind: integration
        ref: 'tests/pipeline.test.mjs#CLI report names the sibling areas.json artifact'
        status: pass
      - kind: other
        ref: 'node scripts/refresh-data.mjs --input-dir scripts/fixtures/pricecatcher --output /tmp/opencode/meal-planner-prices-test.json --window-days 30'
        status: pass
    human_judgment: false
  - id: D4
    description: 'Additive AreaIndex interfaces type-check cleanly and are ready for Phase 2 consumption'
    requirement: DATA-01
    verification:
      - kind: other
        ref: 'npm run build (tsc -b && vite build)'
        status: pass
    human_judgment: false
duration: 4min
completed: 2026-11-27
status: complete
---

# Phase 01: Build-Time Area Index Pipeline (Plan 01) Summary

**Pure build-time address parser and area-index derivation emitting a keyed `areas.json` artifact, plus the additive `AreaIndex` contract Phase 2 consumes**

## Performance

- **Duration:** 4 min
- **Started:** 2026-11-27T04:42:47Z
- **Completed:** 2026-11-27T04:46:55Z
- **Tasks:** 2 completed
- **Files modified:** 7
- **Tests:** `npm test -- tests/pipeline.test.mjs` 8/8; full suite `npm test` 117/117; `npm run build` clean

## Accomplishments

- One real messy address (`LOT 37087, TMN DAIMAN JAYA, 81900 KOTA TINGGI`) flows fixture CSV → pure parser → derived index → emitted artifact → passing test.
- Postcodes are 5-character strings; the lot number `37087` is rejected by the marker rule and never becomes an index key.
- Town keys use the lowercase tuple `kota tinggi|Johor|Kota Tinggi` with raw `KOTA TINGGI` preserved for display; no uppercased variant exists.
- `areas.json` is written beside `prices.json` by the existing CLI, with sorted keys, fixed `schemaVersion: 1`, no `generatedAt`, and a 2 MiB combined byte gate.
- Additive `AreaIndex` interfaces give Phase 2 a typed contract with no runtime code and no new dependency.

## Task Commits

Each task was committed atomically:

1. **Task 1: End-to-end area index — one fixture address to one index entry** (tracer) - `c7afd0b` (feat)
2. **Task 2: Type the AreaIndex contract and assert the emitted artifact shape** - `5e01d1a` (feat)

**Plan metadata:** committed with the `docs(01-01)` summary commit (this file, STATE.md, ROADMAP.md, REQUIREMENTS.md).

_Note: Task 1 is a tracer; its feedback gate re-ran the automated verify and passed before expansion._

## Files Created/Modified

- `scripts/address-parse.mjs` — pure `parseAddress`, `normalizeTown`, `normalizePostcodeQuery`; marker rejection and town extraction.
- `scripts/area-index.mjs` — pure `deriveAreaIndex`, `flattenPremises`, `MAX_GENERATED_BYTES`; stable tuple keys.
- `scripts/refresh-data.mjs` — derives and writes `areas.json` beside `prices.json`, enforces the byte ceiling, reports both sizes.
- `scripts/fixtures/pricecatcher/lookup_premise.csv` — premise 10 with the lot-plus-postcode address.
- `scripts/fixtures/pricecatcher/pricecatcher_2026-11.csv` — price row making premise 10 selectable.
- `tests/pipeline.test.mjs` — end-to-end 81900 fixture assertion, CLI report assertion, key-shape contract assertions.
- `src/lib/types.ts` — additive `AreaIndexMeta`, `PostcodeArea`, `TownArea`, `DistrictArea`, `AreaIndex`.

## Decisions Made

- Kept all new helpers pure `.mjs` modules with no `node:fs`/`fetch`; I/O stays in `refresh-data.mjs`.
- Preserved the `prices.json` payload shape by passing a location-enriched premise projection to `deriveAreaIndex` rather than adding fields to price records.
- Reused the existing `LICENSE` constant and existing CLI flag/path handling; no new packages, no runtime parsing, no network.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Area tuple keys were `undefined|undefined` on the first tracer run**
- **Found during:** Task 1 (tracer verification)
- **Issue:** `selected` records from `buildSnapshot()` omit `state`/`district` (they exist only as keys of `payload.states`), so calling `deriveAreaIndex(selected, LICENSE)` produced `kota tinggi|undefined|undefined` and `undefined|undefined`; the fixture assertion failed.
- **Fix:** Build a flat location-enriched projection `{ premiseCode, address, state, district }` alongside `selected` and pass that to `deriveAreaIndex`; the price payload shape is unchanged.
- **Files modified:** `scripts/refresh-data.mjs`
- **Verification:** Tracer `<verify>` re-run passed; acceptance check confirmed `kota tinggi|Johor|Kota Tinggi`, raw `KOTA TINGGI`, and no uppercased variant.
- **Committed in:** `c7afd0b`

**2. [Rule 2 - Missing Critical] Combined byte gate wired to `MAX_GENERATED_BYTES`**
- **Found during:** Task 1 (threat T-1-03 mitigation)
- **Issue:** The plan imported `MAX_GENERATED_BYTES` but did not describe enforcement; without a check an oversized snapshot could be shipped.
- **Fix:** Throw before any write when `prices.json` + `areas.json` exceed 2 MiB; reuse the single `LICENSE` constant.
- **Files modified:** `scripts/refresh-data.mjs`
- **Verification:** Fixture CLI writes both artifacts and prints both size lines; `npm test` 117/117 and `npm run build` pass.
- **Committed in:** `c7afd0b`

---

**Total deviations:** 2 auto-fixed (1 bug, 1 missing critical). **Impact on plan:** Both required for correctness and the locked size/attribution constraints; no scope creep.

## Issues Encountered

- The initial tracer failure (undefined tuple keys) was resolved by deviation 1 before the Task 1 commit; no outstanding issues.
- `npm test` full suite: 117/117 passing (114 existing + 3 new pipeline assertions).

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Ready for `01-02`: full locked parser rules (state-prefix signal, marker stop-list, leading-zero fixtures) plus the deterministic, byte-gated artifact.
- `src/data/generated/areas.json` is currently emitted to `/tmp/opencode/areas.json` by the fixture CLI; the committed artifact is finalized in `01-03`.
- No runtime parser, network call or new dependency introduced; Phase 2 consumes the artifact via the `AreaIndex` contract.

---
*Phase: 01-build-time-area-index-pipeline*
*Completed: 2026-11-27*

## Self-Check: PASSED

- All 7 created/modified files verified present on disk (`FOUND` for each).
- Task commits `c7afd0b` and `5e01d1a` verified as ancestors of HEAD.
- `npm test -- tests/pipeline.test.mjs`: 8/8 pass; full `npm test`: 117/117 pass; `npm run build`: clean (no `error TS`).
- Commit ledger: base `86ce89f83191359453791586032a77183b2686ba`, measured window `BASE..5e01d1a` = 2 commits.
