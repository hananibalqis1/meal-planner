# Phase 1: Build-Time Area Index Pipeline - Pattern Map

**Mapped:** 2026-11-27
**Files analyzed:** 8 (5 new, 3 modified)
**Analogs found:** 8 / 8 (all analogs verified git-TRACKED via `git ls-files --error-unmatch`)

## File Classification

Files extracted from `01-CONTEXT.md` `<code_context>` / `<specifics>` and `01-RESEARCH.md`
"Recommended Project Structure" (lines 152-168) + "Wave 0 Gaps" (lines 450-456).

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `scripts/address-parse.mjs` (NEW) | utility (pure parse helper) | transform | `src/lib/packs.ts` (+ `scripts/csv.mjs` for `.mjs` module style) | role-match |
| `scripts/area-index.mjs` (NEW) | utility/service (build + serialize) | transform / batch | `scripts/refresh-data.mjs` | exact |
| `scripts/refresh-data.mjs` (MODIFY) | controller (build-time Node CLI orchestrator) | batch / file-I/O | self — extend `buildSnapshot()` + `main()` | exact (self) |
| `src/data/generated/areas.json` (NEW) | config / generated data artifact | file-I/O (static import) | `src/data/generated/prices.json` | exact |
| `src/lib/types.ts` (MODIFY) | model (shared type contract) | transform (type-only) | self — additive `PriceData` interfaces (lines 99-123) | exact (self) |
| `tests/pipeline.test.mjs` (MODIFY) | test (fixture CLI harness) | request-response (exec CLI) | self — harness lines 1-15, assertions 17-42 | exact (self) |
| `tests/areas.test.ts` (NEW, `.mjs` alt) | test (data-wide invariant) | batch (full-snapshot scan) | `tests/coverage.test.ts` | exact |
| `scripts/fixtures/pricecatcher/lookup_premise.csv` (MODIFY) | config / test fixture | file-I/O | self — header line 1 + quoted-address line 2 | exact (self) |

**Out of scope (Phase 2, do not create here):** `src/lib/areas.ts` runtime search, any picker UI.
**No new runtime dependencies:** every new file uses Node built-ins or already-installed tooling.

---

## Pattern Assignments

### `scripts/address-parse.mjs` (utility, transform) — NEW

**Analog:** `src/lib/packs.ts` for the pure "parse or return null, never guess" pattern and
module-private helper style; `scripts/csv.mjs` for the dependency-free `.mjs` export style.

**Imports pattern** — `src/lib/packs.ts:1-5` (type-only import kept separate; module-private
compiled regex constant in UPPER_SNAKE_CASE):
```typescript
import { ITEM_ALIASES } from '../data/item-aliases';
import { gramsForUnit } from './nutrition';
import type { PremisePrice } from './types';

const WEIGHT = /^\s*(?:\+-\s*|±\s*)?(\d+(?:\.\d+)?)\s*(kg|g)\s*$/i;
```
For the new `.mjs` helper, adapt to ESM with no imports needed (pure functions only); keep
regex constants like `STANDALONE_FIVE = /\b\d{5}\b/g` and `IDENTIFIER_MARKER` at module top.

**Core "parse or fail-soft null" pattern** — `src/lib/packs.ts:7-21`:
```typescript
/**
 * Edible grams in one pack. Plain weights are parsed directly (including the
 * snapshot's '+- 500g' spelling); piece/volume units need a curated override.
 * Returns null for anything else so callers can skip and report it, never
 * guess. Shared by the basket and the catalog so an ingredient that cannot be
 * bought never makes a recipe eligible.
 */
export function packGrams(name: string, unit: string): number | null {
  const weight = WEIGHT.exec(unit);
  if (weight) {
    const grams = Number(weight[1]) * (weight[2].toLowerCase() === 'kg' ? 1000 : 1);
    return grams > 0 ? grams : null;
  }
  return gramsForUnit(name, unit);
}
```
Apply verbatim shape to the postcode scorer: a rejected/ambiguous candidate returns `null`,
never a guessed postcode. Per RESEARCH Pattern 2 (lines 211-229) reject on marker, score
`+2` town-adjacent / `+1` state-prefix / `+1` near end, keep the last surviving candidate.
Per D-04 **never** call `Number()`/`parseInt()` on a postcode token; normalize queries with
`padStart(5, '0')`.

