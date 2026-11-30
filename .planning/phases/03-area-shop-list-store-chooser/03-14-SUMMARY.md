---
phase: 03-area-shop-list-store-chooser
plan: 14
subsystem: data
tags: [pricecatcher, compact-json, columnar, offline-pwa, byte-gate, area-index, gap-closure, vitest, copywriting]
requires:
  - phase: 03-area-shop-list-store-chooser
    provides: Plan 12 uncapped columnar pipeline, module-load priceData decoder and plan 13's rewired test fixtures
provides:
  - Compact snapshot of all 2,137 priced premises with area index derived from every premise, under the unchanged 2 MiB combined gate
  - Chooser, tests and UI contract free of the two-shop coverage claim, with an honest empty state
  - Traceable STATE.md/PROJECT.md record superseding the locked PREMISES_PER_DISTRICT = 2 ruling
affects: [03-area-shop-list-store-chooser, 03-15 follow-ups, 05 verification, future data refreshes]
tech-stack:
  added: []
  patterns:
    - Build-time-only CSV refresh serialized as one global item catalog plus per-premise [itemIndex, priceSen] pairs
    - Area index derived from all priced premises rather than a ranked two-per-district subset
    - Snapshot-derived test fixtures assert ordering and provenance instead of hardcoded premise counts or names
key-files:
  created:
    - .planning/phases/03-area-shop-list-store-chooser/03-14-SUMMARY.md
  modified:
    - src/data/generated/prices.json
    - src/data/generated/areas.json
    - src/components/StoreChooser.tsx
    - tests/storechooser.test.tsx
    - tests/areas.test.ts
    - tests/areaSearch.test.ts
    - tests/catalog.test.ts
    - tests/display.test.ts
    - tests/settings.test.tsx
    - .planning/phases/03-area-shop-list-store-chooser/03-UI-SPEC.md
    - .planning/STATE.md
    - .planning/PROJECT.md
    - .gitignore
key-decisions:
  - "The combined artifact measured 1,569,506 bytes (prices.json 1,391,019 + areas.json 178,487), so MAX_GENERATED_BYTES stayed at 2,097,152; no gate raise, separate asset or runtime fetch was introduced."
  - "Dropped premises are lower-coverage, so the real full-CSV refresh (1.33 MB prices) came in well below the conservative ~1.94 MB projection in full-shop-index.md."
  - "Snapshot-specific test expectations were converted into data-derived invariants so future refreshes cannot reintroduce stale hardcoded counts, districts or accessible names."
  - "Raw CSVs are user-supplied build inputs and are now gitignored via an anchored /data/ rule; only generated artifacts are committed."
patterns-established:
  - "Data-derived fixtures: compute expected counts, districts and accessible names from the committed snapshot rather than hardcoding them."
  - "Byte gate imports MAX_GENERATED_BYTES from the single scripts/area-index.mjs source of truth instead of duplicating the literal."
requirements-completed: [STORE-01, DATA-01, DATA-02]
coverage:
  - id: D1
    description: "All 2,137 priced premises from the supplied CSVs are emitted in the compact columnar snapshot within the enforced combined byte gate"
    verification:
      - kind: other
        ref: "node gate: premises 2137 combined 1569506 gate 2097152 (scripts/area-index.mjs MAX_GENERATED_BYTES)"
        status: pass
    human_judgment: false
  - id: D2
    description: "areas.json is derived from every priced premise; pipeline determinism, byte ceiling and per-area reachability invariants hold"
    verification:
      - kind: unit
        ref: "npm test -- tests/pipeline.test.mjs tests/areas.test.ts tests/shops.test.ts (30 passed)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Chooser copy and UI contract contain no two-shop cap claim and the empty state suggests a nearby town or district"
    verification:
      - kind: unit
        ref: "grep 'best-covered' across three target files = 0; npm test -- tests/storechooser.test.tsx tests/onboarding.test.tsx tests/settings.test.tsx tests/app.test.tsx (42 passed)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Full suite and strict TypeScript + Vite PWA build stay green with the larger dataset"
    verification:
      - kind: other
        ref: "npm test (22 files / 201 tests passed) and npm run build (tsc -b + Vite PWA build passed, 40 modules transformed)"
        status: pass
    human_judgment: false
  - id: D5
    description: "STATE.md and PROJECT.md explicitly supersede the locked two-shop cap and record the byte-gate outcome"
    verification:
      - kind: other
        ref: "grep supersedes STATE.md=1, columnar PROJECT.md=3, old capped sentence=0, DATA-03 references=3"
        status: pass
    human_judgment: false
  - id: D6
    description: "The revised empty-state copy reads naturally and the 18rem scroll container stays usable with long shop lists"
    verification: []
    human_judgment: true
    rationale: "Copy tone and long-list feel are user-judgment qualities that automated assertions cannot certify; UAT should confirm them in a browser."
actuals:
  tokens: 516994
  tasks: 3
  commits: 4
  plan_head_before: 8a7d5f65e7f8a6a2ebfe141e9fdad57bfca2623d
  plan_head_after: 5f985008fd30bbe921d095d05849dab34f3afd2a
  note: "chars/4 over the realized diff (2,067,976 chars) is dominated by regenerating prices.json (279,440 -> 1,391,019 bytes) and areas.json (55,864 -> 178,487 bytes). The 44k estimate assumed only source edits, not a full data artifact refresh."
