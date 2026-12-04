# Phase 1: Build-Time Area Index Pipeline - Research

**Researched:** 2026-11-27
**Domain:** Offline-first PWA — build-time derivation of a validated postcode/town/district area index from free-text Malaysian shop addresses
**Confidence:** MEDIUM (stack and architecture HIGH from primary repo files; postcode-prefix heuristics LOW — external references must be spiked against the snapshot)

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

Verbatim from `.planning/phases/01-build-time-area-index-pipeline/01-CONTEXT.md` `<decisions>`:

#### Postcode validation

- **D-01:** Score every 5-digit candidate with multiple signals — state-prefix sets, town adjacency, position in the address — and reject tokens preceded by LOT/PTD/PT/TB markers. — **Reversibility:** costly — the parser output feeds the committed area index and its invariant tests; changing the rule requires regenerating both.
- **D-02:** When an address contains both a lot number and a real postcode, prefer the last plausible token adjacent to a town name (the `LOT ... POSTCODE TOWN` pattern). — **Reversibility:** costly — changes which postcode a shop is indexed under, requiring a full index rebuild and fixture updates.
- **D-03:** If a validated postcode's prefix disagrees with the shop's recorded state, keep the postcode and treat the source state/district as authoritative context; cross-border prefixes stay searchable. — **Reversibility:** reversible — affects labels and context, not the address data itself.
- **D-04:** Keep postcodes as 5-character strings everywhere; normalize a 1–5 digit numeric query with `padStart(5, '0')` so `01000` round-trips. — **Reversibility:** costly — a later switch to numeric storage would require regenerating the index and migrating any saved area references.

#### Town extraction

- **D-05:** For addresses with a validated postcode, the searchable town is the locality token adjacent to that postcode (e.g. `81900 KOTA TINGGI` → `KOTA TINGGI`). — **Reversibility:** costly — changes town labels across the index and its tests.
- **D-06:** For addresses without a postcode, derive the town from the last locality token before the state, using a stop-list that excludes street markers such as JALAN, LOT, TAMAN and NO. — **Reversibility:** costly — affects the town entries for roughly 178 shops.
- **D-07:** Key town records by the tuple (normalized town, state, district) so repeated town names stay distinct. — **Reversibility:** costly — key format is referenced by the index and will be referenced by saved selections in a later phase.
- **D-08:** Normalize town names for matching (case, whitespace, NFKD) but preserve the raw address-derived token for display. — **Reversibility:** reversible — presentation and search normalization can be changed independently of the stored record.

### the agent's Discretion

Verbatim from CONTEXT.md:

> Index record shape, stable key formatting for postcode/town/district entries, shop coverage per area and the exact size-gate threshold were offered as discussion areas but not selected. The planner has discretion within the locked constraints: offline-first, no runtime parsing, no new runtime dependencies, CC BY 4.0 attribution, and a snapshot within the ~2 MB budget.

### Deferred Ideas (OUT OF SCOPE)

Verbatim from CONTEXT.md `<deferred>`:

> None — discussion stayed within phase scope. Index shape/keys and coverage/size policy were explicitly offered but not selected for discussion and are left to the planner's discretion under the locked constraints.

</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| AREA-02 | "The parser validates 5-digit address tokens against state/positional evidence, rejects lot/PTD identifiers, and preserves leading zeros (e.g. `01000`)" | Candidate-scoring design in Pattern 2; leading-zero and marker data in Common Pitfalls 1–3; spike counts below; fixture/invariant tests in Validation Architecture. |
| DATA-01 | "The area index is derived at build time from shop addresses, bundled as a compact artifact, and precached for offline use" | Pattern 1 (extend `scripts/refresh-data.mjs`), Pattern 3 (stable keys + byte gate), artifact shape recommendation, Environment Availability (no new deps; existing SW precaches imported JSON). |

</phase_requirements>

## Summary

This phase adds a **build-time derivation step** to an already-validated pipeline; it does not introduce a runtime feature. The repo already has a deterministic Node ESM CLI (`scripts/refresh-data.mjs`) that reads three local PriceCatcher CSVs and writes a committed compact snapshot `src/data/generated/prices.json` (1,698,695 bytes, 325 shops, 16 states, 165 districts) `[VERIFIED: src/data/generated/prices.json:1; node analysis 2026-11-27]`. The correct move is to extend that CLI with pure helpers that parse each shop's free-text `address` into postcode/town/district records and emit a second committed artifact (recommended: `src/data/generated/areas.json`) holding postcode strings, normalized+raw town labels, and `premiseCode` references — never duplicated address strings `[VERIFIED: scripts/refresh-data.mjs:3-12,264-273 — verbatim quote in Pattern 1]`.

Primary-data analysis establishes exactly why the locked rules are needed. Of 325 addresses, **145 contain a standalone `\b\d{5}\b` run** (163 standalone runs, 134 distinct); **12 addresses contain more than one**; **13 leading-zero postcodes** exist (`01000` through `09100`) and all are genuine (Perlis/Kedah); **22 five-digit runs are immediately preceded by a LOT/PTD/PT/TB/NO/LEASE marker**, and additional runs are preceded by `BOX`, `CL`, `NT`, `LA`, `CO.NO.`, or a GST/company-registration number `[VERIFIED: src/data/generated/prices.json — node analysis 2026-11-27]`. Addresses also mix in embedded digit strings (GPS coordinates, 6–10 digit land/company IDs) that a naive `/\d{5}/` scan would misread. A spike simulation of the locked rules estimates ~132 shops get a validated postcode and ~193 fall back to district, with ~106 distinct postcodes and ~105 distinct `(town, state, district)` tuples — treat these as planning estimates, not acceptance numbers; lock exact counts in tests `[VERIFIED: src/data/generated/prices.json — spike simulation using locked rules, 2026-11-27]`.

