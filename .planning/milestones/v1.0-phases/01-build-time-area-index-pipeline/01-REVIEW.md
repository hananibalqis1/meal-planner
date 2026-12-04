---
phase: 01-build-time-area-index-pipeline
reviewed: 2026-11-27T05:08:46Z
depth: standard
files_reviewed: 9
files_reviewed_list:
  - scripts/address-parse.mjs
  - scripts/area-index.mjs
  - scripts/fixtures/pricecatcher/lookup_premise.csv
  - scripts/fixtures/pricecatcher/pricecatcher_2026-11.csv
  - scripts/refresh-data.mjs
  - src/data/generated/areas.json
  - src/lib/types.ts
  - tests/areas.test.ts
  - tests/pipeline.test.mjs
findings:
  critical: 0
  warning: 3
  info: 1
  total: 4
  necessity: 0
status: issues_found
---

# Phase 01: Code Review Report

**Reviewed:** 2026-11-27T05:08:46Z
**Depth:** standard
**Files Reviewed:** 9
**Status:** issues_found

## Summary

Reviewed all 9 scoped files: the two new pure build-time helpers (`scripts/address-parse.mjs`,
`scripts/area-index.mjs`), their integration into `scripts/refresh-data.mjs`, the additive
`AreaIndex` contracts in `src/lib/types.ts`, the committed `src/data/generated/areas.json`
artifact, both test files, and the two fixture CSVs. I also ran read-only cross-checks:
data-wide reachability of the committed artifact (325/325 shops, 165/165 districts, 0 phantom
codes, all 13 leading-zero postcodes intact), byte-for-byte determinism via `--from-snapshot`,
`npx vitest run tests/areas.test.ts tests/pipeline.test.mjs` (23/23 pass), and `npx tsc -b`
(exit 0). No security vulnerabilities, injection sinks, dynamic regexes, or secrets were found;
the artifact is deterministic and all stated reachability invariants hold.

Despite green tests, three correctness/robustness defects remain. The most material is that the
D-06 fallback town extractor emits street and section names as searchable town labels for 10
committed records — the locked stop-list rule is only partially implemented. The byte gate also
runs *after* the generated files are written, so an over-budget build fails the command but
leaves the oversized artifacts on disk. Finally, one of the 16 snapshot states is absent from
the soft prefix-scoring table. None of these are caught by the current tests.

## Narrative Findings (AI reviewer)

## Warnings

### WR-01: Fallback town extractor emits street/section names as town labels (violates D-06)

**File:** `scripts/address-parse.mjs:50-53, 91-95` (evidence in `src/data/generated/areas.json:1`)

