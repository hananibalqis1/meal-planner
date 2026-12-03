---
phase: 05-coverage-size-attribution-offline-hardening
verified: 2026-12-03T08:48:42Z
status: human_needed
score: 16/20 must-haves verified
covered_files:
  - ".planning/phases/05-coverage-size-attribution-offline-hardening/05-01-PLAN.md"
  - ".planning/phases/05-coverage-size-attribution-offline-hardening/05-01-SUMMARY.md"
  - ".planning/phases/05-coverage-size-attribution-offline-hardening/05-02-PLAN.md"
  - ".planning/phases/05-coverage-size-attribution-offline-hardening/05-02-SUMMARY.md"
  - ".planning/phases/05-coverage-size-attribution-offline-hardening/05-03-PLAN.md"
  - ".planning/phases/05-coverage-size-attribution-offline-hardening/05-03-SUMMARY.md"
  - ".planning/phases/05-coverage-size-attribution-offline-hardening/05-04-PLAN.md"
  - ".planning/phases/05-coverage-size-attribution-offline-hardening/05-04-SUMMARY.md"
  - ".planning/phases/05-coverage-size-attribution-offline-hardening/05-VALIDATION.md"
  - "src/components/AreaPicker.tsx"
  - "src/components/StoreChooser.tsx"
  - "tests/areapicker.test.tsx"
  - "tests/build-gate.test.ts"
  - "tests/offline.test.tsx"
  - "tests/onboarding.test.tsx"
  - "tests/settings.test.tsx"
  - "tests/shoppinglist.test.tsx"
  - "tests/storechooser.test.tsx"
covered_digest: "v4:sha256:73c50dc19e9c54420bdbdd3f4e6bfe092ca59302f80b74a85beff2a41b7321c2"
behavior_unverified: 2
overrides_applied: 0
behavior_unverified_items:
  - truth: "SC-1: An installed PWA can go offline and complete area → store → basket with zero failed requests."
    test: "Install the built PWA from the agent-served dist/ at http://127.0.0.1:4173, disconnect the network, then complete area search → store selection → priced basket."
    expected: "The full flow completes offline with zero failed requests and the freshness + CC BY 4.0 footer visible in both choosers."
    why_human: "A real service worker registration (skipWaiting/clientsClaim in dist/sw.js) and a real offline toggle cannot be exercised in jsdom; the zero-network spies and SW hash pin prove the code path but not installation or offline execution."
  - truth: "SC-2: Browser devtools show zero runtime network requests from the area/store flow — no geocoder, no price fetch."
    test: "With the browser devtools Network tab open against the served build, run area search and store selection."
    expected: "Zero requests to geocoders or price APIs; no runtime network activity from the area/store flow."
    why_human: "Devtools Network observation requires a real browser session; the source guard and three zero-call spies are automated proxies but not a devtools observation."
human_verification:
  - test: "Install the built PWA from the locally served dist/ (HTTPS or localhost), disconnect the network, then complete area search → store selection → priced basket."
    expected: "No failed requests; the full flow completes offline with the freshness and CC BY 4.0 footer visible in both choosers."
    why_human: "A real service worker and a real offline toggle cannot be exercised in jsdom."
  - test: "With browser devtools Network tab open, run area search and store selection against the served build."
    expected: "Zero requests to geocoders or price APIs; no runtime network activity from the area/store flow."
    why_human: "Devtools network observation requires a real browser session."
  - test: "At 375px viewport, inspect long premise names, addresses and the CC BY 4.0 license line in both choosers and the shopping list."
    expected: "Text wraps via overflow-wrap: anywhere with no horizontal scroll."
    why_human: "jsdom does not compute the CSS cascade or visual wrapping. Note: UI-REVIEW found the .as-of/.copy-status/.attribution rule at src/styles.css:399-404 lacks overflow-wrap: anywhere; verify the license line specifically."
  - test: "At 375px viewport, open a chooser with many shops and the basket table."
    expected: "Chooser lists stay within the 18rem scroll cap and the basket table's 10rem wrapped Item rowheader within the 44rem min-width shows no horizontal overflow of the page."
    why_human: "Scroll and sticky-column layout are visual outcomes not representable in jsdom."
---