**Caching pattern for repeated scans** — `src/lib/packs.ts:37-50` (a `Map` keyed by a NUL-delimited
composite string, filled lazily with `??`):
```typescript
  const gramsCache = new Map<string, number | null>();
  const available = new Set<string>();
  for (const premise of premises) {
    for (const record of premise.items) {
      for (const name of namesByCode.get(record.itemCode) ?? []) {
        const cacheKey = `${name}\u0000${record.unit}`;
        let grams = gramsCache.get(cacheKey);
        if (grams === undefined) {
          grams = packGrams(name, record.unit);
          gramsCache.set(cacheKey, grams);
        }
        if (grams !== null) available.add(name);
      }
    }
  }
```

**`.mjs` module style** — `scripts/csv.mjs:1-11`: JSDoc header describing the module's contract,
then a named `export function`, with BOM stripping (`String(text).replace(/^\uFEFF/, '')`) — the
new helper is also a named-export, dependency-free ESM module with no `fs`/I/O.

**Error handling:** no exceptions for unparseable input — return `null` and let the caller report;
this matches the established "fail-soft" convention in `packs.ts` and AGENTS.md "Error Handling".

---

### `scripts/area-index.mjs` (utility/service, transform/batch) — NEW

**Analog:** `scripts/refresh-data.mjs` — the build/serialize, stable-key sorting and byte-report
patterns. Keep this helper **pure** (no `fs`, no I/O); all I/O stays in `refresh-data.mjs`.

**Imports pattern** — `scripts/refresh-data.mjs:10-12` (only where needed; this helper should
need none, since it takes premises in and returns records):
```javascript
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { parseCsv } from './csv.mjs';
```

**Core build/serialize pattern** — `scripts/refresh-data.mjs:224-262`: iterate premises, build a
map keyed with a NUL delimiter, then emit sorted keys (determinism):
```javascript
  const states = {};
  const selected = [];
  for (const [location, shops] of byLocation) {
    const [state, district] = location.split('\u0000');
    const ranked = [...shops.values()].sort(
      (a, b) => b.entries.length - a.entries.length || a.premise.premiseCode - b.premise.premiseCode,
    );
    // ...
    const record = {
      premiseCode: shop.premise.premiseCode,
      premise: shop.premise.premise,
      address: shop.premise.address,
      premiseType: shop.premise.premiseType,
      asOf,
      items: itemsOut,
    };
    (states[state] ??= {})[district] ??= [];
    states[state][district].push(record);
    selected.push(record);
  }

  const orderedStates = {};
  for (const state of Object.keys(states).sort()) {
    const districts = {};
    for (const district of Object.keys(states[state]).sort()) {
      districts[district] = states[state][district].sort(
        (a, b) => b.items.length - a.items.length || a.premiseCode - b.premiseCode,
      );
    }
    orderedStates[state] = districts;
  }
```
For `areas.json`: postcode key = 5-char string; town key = `(normalizedTown|state|district)` tuple
(D-07/D-08); district-fallback key = `state|district` covering all 325 shops / 165 districts.
Reference `premiseCode` only — never duplicate address strings (RESEARCH "Don't Hand-Roll", line 247).

**Determinism detail** — `scripts/refresh-data.mjs:264-273` shows the existing `meta.generatedAt`
wall-clock timestamp. **Do NOT copy it into `areas.json`**; use a fixed `schemaVersion` instead
(RESEARCH Pattern 3, lines 231-239) or byte-for-byte determinism tests will fail on every rebuild.

**Byte accounting** — `scripts/refresh-data.mjs:310`:
```javascript
  console.log(`  wrote ${output} (${(bytes / 1024 / 1024).toFixed(2)} MB, compact JSON)`);
```
Use `Buffer.byteLength(json, 'utf8')`; gate combined `prices.json` + `areas.json` at
`2 * 1024 * 1024` bytes and throw with measured size when breached (RESEARCH Open Question 1,
lines 387-390). Current snapshot is 1,698,695 bytes (~1.62 MiB), leaving ample headroom.