**Issue:** `FALLBACK_STOP` contains only `LOT, LOTUSS, PTD, PT, TB, NO, LEASE, BOX, CL, NT, LA,
CO, JALAN, TAMAN, PERSIARAN`, and the stop check at line 91 inspects **only `tokens[0]`**. Two
consequences: (a) common street/section markers `JLN`, `LEBUHRAYA`, `SEKSYEN`, `LORONG`, `OFF`,
`KOMPLEKS` are not stopped at all; (b) when a segment begins with a house/lot token such as
`B-634` or `B-999`, that token passes the `tokens[0]` check and is then silently dropped by the
`TOWN_WORD` filter at line 92, letting the *following* `JALAN` token survive into the label.
This contradicts locked decision D-06 ("stop-list that excludes street markers such as JALAN,
LOT, TAMAN and NO").

Confirmed in the committed artifact — 10 town records carry street/section labels:

```
jalan beserah|Pahang|Kuantan                 raw="JALAN BESERAH"              codes=4205
jln kapit by pass|Sarawak|Kapit               raw="JLN KAPIT BY PASS"          codes=1291
jln murai batu|Perlis|Padang Besar            raw="JLN MURAI BATU"             codes=22158
lebuhraya thean theik|Pulau Pinang|Timur Laut raw="LEBUHRAYA THEAN THEIK"     codes=12025
seksyen butterworth|Pulau Pinang|...          raw="Seksyen Butterworth"        codes=21077
seksyen wangsa maju|W.P. Kuala Lumpur|...     raw="SEKSYEN WANGSA MAJU"        codes=11622
kompleks taman selera tanjung|Terengganu|...  raw="KOMPLEKS TAMAN SELERA TANJUNG" codes=20876
off jalan klang lama|W.P. Kuala Lumpur|...    raw="OFF JALAN KLANG LAMA"       codes=11656
off jalan kuchai lama|W.P. Kuala Lumpur|...   raw="OFF JALAN KUCHAI LAMA"      codes=14824
k.c.l.d.jalan|Sarawak|Kota Padawan            raw="K.C.L.D.JALAN"              codes=18502
```

**Why it matters:** Phase 2 (`AREA-01`) will search by these normalized town keys and show the
`raw` label to users. A shop on "JALAN BESERAH" is indexed under a street, not a locality, so
searches for the actual town (e.g. `KUANTAN`) will not surface it through the town index. Shops
remain reachable via the district fallback, so this degrades search quality rather than losing
coverage — but the committed artifact is wrong and must be regenerated once the rule is fixed.
The fixture test only checks the happy-path `BATU PAHAT` fallback, so it does not catch this.

**Fix:** Expand `FALLBACK_STOP` to include the missing markers (`JLN`, `LEBUHRAYA`, `SEKSYEN`,
`LORONG`, `OFF`, `KOMPLEKS`, `B`), and reject a segment if *any* retained word is a stop word,
not just `tokens[0]`. Apply the check after the numeric/house-token filter so `B-634 JALAN
BESERAH` is rejected. Keep genuine locality prefixes (`BANDAR`, `KAMPUNG`, `BUKIT`) allowed.
Then regenerate `areas.json` via `npm run refresh-data -- --from-snapshot
src/data/generated/prices.json` and add fixture assertions for at least the `JALAN`/`SEKSYEN`
cases.

### WR-02: Combined byte ceiling is enforced after both artifacts are written

**File:** `scripts/refresh-data.mjs:375-381`

**Issue:** In `main()`, `writeFileSync(options.output, json, 'utf8')` and
`writeFileSync(areasPath, areasJson, 'utf8')` execute at lines 376–377; the
`if (combined > options.maxBytes) throw ...` check is at lines 379–381. When the ceiling is
breached, the command exits non-zero but has already overwritten the committed `prices.json`
and `areas.json` with the over-budget data. The `--from-snapshot` branch (lines 356–361)
correctly checks *before* writing, so the two paths behave inconsistently.

**Why it matters:** The stated purpose of the byte gate is to keep the committed snapshot
within the ~2 MiB offline budget and "fail loudly" rather than silently commit an oversized
artifact. Failing after the write leaves exactly the forbidden state on disk (dirty, over-budget
generated files) in a developer's working tree. The existing test only asserts that an error is
thrown, so it passes despite this behavior.

**Fix:** Move the `combined > options.maxBytes` check above `mkdirSync`/`writeFileSync` (compute
`bytes` and `areasBytes` from the strings first), so nothing is written when the gate trips:

```js
const bytes = Buffer.byteLength(json, 'utf8');
const areasBytes = Buffer.byteLength(areasJson, 'utf8');
const combined = bytes + areasBytes;
if (combined > options.maxBytes) {
  throw new Error(`generated data ${combined} bytes exceeds the ${options.maxBytes} byte offline budget`);
}
mkdirSync(dirname(options.output), { recursive: true });
writeFileSync(options.output, json, 'utf8');
writeFileSync(areasPath, areasJson, 'utf8');
printReport(...);
```

### WR-03: `STATE_PREFIX` omits `Pulau Pinang`, disabling a locked D-01 signal for that state

**File:** `scripts/address-parse.mjs:31-47` (used at `scripts/address-parse.mjs:125-127`)

**Issue:** `prices.json` contains 16 states including `Pulau Pinang`, but the soft prefix table
defines entries for only 15 — there is no `Pulau Pinang` key. `prefixAgrees()` therefore always
returns `false` for every Penang candidate (the `?? []` fallback at line 126), so one of the
three D-01 scoring signals never fires for that state. Current Penang addresses contain no
standalone 5-digit runs (verified: 10 premises, 0 runs), so today's `areas.json` is unaffected;
this is a latent defect that will surface on the next data refresh.

**Why it matters:** D-01 requires scoring against "state-prefix sets". With the entry missing, a
future Penang address containing both a lot identifier and a real postcode loses the prefix
tie-breaker and is more likely to be assigned the wrong postcode under the D-02 "last plausible"
rule. The omission is silent — no error, no test failure.

**Fix:** Add the state's postcode ranges to the table:

```js
Pulau Pinang: ['10', '11', '12', '13', '14'],
```

and consider a test that iterates over every `state` in the committed snapshot and asserts each
has a `STATE_PREFIX` entry, so future states cannot silently lose the signal.

## Info

### IN-01: `printReport` takes seven positional parameters, three of them adjacent byte counts

**File:** `scripts/refresh-data.mjs:312`

**Issue:** `printReport` accepts a destructured result plus six positional scalars, four of which
are numeric size values in sequence (`bytes, areasPath, areasBytes, combined, maxBytes`). This is
easy to misorder during maintenance and makes the call site at line 382 hard to read. It is a
maintainability smell, not a runtime bug — all values are currently supplied in the correct
order.

**Fix:** Pass a single options/context object (e.g. `printReport(result, { output, areasPath, bytes, areasBytes, combined, maxBytes })`), or compute the byte values inside the function from the payload and areas object.

---

_Reviewed: 2026-11-27T05:08:46Z_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: standard_
