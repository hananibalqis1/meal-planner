# Phase 5: Coverage, Size, Attribution & Offline Hardening - Pattern Map

**Mapped:** 2026-12-03
**Files analyzed:** 9 (6 create/extend + 3 unchanged key targets that supply canonical patterns)
**Analogs found:** 9 / 9

All analog paths below were verified with `git ls-files` — every one is git-TRACKED source
(no gitignored mirrors). Phase 5 installs no packages and introduces no new component; the two
new guard files are compositions of patterns that already exist in `tests/`.

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `tests/offline.test.tsx` (NEW) | test | transform (source guard) + request-response (flow spy) | `tests/contrast.test.ts` (guard) + `tests/app.test.tsx` (flow) | role-match |
| `tests/build-gate.test.ts` (NEW) | test | file-I/O | `tests/pipeline.test.mjs` (bytes) + `tests/contrast.test.ts` (source guard) | role-match |
| `src/components/AreaPicker.tsx` (MODIFY) | component | request-response (+ provenance footer) | `src/components/ShoppingList.tsx` (footer snippet) + `src/components/Settings.tsx` (date derivation) | role-match (snippet exact) |
| `src/components/StoreChooser.tsx` (MODIFY) | component | request-response (+ provenance footer) | `src/components/ShoppingList.tsx` (footer snippet) | role-match (snippet exact) |
| `tests/areapicker.test.tsx` (EXTEND) | test | request-response (extend: footer invariant cases) | self + `tests/storechooser.test.tsx` (multi-state cases) | exact |
| `tests/storechooser.test.tsx` (EXTEND) | test | request-response (extend: footer in all states) | self (error-state case at :219-231) | exact |
| `tests/coverage.test.ts` (UNCHANGED key target) | test | batch / transform (data-wide invariant) | self (canonical; do not weaken) | exact |
| `scripts/refresh-data.mjs` (UNCHANGED key target) | utility (build CLI) | batch / file-I/O | self (canonical byte gate) | exact |
| `vite.config.ts` (UNCHANGED key target) | config | file-I/O (build/PWA config) | self (canonical `autoUpdate` registration) | exact |

Note: `src/styles.css` is **unchanged** — `.as-of` / `.attribution` already exist at
`src/styles.css:399-404`. It is referenced as a shared pattern, not a file to edit.

## Pattern Assignments

### `tests/offline.test.tsx` (test, transform + request-response) — NEW

This file is a composition of two existing patterns: a Node `fs` source-level guard and a
render + `vi.spyOn` zero-network assertion around the real area→store→basket flow.

**Analog A (source-level guard):** `tests/contrast.test.ts`

Imports pattern (lines 1-8) — note the deliberate `@ts-expect-error` because `@types/node`
is intentionally absent (no new packages):
```ts
// tests/contrast.test.ts — computed WCAG AA guard for both pressed-state rules.
// jsdom does not compute the stylesheet cascade, so read the source and compute
// each pressed foreground/background ratio directly from the declared hex tokens.
// @ts-expect-error - @types/node is intentionally absent (no new packages); fs is available at runtime.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/styles.css', 'utf8');
const MIN_RATIO = 4.5;
```
Guard assertion shape (lines 55-64): `describe` + `it` + `expect(...).toMatch(...)`, with a
message argument. Multi-file read variant in `tests/phase04-presentation.test.tsx:4-21`
(same import header, `ruleBody()` helper that throws `new Error` when a rule is missing).
Adapt for Phase 5 (RESEARCH Pattern 1, lines 172-190):
```ts
const pwaConfig = readFileSync('vite.config.ts', 'utf8');
expect(pwaConfig).toMatch(/registerType:\s*'autoUpdate'/);
for (const file of srcFiles) {
  expect(readFileSync(file, 'utf8'), file).not.toMatch(/\bfetch\s*\(|XMLHttpRequest|sendBeacon/);
}
```
Pitfall 6 guard (RESEARCH :292-296): enumerate **all** `.ts`/`.tsx` under `src/` and assert
`expect(srcFiles.length).toBeGreaterThan(0)` before the no-API assertion, so the guard cannot
pass trivially by checking one file.

**Analog B (zero-network spy around the real flow):** `tests/app.test.tsx`