---

### `scripts/refresh-data.mjs` (controller, batch/file-I/O) — MODIFY

**Analog:** self — extend in place. Primary excerpts to anchor the extension:

**CLI flags / path handling** — `scripts/refresh-data.mjs:60-84` (`parseArgs` with strict `resolve()`;
reuse this for any new path flag — RESEARCH Security Domain "Path handling in CLI flags", line 480):
```javascript
function parseArgs(argv) {
  const options = {
    'input-dir': join(process.cwd(), 'data', 'pricecatcher'),
    output: join(process.cwd(), 'src', 'data', 'generated', 'prices.json'),
    'window-days': '30',
  };
  for (let i = 0; i < argv.length; i += 1) {
    const flag = argv[i];
    // ... --help, unknown-argument and missing-value checks ...
    options[flag.slice(2)] = value;
  }
  return { inputDir: resolve(options['input-dir']), output: resolve(options.output), windowDays };
}
```

**Constants** — `scripts/refresh-data.mjs:54-58` (keep `PREMISES_PER_DISTRICT = 2` and `LICENSE`
unchanged this phase — RESEARCH Open Question 2, lines 392-395):
```javascript
const PREMISES_PER_DISTRICT = 2;
const DAY_MS = 24 * 60 * 60 * 1000;
const LICENSE = 'CC BY 4.0 — data.gov.my PriceCatcher (Jabatan Perangkaan Malaysia)';
```

**Hook point** — `scripts/refresh-data.mjs:275-282`: `buildSnapshot()` returns
`{ payload, stats, newestDate, cutoffDate, selected, locationCount }`. `selected` is the 325
committed premises (each with `address`, `state`, `district`) — call `deriveAreaIndex(selected)`
here (RESEARCH Pattern 1, lines 197-209):
```javascript
  return {
    payload,
    stats,
    newestDate,
    cutoffDate,
    selected,
    locationCount: byLocation.size,
  };
```

**Write + report pattern** — `scripts/refresh-data.mjs:313-320` — mirror this exact structure in
`main()` for the second artifact (emit `areas.json` alongside `prices.json`; add the byte gate):
```javascript
function main() {
  const options = parseArgs(process.argv.slice(2));
  const result = buildSnapshot(options);
  const json = JSON.stringify(result.payload);
  mkdirSync(dirname(options.output), { recursive: true });
  writeFileSync(options.output, json, 'utf8');
  printReport(result, options.output, Buffer.byteLength(json, 'utf8'));
}
```

**Top-level error handling** — `scripts/refresh-data.mjs:322-327` — the byte gate/parser errors
propagate through this existing catch, printing a message and setting `process.exitCode = 1`:
```javascript
try {
  main();
} catch (error) {
  console.error(`refresh-data failed: ${error.message}`);
  process.exitCode = 1;
}
```

**Report extension** — `scripts/refresh-data.mjs:285-311` `printReport()` already prints byte size
(line 310); extend it with parse stats (postcode shops, fallback shops, distinct postcodes/towns,
combined bytes) following the same template-literal logging style.

---

### `src/data/generated/areas.json` (config / generated artifact, file-I/O) — NEW

**Analog:** `src/data/generated/prices.json` — committed, generated, minified single-line JSON,
imported directly into the bundle (and auto-precached by the existing `vite-plugin-pwa` config).

**Shape facts verified from the real snapshot** (via node inspection, 2026-11-27):
```text
top-level keys: ["meta", "states"]
meta = { generatedAt, sourceDates, sourceUrls, license }
states = Record<string, Record<string, PremisePrice[]>>
16 states, 165 districts, 325 shops
sample premise: { premiseCode: 1117, premise, address,
  "address": "NO. 1B JALAN PERSIARAN FLORA UTAMA,TAMAN FLORA UTAMA,83000 BATU PAHAT, JOHOR.",
  premiseType, asOf: "2026-11-25", items: [...] }
```
Analog premise field order/detail from `src/lib/types.ts:106-113` (`PremisePrice`).
For `areas.json` mirror the "compact JSON, no hand-editing" contract, but:
- do **not** include a `generatedAt` wall-clock field — use a fixed `schemaVersion` (RESEARCH Pattern 3);
- sort all keys for stable byte-for-byte rebuilds (RESEARCH "Determinism", AGENTS.md constraints);
- store postcodes only as 5-character strings, towns as `(normalized, state, district)` tuple keys
  with raw token preserved for display, districts as `state|district` — always referencing
  `premiseCode`, never copying address text.