**Primary recommendation:** Add two dependency-free Node helpers (`scripts/address-parse.mjs`, `scripts/area-index.mjs`), call them from `buildSnapshot()` in `refresh-data.mjs`, and emit a committed `areas.json` whose keys are stable and whose values reference `premiseCode`s. Store postcodes only as 5-character strings; store towns as `(normalized, state, district)` tuple keys with the raw token preserved for display. Put a hard byte ceiling on the combined generated data, and extend `tests/pipeline.test.mjs` with realistic messy fixtures plus a data-wide invariant test for 325-shop / 165-district reachability. Do not create runtime search code in this phase — Phase 2 owns `src/lib/areas.ts`.

## Architectural Responsibility Map

This project has no SSR or backend tier; build-time scripts occupy the data/storage tier and the committed JSON occupies the static tier `[VERIFIED: AGENTS.md:190-224]`.

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Postcode candidate scoring, lot/PTD rejection, town extraction | Database / Storage (build-time Node ESM scripts) | — | Operates only on the committed snapshot at build time; deterministic, auditable, never shipped to the browser |
| Area index artifact (`areas.json`) + byte gate | CDN / Static (committed generated JSON) | Browser / Client (Phase 2 consumes it) | Imported into the Vite bundle, so the existing `vite-plugin-pwa` service worker precaches it automatically; no SW config change |
| Stable keys / normalization contract (`normalized`, raw, tuple) | Database / Storage (artifact schema) | Browser / Client (shared types in `src/lib/types.ts`) | Keys must be fixed here because saved area references in later phases depend on them |
| Reachability + determinism invariants | Database / Storage (test harness) | — | Data-wide assertions run on Node/Vitest against the real snapshot, not mocks |
| Runtime search / UI picker | Browser / Client | — | **Out of scope for Phase 1**; only the data contract is defined here |

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Node.js built-ins (`node:fs`, `node:path`) | v24.22.3 in env; README floor 24+ | Extend `buildSnapshot()` to read/write generated JSON | Already used by `scripts/refresh-data.mjs`; no new package `[VERIFIED: AGENTS.md:36-40,62]` |
| Plain ESM `.mjs` helpers | ES2022 (`"type": "module"`) | `address-parse.mjs` (pure scoring/extraction), `area-index.mjs` (build/serialize) | Same pattern as `scripts/csv.mjs`; no transpilation, no bundling of scripts `[VERIFIED: AGENTS.md:29,92]` |
| Committed JSON artifact | `src/data/generated/prices.json` today; proposed `areas.json` | Offline-ready index, imported once by Phase 2 | Snapshot is deliberately committed and SW-precached `[VERIFIED: AGENTS.md:32,72]` |
| `node:test` + `node:assert/strict` (aliased to Vitest `it`) | Node 24 / Vitest 5.1.2 | Fixture and invariant tests | Existing harness runs the same file under both runners `[VERIFIED: tests/pipeline.test.mjs:1-15]` |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `scripts/csv.mjs` `parseCsv` | local, dependency-free | Read fixture CSVs in pipeline tests | Already imported by `tests/pipeline.test.mjs:7` `[VERIFIED: scripts/csv.mjs:1-6]` |
| TypeScript `strict` interfaces in `src/lib/types.ts` | 7.0.2 | Define the index data contract for Phase 2 | Optional but recommended: additive interface, no runtime code `[VERIFIED: AGENTS.md:28,103]` |
| `String.prototype.normalize('NFKD')` + diacritic stripping | ES2015+ built-in | Town normalization per D-08 | `[ASSUMED]` — standard built-in; not verified via Context7 this session (tool unavailable) |
| `vite-plugin-pwa` | 2.0.0 | Precache the new JSON via existing `registerType: 'autoUpdate'` | No config change needed; adding a second imported JSON is automatically precached `[VERIFIED: vite.config.ts:5-24]` |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Build-time plain-Node parser | Runtime geocoder / postcode API | Breaks offline-first; source has no coordinates; rejected by locked constraints `[CITED: .planning/research/STACK.md:98-99]` |
| Hardcoded ~16-entry state→prefix table as a *soft* signal | Full Malaysian postcode gazetteer dataset | Adds bytes, licence and a new source; unnecessary for 325 shops `[CITED: .planning/research/STACK.md:99]` |
| `premiseCode` references in the index | Duplicated address/price strings | Duplicated strings blow the ~2 MB budget and drift from `prices.json` `[CITED: .planning/research/SUMMARY.md:19,93]` |
| String postcodes | Number postcodes | `Number('01000') === 1000`; destroys leading zeros (D-04) `[CITED: .planning/research/PITFALLS.md:41-55]` |
| Fixture + data-wide invariants | Mock-based unit tests only | Mocks cannot prove all 325 shops / 165 districts remain reachable `[VERIFIED: tests/coverage.test.ts:20-38]` |