# Phase 05: Coverage, Size, Attribution & Offline Hardening Verification Report

**Phase Goal:** The increment ships with a trustworthy offline experience — every shop reachable, attribution visible, snapshot within budget — proven by invariant tests before release.
**Verified:** 2026-12-03T08:48:42Z
**Status:** human_needed
**Re-verification:** No — initial verification

## Verification Mode Note

ROADMAP.md marks this phase `mode: mvp`, but the goal is deliberately **not** in `As a / I want to / so that` form. `query user-story.validate` returned `valid: false`. All four PLAN files record the same note: the goal is reproduced verbatim and is not rewritten (conversion would require `/gsd-mvp-phase 5`). Per the MVP-mode rule, a user-flow verification cannot be fabricated against a non-User-Story goal, so full goal-backward verification was applied against the five ROADMAP success criteria plus the PLAN `must_haves` (truths, artifacts, key_links, prohibitions). This is a verification-mode deviation only; no source change was made.

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | SC-1: installed PWA goes offline and completes area → store → basket with no failed requests | ⚠️ PRESENT_BEHAVIOR_UNVERIFIED | `dist/sw.js` has `skipWaiting()`/`clientsClaim()` and the current hashed chunk; preview `/` and `/sw.js` both HTTP 200; three zero-call spies in `tests/offline.test.tsx`. No real install/offline toggle in jsdom — see Human Verification. |
| 2 | SC-2: browser devtools show zero runtime network requests from the area/store flow | ⚠️ PRESENT_BEHAVIOR_UNVERIFIED | Source grep for `fetch(`/`XMLHttpRequest`/`sendBeacon` under `src/` returns zero; `tests/offline.test.tsx` runs 3 spies at 0 across four screens. No real devtools session — see Human Verification. |
| 3 | SC-3: automated invariants confirm every bundled shop and all 165 districts reachable | ✓ VERIFIED | `tests/areas.test.ts` (`referencedCodes === shopCodes`, `shopCodes.size > 325`, 165 district keys, all 165 district rows reachable) + `tests/coverage.test.ts` (`expect(districts).toBe(165)`); both green in full suite. Files unchanged in phase (git diff `be522d0..HEAD` = 0). |
| 4 | SC-4: CC BY 4.0 + `as of` freshness visible on every data-bearing screen incl. both choosers | ✓ VERIFIED | `AreaPicker.tsx:127-128`, `StoreChooser.tsx:103-104` render `.as-of`/`.attribution` after the ternary; chooser tests assert `/Prices as of/` + `/CC BY 4.0/i` in empty/populated/error; `shoppinglist.test.tsx:490,493,507,512` pins exact strings on screen and clipboard; `settings.test.tsx:303`. 25 chooser tests green. |
| 5 | SC-5: snapshot + installed bundle under ~2 MB via byte gate; suite green | ✓ VERIFIED | `npm test` 264 passed / 27 files; `npm run build` exit 0; CLI success `combined generated data: 1.50 MB / 2.00 MB ceiling`; `dist/` total ≤ 2,097,152 (`tests/build-gate.test.ts`). The "114" literal is stale per plan; gate uses zero failures. |
| 6 | Every district yields a priced four-meal week and a non-empty basket with subtotal/grand-total arithmetic | ✓ VERIFIED | `tests/coverage.test.ts:42-73` — per-district `totalKcal > 0`, `grandTotal > 0`, `unpriced` deduped; green. |
| 7 | area→store→basket flow makes zero runtime network requests: 3 spies at 0 and no banned token in `src/` | ✓ VERIFIED | `tests/offline.test.tsx:152-189,215-247` (fetch/XHR.open/sendBeacon all `not.toHaveBeenCalled()`); recursive non-vacuous source guard at `:32,109-115`; grep confirms zero matches. |
| 8 | Byte gate counts serialized bytes via `statSync`, so Unicode premise names count by byte length | ✓ VERIFIED | `tests/build-gate.test.ts:16,31-36` uses `statSync(...).size`; `tests/pipeline.test.mjs:175` sums `statSync(output).size + statSync(areasOutput).size`. CLI observed `1569506 bytes` (committed size 1,391,019 + 178,487). |
| 9 | Area/search/shop ordering deterministic across rebuilds; byte-identical regeneration; idempotent refresh + build; SW hash current | ✓ VERIFIED | Two `--from-snapshot` regenerations produced byte-identical `areas.json` (`cmp` IDENTICAL) with equal meta, postcode/town/district key order; rebuild exit 0 and `dist/sw.js` still names `index-CPF2THwr.js`. Caveat: regenerated `areas.json` differs from the *CSV-derived committed artifact* in 8 town `raw` casing fields only (e.g. `BUKIT MERTAJAM` vs `Bukit Mertajam`); keys, order and premiseCodes are identical and `titleCaseLabel` normalizes display — no invariant affected. |
| 10 | Byte arithmetic uses exact integers, no rounding of the 2,097,152-byte ceiling | ✓ VERIFIED | `const MAX_BYTES = 2097152` (`tests/build-gate.test.ts:11`), `2 * 1024 * 1024` (`scripts/area-index.mjs:12`), `Number(options['max-bytes'])` positive-integer check (`scripts/refresh-data.mjs:87`); `toBeLessThanOrEqual` with no rounding. |
| 11 | Empty inputs degrade explicitly: no-shops / no-store-selected / zero-result chooser states use documented copy; freshness falls back to `Prices as of unknown` with no source dates | ✓ VERIFIED | `AreaPicker.tsx:13-18,89-95`, `StoreChooser.tsx:12-19,54-60` retain approved copy; both derive `latestDate = [...sourceDates].sort().reverse()[0] ?? 'unknown'` (`:42`, `:38`). Empty/zero-result chooser cases green. |
| 12 | Empty states retain approved copy and keep the provenance footer visible (no blank, unattributed panel) | ✓ VERIFIED | Footer nodes sit after the `error ? … : empty ? … : populated` ternary in both components; `areapicker.test.tsx:41-42,59-60` and `storechooser.test.tsx:59-60,80-81,106-107,239-240` assert freshness + attribution in those states. |
| 13 | Zero-one-many rules retained; no district silently degrades to zero | ✓ VERIFIED | `StoreChooser.tsx:51-53` renders `0/1/N selected` via `role="status"`; `tests/coverage.test.ts` asserts a non-empty basket for all 165 districts; `shoppinglist.test.tsx` covers no-shops/no-selection/no-coverage states. |
| 14 | Phase 4 `estimated` partial states retained, text-first, no new partial state | ✓ VERIFIED | `tests/shoppinglist.test.tsx:336,390` assert estimated labels on screen and clipboard parity; `.estimate-note` text-first CSS at `styles.css:406-412`; no new production component or CSS token in phase (git diff shows only the two choosers). |
| 15 | Defensive resolution/basket pricing use `role="alert"` with documented copy only; raw exception text never reaches UI | ✓ VERIFIED | `safeSearch`/`safeShops` catch → `role="alert"` documented copy (`AreaPicker.tsx:27-33,90`, `StoreChooser.tsx:22-29,55`); raw sentinel `expect(document.body).not.toHaveTextContent(raw)` intact at `storechooser.test.tsx:228-236`. |
| 16 | One committed-data area → one store → one priced basket path fully offline with footer in both choosers | ✓ VERIFIED | `tests/offline.test.tsx:126-197` derives fixture from `areas.json`/`prices.json` (no literal dates/codes), drives one district row, one premise checkbox, asserts a rendered basket article, both chooser footers, and all spies at zero; passes. |
| 17 | A single release gate proves suite, strict build, byte gates, reachability, attribution and zero-network guards green before verify-work | ✓ VERIFIED | Re-ran `npm run build` (0), `npm test` (264/27), nine named guard files (97 passed / 9 files), byte-gate success + loud `exceeds` failure (exit 1). All exit codes as expected. |
| 18 | Manual criteria + two 375px backstops handed off as explicit human checks, never silently assumed green | ✓ VERIFIED | `05-VALIDATION.md:67-76` retains the four-row Manual-Only Verifications table with SC-1, SC-2 and both UI-SPEC backstops; `05-04-PLAN.md:161-180` carries four `<human-check>` blocks; frontmatter `status: validated`, `nyquist_compliant: true`, `wave_0_complete: true`. |
| 19 | B1: at 375px long premise names/addresses/license wrap via `overflow-wrap: anywhere` with no horizontal scroll | ? UNCERTAIN (human backstop) | Visual CSS outcome; jsdom cannot compute the cascade. `styles.css:429,441` has the rule for `.store-card h2`/`.store-address`, but the shared `.as-of/.copy-status/.attribution` rule at `:399-404` does **not** — concrete contract deviation already recorded as a WARNING in `05-UI-REVIEW.md:29`. Human check required. |
| 20 | B2: at 375px chooser lists stay within 18rem cap and basket pins a 10rem wrapped Item rowheader inside 44rem min-width with no horizontal overflow | ? UNCERTAIN (human backstop) | `styles.css:112,208` (18rem), `:459,536` (44rem), `:502,510-511` (10rem wrapped rowheader) are present in code; visual scroll/overflow outcome is not representable in jsdom. Human check required. |

