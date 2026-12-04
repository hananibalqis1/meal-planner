---
phase: 01-build-time-area-index-pipeline
plan: 02
subsystem: build-time data pipeline
tags: [node, esm, postcode, area-index, vitest, determinism, byte-gate]
requires:
  - phase: 01-build-time-area-index-pipeline
    provides: "Pure parseAddress/deriveAreaIndex helpers, fixture CLI harness and byte-gated artifact from 01-01"
provides:
  - Full multi-signal postcode scoring with identifier-marker rejection and leading-zero preservation
  - Full-locality town extraction with state/punctuation tail stripping and a no-postcode stop-list fallback
  - Six messy premise fixtures (codes 4, 11-15) with recent price rows making each selectable
  - Deterministic, byte-gated CLI with --max-bytes, --from-snapshot and an extended parse report
affects: [01-03, 02-area-search-picker-ui, 03-area-shop-list-store-chooser]
actuals:
  tokens: 5361
  tasks: 2
  commits: 3
  plan_head_before: 16721e56372ec45d40714636bde5f50f79dfa496
  plan_head_after: 1b7f49fc9e70dce39d82ca14458b788af178c83e
tech-stack:
  added: []
  patterns:
    - Literal module-level regex constants only; no RegExp built from address or query text (ASVS V5)
    - Soft state-prefix signal that never rejects a cross-border postcode
    - Fail-soft parse-or-null with last plausible town-adjacent survivor
    - Fail-loud combined byte gate with configurable ceiling and timestamp-free rebuilds
key-files:
  created: []
  modified:
    - scripts/address-parse.mjs
    - scripts/refresh-data.mjs
    - tests/pipeline.test.mjs
    - scripts/fixtures/pricecatcher/lookup_premise.csv
    - scripts/fixtures/pricecatcher/pricecatcher_2026-11.csv
key-decisions:
  - "State prefix is a +1 soft score only: a cross-border code stays searchable and source state/district remain untouched (D-03)"
  - "CO.NO./CO NO-prefixed 5-digit runs are rejected by the marker signal, not by scoring alone (D-01)"
  - "With no validated postcode the last non-street-marker locality becomes the town; marker-only addresses still return null (D-06)"
  - "--from-snapshot skips CSV reading and writes only areas.json beside the committed prices snapshot"
patterns-established:
  - "Messy fixture row -> real CLI invocation -> generated index assertion, never a mocked parser"
  - "Two-run byte identity plus a --max-bytes 1 loud-failure probe as determinism guards"
requirements-completed: [AREA-02, DATA-01]
coverage:
  - id: D1
    description: 'Lot/PTD/BOX/CO.NO. decoys (37087, 81995, 12345) are not postcode keys; 01000, 81900, 87029, 68100, 50000 are present'
    requirement: AREA-02
    verification:
      - kind: unit
        ref: 'tests/pipeline.test.mjs#rejects LOT, CO.NO. and P.O. BOX decoys as postcode keys'
        status: pass
      - kind: other
        ref: 'node --input-type=module postcode-key acceptance check on /tmp/opencode/areas.json'
        status: pass
    human_judgment: false
  - id: D2
    description: 'Leading-zero 01000 stays five characters and a numeric 1000 query pads back to it'
    requirement: AREA-02
    verification:
      - kind: unit
        ref: 'tests/pipeline.test.mjs#preserves leading-zero 01000 and pads numeric query 1000 back to it'
        status: pass
    human_judgment: false
  - id: D3
    description: 'State-prefix disagreement keeps the postcode; town labels are full localities including comma-separated BATU CAVES and no-postcode BATU PAHAT'
    requirement: AREA-02
    verification:
      - kind: unit
        ref: 'tests/pipeline.test.mjs#keeps a postcode on state-prefix disagreement (prefix is soft only)'
        status: pass
      - kind: unit
        ref: 'tests/pipeline.test.mjs#extracts the full town label when a comma separates postcode and town'
        status: pass
      - kind: unit
        ref: 'tests/pipeline.test.mjs#falls back to the last locality label when no postcode exists'
        status: pass
    human_judgment: false
  - id: D4
    description: 'Two identical CLI rebuilds produce byte-identical areas JSON with no generatedAt timestamp'
    requirement: DATA-01
    verification:
      - kind: unit
        ref: 'tests/pipeline.test.mjs#two CLI runs with the same fixtures produce byte-identical areas JSON'
        status: pass
    human_judgment: false
  - id: D5
    description: 'An oversized combined artifact fails loudly and --from-snapshot regenerates only areas.json'
    requirement: DATA-01
    verification:
      - kind: integration
        ref: 'tests/pipeline.test.mjs#an oversized combined artifact fails loudly with an exceeds message'
        status: pass
      - kind: integration
        ref: 'tests/pipeline.test.mjs#--from-snapshot regenerates only the areas artifact from committed prices'
        status: pass
      - kind: other
        ref: 'node scripts/refresh-data.mjs --from-snapshot src/data/generated/prices.json --max-bytes 1'
        status: pass
    human_judgment: false