Imports (lines 1-10):
```ts
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../src/App';
import { titleCaseLabel } from '../src/lib/display';
import { shopsForArea } from '../src/lib/shops';
```
`afterEach` hygiene (lines 27-30), with spy restoration added from
`tests/areapicker.test.tsx:14-18` / `tests/storechooser.test.tsx:14-18`:
```ts
afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
});
```
Real-flow driver (lines 22-25 `chooseDefaultArea`, lines 340-359 one-shop basket) — type a
postcode/town, click a `role="option"`, tick a `role="checkbox"`, read the rendered basket.
Spy shape from RESEARCH Pattern 2 (lines 200-206; flagged `[ASSUMED]` in Assumptions Log A1):
```ts
const fetchSpy = vi.spyOn(globalThis, 'fetch');
const openSpy = vi.spyOn(XMLHttpRequest.prototype, 'open');
// render App → type a postcode → click a result → tick a shop → regenerate basket
expect(fetchSpy).not.toHaveBeenCalled();
expect(openSpy).not.toHaveBeenCalled();
```
Error/spy hygiene: use `try { … } finally { spy.mockRestore(); }` as in
`tests/app.test.tsx:175-189` and `:206-225`. Install spies **before** rendering so the whole
mount + interaction is covered. Do not add a `fetch` "prewarmer" to verify offline (Anti-Pattern,
RESEARCH :240).

---

### `tests/build-gate.test.ts` (test, file-I/O) — NEW

**Analog:** `tests/pipeline.test.mjs` (byte assertions + CLI) + `tests/contrast.test.ts`
(Node `fs` import header).

Imports (lines 1-11 of `tests/pipeline.test.mjs`) — the dual-harness alias at line 11 is
**not** needed for `build-gate.test.ts`; use plain Vitest imports plus the `@ts-expect-error`
`node:fs` header from `tests/contrast.test.ts:4-6`:
```js
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import assert from 'node:assert/strict';
```
Byte-ceiling assertion (lines 171-177):
```js
const combined = statSync(output).size + statSync(areasOutput).size;
assert.ok(combined <= 2097152, `combined ${combined} bytes exceeds 2097152`);
```
Loud-failure assertion (lines 151-158):
```js
assert.throws(
  () => execFileSync(process.execPath, ['scripts/refresh-data.mjs', /* … */,
    '--max-bytes', '1', '--window-days', '30'], { stdio: 'pipe' }),
  /exceeds/,
);
```
Build-artifact assertions (RESEARCH Pattern 4, lines 226-233 and Code Examples 339-348):
`npm run build` must run first (Wave 0 gate), then:
- `dist/` exists and total `find dist -type f` sum ≤ 2,097,152 bytes (observed 1,842,847).
- `dist/sw.js` references the **current** hashed chunk: extract `basename(dist/assets/index-*.js)`
  and assert it appears in `dist/sw.js` via `grep -oE 'assets/index-[A-Za-z0-9_-]+\.js' dist/sw.js`.
- `sw.js` still contains `skipWaiting()` + `clientsClaim()`.
Assert the *current hash is referenced*, not an exact precache-entry count (Assumptions A5,
RESEARCH :371). Keep the ceiling at 2,097,152 — never relax it (Pitfall 5, :286-290).

---

### `src/components/AreaPicker.tsx` (component, request-response; MODIFY — add provenance footer)

**Analog:** `src/components/ShoppingList.tsx` (the exact footer to copy) and
`src/components/Settings.tsx` (date derivation). Current file ends its root at line 125
(`</div>` of `<div className="area-picker card">` opened at line 73).

Exact footer markup to copy from `ShoppingList.tsx` (lines 223-225, 248):
```tsx
<p className="as-of">
  Prices as of {dates.length > 0 ? dates.join(', ') : 'unknown'}
</p>
// …
<footer className="attribution">Price data: {priceData.meta.license}</footer>
```
Date derivation in `Settings.tsx` (line 108, rendered 177-179):
```tsx
const dates = [...new Set(catalog.premises.map(premise => premise.asOf))].sort().reverse();
// …
Prices as of {dates.length > 0 ? dates.join(', ') : 'unknown'} · {priceData.meta.license}
```
UI-SPEC-directed derivation (UI-SPEC :96-101; RESEARCH Pattern 3, :212-224) reads
`priceData.meta.sourceDates` (field confirmed at `src/lib/types.ts:139`, populated at
`scripts/refresh-data.mjs:291`), most-recent-first, with literal fallback `unknown`:
```tsx
import { priceData } from '../lib/price-data'; // same import as ShoppingList.tsx:3, Settings.tsx:6
const latestDate = [...priceData.meta.sourceDates].sort().reverse()[0] ?? 'unknown';
// …
<p className="as-of">Prices as of {latestDate}</p>
<footer className="attribution">Price data: {priceData.meta.license}</footer>
```
**Placement (load-bearing, Pitfall 3 RESEARCH :274-278):** add the two nodes **after** the
`error ? … : empty ? … : populated` ternary (`AreaPicker.tsx:87-124`), as siblings inside the
root `<div className="area-picker card">`, before its close at line 125. Do **not** edit the
three existing branches or their copy. `.as-of` / `.attribution` styles already exist at
`src/styles.css:399-404` — no CSS change.