**Score:** 16/20 truths verified; 2 present + behavior-unverified (SC-1, SC-2); 2 human-only visual backstops (B1, B2). 0 failed.

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `tests/offline.test.tsx` | Non-vacuous source guard + 3-spy zero-network flow + committed-data tracer | ✓ VERIFIED | 259 lines; recursive enumeration, guard first, zero spy calls |
| `tests/build-gate.test.ts` | dist byte total, SW hash, CLI success + loud failure, compiled literals | ✓ VERIFIED | 5 tests; `statSync` total, `index-*.js` hash, `exceeds` throw |
| `tests/areapicker.test.tsx` | Chooser freshness/attribution matrix + reachability source guard | ✓ VERIFIED | `/Prices as of/` + `/CC BY 4.0/i` in two states; 165-pin assertions |
| `tests/storechooser.test.tsx` | Chooser matrix across empty/populated/error + raw sentinel | ✓ VERIFIED | Four footer-state assertions; raw sentinel intact |
| `tests/shoppinglist.test.tsx` | Exact provenance screen + clipboard regression pin | ✓ VERIFIED | Lines 490,493,497-512 |
| `tests/settings.test.tsx` | Existing price-provenance regression pin | ✓ VERIFIED | Line 303 |
| `src/components/AreaPicker.tsx` | Provenance footer after ternary, `unknown` fallback | ✓ VERIFIED | Lines 5,42,127-128; import from `price-data.ts` |
| `src/components/StoreChooser.tsx` | Same footer, no fabricated date | ✓ VERIFIED | Lines 2,38,103-104 |
| `05-VALIDATION.md` | Sign-off + four manual rows retained | ✓ VERIFIED | Frontmatter approved; 4-row manual table |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `tests/offline.test.tsx` | `src/App.tsx` | `render(App)` + userEvent flow in 3 spies | WIRED | `:126-197` |
| `tests/offline.test.tsx` | `vite.config.ts` | `readFileSync` assert `registerType: 'autoUpdate'` | WIRED | `:33,106` |
| `tests/build-gate.test.ts` | `vite.config.ts` | `readFileSync` autoUpdate assertion | WIRED | `:79` |
| `tests/areapicker.test.tsx` | `src/components/AreaPicker.tsx` | `toHaveTextContent` freshness/attribution | WIRED | `:41-42,59-60` |
| `tests/storechooser.test.tsx` | `src/components/StoreChooser.tsx` | Scoped `.store-chooser` assertions | WIRED | `:59-60,80-81,106-107,239-240` |
| `src/components/AreaPicker.tsx` | `src/lib/price-data.ts` | Static import; `meta.sourceDates`/`meta.license` | WIRED | `:5,42,128` |
| `src/components/StoreChooser.tsx` | `src/lib/price-data.ts` | Same static import, no runtime fetch | WIRED | `:2,38,104` |
| `src/components/AreaPicker.tsx` / `StoreChooser.tsx` | `src/styles.css` | Existing `.as-of`/`.attribution` rule | PARTIAL | Class names resolve to `:399-404`; visual wrap mechanism absent — see truth 19 |
| `tests/build-gate.test.ts` | `dist/assets/index-*.js` | Current hashed chunk read back | WIRED | `Prices as of` + `CC BY 4.0` present |
| `tests/coverage.test.ts` | `src/data/generated/prices.json` | Unchanged 165-district priced-week invariant | WIRED | Green; file unmodified in phase |
| `tests/areas.test.ts` | `src/data/generated/areas.json` | Unchanged all-shop/165 invariant | WIRED | Green; file unmodified in phase |
| `tests/build-gate.test.ts` | `scripts/refresh-data.mjs` | `execFileSync --from-snapshot --max-bytes 2097152` | WIRED | `:59-70` |
| `tests/offline.test.tsx` | `Settings.tsx` / `ShoppingList.tsx` | Expanded 4-screen spy sweep | WIRED | `:220-241` |
| `tests/shoppinglist.test.tsx` | `src/components/ShoppingList.tsx` | Exact pinned strings | WIRED | `:490,493` |
| `05-VALIDATION.md` | `tests/offline.test.tsx`, `tests/build-gate.test.ts`, `tests/areapicker.test.tsx` | Per-task status rows | WIRED | `:43-49` |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|---------------|--------|--------------------|--------|
| `AreaPicker.tsx` freshness/attribution | `latestDate`, `priceData.meta.license` | Static `priceData` import from committed `prices.json` | Yes — no fabricated date; `?? 'unknown'` only when no dates | ✓ FLOWING |
| `StoreChooser.tsx` freshness/attribution | Same | Same static import | Yes | ✓ FLOWING |
| Area results | `searchAreas(query)` rows | Bundled `areas.json` index | Yes | ✓ FLOWING |
| Shop rows | `shopsForArea(area)` | Bundled `prices.json` snapshot | Yes | ✓ FLOWING |
| Basket lines / totals | `sweepBasket`, `App` basket | Committed snapshot via `buildBasket` | Yes | ✓ FLOWING |
| `tests/offline.test.tsx` fixture | `fixtureKey`, `chosenCode` | Parsed `areas.json` + `prices.json` at runtime | Yes — no literal codes/dates | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Strict build | `npm run build` | exit 0; hashed chunk `index-CPF2THwr.js` | ✓ PASS |
| Full suite | `npm test` | 264 passed / 27 files, exit 0 | ✓ PASS |
| Nine guard files | `npm test -- <9 named files>` | 97 passed / 9 files, exit 0 | ✓ PASS |
| Byte gate success | `node scripts/refresh-data.mjs --from-snapshot … --max-bytes 2097152` | `combined generated data: 1.50 MB / 2.00 MB ceiling`, exit 0 | ✓ PASS |
| Byte gate loud failure | same with `--max-bytes 1` | `1569506 bytes exceeds the 1 byte offline budget`, exit 1 | ✓ PASS |
| SW freshness | grep current chunk basename in `dist/sw.js` | `index-CPF2THwr.js` present | ✓ PASS |
| Preview server | `curl -o /dev/null -w %{http_code}` `/`, `/sw.js` | 200 / 200 | ✓ PASS |
| Determinism | two `--from-snapshot` runs + `cmp` | `areas.json` IDENTICAL | ✓ PASS |
| No banned network API | `grep -rE 'fetch\(|XMLHttpRequest|sendBeacon' src/` | zero matches | ✓ PASS |