duration: 7min
completed: 2026-11-27
status: complete
---

# Phase 01: Build-Time Area Index Pipeline (Plan 02) Summary

**Full multi-signal postcode parser rejecting lot/box/company identifiers, paired with a byte-identical, byte-gated area-index CLI that can rebuild from a committed snapshot**

## Performance

- **Duration:** 7 min
- **Started:** 2026-11-27T04:50:00Z
- **Completed:** 2026-11-27T04:57:42Z
- **Tasks:** 2 completed (Task 1 TDD: RED -> GREEN)
- **Files modified:** 5
- **Tests:** `npm test -- tests/pipeline.test.mjs` 18/18; full suite `npm test` 127/127; `npm run build` clean

## Accomplishments

- Every locked parsing decision has a fixture assertion: marker rejection (D-01), last town-adjacent survivor (D-02), soft cross-border prefix (D-03), leading-zero strings (D-04), full-locality extraction (D-05), stop-list fallback (D-06), raw/normalized duality (D-08).
- `CO.NO. 12345` beside `01000 KANGAR` is rejected by the marker signal, and the trailing `P.O. BOX 81995` decoy no longer overrides `87029`.
- `68100, BATU CAVES` yields the full raw town `BATU CAVES` under the normalized key `batu caves|Selangor|Gombak`; a no-postcode address yields `batu pahat|Johor|Batu Pahat`.
- `refresh-data.mjs` enforces a configurable `--max-bytes` ceiling with a loud `generated data N bytes exceeds the M byte offline budget` failure and adds `--from-snapshot`, which skips CSV reads and writes only the areas artifact.
- Determinism verified by two runs to distinct output paths producing byte-identical areas JSON; `areas.json` remains timestamp-free with fixed `schemaVersion: 1`.
- `scripts/area-index.mjs` already delivered the required sorted keys, numeric premiseCode sort and clock-free serialization in 01-01, so this plan verified rather than rewrote it.
- No new dependency, no runtime parser and no network code; all regexes are module-level literals.

## Task Commits

Each task was committed atomically; Task 1 used the TDD RED/GREEN sequence:

1. **Task 1 RED: failing parser rules and messy fixtures** — `1e065f1` (test)
2. **Task 1 GREEN: full postcode scoring and town extraction** — `7526b99` (feat)
3. **Task 2: byte gate flags and deterministic snapshot mode** — `1b7f49f` (feat)

**Plan metadata:** committed separately with this SUMMARY.md, STATE.md, ROADMAP.md and REQUIREMENTS.md.

## Files Created/Modified

- `scripts/address-parse.mjs` — extended marker literal (incl. CO.NO.), fixed soft prefix table, candidate scoring, comma-aware town extraction, no-postcode stop-list fallback.
- `scripts/refresh-data.mjs` — `--max-bytes` / `--from-snapshot` flags, combined byte gate, snapshot-only areas write, extended parse report.
- `tests/pipeline.test.mjs` — parser behaviors, leading-zero round-trip, marker-only null case, determinism, byte gate and snapshot-mode assertions.
- `scripts/fixtures/pricecatcher/lookup_premise.csv` — added codes 4 and 11-15 (marker-only, leading-zero, P.O. BOX decoy, comma town, no-postcode and cross-border-shape addresses).
- `scripts/fixtures/pricecatcher/pricecatcher_2026-11.csv` — recent item_code 1 rows making codes 4 and 11-15 selectable.

## Decisions Made