duration: 8min
completed: 2026-11-30
status: complete
---

# Phase 03 Plan 14: Full CSV Refresh & Two-Shop Cap Removal Summary

**Refreshed the offline snapshot to all 2,137 priced premises in compact columnar JSON under the unchanged 2 MiB gate, removed the two-shop chooser story, and recorded the user override in the planning docs**

## Performance

- **Duration:** 8 min (515 s)
- **Started:** 2026-11-30T09:48:38Z
- **Completed:** 2026-11-30T09:57:13Z
- **Tasks:** 3/3
- **Files modified:** 13
- **Task commits:** 4 (including one follow-up test-fixture fix)

## Accomplishments

- Ran the exact refresh command against the user-supplied data.gov.my CSVs: 1,718,142 price rows joined to all 3,932 premises, yielding **2,137 priced premises** (was 325) and 91,063 prices across 16 states / 165 districts, with no cap or `droppedPremises` language in the report.
- Confirmed the compact artifacts total **1,569,506 bytes** against the unchanged 2,097,152-byte gate (prices 1,391,019 + areas 178,487). The gate was NOT raised; no premise cap, item allowlist change, runtime fetch, new dependency or separately fetched asset was introduced.
- Removed `COVERAGE_NOTE` and its rendered paragraph from `StoreChooser.tsx`, rewrote `EMPTY_BODY` to name the offline snapshot and suggest a nearby town/district, and updated the chooser tests and UI-SPEC contract to match.
- Recorded the explicit user override in `STATE.md` and `PROJECT.md`: `PREMISES_PER_DISTRICT = 2` is superseded, DATA-03 is no longer deferred to v2, the columnar architecture and byte-gate outcome are documented, and the coverage requirement moved to Validated.
- Kept the full suite (22 files / 201 tests) and the strict `tsc -b` + Vite PWA build green with the larger dataset.

## Task Commits

Each task was committed atomically:

1. **Task 1: Refresh snapshot with all priced premises** - `bcb9b77` (feat)
2. **Task 2: Remove two-shop coverage copy** - `090e80d` (fix)
3. **Task 3: Record superseding decision and byte-gate outcome** - `e4ba047` (docs)
4. **Plan verification follow-up: derive snapshot fixtures from refreshed data** - `5f98500` (test)

**Plan metadata:** pending final docs commit

## Files Created/Modified

- `src/data/generated/prices.json` - Regenerated compact snapshot (2,137 premises, global catalog + [index, sen] pairs)
- `src/data/generated/areas.json` - Regenerated from every priced premise (326 postcodes, 865 towns, 165 districts)
- `src/components/StoreChooser.tsx` - Removed coverage paragraph and two-shop claim from empty-state copy
- `tests/storechooser.test.tsx` - Asserts no cap claim, revised empty state, whitespace-normalized accessible names
- `tests/areas.test.ts` - Premise-count assertion became a >325 regression guard
- `tests/areaSearch.test.ts` - Ranking expectations scoped to the 8-row result cap
- `tests/catalog.test.ts` - Best-covered fallback district derived from the snapshot
- `tests/display.test.ts` - Punctuation fixture requires the separator it asserts
- `tests/settings.test.tsx` - Shop code derived from the rendered checkbox
- `.planning/phases/03-area-shop-list-store-chooser/03-UI-SPEC.md` - Deleted Coverage disclosure row, revised Empty state body
- `.planning/STATE.md` - Superseding decision entry and corrected DATA-03 deferred item
- `.planning/PROJECT.md` - Columnar snapshot context, enforced byte gate, key decision, validated requirement
- `.gitignore` - Anchored `/data/` rule keeps user-supplied CSVs uncommitted

## Decisions Made

- Kept `MAX_GENERATED_BYTES = 2 * 1024 * 1024` because the real refresh landed at 1.50 MB, comfortably below the gate; the projection in `full-shop-index.md` was intentionally conservative because dropped premises have lower item coverage.
- Left the 43 MB raw CSVs outside version control (ignored `data/`), while committing both regenerated artifacts so a fresh checkout still works offline.
- Converted snapshot-specific test literals into data-derived invariants rather than pinning new counts/districts, so future refreshes stay green without test churn.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Stale 325-premise assertion blocked Task 1 verification**
- **Found during:** Task 1 verification (`tests/areas.test.ts:32`)
- **Issue:** The test asserted `shopCodes.size === 325`, the old capped count, and failed against the legitimate 2,137-premise refresh.
- **Fix:** Replaced with `toBeGreaterThan(325)`, a regression guard that fails if the two-per-district cap is reinstated.
- **Files modified:** `tests/areas.test.ts`
- **Verification:** `npm test -- tests/pipeline.test.mjs tests/areas.test.ts tests/shops.test.ts` (30 passed)
- **Committed in:** `bcb9b77`