### Probe Execution

No `probe-*.sh` files exist and no PLAN/SUMMARY declares a probe. Step 7c: SKIPPED (no probes).

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|-------------|-------------|--------|----------|
| DATA-02 | 05-01, 05-02, 05-03, 05-04 (all declare `requirements: [DATA-02]`) | Automated invariant tests prove every bundled shop and every district remains reachable and that no runtime network request is introduced | ✓ SATISFIED | SC-3/SC-4/SC-5 and truths 3,4,5,6,7,8,16,17 verified; `REQUIREMENTS.md:27` and traceability `:74` map DATA-02 to Phase 5 |

No orphaned requirements: `REQUIREMENTS.md` maps only DATA-02 to Phase 5, and all four plans claim it. All v1 requirements are marked complete.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| `tests/offline.test.tsx` | 214 | `mockImplementation(() => {})` on `window.print` | ℹ️ Info | Test spy, not an empty production implementation |
| `src/components/AreaPicker.tsx` | 17,85 | `PLACEHOLDER_COPY` / `placeholder=` | ℹ️ Info | Legitimate input placeholder attribute, not a stub marker |
| `src/styles.css` | 399-404 | `.attribution` lacks `overflow-wrap: anywhere` claimed by UI-SPEC:124 | ⚠️ Warning | Feeds human backstop B1; already deferred in `05-UI-REVIEW.md:29` as WARNING; not a goal blocker |
| `tests/areapicker.test.tsx` / `tests/storechooser.test.tsx` | — | No source-date regex assertion present (plans asked for one in each) | ℹ️ Info | Outcome holds (no date literals in new code; offline test has the guard); mechanism partial only |
| (all changed files) | — | `TBD`/`FIXME`/`XXX` | none | Debt-marker gate clean |
| (all 9 commits) | — | Commit existence | none | `d00d9a7, 428f40c, 96aaaed, 3a3e3ba, 6e8b9fa, 0db85a1, 97dfcdf, e88c4bf, 2ef1b68` all valid commits |