- Kept the state-prefix table as a fixed literal adding at most +1; D-03 requires that a mismatch never drops a postcode.
- Rejected `CO.NO.` runs through `IDENTIFIER_MARKER` (a literal regex alternative) rather than through text-derived pattern construction.
- Anchored the pre-existing JUSCO median assertion to `premiseCode === 1` so new Selangor fixtures cannot change which shop it checks.
- Preserved `PREMISES_PER_DISTRICT = 2` and the single `LICENSE` constant; no new packages and no runtime parsing.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Existing JUSCO median assertion selected a new fixture**
- **Found during:** Task 1 (RED phase)
- **Issue:** `orderedStates` sorts districts alphabetically, so new Selangor/Gombak premise 13 (`Pasar Raya / Supermarket`) preceded Petaling and the broad `premiseType` search returned price 9.5 instead of 11.5.
- **Fix:** Find the shop by `premiseCode === 1`, preserving the assertion's original intent.
- **Files modified:** `tests/pipeline.test.mjs`
- **Verification:** TAP RED evidence showed the four new parser targets failing on assertions; after the fix `npm test -- tests/pipeline.test.mjs` reached 15/15 in GREEN.
- **Committed in:** `1e065f1`

**2. [Rule 2 - Missing Critical] Added the code 4 marker-only fixture**
- **Found during:** Task 1 (RED phase)
- **Issue:** The plan's acceptance criteria require exactly 10 premise rows including code 4 and an explicit `parseAddress` null case, but the action step listed only codes 11-15.
- **Fix:** Added premise 4 (`LOT 12345, PTD 67890, JALAN KEPONG`, Pasar Mini, Selangor/Kepong) plus a recent price row, giving the marker-only null case a real fixture.
- **Files modified:** `scripts/fixtures/pricecatcher/lookup_premise.csv`, `scripts/fixtures/pricecatcher/pricecatcher_2026-11.csv`
- **Verification:** Fixture assertion confirms codes 1-4 and 10-15 with recent item-1 prices; `parseAddress` returns `postcode: null`.
- **Committed in:** `1e065f1`

---

**Total deviations:** 2 auto-fixed (1 bug, 1 missing critical). **Impact on plan:** Both were fixture-harness correctness fixes needed to satisfy the stated acceptance criteria; no scope creep, no product behavior changed beyond the locked parser rules.

## Issues Encountered

- The first GREEN run hit a parse error from the unquoted multi-word `Negeri Sembilan` key in `STATE_PREFIX`; quoting the key restored a clean parse before the GREEN commit (resolved, no outstanding issue).
- `npm run build` emits the repository's pre-existing large-chunk warning; it is unrelated to this plan and out of scope.

## TDD Gate Compliance

| Gate | Commit | Evidence |
|------|--------|----------|
| RED | `1e065f1` | `gsd_run check tdd-red-evidence` → `RED_EVIDENCE_OK`; target "rejects LOT, CO.NO. and P.O. BOX decoys as postcode keys" failed on its assertion (4 target failures, 11 unrelated passes) |
| GREEN | `7526b99` | GREEN descends from RED; `npm test -- tests/pipeline.test.mjs` 15/15, full suite 124/124 |
| REFACTOR | — | Not needed; no cleanup commit made |

RED precedes GREEN in commit ancestry. No gate violations.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Ready for `01-03`: finalize the committed `src/data/generated/areas.json` artifact and add the data-wide 325-shop / 165-district reachability invariant.
- `--from-snapshot` is available to regenerate the areas artifact from the committed `prices.json` without re-reading the raw CSVs.
- All parser rules and CLI gates are in place; no runtime parser, network call or new dependency was introduced.

---
*Phase: 01-build-time-area-index-pipeline*
*Completed: 2026-11-27*

## Self-Check: PASSED

- All 5 created/modified files verified present on disk (`FOUND` for each).
- Task commits `1e065f1`, `7526b99`, `1b7f49f` verified as ancestors of HEAD; GREEN descends from RED.
- `npm test -- tests/pipeline.test.mjs`: 18/18; full `npm test`: 127/127; `npm run build`: clean.
- All plan-level `<verification>` and per-task acceptance probes passed, including the loud byte-gate CLI probe and the postcode-key presence/absence check.
- Commit ledger: base `16721e56372ec45d40714636bde5f50f79dfa496`, measured window `BASE..1b7f49f` = 3 commits.