**Installation:** None. This phase adds **no packages** — every tool is a Node built-in or already installed. `[VERIFIED: package.json dependencies + AGENTS.md:55-63]`

**Version verification:** No package is installed or upgraded, so the registry check is not applicable. Toolchain already verified in this session: `node --version` → `v24.22.3`, `npm --version` → `11.19.1`, `npm test` → 114/114 passing `[VERIFIED: shell probes 2026-11-27]`.

## Package Legitimacy Audit

**Not applicable — this phase installs no external packages.** The locked discretion explicitly forbids new runtime dependencies; all work uses Node built-ins and already-installed dev tooling. No `package-legitimacy check`, `npm view`, or postinstall scan is required because nothing is added to `package.json`. `[VERIFIED: AGENTS.md:11-19,55-63]`

| Package | Registry | Age | Downloads | Source Repo | Verdict | Disposition |
|---------|----------|-----|-----------|-------------|---------|-------------|
| *(none)* | — | — | — | — | — | No new packages |

**Packages removed due to SLOP verdict:** none
**Packages flagged as suspicious SUS:** none

## Architecture Patterns

### System Architecture Diagram

```text
  build-time (npm run refresh-data)          committed data          browser bundle
  ─────────────────────────────────          ───────────────         ────────────────
  local CSVs                                  prices.json ──import──> App/state (existing)
      │  scripts/csv.mjs (parseCsv)                │
      ▼                                            │
  buildSnapshot()  (refresh-data.mjs)              │
      ├── filter halal/grocery, rank 2 per district ┘
      ├── premise.address  ──►  address-parse.mjs  [NEW, pure]
      │                          · find standalone 5-digit candidates
      │                          · reject LOT/PTD/PT/TB/BOX/CL/NT/LA markers
      │                          · score prefix + town adjacency + position
      │                          · extract town token (raw + normalized)
      │                          · fallback: last locality before state, stop-list
      ▼                                            │
  area-index.mjs  [NEW, pure]  ──►  areas.json ────┼──import──> (Phase 2) src/lib/areas.ts
      · postcode record: key = 5-char string       │              ranked search, no parsing
      · town record: key = normalizedTown|state|district
      · district record: key = state|district (covers all 325 shops)
      · byte gate: fail loudly if > cap
      · sorted keys, no wall-clock timestamp => deterministic
      │                                            │
      ▼                                            ▼
  printReport() stdout: parse stats, reachability, size   vite-plugin-pwa precaches both JSONs
      │
      ▼
  tests/pipeline.test.mjs (fixtures) + tests/areas.test.ts (data-wide invariants)
```

### Recommended Project Structure

```text
scripts/
├── refresh-data.mjs        # extend buildSnapshot() to call the two helpers; add flags if needed
├── address-parse.mjs       # NEW: pure candidate scoring + town extraction (no fs, no I/O)
├── area-index.mjs          # NEW: build records from premises, stable keys, byte gate
├── csv.mjs                 # unchanged
└── fixtures/pricecatcher/  # extend lookup_premise.csv with realistic messy addresses
src/
├── data/generated/
│   ├── prices.json         # unchanged shape
│   └── areas.json          # NEW: committed, generated (do not hand-edit)
└── lib/
    └── types.ts            # additive AreaIndex types (contract for Phase 2)
tests/
├── pipeline.test.mjs       # extend: fixture CLI tests for parser/index invariants
└── areas.test.ts (or .mjs) # NEW: data-wide 325-shop / 165-district reachability
```

### Pattern 1: Extend the existing build-time snapshot pipeline

**What:** Derive the index inside the same `buildSnapshot()` call that already produces `prices.json`, from the same `premises` map, and emit the new artifact in `main()` next to the existing write. **When to use:** always — a second CLI invocation would risk index/snapshot drift.

Verbatim source of the values used below — `[VERIFIED: scripts/refresh-data.mjs:60-65]`:

> ```
>   const options = {
>     'input-dir': join(process.cwd(), 'data', 'pricecatcher'),
>     output: join(process.cwd(), 'src', 'data', 'generated', 'prices.json'),
>     'window-days': '30',
>   };
> ```

Verbatim write pattern — `[VERIFIED: scripts/refresh-data.mjs:313-320]`:

> ```
> function main() {
>   const options = parseArgs(process.argv.slice(2));
>   const result = buildSnapshot(options);
>   const json = JSON.stringify(result.payload);
>   mkdirSync(dirname(options.output), { recursive: true });
>   writeFileSync(options.output, json, 'utf8');
>   printReport(result, options.output, Buffer.byteLength(json, 'utf8'));
> }
> ```

**Example (shape only — new values are recommendations, not repo facts):**

```js
// Recommendation: keep derivation pure, I/O in refresh-data.mjs only.
import { deriveAreaIndex } from './area-index.mjs';

// inside buildSnapshot(), after `selected` is assembled:
const areas = deriveAreaIndex(selected); // selected = the 325 committed premises

// in main(), mirror the existing write and gate the combined bytes:
const areasJson = JSON.stringify(areas);
writeFileSync(areaIndexPath, areasJson, 'utf8');
```

