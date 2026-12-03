---
phase: 05-coverage-size-attribution-offline-hardening
reviewed: 2026-12-03T08:42:49Z
depth: standard
files_reviewed: 9
files_reviewed_list:
  - src/components/AreaPicker.tsx
  - src/components/StoreChooser.tsx
  - tests/areapicker.test.tsx
  - tests/build-gate.test.ts
  - tests/offline.test.tsx
  - tests/onboarding.test.tsx
  - tests/settings.test.tsx
  - tests/shoppinglist.test.tsx
  - tests/storechooser.test.tsx
findings:
  critical: 0
  warning: 2
  info: 3
  total: 5
  necessity: 0
status: issues_found
---

# Phase 05: Code Review Report

**Reviewed:** 2026-12-03T08:42:49Z
**Depth:** standard
**Files Reviewed:** 9
**Status:** issues_found

## Summary

Reviewed the two Phase 5 production edits (the provenance footers appended to `AreaPicker` and `StoreChooser`) and all seven guard-test files, cross-checking every called function (`searchAreas`, `shopsForArea`/`shopsForCodes`, `titleCaseLabel`, `decodePriceData`, `refresh-data.mjs`, `storage.ts`) and the approved `05-UI-SPEC.md`.

No security vulnerabilities, injections, crashes or data-loss paths were found. The footer markup itself is sound: it sits after the state ternary, so it survives the empty and error branches as the contract requires, and the attribution string comes from `priceData.meta.license` via React text interpolation (no markup injection).

Two warnings surfaced: the build-artifact gate is not self-contained and fails on a clean checkout, and the freshness value rendered by the two new footers is derived differently from the value on every pre-existing data-bearing screen despite the UI-SPEC presenting the freshness line as one consistent cross-screen assertion. Three smaller maintainability issues are recorded as Info.

**Necessity assessment:** I applied the necessity rubric (read from `/home/hanan/.config/opencode/gsd-core/references/necessity-review.md`) and found zero qualifying cases. The `safeSearch`/`safeShops` try/catch blocks are not flagged: the defensive error copy they render is explicitly required by the approved UI-SPEC (`05-UI-SPEC.md:104`), and the `StoreChooser` error branch is exercised as a test seam by `tests/storechooser.test.tsx:227-241`. No `necessity:` findings to report.

## Narrative Findings (AI reviewer)

## Warnings

### WR-01: Build-artifact gate is not self-contained — `npm test` fails on a fresh checkout

**File:** `tests/build-gate.test.ts:31-45, 49, 53, 74-75`
**Severity:** WARNING

**Issue:** Four of the five build-gate tests read `dist/` unconditionally (`expect(existsSync(DIST)).toBe(true)`, `readdirSync('dist/assets')`, `readFileSync('dist/sw.js')`), but `dist/` is gitignored (`.gitignore:3`), `package.json:10` defines `test` as plain `vitest run`, there is no `pretest` script, and `vite.config.ts:25-28` defines no `globalSetup` or build hook. On any clean clone running the documented `npm ci && npm test`, those four tests fail with ENOENT/assertion errors. The suite only passes in this repo because a prior `npm run build` left `dist/` on disk. A verification gate whose result depends on untracked local state is unreliable and gives misleading green/red signals. The repository's own release gate runs `npm test && npm run build && npm test -- ...` (`05-04-SUMMARY.md:48,91`), which implicitly relies on the same stale-`dist/` precondition for the first command.

**Fix:** Make the gate self-contained. Either add a build hook:

```json
// package.json
"pretest": "npm run build"
```

or build lazily inside the gate itself:

```ts
import { beforeAll } from 'vitest';
beforeAll(() => {
  if (!existsSync(DIST)) {
    execFileSync(nodeExe, ['node_modules/vite/bin/vite.js', 'build'], { stdio: 'pipe' });
  }
});
```

or split the gate into its own script that always builds first (`"test:build": "npm run build && vitest run tests/build-gate.test.ts"`) and exclude `tests/build-gate.test.ts` from the default `npm test` scope. Do not simply skip the tests when `dist/` is absent — that would let the size/SW gate silently disappear.

### WR-02: Chooser freshness value is computed differently from every other data-bearing screen

**File:** `src/components/AreaPicker.tsx:42,127`; `src/components/StoreChooser.tsx:38,103` (compared with `src/components/Settings.tsx:108,178` and `src/components/ShoppingList.tsx:46,134,224`)
**Severity:** WARNING