---

### `src/lib/types.ts` (model, type-only transform) — MODIFY

**Analog:** self — add additive interfaces beside `PriceRecord`/`PremisePrice`/`PriceData`.

**Existing contract to mirror** — `src/lib/types.ts:99-123`:
```typescript
export interface PriceRecord {
  itemCode: number;
  item: string;
  unit: string;
  price: number;
}

export interface PremisePrice {
  premiseCode: number;
  premise: string;
  address: string;
  premiseType: string;
  asOf: string;
  items: PriceRecord[];
}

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
`premiseCode` back-references are the only link the index needs (RESEARCH "Code Examples",
lines 317-333). Style rules: plain `interface`, `Record<K, V>` for keyed maps (line 122), inline
field JSDoc (`/** ... */`, see line 95), no runtime code. Additive `AreaIndex` types are zero-risk
to the 114 existing tests (RESEARCH Open Question 3, lines 397-400).

---

### `tests/pipeline.test.mjs` (test, CLI request-response) — MODIFY

**Analog:** self — extend the existing fixture CLI harness; do not replace it.

**Fixture-driven CLI harness** — `tests/pipeline.test.mjs:1-15` (verbatim; note the fixed output
path under `/tmp/opencode/`, and the dual-runner alias):
```javascript
// tests/pipeline.test.mjs
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test as nodeTest } from 'node:test';
import { it as vitestIt } from 'vitest';
import assert from 'node:assert/strict';
import { parseCsv } from '../scripts/csv.mjs';

// Harness alias: `node --test` uses node:test, while `npm test` (vitest run) also loads this file, so use Vitest's `it` there.
const test = process.env.VITEST ? vitestIt : nodeTest;

const output = '/tmp/opencode/meal-planner-prices-test.json';
execFileSync(process.execPath, ['scripts/refresh-data.mjs',
  '--input-dir', 'scripts/fixtures/pricecatcher', '--output', output, '--window-days', '30']);
const data = JSON.parse(readFileSync(output, 'utf8'));
```
Add a second `execFileSync` output for `areas.json` (e.g. a new CLI flag or a sibling path),
then assert: marker-preceded 5-digit runs rejected; `01000` preserved as a 5-char string and a
`1000` query pads back; `81900 KOTA TINGGI` beats `LOT 37087` (D-02); cross-border prefix retained
(D-03); byte gate throws above cap; two rebuilds produce byte-identical keys (RESEARCH
"Phase Requirements → Test Map", lines 430-442). Assertion style — `tests/pipeline.test.mjs:17-42`:
```javascript
test('emits meta with source URLs and CC BY 4.0', () => {
  assert.match(data.meta.license, /CC BY 4.0/i);
  assert.ok(data.meta.sourceUrls.length === 3);
});
test('parseCsv handles quoted commas, doubled quotes, CRLF and a UTF-8 BOM', () => {
  assert.deepEqual(
    parseCsv('\uFEFFa,b\r\n"x,y","he said ""hi"""\r\n1,2\r\n'),
    [{ a: 'x,y', b: 'he said "hi"' }, { a: '1', b: '2' }],
  );
});
```
Use `assert.throws(() => execFileSync(...), /.../)` for the byte-gate failure case.

---

### `tests/areas.test.ts` (test, batch data-wide invariant) — NEW

**Analog:** `tests/coverage.test.ts` — the established data-wide invariant mirroring pattern.

**Imports + cast** — `tests/coverage.test.ts:4-13`:
```typescript
import { describe, expect, it } from 'vitest';
import prices from '../src/data/generated/prices.json';
import { RECIPES } from '../src/data/recipes';
// ...
import type { PriceData, Profile } from '../src/lib/types';