### Pattern 2: Multi-signal candidate scoring (D-01, D-02, D-03)

**What:** Score every standalone 5-digit candidate; never take the first match. **When to use:** for every address with a 5-digit run, including addresses with multiple runs.

Signals, ordered by the locked decisions:
1. **Reject** a candidate whose immediately preceding token is a land/identifier marker. Verified from primary data: `LOT`, `PTD`, `PT`, `TB`, `NO`, `LEASE` appear before 22 runs; `BOX`, `CL`, `NT`, `LA`, `CO.NO.` add more `[VERIFIED: src/data/generated/prices.json — node analysis 2026-11-27]`.
2. **Reject** runs embedded in a longer numeric string (company reg, GST, GPS coordinates, 6–10 digit land IDs). Use word boundaries, not a bare `/\d{5}/`. `[VERIFIED: primary-data analysis — 191 raw runs vs 163 standalone runs]`
3. **Strong positive:** followed (optionally across a comma/whitespace separator) by an uppercase locality token before the next comma. Verified edge case: `82000, JOHOR` and `68100, BATU CAVES` have a comma between postcode and town `[VERIFIED: src/data/generated/prices.json:1]`.
4. **Positive:** prefix agrees with the shop's recorded state — but **soft only**. Wikipedia confirms boundaries cross state borders and that KL-range codes cover Selangor addresses `[CITED: https://en.wikipedia.org/wiki/Postal_codes_in_Malaysia, last edited 2026-10-04]`. Per D-03, keep the postcode and trust source `state`/`district` on mismatch.
5. **Choose the last plausible town-adjacent candidate** when several survive (D-02). No `POSKOD`/`KOD POS` label exists in any of the 325 addresses, so do not rely on an explicit label signal `[VERIFIED: src/data/generated/prices.json — node analysis 2026-11-27]`.

**Example (recommendation — rule shape, not a verbatim repo value):**

```js
const STANDALONE_FIVE = /\b\d{5}\b/g;
const IDENTIFIER_MARKER = /^(LOT|LOTUSS|PTD|PT|TB|NO|LEASE|BOX|CL|NT|LA)\b\.?$/i;
// Reject on marker; score +2 town-adjacent, +1 state-prefix match, +1 near end;
// keep the last candidate above threshold. Never Number() the token.
```

### Pattern 3: Stable tuple keys, raw/normalized duality, and a loud byte gate

**What:** Postcode keys are the 5-character string itself. Town keys are the tuple `(normalizedTown, state, district)` per D-07. District-fallback keys are `state|district` and cover all 325 shops / 165 districts. **When to use:** always — later phases persist these keys.

Normalization per D-08: uppercase/case-fold, collapse whitespace, NFKD + strip combining marks. Preserve the address-derived token (minus trailing punctuation) as the display label. `[ASSUMED]` for the NFKD mechanics (built-in knowledge, Context7 unavailable).

**Critical determinism detail:** the existing snapshot writes `"generatedAt":"2026-11-26T09:16:06.470Z"` into `meta` `[VERIFIED: src/data/generated/prices.json:1]`. Do **not** copy a wall-clock timestamp into `areas.json`, or byte-for-byte determinism tests will fail on every rebuild. Use a fixed `schemaVersion` instead (recommendation).

Byte gate: after writing, assert combined generated data stays under the ~2 MB budget and throw on breach, matching the existing `printReport()` byte accounting `[VERIFIED: scripts/refresh-data.mjs:310]`. The current snapshot is ~1.7 MB, leaving ample headroom for a few hundred `premiseCode` references `[VERIFIED: AGENTS.md:15,32]`.

### Anti-Patterns to Avoid

- **Parsing addresses in React/`.tsx` or in `src/lib/areas.ts`** — reintroduces runtime work and contradicts DATA-01; the index must already contain every answer.
- **"First 5-digit token wins"** — 20 lot/PTD identifiers and 12 multi-run addresses make this wrong `[CITED: .planning/research/STACK.md:58-60]`.
- **Number-typed postcodes** — destroys `01000` (D-04).
- **Bare town name as a key** — collisions across districts/states; use the tuple (D-07).
- **Duplicating address strings into the index** — size blowout and drift; reference `premiseCode`.
- **Silently truncating coverage to cut bytes** — every shop must stay reachable via at least its district.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| CSV reading | A new CSV parser | `scripts/csv.mjs` `parseCsv` | Already handles quoted commas, doubled quotes, CRLF, BOM `[VERIFIED: scripts/csv.mjs:1-6; tests/pipeline.test.mjs:37-42]` |
| Malaysian postcode gazetteer | Downloaded full dataset or geocoder | 16-entry soft prefix table from the cited Wikipedia ranges | 325 shops; cross-border caveat means even a full gazetteer would not be authoritative `[CITED: .planning/research/STACK.md:98-99]` |
| Fuzzy/typo-tolerant search | Fuse.js / MiniSearch in this phase | Nothing — Phase 2 uses plain ranked prefix/substring matching | Dataset is a few hundred strings; typo tolerance is v2/AREA-05 `[CITED: .planning/research/STACK.md:20,28-30]` |
| Byte accounting | New size library | `Buffer.byteLength(json, 'utf8')` | Already used by `printReport()` `[VERIFIED: scripts/refresh-data.mjs:310]` |
| JSON serialization | Custom writer | `JSON.stringify` + `writeFileSync` | Existing deterministic pattern `[VERIFIED: scripts/refresh-data.mjs:316-318]` |