Code-review findings in `05-REVIEW.md` (WR-01, WR-02, IN-01/02/03) are all deferred with rationale in `05-REVIEW-DISPOSITION.md` (`open: 0`). They are maintainability/process advisories, not must-have failures. UI-REVIEW scored 19/24 with warnings only. No blocker or debt marker found.

### Human Verification Required

Four checks remain. These are the only non-green items; all four come verbatim from the `<human-check>` blocks in `05-04-PLAN.md` and are recorded in `05-VALIDATION.md:67-74`.

#### 1. SC-1 — PWA offline install and full flow

**Test:** Install the built PWA from the locally served `dist/` (HTTPS or localhost), disconnect the network, then complete area search → store selection → priced basket.
**Expected:** No failed requests; the full flow completes offline with the freshness and CC BY 4.0 footer visible in both choosers.
**Why human:** A real service worker and a real offline toggle cannot be exercised in jsdom.

#### 2. SC-2 — Devtools network silence

**Test:** With browser devtools Network tab open, run area search and store selection against the served build.
**Expected:** Zero requests to geocoders or price APIs; no runtime network activity from the area/store flow.
**Why human:** Devtools network observation requires a real browser session.

#### 3. UI-SPEC long-text backstop (375px)

**Test:** At 375px viewport, inspect long premise names, addresses and the CC BY 4.0 license line in both choosers and the shopping list.
**Expected:** Text wraps via `overflow-wrap: anywhere` with no horizontal scroll.
**Why human:** jsdom does not compute the CSS cascade or visual wrapping. **Note:** the `.as-of/.copy-status/.attribution` rule at `src/styles.css:399-404` does not currently declare `overflow-wrap: anywhere` — check the license line specifically.