---

### `src/components/StoreChooser.tsx` (component, request-response; MODIFY — add provenance footer)

**Analog:** same `ShoppingList.tsx:223-225,248` snippet. Current root is
`<section className="card store-chooser">` at line 47, closing at line 101; the
`error ? … : empty ? … : populated` ternary spans lines 52-100.

Apply the identical footer:
```tsx
import { priceData } from '../lib/price-data';
const latestDate = [...priceData.meta.sourceDates].sort().reverse()[0] ?? 'unknown';
// …
<p className="as-of">Prices as of {latestDate}</p>
<footer className="attribution">Price data: {priceData.meta.license}</footer>
```
Place after the ternary at line 100, inside the `<section>`, before line 101. This keeps the
footer visible in empty (`null` area / unresolved codes), populated, and `role="alert"` error
states — the invariant asserted by the extended chooser tests below.

---

### `tests/areapicker.test.tsx` (test, request-response; EXTEND — footer invariant cases)

**Analog:** the file itself + `tests/storechooser.test.tsx` multi-state cases.
Existing header/imports (:1-10), `afterEach` (:14-18), `input()` helper (:20), `postcodeChoice`
fixture (:22-28) are reused unchanged. Existing empty-state case (:31-39) and populated case
(:48-55) are the insertion points. Add assertions within each:
```ts
expect(container).toHaveTextContent(/Prices as of/);
expect(container).toHaveTextContent(/CC BY 4\.0/i);
```
(Regex shape from RESEARCH Code Examples :330-337 and the established
`expect(priceData.meta.license).toMatch(/CC BY 4\.0/)` at `tests/price-data.test.ts:59`.)
Do **not** pin an exact date — `tests/shoppinglist.test.tsx:490` pins `Prices as of 2026-11-25`
as a legacy screen assertion only; that is an anti-pattern for new invariants (Pitfall 4,
RESEARCH :280-284, UI-SPEC :134).

---

### `tests/storechooser.test.tsx` (test, request-response; EXTEND — footer in all states)

**Analog:** the file itself. `afterEach` (:14-18), snapshot-derived fixtures (:22-41), and
`renderChooser()` helper (:43-44) are reused. Three explicit states to cover:
- empty (:47-57 and :59-76) — assert `.store-chooser` has the footer.
- populated (:78-100) — assert footer alongside the checkboxes.
- error (:219-231) — the canonical error-state pattern:
```ts
vi.spyOn(shops, 'shopsForArea').mockImplementation(() => { throw new Error(raw); });
renderChooser();
expect(screen.getByRole('alert')).toHaveTextContent(
  "We couldn't load shops for this area. Choose another area and try again.",
);
expect(document.body, 'raw exception never reaches the UI').not.toHaveTextContent(raw);
```
Add to each: `expect(document.querySelector('.store-chooser')).toHaveTextContent(/Prices as of/)`
and `/CC BY 4\.0/i`. Fixtures must stay derived from `areas.json` (:22-41) — no hardcoded
premise codes, names, or dates.

---

### `tests/coverage.test.ts` (test, batch/transform; UNCHANGED key target)

Self is the canonical pattern. Imports (:4-12) use plain `vitest` + `src/lib` imports. The
165-district invariant (:22-40) and per-district priced-week/basket arithmetic (:42-76) are
already complete — do **not** weaken `expect(districts).toBe(165)` at line 38 or the four-meal /
non-empty basket assertions at lines 42-76 (UI-SPEC :131, Anti-Patterns RESEARCH :242).

---

### `scripts/refresh-data.mjs` (utility/build CLI, batch/file-I/O; UNCHANGED key target)

Self is the canonical byte-gate pattern. Key excerpts:
- `MAX_GENERATED_BYTES` import (:13); constant `export const MAX_GENERATED_BYTES = 2 * 1024 * 1024;`
  lives in `scripts/area-index.mjs:12`.
- `LICENSE` constant (:56): `'CC BY 4.0 — data.gov.my PriceCatcher (Jabatan Perangkaan Malaysia)'`
  — the exact string rendered by the chooser footers.
- `--max-bytes` default (:63) and CLI help (:70); validation (:85-88).
- Byte-gate throw, snapshot mode (:361-363) and normal mode (:381-383):
```js
if (combined > options.maxBytes) {
  throw new Error(`generated data ${combined} bytes exceeds the ${options.maxBytes} byte offline budget`);
}
```
Reproduction command that avoids touching committed data (RESEARCH :308-319):
```bash
node scripts/refresh-data.mjs --from-snapshot src/data/generated/prices.json \
  --output /tmp/opencode/meal-planner-phase5/prices.json --max-bytes 2097152
```