**Key insight:** the hard part is not parsing — it is *deciding when not to trust a candidate*. Every shortcut that grabs the first 5-digit run converts a land identifier into a phantom area and destroys user trust.

## Common Pitfalls

### Pitfall 1: Bare `\d{5}` scan creates phantom postcodes

**What goes wrong:** company registration numbers, GST numbers, GPS coordinates, land IDs (`CL 105329008`, `NT 133026954`) and lot numbers become selectable areas. **Why it happens:** Malaysian addresses freely mix numeric identifiers with postcodes; there is no labelled postcode column `[VERIFIED: AGENTS.md:14]`. **How to avoid:** standalone-token regex, marker rejection, town adjacency, soft prefix check per Pattern 2. **Warning signs:** distinct postcode count near 134 raw runs rather than ~106 plausible areas.

### Pitfall 2: Leading-zero coercion

**What goes wrong:** `01000 KANGAR` becomes `1000`, breaking display, matching and dedup (D-04). **Why it happens:** `Number()`/`parseInt()` on address or query tokens. **How to avoid:** postcodes stay strings; numeric query normalized with `padStart(5, '0')`. **Warning signs:** any postcode rendered with fewer than 5 characters. Verified genuine leading-zero postcodes in the snapshot: `01000, 02600, 05150, 05400, 06000, 06300, 06400, 06700, 06900, 07000, 08800, 09000, 09100` `[VERIFIED: src/data/generated/prices.json — node analysis 2026-11-27]`.

### Pitfall 3: Treating the state prefix as a bijection

**What goes wrong:** cross-border postcodes get dropped or relabelled. Wikipedia explicitly notes postcode boundaries cross state borders; e.g. KL-range codes cover Selangor areas `[CITED: https://en.wikipedia.org/wiki/Postal_codes_in_Malaysia]`. The snapshot contains apparent mismatches (e.g. a Kedah prefix `15` appears in Perak addresses, `50/52` in Terengganu) `[VERIFIED: src/data/generated/prices.json — node analysis 2026-11-27]`. **How to avoid:** D-03 — keep the postcode, trust source state/district, prefix is a score input only.

### Pitfall 4: "Last token wins" instead of "last *plausible* token"

**What goes wrong:** a second lot/PO-box 5-digit run at the end of an address overrides the real postcode. Verified decoy: `P.O. BOX 81995, 87029 WP LABUAN, P.O. BOX 81995` — the real postcode is `87029`, but a naive last-match picks `81995` `[VERIFIED: src/data/generated/prices.json:1]`. **How to avoid:** reject markers first, then choose the last town-adjacent survivor (D-02).

### Pitfall 5: Town token extraction stops at the first word

**What goes wrong:** `81900 KOTA TINGGI` indexes as `KOTA` instead of `KOTA TINGGI`; `05150 ALOR SETAR` becomes `ALOR`. **How to avoid:** collect tokens to the next comma, then strip a trailing state suffix (JOHOR, KEDAH DARUL AMAN, W.P. LABUAN, etc.) and trailing punctuation (`95800 ENGKILILI.`). **Warning signs:** single-word town labels in the generated artifact. `[VERIFIED: primary-data analysis of address strings]`

### Pitfall 6: Runtime parsing / network creep

**What goes wrong:** a well-meaning Phase 2 helper re-parses `address` in the browser, or a lookup fetches a postcode API. **How to avoid:** Phase 1 emits only the index; assert in tests that no `fetch(` / `address` parse appears in `src/lib/areas.ts` (Phase 5 owns the full network invariant) `[CITED: .planning/REQUIREMENTS.md:26 DATA-02]`. **[ASSUMED]** — the negative assertion is a proposed test, not existing code.

### Pitfall 7: Unreachable shops / districts

**What goes wrong:** the ~193 shops with no validated postcode vanish from search. **How to avoid:** district-fallback record for every one of the 165 `state|district` pairs; a data-wide invariant mirrors `tests/coverage.test.ts`'s `expect(districts).toBe(165)` `[VERIFIED: tests/coverage.test.ts:20-38]`.

### Pitfall 8: Non-deterministic artifact

**What goes wrong:** rebuilds change keys/labels or bytes, breaking previously saved selections and determinism tests. **How to avoid:** sort all keys, no wall-clock timestamp, stable delimiter, fixed schema version. `[VERIFIED: AGENTS.md:70; .planning/research/SUMMARY.md:19]`

### Pitfall 9: Size blowout

**What goes wrong:** index duplicates addresses/items and breaches ~2 MB. **How to avoid:** `premiseCode` references only; hard byte gate in `refresh-data.mjs` that fails the command. `[VERIFIED: AGENTS.md:15,32; scripts/refresh-data.mjs:310]`

## Code Examples

Verified patterns from this repo (no external docs were reachable this session; WebSearch returned HTTP 402 and Context7/`ctx7` were unavailable — see Sources):

### Fixture-driven CLI test harness (extend this, don't replace it)