**2. [Rule 3 - Housekeeping] User-supplied CSVs appeared as untracked files**
- **Found during:** Task 1 pre-commit status check
- **Issue:** The three downloaded CSVs (`data/`, ~43 MB) were untracked and risked accidental commit.
- **Fix:** Added an anchored `/data/` rule to `.gitignore` (anchored so it cannot also ignore committed `src/data/`).
- **Files modified:** `.gitignore`
- **Verification:** `git status --short` clean after commit; generated artifacts still tracked
- **Committed in:** `bcb9b77`

**3. [Rule 1 - Bug] Accessible-name queries broke on normalized whitespace**
- **Found during:** Task 2 verification (`tests/storechooser.test.tsx`, `tests/settings.test.tsx`)
- **Issue:** The refreshed data contains addresses with double spaces (e.g. `Jalan Pasar  Parit Sulong`); the browser collapses them in accessible names while exact-string test queries did not. Settings also assumed the chosen postcode area's first premise matched the original district profile's.
- **Fix:** Normalized whitespace in the name queries and derived the Settings shop code from the actually rendered checkbox id.
- **Files modified:** `tests/storechooser.test.tsx`, `tests/settings.test.tsx`
- **Verification:** 42 chooser/onboarding/settings/app tests pass; full suite 201 pass
- **Committed in:** `090e80d`

**4. [Rule 1 - Bug] Ranking test assumed every matching town fits the 8-row cap**
- **Found during:** Plan-level full `npm test`
- **Issue:** `tests/areaSearch.test.ts` compared all `batu` town index entries against the capped result set; the larger index has many more matches.
- **Fix:** Assert ordering (startsWith before includes, towns before districts) over the visible rows using town keys instead of full-set equality.
- **Files modified:** `tests/areaSearch.test.ts`
- **Verification:** Full suite 22 files / 201 tests pass
- **Committed in:** `5f98500`

**5. [Rule 1 - Bug] Fallback catalogue test hardcoded a snapshot-specific district**
- **Found during:** Plan-level full `npm test`
- **Issue:** `tests/catalog.test.ts` expected `Gombak` as the deterministic best-covered fallback; with all premises, `Petaling` legitimately wins on premise count.
- **Fix:** Derived the expected district from `realData` using the same coverage/premise-count ordering, keeping the determinism and provenance assertions.
- **Files modified:** `tests/catalog.test.ts`
- **Verification:** Full suite 22 files / 201 tests pass
- **Committed in:** `5f98500`

**6. [Rule 1 - Bug] Punctuation fixture no longer contained the asserted separator**
- **Found during:** Plan-level full `npm test`
- **Issue:** `tests/display.test.ts` selected an address matching `,\s*,` but then asserted a `\r` or double-space separator; the first matching address changed with the refresh, so `match()` returned null.
- **Fix:** Narrowed fixture selection to addresses actually containing `\r` or two consecutive spaces.
- **Files modified:** `tests/display.test.ts`
- **Verification:** Full suite 22 files / 201 tests pass
- **Committed in:** `5f98500`

---

**Total deviations:** 6 auto-fixed (6 stale-test/housekeeping issues). **Impact on plan:** All fixes are test-only or ignore-file housekeeping; no production behavior beyond the planned data refresh and copy removal. No scope creep, no new dependency.

## Issues Encountered

- The pre-existing Vite >500 kB chunk advisory persists (bundled snapshot now ~1.81 MB / 403 kB gzip); unchanged by this plan and acceptable under the enforced 2 MiB combined artifact gate.
- `requirements.ready-ids` equivalent gating is unavailable in this environment (the `gsd_run` CLI is not installed); requirement checkboxes in `REQUIREMENTS.md` were left untouched, with STORE-01/DATA-01 already complete and DATA-02 still a Phase 5 item declared by sibling plans.
- The 43 MB raw CSVs remain on disk but are now gitignored; they are build inputs only and must never be committed.

## User Setup Required

None for runtime. The user-supplied CSVs were present, consumed by the exact refresh command and left uncommitted under the ignored `data/` directory.

## Next Phase Readiness

- Phase 3 still has plans 03-15 through 03-17 outstanding; the full suite and strict build are green against the refreshed dataset, so follow-ups can proceed.
- Full-area shop choice is now real in the committed data and copy; UAT should confirm the revised empty-state copy and long-list scrolling in a browser (coverage item D6).
- Future data refreshes should keep the byte gate unchanged unless a real refresh exceeds it, and should not reintroduce a premise cap.

---
*Phase: 03-area-shop-list-store-chooser*
*Completed: 2026-11-30*

## Self-Check: PASSED

- `src/data/generated/prices.json` exists with 2,137 premises; combined bytes 1,569,506 <= gate 2,097,152
- `best-covered` literal count across component, tests and UI-SPEC is 0; `offline snapshot. Try a nearby town` present in StoreChooser
- `supersedes` present in STATE.md, `columnar` in PROJECT.md, old capped sentence absent, DATA-03 references retained
- Full suite 22 files / 201 tests pass; `npm run build` (tsc -b + Vite PWA) passes
- All four plan commits are ancestors of HEAD; no runtime fetch, package manifest/config or storage-shape change