---

### `vite.config.ts` (config, file-I/O; UNCHANGED key target)

Self is the canonical PWA/test config. `defineConfig` from `vitest/config` (:1), `react()` (:7),
`VitePWA({ registerType: 'autoUpdate', … })` (:8-23), and
`test: { environment: 'jsdom', setupFiles: ['tests/setup.ts'] }` (:25-28) all stay unchanged.
The `registerType: 'autoUpdate'` line at :9 is the exact literal the offline source-guard
asserts must remain (RESEARCH Pattern 1, :181-183). `skipWaiting`/`clientsClaim` come from the
plugin default and appear in the generated `dist/sw.js` — assert in `build-gate.test.ts`.

## Shared Patterns

### Node `fs` source guards (no `@types/node`)
**Source:** `tests/contrast.test.ts:4-8`, `tests/phase04-presentation.test.tsx:4-11`
**Apply to:** `tests/offline.test.tsx`, `tests/build-gate.test.ts`
```ts
// @ts-expect-error - @types/node is intentionally absent; fs is available at runtime.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
```

### Test cleanup / spy restoration
**Source:** `tests/areapicker.test.tsx:14-18`, `tests/storechooser.test.tsx:14-18`,
`tests/app.test.tsx:175-189` (`try/finally` + `mockRestore`)
**Apply to:** `tests/offline.test.tsx` and both extended chooser test files
```ts
afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
});
```

### Chooser provenance footer (freshness + attribution)
**Source:** `src/components/ShoppingList.tsx:223-225,248`; `src/components/Settings.tsx:108,177-179`;
`src/styles.css:399-404`
**Apply to:** `src/components/AreaPicker.tsx`, `src/components/StoreChooser.tsx`
```tsx
const latestDate = [...priceData.meta.sourceDates].sort().reverse()[0] ?? 'unknown';
<p className="as-of">Prices as of {latestDate}</p>
<footer className="attribution">Price data: {priceData.meta.license}</footer>
```
```css
.as-of,
.copy-status,
.attribution {
  font-size: 0.9rem;
  margin: 0.5rem 0;
}
```
Placement rule: footer is a sibling **after** the `error ? … : empty ? … : populated` ternary,
inside the root element, so it survives every state.

### Fixture derivation — never hardcode dates/codes
**Source:** `tests/storechooser.test.tsx:22-41`, `tests/price-data.test.ts:57-70` (comment at :67),
`tests/pipeline.test.mjs:160-169`
**Apply to:** all new/extended invariant tests
```ts
const fixture = Object.entries(index.districts).find(
  ([, record]) => shopsForCodes(record.premiseCodes).length >= 2,
);
expect(priceData.meta.license).toMatch(/CC BY 4\.0/);
```
Invariant assertions use `/Prices as of/` and `/CC BY 4\.0/i`; no `2026-11-25` or literal
premise codes in new files.

### 2 MiB byte ceiling (locked)
**Source:** `scripts/refresh-data.mjs:63,85-88,361-363,381-383`; `tests/pipeline.test.mjs:151-158,171-177`;
`scripts/area-index.mjs:12`
**Apply to:** `tests/build-gate.test.ts`
Ceiling is `2097152` bytes (`2 * 1024 * 1024`). Never raise it; current combined snapshot
1,569,506 bytes, `dist/` 1,842,847 bytes.

### Full-suite green + strict build (no hardcoded test count)
**Source:** AGENTS.md Constraints (stale "114" baseline), RESEARCH Finding F5 / Pitfall 1 (:21, :262-266)
**Apply to:** every plan's verification — gate on `npm test` green and `npm run build`
(`tsc -b && vite build`) exit 0, not on a literal test count (observed 250 passed / 25 files).

## No Analog Found

None. All 9 files have at least a role-match analog. The two new guard files
(`tests/offline.test.tsx`, `tests/build-gate.test.ts`) are compositions of established patterns
(Node `fs` source guard + `vi.spyOn` flow driver, and CLI/statSync byte gate) rather than
brand-new pattern families — the planner should copy the cited excerpts, not invent new harnesses.
The two inherently manual criteria (PWA install/disconnect, devtools network silence) have no
automated analog and stay with the end-of-phase human backstop
(`config.json` `human_verify_mode: "end-of-phase"`; RESEARCH Validation Architecture :433).

## Metadata

**Analog search scope:** `src/components/`, `src/lib/`, `tests/`, `scripts/`, `vite.config.ts`,
`src/styles.css`, `.planning/phases/05-*` (RESEARCH + UI-SPEC)
**Files scanned:** ~20 read this session; `git ls-files` confirmed all 18 named analog paths are tracked
**Pattern extraction date:** 2026-12-03