```js
// Source: tests/pipeline.test.mjs:1-15 (verbatim structure)
// Harness alias: node --test uses node:test, npm test (vitest run) also loads this file.
const test = process.env.VITEST ? vitestIt : nodeTest;
const output = '/tmp/opencode/meal-planner-prices-test.json';
execFileSync(process.execPath, ['scripts/refresh-data.mjs',
  '--input-dir', 'scripts/fixtures/pricecatcher', '--output', output, '--window-days', '30']);
const data = JSON.parse(readFileSync(output, 'utf8'));
```
`[VERIFIED: tests/pipeline.test.mjs:1-15 — path verbatim: "/tmp/opencode/meal-planner-prices-test.json"]`

### Existing snapshot shape the index must reference

```ts
// Source: src/lib/types.ts:115-123 (verbatim)
export interface PriceData {
  meta: {
    generatedAt: string;
    sourceDates: string[];
    sourceUrls: string[];
    license: string;
  };
  states: Record<string, Record<string, PremisePrice[]>>;
}
```
`[VERIFIED: src/lib/types.ts:115-123]`

`PremisePrice` carries `premiseCode: number`, `premise`, `address`, `premiseType`, `asOf`, `items` `[VERIFIED: src/lib/types.ts:106-113]` — the index needs only `premiseCode` back-references.

### Data-wide invariant style (mirror for area reachability)

```ts
// Source: tests/coverage.test.ts:20-38 (pattern, abbreviated)
let districts = 0;
for (const [state, byDistrict] of Object.entries(data.states)) {
  for (const district of Object.keys(byDistrict)) {
    districts += 1;
    // ... assert behavior here ...
  }
}
expect(districts).toBe(165);
```
`[VERIFIED: tests/coverage.test.ts:20-38]`

### Normalization sketch (design proposal, not verified repo code)

```js
// [ASSUMED] — standard ES built-ins; Context7 unavailable this session.
function normalizeTown(raw) {
  return raw.normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}
```
Keep `raw` (trailing punctuation trimmed) as the display label per D-08.

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| State/district dropdown or runtime geocoder | Build-time derived, searchable postcode/town index with district fallback | Locked in PROJECT.md/REQUIREMENTS.md before this increment `[VERIFIED: AGENTS.md:9-19]` | Offline, no backend, no coordinates needed |
| First 5-digit token as postcode | Multi-signal scoring with lot/PTD rejection | Phase 1 decisions D-01/D-02 | Avoids phantom areas from 20+ identifier tokens |
| Number postcodes | 5-char strings with `padStart` normalization | Phase 1 decision D-04 | `01000` round-trips |
| Bare town key | `(normalized town, state, district)` tuple | Phase 1 decision D-07 | Same-named towns stay distinct |

**Deprecated/outdated:** runtime postcode lookup services and generic NLP/libpostal-style parsers — rejected as offline-breaking and wrong-shaped for 325 rows `[CITED: .planning/research/STACK.md:109-112]`.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | `String.prototype.normalize('NFKD')` + combining-mark strip is the right town normalization for these Malaysian town tokens | Pattern 3, Code Examples | Minor — tokens are mostly ASCII uppercase; normalization is a no-op, but planner should confirm no diacritics are lost from raw display |
| A2 | Spike estimates (~132 postcode shops / ~193 fallback / ~106 postcodes) approximate the final implementation | Summary, Pitfall 7 | Medium — exact counts will differ with scoring details; do not hard-code them as acceptance criteria until tests run |
| A3 | The Wikipedia state→prefix ranges are usable as a *soft* signal only | Pattern 2, Pitfall 3 | Medium — an authoritative Pos Malaysia gazetteer would change scores; D-03 keeps cross-border codes searchable regardless |
| A4 | Adding a second imported JSON is precached by the existing `vite-plugin-pwa` config with no change | Standard Stack, Architecture Map | Low — Phase 5 has an explicit offline/no-network gate that will catch it |
| A5 | Proposed `areas.json` filename, key delimiter and `schemaVersion` field are acceptable to the planner | Pattern 1/3, Project Structure | Low — these were explicitly left to planner discretion; only stability across rebuilds is locked |

## Open Questions (RESOLVED)

1. **Exact byte threshold and whether it gates `prices.json` alone or combined generated data.**
   - What we know: current snapshot is ~1.7 MB; constraint is "~2 MB" `[VERIFIED: AGENTS.md:15,32]`; `printReport` already prints bytes `[VERIFIED: scripts/refresh-data.mjs:310]`.
   - What's unclear: planner discretion (explicitly deferred in CONTEXT.md).
   - Recommendation: gate combined `prices.json` + `areas.json` at 2 × 1024 × 1024 bytes; throw with the measured size.
   - **RESOLVED:** Adopted by Plan 01 task 1 (`MAX_GENERATED_BYTES = 2 * 1024 * 1024`) and Plan 02 task 2 (combined `--max-bytes` gate over both artifacts); Plan 03 task 1 re-checks the committed pair stays under 2 MiB. No open question remains.