#### 4. UI-SPEC overflow backstop (375px)

**Test:** At 375px viewport, open a chooser with many shops and the basket table.
**Expected:** Chooser lists stay within the 18rem scroll cap and the basket table's 10rem wrapped Item rowheader within the 44rem min-width shows no horizontal overflow of the page.
**Why human:** Scroll and sticky-column layout are visual outcomes not representable in jsdom.

### Gaps Summary

No blocking gaps. All 16 programmatically checkable must-haves are verified, all artifacts are substantive and wired, all key links are wired (one PARTIAL visual link routed to human), all three test-tier prohibitions have wired enforcement (unweakened invariant source pins; zero-network source guard + spies; footer-after-ternary + `unknown` fallback with no date literals), requirements coverage is complete, and the debt-marker gate is clean.

Four items require human verification (SC-1, SC-2, and two 375px visual backstops) — automated evidence can only prove the code path and generated artifacts, not a real service-worker install, a real offline toggle, a devtools Network tab, or CSS visual outcomes. Status is therefore `human_needed`, not `passed`.

Two advisory observations, neither blocking: (a) the shared attribution CSS rule lacks the `overflow-wrap: anywhere` the UI-SPEC claims (fed into human check 3); (b) regenerated `areas.json` differs from the CSV-derived committed artifact in 8 town `raw` casing fields only, with identical keys/order/premiseCodes and display-normalized labels (truth 9).

---

_Verified: 2026-12-03T08:48:42Z_
_Verifier: the agent (gsd-verifier)_