**Issue:** The two new footers derive freshness as a single global maximum over all 29 committed snapshot dates:

```ts
const latestDate = [...priceData.meta.sourceDates].sort().reverse()[0] ?? 'unknown';
```

The pre-existing screens derive the same label from a different source and granularity: `Settings.tsx:108` joins all distinct `asOf` dates of the catalog premises (`[...new Set(catalog.premises.map(p => p.asOf))].sort().reverse()`), and `ShoppingList.tsx:134` joins all distinct `asOf` dates of the basket's selected stores. In a single session a user can therefore see "Prices as of 2026-11-29" in the chooser, a catalog-scoped list of dates in Settings, and a store-scoped date such as "Prices as of 2026-11-25" in the shopping list. The chooser's global maximum can overstate the currency of the shops actually being priced.

`05-UI-SPEC.md:97` defines one freshness line for "every data-bearing screen + both choosers" and `:107` says the footer copy was chosen so "the attribution invariant is one consistent assertion across all data-bearing screens", but the invariant tests only check the prefix `/Prices as of/` (`areapicker.test.tsx:41,59`; `storechooser.test.tsx:59,80,107`; `shoppinglist.test.tsx:507,512`; `settings.test.tsx:303`). They cannot detect value divergence, so the suite is green while the surfaces disagree.

**Fix:** Pick one freshness semantics and apply it everywhere through a shared helper, then assert the *value*, not just the prefix. For example, in `src/lib/price-data.ts`:

```ts
export function freshnessLabel(dates: string[]): string {
  const unique = [...new Set(dates)].sort().reverse();
  return unique.length > 0 ? unique.join(', ') : 'unknown';
}
```

and call it in all four components. If the deliberate choice is that choosers show the newest *global* date while the list shows the selected shops' dates, record that distinction explicitly in the UI-SPEC and add a test asserting the intended relationship, rather than relying on a prefix-only regex.

## Info

### IN-01: Duplicated `latestDate` derivation in the two choosers

**File:** `src/components/AreaPicker.tsx:42`; `src/components/StoreChooser.tsx:38`
**Severity:** INFO

**Issue:** Both Phase 5 footers repeat the identical `[...priceData.meta.sourceDates].sort().reverse()[0] ?? 'unknown'` expression. This is a third and fourth freshness derivation alongside the ones in `Settings.tsx:108` and `ShoppingList.tsx:46,134`; a future change to date formatting or fallback copy must be made in four places, which is exactly how the WR-02 divergence arose.

**Fix:** Introduce a single exported helper in `src/lib/price-data.ts` (e.g. `freshnessLabel(dates: string[]): string`) and import it in both choosers (and, per WR-02, in the other screens too).

### IN-02: "Reachability guards" assert raw source text of other test files

**File:** `tests/areapicker.test.tsx:184-193`; `tests/storechooser.test.tsx:261-269`
**Severity:** INFO

**Issue:** These guards `readFileSync` sibling test files and assert literal substrings such as `expect(districts).toBe(165)`, `expect(referencedCodes).toEqual(shopCodes)` and `2 * 1024 * 1024`. Any harmless reformat or refactor of the invariant suites (e.g. extracted constant, changed whitespace, renamed helper) breaks these guards, while an equivalent-but-differently-spelled assertion in the real suite would not be detected. They test prose, not behavior.

**Fix:** Move the invariant values into a shared module (e.g. `tests/invariants.ts` exporting `DISTRICT_COUNT = 165`, `MAX_GENERATED_BYTES = 2 * 1024 * 1024`) and have both the real suites and the guards import them, or drop the source-text guards once the invariant suites themselves are the single source of truth.

### IN-03: Redundant `css` exclusion in the chunk-selection regex

**File:** `tests/build-gate.test.ts:40-42, 49-51`
**Severity:** INFO

**Issue:** `name => /^index-.*\.js$/.test(name) && !name.includes('css')` applies a second filter that the first already guarantees: a name matching `\.js$` cannot be a Vite `.css` chunk, so `!name.includes('css')` can never change the result (it would only reject a hypothetical `index-...css....js` name that Vite does not emit).

**Fix:** Drop the redundant clause: `.find((name: string) => /^index-.*\.js$/.test(name))`. If the intent is to exclude a CSS chunk explicitly, assert on the extension once and keep a comment explaining why.

---

_Reviewed: 2026-12-03T08:42:49Z_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: standard_