const data = prices as PriceData;
```
Adapt: `import areas from '../src/data/generated/areas.json';` and cast to the new additive
`AreaIndex` type from `src/lib/types.ts`.

**Data-wide invariant loop** — `tests/coverage.test.ts:20-38` (mirror structure, assert 325-shop /
165-district reachability):
```typescript
describe('all districts', () => {
  it('never produces an unexplained zero-meal week (165 districts)', () => {
    let districts = 0;
    const unexplained: string[] = [];
    for (const [state, byDistrict] of Object.entries(data.states)) {
      for (const district of Object.keys(byDistrict)) {
        districts += 1;
        const catalog = districtCatalog(data, state, district);
        const coverage = recipeSlotCoverage(catalog);
        const noData = /no price data/i.test(catalog.note);
        if (!coverage.complete && !noData) {
          unexplained.push(`${state} / ${district}: ${catalog.note}`);
        }
        if (noData) expect(catalog.premises).toHaveLength(0);
      }
    }
    expect(districts).toBe(165);
    expect(unexplained).toEqual([]);
  });
```
Assert: all 165 `state|district` fallback keys present; all 325 `premiseCode`s referenced; no
phantom postcodes from lot/PTD markers; stable tuple keys. Per RESEARCH Pitfall 7 (lines 288-290).

**Header comment style** — `tests/coverage.test.ts:1-3`: short comment explaining why the
data-wide assertion exists. Keep it for the new file.

---

### `scripts/fixtures/pricecatcher/lookup_premise.csv` (config / test fixture, file-I/O) — MODIFY

**Analog:** self — append realistic messy-address rows in the exact existing header format.

**Header + quoted address** — `scripts/fixtures/pricecatcher/lookup_premise.csv:1-4`:
```csv
premise_code,premise,address,premise_type,state,district
1,JUSCO PETALING,"NO 1, JALAN AMPANG, PETALING JAYA",Pasar Raya / Supermarket,Selangor,Petaling
2,PASAR BASAH KLANG,"JALAN PASAR, KLANG",Pasar Basah,Selangor,Klang
3,RESTORAN CINA PETALING,"NO 2, JALAN AMPANG, PETALING JAYA",Restoran Cina,Selangor,Petaling
```
Addresses containing commas must stay double-quoted (the `parseCsv` analog handles quoting).
Add rows mirroring RESEARCH "Wave 0 Gaps" (line 452) and `01-CONTEXT.md` `<specifics>` (lines 80-82):
lot+postcode (`LOT 37087, TMN DAIMAN JAYA, 81900 KOTA TINGGI` → postcode `81900`, not `37087`),
leading-zero (`01000 ...`), marker-only (LOT/PTD), P.O. BOX decoy
(`P.O. BOX 81995, 87029 WP LABUAN, P.O. BOX 81995` → real postcode `87029`), and a
comma-separated town (`82000, JOHOR`). Keep `premise_type` in `GROCERY_TYPES` (refresh-data.mjs
lines 18-26) so rows survive filtering, and keep state/district consistent with the snapshot
so reachability assertions stay meaningful.

---

## Shared Patterns

### Deterministic, compact generated JSON
**Sources:** `scripts/refresh-data.mjs:253-273` (sorted keys), `src/data/generated/prices.json:1`
(minified single line), `AGENTS.md` "Determinism" constraint.
**Apply to:** `scripts/area-index.mjs`, `scripts/refresh-data.mjs`, `src/data/generated/areas.json`.
```javascript
  const orderedStates = {};
  for (const state of Object.keys(states).sort()) {
    const districts = {};
    for (const district of Object.keys(states[state]).sort()) {
      districts[district] = states[state][district].sort(
        (a, b) => b.items.length - a.items.length || a.premiseCode - b.premiseCode,
      );
    }
    orderedStates[state] = districts;
  }
```
Sort every key; omit wall-clock timestamps from `areas.json`; use fixed `schemaVersion`;
`JSON.stringify` + `writeFileSync` only.

### Byte accounting / size gate
**Source:** `scripts/refresh-data.mjs:310` and RESEARCH Open Question 1.
**Apply to:** `scripts/refresh-data.mjs`, `scripts/area-index.mjs`, `tests/pipeline.test.mjs`.
```javascript
  console.log(`  wrote ${output} (${(bytes / 1024 / 1024).toFixed(2)} MB, compact JSON)`);
```
Gate combined generated data at `2 * 1024 * 1024` bytes via `Buffer.byteLength(json, 'utf8')`;
throw on breach (caught by CLI top-level catch → non-zero exit).

### Fail-soft parsing — return `null`, never guess
**Source:** `src/lib/packs.ts:7-21` (JSDoc + `packGrams`).
**Apply to:** `scripts/address-parse.mjs`, `scripts/area-index.mjs`.
Unparseable/ambiguous 5-digit candidates return `null`; fall back to district, never fabricate an
area. Postcodes remain strings; numeric query uses `padStart(5, '0')` (D-04).

### Stable composite keys with NUL delimiter
**Sources:** `scripts/refresh-data.mjs:181`, `:210` (`\u0000` composite keys);
`src/lib/packs.ts:42` (`${name}\u0000${record.unit}`).
**Apply to:** `scripts/address-parse.mjs`, `scripts/area-index.mjs`.
```javascript
      const key = `${name}\u0000${record.unit}`;
```
Town keys = `normalizedTown|state|district` (D-07); district keys = `state|district`; postcode
keys = 5-char string.

### Build-time-only data flow / no runtime parsing
**Source:** `scripts/refresh-data.mjs` (Node CLI, never bundled) + `AGENTS.md` constraints.
**Apply to:** all new scripts + `src/lib/types.ts` (types only). No `fetch(`, no address parsing in
`src/`, no new dependencies. `vite-plugin-pwa` auto-precaches imported JSON with no config change.

### CC BY 4.0 attribution constant
**Source:** `scripts/refresh-data.mjs:58` — `const LICENSE = 'CC BY 4.0 — data.gov.my PriceCatcher (Jabatan Perangkaan Malaysia)';`
**Apply to:** generated artifact `meta` (reuse the constant, do not retype the string) and any
new report line.

### Dual-runner test harness
**Source:** `tests/pipeline.test.mjs:2-10` — alias `test` to `node:test` or Vitest `it` via
`process.env.VITEST`.
**Apply to:** `tests/pipeline.test.mjs` extension (keep), and optionally `.mjs` variant of
`tests/areas.test.ts`. `tests/areas.test.ts` (`.ts`) uses plain Vitest `describe/it` like
`tests/coverage.test.ts:4`.

### Error handling convention
**Sources:** `scripts/refresh-data.mjs:322-327` (CLI catch → `process.exitCode = 1`);
`AGENTS.md` "Error Handling" (domain throws actionable `new Error`, unparseable data → `null`).
**Apply to:** all scripts. Throw with actionable messages for invalid flags/oversize artifact;
fail-soft for unparseable address tokens.

---

## No Analog Found

None — every planned file has a direct repo analog (all verified tracked). The only genuinely new
design surface is the postcode-scoring heuristic itself, which is specified by locked decisions
D-01–D-08 and RESEARCH Pattern 2 rather than an existing code path; no analog exists for it and
the planner should follow the rule shape in RESEARCH lines 211-229.

| File | Role | Data Flow | Reason |
|------|------|-----------|--------|
| `scripts/address-parse.mjs` (scoring logic) | utility | transform | No postcode/address parser exists in the repo; use `src/lib/packs.ts` for the parse-or-null pattern + RESEARCH Pattern 2 for the rules |

## Metadata

**Analog search scope:** `scripts/`, `src/lib/`, `src/data/generated/`, `tests/` in
`/home/hanan/projects/meal-planner`
**Files scanned:** 8 primary analogs (all `git ls-files --error-unmatch` → TRACKED; no mirror
paths used) + RESEARCH-referenced canonical docs
**Pattern extraction date:** 2026-11-27
**Key excerpts:** `scripts/refresh-data.mjs:10-12,54-58,60-84,224-282,285-320,322-327`;
`scripts/csv.mjs:1-11`; `src/lib/packs.ts:1-21,37-50`; `tests/pipeline.test.mjs:1-42`;
`tests/coverage.test.ts:1-38`; `src/lib/types.ts:99-123`; `src/data/generated/prices.json:1` +
node structural inspection; `scripts/fixtures/pricecatcher/lookup_premise.csv:1-4`