2. **How much shop coverage per area the index should expose.**
   - What we know: `PREMISES_PER_DISTRICT = 2` in the current snapshot `[VERIFIED: scripts/refresh-data.mjs:56 — verbatim: "const PREMISES_PER_DISTRICT = 2;"]`; more shops per area is v2/DATA-03 `[VERIFIED: .planning/REQUIREMENTS.md:48]`.
   - What's unclear: whether Phase 1 should index per-postcode shop lists beyond referencing existing `premiseCode`s.
   - Recommendation: index exactly the 325 committed premises; do not change `PREMISES_PER_DISTRICT` in this phase.
   - **RESOLVED:** Plans 01–03 index exactly the 325 committed premises and leave `PREMISES_PER_DISTRICT = 2` unchanged (explicit in Plan 02 task 2 action); Plan 03 task 1 verifies premises=325 and districts=165 with each premise covered by its own district record. No open question remains.

3. **Whether to add TypeScript `AreaIndex` interfaces to `src/lib/types.ts` in Phase 1.**
   - What we know: types.ts holds all shared shapes `[VERIFIED: AGENTS.md:103]`; Phase 2 will consume the index.
   - What's unclear: whether the planner wants the contract typed before or with Phase 2.
   - Recommendation: add additive interfaces in Phase 1; no runtime code, zero risk to the 114 tests.
   - **RESOLVED:** Plan 01 task 2 adds the additive, type-only `AreaIndex` interfaces (`AreaIndexMeta`, `PostcodeArea`, `TownArea`, `DistrictArea`, `AreaIndex`) to `src/lib/types.ts`; Plan 03 task 2 consumes them via `import type` in `tests/areas.test.ts`. No open question remains.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | Data pipeline + pipeline tests | ✓ | v24.22.3 (README floor 24+) | — |
| npm / `npm test` | Vitest harness, build | ✓ | 11.19.1 / Vitest 5.1.2 | — |
| Local PriceCatcher CSVs | `npm run refresh-data` | ✗ (expected — raw CSVs are never committed) | — | Committed `prices.json` snapshot is the source for Phase 1 derivation; pipeline fixtures cover CLI tests |
| External geocoder / postcode API | — | Not required (locked out) | — | — |
| Context7 / WebSearch | External doc lookup | ✗ (WebSearch HTTP 402; no `ctx7`, no MCP) | — | Primary repo files + prior canonical research docs; external prefix table cited with LOW confidence |

**Missing dependencies with no fallback:** none. Phase 1 is code/config-only over committed data.
**Missing dependencies with fallback:** raw CSVs absent → derive from committed `prices.json`; external docs unreachable → repo-grounded research.

Step 2.6 note: probes run this session — `node --version`, `npm --version`, `npm test` (114/114 passed). `[VERIFIED: shell probes 2026-11-27]`

## Validation Architecture

`workflow.nyquist_validation` is explicitly `true` `[VERIFIED: .planning/config.json:21-25 — verbatim: "\"nyquist_validation\": true,"]`. Section included.

### Test Framework

| Property | Value |
|----------|-------|
| Framework | Vitest 5.1.2 + `node:test` alias for `tests/pipeline.test.mjs` |
| Config file | `vite.config.ts` (`test.environment: 'jsdom'`, `setupFiles: ['tests/setup.ts']`) `[VERIFIED: vite.config.ts:25-28]` |
| Quick run command | `npm test -- tests/pipeline.test.mjs` (~1s) |
| Full suite command | `npm test` (114 tests, ~6s) `[VERIFIED: shell probe 2026-11-27]` |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| AREA-02 | Rejects lot/PTD/PT/TB/BOX marker-preceded 5-digit runs | unit (fixture) | `npm test -- tests/pipeline.test.mjs` | ❌ Wave 0 — extend `tests/pipeline.test.mjs` |
| AREA-02 | Preserves `01000` as a 5-char string; numeric query `1000` pads back | unit (fixture + invariant) | `npm test -- tests/pipeline.test.mjs` | ❌ Wave 0 |
| AREA-02 | Picks `81900 KOTA TINGGI` over `LOT 37087` (D-02) | unit (fixture) | `npm test -- tests/pipeline.test.mjs` | ❌ Wave 0 |
| AREA-02 | Cross-border prefix keeps postcode, source state/district authoritative (D-03) | unit (fixture) | `npm test -- tests/pipeline.test.mjs` | ❌ Wave 0 |
| DATA-01 | Index derived at build time, committed, no runtime parse | integration (CLI output assertion) | `npm test -- tests/pipeline.test.mjs` | ❌ Wave 0 |
| DATA-01 | All 325 shops + 165 districts reachable via postcode/town/district | data-wide invariant | `npm test -- tests/areas.test.ts` | ❌ Wave 0 |
| DATA-01 | Byte gate fails loudly above cap | unit (CLI) | `npm test -- tests/pipeline.test.mjs` | ❌ Wave 0 |
| DATA-01 | Deterministic keys across two rebuilds | unit (CLI) | `npm test -- tests/pipeline.test.mjs` | ❌ Wave 0 |
| DATA-01 | No new packages / no runtime network introduced | manual + Phase 5 gate | `npm test` (full suite) | ✅ existing `tests/smoke.test.ts` + Phase 5 |

### Sampling Rate

- **Per task commit:** `npm test -- tests/pipeline.test.mjs`
- **Per wave merge:** `npm test`
- **Phase gate:** Full suite green (114 existing + new tests) before `/gsd-verify-work`; note the carried concern to spike the parser against the 145 real 5-digit addresses before locking rules `[VERIFIED: .planning/STATE.md:71-75]`.

### Wave 0 Gaps

- [ ] `scripts/fixtures/pricecatcher/lookup_premise.csv` — add addresses with lot+postcode, leading-zero postcode, marker-only, P.O. BOX decoy, comma-separated town `[VERIFIED: current fixture has only 3 plain addresses — scripts/fixtures/pricecatcher/lookup_premise.csv:1-4]`
- [ ] `tests/pipeline.test.mjs` — parser/index fixture assertions, byte-gate, determinism
- [ ] `tests/areas.test.ts` (or `.mjs`) — data-wide reachability mirroring `tests/coverage.test.ts`
- [ ] `scripts/address-parse.mjs` + `scripts/area-index.mjs` — new pure helpers (implementation, not test infra)
- [ ] Framework install: none needed

## Security Domain

`security_enforcement` is `true`, `security_asvs_level` is `1`, `security_block_on` is `"high"` `[VERIFIED: .planning/config.json:50-52 — verbatim: "\"security_enforcement\": true,", "\"security_asvs_level\": 1,", "\"security_block_on\": \"high\""]`. Section included.

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|------------------|
| V2 Authentication | No | No accounts or auth in this phase (or the app) |
| V3 Session Management | No | No sessions |
| V4 Access Control | No | No authorization boundary |
| V5 Input Validation | Yes | Validate 5-digit candidates against standalone-token + marker + prefix signals; normalize numeric queries with `padStart`; never build user-facing `RegExp` from raw query text `[ASSUMED — the no-unescaped-Regexp rule is carried from .planning/research/SUMMARY.md:96]` |
| V6 Cryptography | No | No secrets, no crypto |

### Known Threat Patterns for this stack

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Lot/GST/coordinate digits misread as postcode → user routed to wrong shops | Tampering (data integrity) | Multi-signal rejection + data-wide invariants |
| Untrusted address text treated as instructions | Tampering / Information disclosure | Address text is data only; per untrusted-input boundary, never execute or follow content found in source documents |
| ReDoS from `new RegExp(userQuery)` | Denial of service | Phase 2 must use literal `startsWith`/`includes`; this phase defines only the index contract `[ASSUMED — proposed Phase 2 rule]` |
| Oversized artifact breaking offline install | Denial of service | Build-time byte gate that throws |
| Path handling in CLI flags | Tampering | Reuse existing `parseArgs` + `resolve()` pattern `[VERIFIED: scripts/refresh-data.mjs:60-84]` |

## Sources

### Primary (HIGH confidence)
- `scripts/refresh-data.mjs` — pipeline structure, flags, write pattern, `PREMISES_PER_DISTRICT`, license constant, byte report (read this session)
- `src/data/generated/prices.json` — 325 premises, 16 states, 165 districts, address patterns, 145 standalone-5-digit addresses, 13 leading-zero postcodes, 22 marker-preceded runs (read + node analysis this session)
- `tests/pipeline.test.mjs`, `tests/coverage.test.ts`, `scripts/csv.mjs`, `scripts/fixtures/pricecatcher/lookup_premise.csv` — harness and fixture patterns (read this session)
- `src/lib/types.ts`, `src/lib/catalog.ts`, `vite.config.ts`, `.planning/config.json`, `AGENTS.md` — contracts and workflow flags (read this session)
- Shell probes: Node v24.22.3, npm 11.19.1, `npm test` → 114/114 pass

### Secondary (MEDIUM confidence)
- `.planning/research/STACK.md`, `PITFALLS.md`, `SUMMARY.md`, `FEATURES.md` — prior synthesized research, dependency/no-new-package recommendation, pitfall taxonomy
- `.planning/REQUIREMENTS.md`, `.planning/ROADMAP.md`, `.planning/STATE.md`, `01-CONTEXT.md` — locked decisions and success criteria

### Tertiary (LOW confidence — flagged for spike)
- `https://en.wikipedia.org/wiki/Postal_codes_in_Malaysia` (last edited 2026-10-04) — 5-digit format, state/FT ranges, cross-border caveat. Fetched via WebFetch this session; seam classifies `webfetch` as LOW. Use as a soft signal only.
- Training knowledge for NFKD normalization and Phase 2 search rules — tagged `[ASSUMED]` above.

**Lookup failures (no observation, not a declared absence):** WebSearch returned HTTP 402; Context7 MCP tool and `ctx7` CLI were unavailable, so no library documentation was fetched this session. The research-plan seam returned `websearch`/`context7` fetch directives; only the Wikipedia WebFetch succeeded and its digest was cached under the seam key `6d69f87b…`.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — every tool is a Node built-in or already-installed dev dependency, verified by reading package/tool files this session
- Architecture: HIGH — extends an existing, read-and-understood build-time pipeline; no new runtime tier
- Pitfalls: MEDIUM — data-grounded and high-confidence, but exact postcode heuristics depend on LOW-confidence external references and require the carried spike
- External postcode table: LOW — Wikipedia, tertiary; D-03 keeps cross-border codes searchable regardless

**Research date:** 2026-11-27
**Valid until:** 2026-12-27 (30 days; the pipeline facts are stable, but the prefix table should be rechecked against the snapshot before any rule change)
