---
phase: 04-selected-store-basket-pricing-empty-states
verified: 2026-12-02T00:34:17Z
status: gaps_found
score: 35/42 must-haves verified
covered_files:
  - ".planning/phases/04-selected-store-basket-pricing-empty-states/04-01-PLAN.md"
  - ".planning/phases/04-selected-store-basket-pricing-empty-states/04-01-SUMMARY.md"
  - "src/App.tsx"
  - "src/components/ShoppingList.tsx"
  - "src/lib/basket.ts"
  - "src/lib/types.ts"
  - "src/styles.css"
  - "tests/app.test.tsx"
  - "tests/basket.test.ts"
  - "tests/coverage.test.ts"
  - "tests/settings.test.tsx"
  - "tests/shoppinglist.test.tsx"
covered_digest: "v4:sha256:b0faa1488e384c5aea9240b3d4251aadb9dc439461a4c8a3c8be3ef6c7d842e4"
behavior_unverified: 0
overrides_applied: 0
gaps:
  - truth: "UI long-text backstop: premise names, addresses and ingredient names wrap via `overflow-wrap:anywhere` (04-UI-SPEC.md:130; UI-SPEC lifted must-have)"
    status: failed
    reason: "The approved UI-SPEC requires overflow-wrap:anywhere on premise names, addresses and ingredient names so they never force horizontal page scroll at narrow widths. src/styles.css declares overflow-wrap:anywhere only at lines 141, 148, 255, 261 and 538 (.area-picker__*, .store-chooser__*, .source-urls) — there is no rule on .store-card h2 (411-413), .store-address (69-72) or .ingredient (503-507). This is a deterministic code-level miss, independently corroborated by 04-UI-REVIEW.md:31,119. Not merely a held-out visual abstention: the mechanism itself is absent."
    artifacts:
      - path: "src/styles.css"
        issue: "Missing overflow-wrap:anywhere on .store-card h2, .store-address and .ingredient; long vendor names/addresses can force horizontal page scroll at 375px."
    missing:
      - "Add overflow-wrap: anywhere to .store-card h2, .store-address and .ingredient (reusing the existing declaration pattern), then confirm no horizontal page scroll at narrow widths."
  - truth: "A ticked shop with no price for an ingredient does not drop it, does not force an unselected store, and an estimated price is shown labelled and sourced as the average across the SELECTED shops that stock it (D-02, BASKET-01)"
    status: failed
    reason: "The D-02 'selected-source' estimate is unreachable from buildBasket. confirmedNames (src/lib/basket.ts:304-307) marks any ingredient stocked by at least one ticked shop as confirmed, so the estimate loop (318-348) only ever sees ingredients that NO ticked shop stocks — selectedPool (325-326) is always empty and estimateSource is unconditionally 'area' (330). The 'estimated — average from your selected shops' label is emitted only by a hand-built component fixture (tests/shoppinglist.test.tsx:252-267), never by production code. Verified against source and by running the named test 'a ticked shop that stocks the ingredient is confirmed' (PASS). Corroborated by WR-01 in 04-REVIEW.md:41-66; 04-REVIEW-DISPOSITION.md still lists WR-01 as 'open' (not fixed/skipped/deferred). PLAN/SUMMARY document this as reconciled research assumption A1, but that reconciliation was never user-confirmed and the approved UI-SPEC still promises the label."
    artifacts:
      - path: "src/lib/basket.ts"
        issue: "selectedPool/estimateSource='selected' branch (325-330) cannot be reached; ticked-stocked ingredients are always assigned as confirmed at 304-316."
      - path: "src/components/ShoppingList.tsx"
        issue: "estimateLabel() 'selected' branch (33-35) renders only for fixtures; users cannot reach it through the app."
    missing:
      - "Resolve WR-01: either (A) emit a genuine D-02 selected-source estimate inside the arithmetic-safe model and add a buildBasket test asserting estimateSource === 'selected', or (B) delete the dead branch and amend 04-CONTEXT.md D-02 / 04-UI-SPEC.md:94,138 / 04-VALIDATION.md:56 so the UI stops promising a label the app cannot render."
---

# Phase 4: Selected-Store Basket Pricing & Empty States Verification Report

**Phase Goal:** The weekly basket is priced only from the stores the user selected, with per-store and total figures that add up, preserved provenance, and graceful handling of missing coverage.
**Verified:** 2026-12-02T00:34:17Z
**Status:** gaps_found
**Re-verification:** No — initial verification

**Mode note:** ROADMAP marks this phase `mode: mvp`, but the goal is not a User Story. `gsd_run query user-story.validate --story "<goal>" --pick valid` returned `false`, so the MVP User-Flow-Coverage table is not applicable. Verification was performed with the standard goal-backward methodology against the 5 ROADMAP success criteria and the 42 PLAN must_haves, per the orchestrator's instruction. This is recorded as an informational discrepancy, not a gap.

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Basket priced ONLY from ticked shops; no unselected shop rendered, added, or silently widened | ✓ VERIFIED | `basket.ts:264-280` pool = selectedCodes ∩ areaShops; `289-299` seeds ticked only; `basket.test.ts:306-333`; `coverage.test.ts:71-72` |
| 2 | `Σ store.subtotal === round2(grandTotal)`; round2 every figure; no NaN/negative; empty-safe | ✓ VERIFIED | `basket.ts:350-353`; `basket.test.ts:372-394`; `coverage.test.ts:63-70` all 165 districts; spot-check PASS |
| 3 | `confirmedTotal + estimatedTotal === grandTotal`; estimates included in subtotals | ✓ VERIFIED | `basket.ts:354-359`; `basket.test.ts:388-392`; `coverage.test.ts:67-68` |
| 4 | Selection change recomputes ONLY basket; plan/cheat/log/planVersion/persist/storage untouched; no dialog; STATE_VERSION 2 | ✓ VERIFIED | `App.tsx:48-55,143-149`; `app.test.tsx:280`; spot-check PASS |
| 5 | Regeneration keeps meal plan & cheat day intact while recomputing totals | ✓ VERIFIED | `App.tsx:82-119`; `app.test.tsx:342`; D-07 |
| 6 | Ticked shop lacking an ingredient → labelled estimate averaged from SELECTED shops that stock it (D-02) | ✗ FAILED | `basket.ts:304-330` branch unreachable; `basket.test.ts:357-370` confirms ticked-stocked → confirmed; WR-01 `04-REVIEW.md:41`; see Gap 2 |
| 7 | No selected shop stocks it → estimate from ALL shops in chosen area, broader source labelled (D-03) | ✓ VERIFIED | `basket.ts:328-347`; `basket.test.ts:335-355` asserts `estimateSource:'area'`, average 11, counted once |
| 8 | Estimates included in subtotals/grand AND split into estimatedTotal; summary shows Confirmed/Estimated/Grand | ✓ VERIFIED | `basket.ts:354-359`; `ShoppingList.tsx:208-214` |
| 9 | One section per ticked store incl. RM 0.00; single summary after all stores | ✓ VERIFIED | `basket.ts:289-299`; `ShoppingList.tsx:155-218`; `basket.test.ts:396-405`; `shoppinglist.test.tsx:269-298` |
| 10 | Provenance preserved for priced & estimated lines (pack size, as-of, sourceNote, CC BY 4.0); estimates never invented | ✓ VERIFIED | `ShoppingList.tsx:191,200,215-217,230-233,240`; `basket.ts:218-242`; `shoppinglist.test.tsx:360` |
| 11 | Estimated lines carry `estimated=true` + `estimateSource` + visible text label + `#f1f8e9` tint + clipboard parity | PARTIAL | Area path fully verified (`basket.test.ts:335-355`, `shoppinglist.test.tsx:223,360`); 'selected' label unreachable — same root cause as #6 |
| 12 | Clipboard `asText()` matches screen (labels, Confirmed/Estimated/Grand, unpriced, provenance) | ✓ VERIFIED | `ShoppingList.tsx:47-80`; `shoppinglist.test.tsx:144,223` |
| 13–20 | Eight BASKET-02 empty/error truths: no shops selected; no shops found; no area; empty plan; unpriced group; defensive error; no total in any empty state; ordered precedence | ✓ VERIFIED | `ShoppingList.tsx:10-28,105-132,220-228`; `shoppinglist.test.tsx:213,300-358`; spot-check 'no shops selected' PASS |
| 21 | PROBE idempotency/purity: `buildBasket` pure, synchronous, no input mutation | ✓ VERIFIED | `basket.ts:256-369` no module mutable state; `basket.test.ts:421-433` deep-equal + input unchanged |
| 22 | PROBE concurrency / no stale closure: derivation from latest selectedCodes | ✓ VERIFIED | `App.tsx:32-55` render-time `useMemo`; `app.test.tsx:380` rapid toggles never persist |
| 23 | FLAGGED ASSUMPTION: BASKET-02 has no additional edge classification | DOCUMENTED | Stated in PLAN/SUMMARY; no independent behavioral proof (acknowledgment, not a behavior) |
| 24 | FLAGGED ASSUMPTION: research A1 D-02 literal-vs-arithmetic reconciliation | DOCUMENTED | Root cause of Gap 2; `04-01-PLAN.md` / `04-01-SUMMARY.md:171`; never user-confirmed |
| 25 | FLAGGED ASSUMPTION: research A5 `sourceNote` stays verbatim `catalog.note` | DOCUMENTED | `basket.ts:263`; acknowledged in PLAN/SUMMARY, not independently verifiable as a user-facing behavior |
| 26–34 | Nine UI-SPEC covered rows: 4 empty states, unpriced, populated, partial estimates, zero-one-many, error, a11y | ✓ VERIFIED | `ShoppingList.tsx` + `tests/shoppinglist.test.tsx`; `04-UI-REVIEW.md:110-115` |
| 35 | UI overflow backstop: tables inside `.table-scroll` (`overflow-x:auto`), narrow-width visual check confirms no clipping | ABSTAINED (human) | `.table-scroll { overflow-x:auto }` present (`styles.css:415-418`); held-out visual check not capturable — `04-UI-REVIEW.md:5,120` |
| 36 | UI long-text backstop: premise names/addresses/ingredient names wrap via `overflow-wrap:anywhere` | ✗ FAILED | `styles.css` has no rule on `.store-card h2`, `.store-address`, `.ingredient`; see Gap 1 |
| 37 | UI loading dismissed: synchronous bundled JSON, no fetch/spinner/runtime fetch | ✓ VERIFIED | No `fetch`/network in phase code; `App.tsx:35-55` synchronous derivation |
| 38 | UI a11y: role=status/alert, `<article aria-label>` + `<h2>`, text-first estimates, focus ring | ✓ VERIFIED | `ShoppingList.tsx:105-132,157-162,187-189`; `styles.css:180-186` |
| 39 | Estimate averages per identical real pack (itemCode+unit+item+grams), round2, packGrams!==null, no fabrication | ✓ VERIFIED | `basket.ts:218-242`; `basket.test.ts:335-355` |
| 40 | Pack selection unchanged/correct; ITEM_ALIASES-only; candidateFor ticked-only; no 5% second-store add | ✓ VERIFIED | `basket.ts:128-216,282-287`; `basket.test.ts:107-265,142` |
| 41 | `unpriced` computed AFTER ladder; area-stocked ingredient → estimate, not unpriced | ✓ VERIFIED | `basket.ts:318-348`; `basket.test.ts:335-355,295-302` |
| 42 | No storage-schema change; STATE_VERSION 2; ephemeral selection; additive optional fields only | ✓ VERIFIED | `types.ts:199-234`; `App.tsx:30,77,116`; `app.test.tsx:209` |

**Score:** 35/42 truths verified (2 failed, 1 partial, 1 backstop-abstained, 3 documented assumptions).
**Behavior_unverified:** 0 — every state-transition/purity invariant has a passing named test.

### Deferred Items

None. Phase 5 ("Coverage, Size, Attribution & Offline Hardening") success criteria concern offline PWA flow, no network requests, 165-district reachability, attribution and the ~2 MB budget. Neither gap (D-02 selected-source label; long-text overflow-wrap) is covered there, so both remain real gaps.

### Advisory (New Scope, Unevidenced)

None — initial verification; the re-verification evidence gate does not apply.

### Required Artifacts

Automated `verify.artifacts` returned 8/8 passed (exit 0). Manual substantive/wired/data-flow checks below.

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `src/lib/types.ts` | Additive-optional basket contract | ✓ VERIFIED | `EstimateSource`, `BasketLine.estimated?/estimateSource?`, `Basket.confirmedTotal?/estimatedTotal?` (199-234); wired into basket/ShoppingList |
| `src/lib/basket.ts` | 4-arg pool-restricted buildBasket, ladder, totals | ✓ VERIFIED | 383 lines, substantive; real pack data via `ITEM_ALIASES`/`collectOffers`; pure (no static fallback) |
| `src/App.tsx` | useMemo derivation, no persist on selection | ✓ VERIFIED | Imports & uses `buildBasket`, `shopsForArea/Codes`, `ShoppingList`, `storage`; data flows from state → basket → render |
| `src/components/ShoppingList.tsx` | Ordered empty states, estimates, summary, provenance | ✓ VERIFIED | 245 lines; all copy verbatim; renders derived basket only; clipboard parity |
| `src/styles.css` | Estimate tint/label, summary placement | ⚠️ PARTIAL | Phase 4 additions present; long-text overflow-wrap backstop missing (Gap 1); typography deviations noted below |
| `tests/basket.test.ts` | 4-arg contract, invariants | ✓ VERIFIED | 21 tests, value-level assertions, no skips |
| `tests/shoppinglist.test.tsx` | States, labels, clipboard | ✓ VERIFIED | 17 tests, no skips; 'selected' label only as hand-built fixture (Gap 2) |
| `tests/app.test.tsx` | D-07 isolation | ✓ VERIFIED | 14 tests, no skips; persistence/key-shape asserted |

### Key Link Verification

`verify.key-links` reported 0/8 with detail "Target not referenced in source" — a verb false negative: it searches for literal `src/...` paths, but imports use relative module names. Manual wiring verification (grep of imports + usage) confirms all 8 links are WIRED:

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| `App.tsx` | `basket.ts` | `import { buildBasket, safeBasket } from './lib/basket'` (8); called at 51,75,85,107 | ✓ WIRED | useMemo try/catch |
| `App.tsx` | `shops.ts` | `import { shopsForArea, shopsForCodes }` (13); used 36,44 | ✓ WIRED | area pool + selectedCount |
| `App.tsx` | `ShoppingList.tsx` | imported (5); rendered 143-149 with basket/hasArea/counts/planEmpty | ✓ WIRED | — |
| `ShoppingList.tsx` | `types.ts` | `import type { Basket, EstimateSource }` (4); used throughout | ✓ WIRED | — |
| `basket.ts` | `types.ts` | `import type {...}` (4-6); return types | ✓ WIRED | — |
| `basket.ts` | `shops.ts` | `areaShops` param from App (`shopsForArea`); pool ∩ selectedCodes at 264-276 | ✓ WIRED (data flow) | no direct import by design |
| `basket.ts` | `item-aliases.ts` | `import { ITEM_ALIASES }` (1); used at 70 + averaging | ✓ WIRED | — |
| `App.tsx` | `storage.ts` | `import { loadState, saveState }` (14); used 24,63; no persist on selection | ✓ WIRED | — |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| `basket.ts` | `pool` | `selectedCodes` ∩ `areaShops` from `App.tsx` | Yes — real committed price snapshot | ✓ FLOWING |
| `basket.ts` | estimate prices | `averagedOffers` over real pool packs | Yes — no invented pack/code/date | ✓ FLOWING |
| `ShoppingList.tsx` | `basket` | derived `useMemo` in `App.tsx:48-55` | Yes — not `state.basket` | ✓ FLOWING |
| `ShoppingList.tsx` | totals | `confirmedTotal`/`estimatedTotal`/`grandTotal` computed in basket.ts | Yes | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Arithmetic invariants | `npx vitest run tests/basket.test.ts -t "sums: subtotals, grand total"` | 1 passed | ✓ PASS |
| D-07 selection isolation | `npx vitest run tests/app.test.tsx -t "selection recomputes only the basket"` | 1 passed | ✓ PASS |
| No-shops empty state | `npx vitest run tests/shoppinglist.test.tsx -t "no shops selected: shows the exact copy"` | 1 passed | ✓ PASS |
| WR-01 evidence (ticked-stock → confirmed) | `npx vitest run tests/basket.test.ts -t "a ticked shop that stocks the ingredient is confirmed"` | 1 passed | ✓ PASS (confirms Gap 2) |

### Probe Execution

No probe scripts declared or conventional `scripts/*/tests/probe-*.sh` present for this phase. SKIPPED (not applicable).

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ---------- | ----------- | ------ | -------- |
| BASKET-01 | 04-01-PLAN.md | Weekly basket priced only from selected stores, per-store subtotals + grand total | ✓ SATISFIED | Truths 1-12,39-42; `basket.test.ts`, `coverage.test.ts` |
| BASKET-02 | 04-01-PLAN.md | Explicit non-crashing states for no shops found, no stores selected, no coverage | ✓ SATISFIED | Truths 13-20; `shoppinglist.test.tsx:213,300-358` |

Both REQUIREMENTS.md Phase 4 IDs are claimed by the PLAN — no orphaned requirements.

### Test Quality Audit

| Test File | Linked Req | Skipped | Circular | Assertion Level | Verdict |
| --------- | ---------- | ------- | -------- | --------------- | ------- |
| `tests/basket.test.ts` | BASKET-01 | 0 | none | Value + behavioral (invariants, purity) | PASS |
| `tests/shoppinglist.test.tsx` | BASKET-02 | 0 | none | Value (verbatim copy, roles, totals) | PASS |
| `tests/app.test.tsx` | BASKET-01/02 | 0 | none | Behavioral (no setItem, key set, isolation) | PASS |
| `tests/coverage.test.ts` | BASKET-01 | 0 | none | Value (165-district invariants) | PASS |
| `tests/settings.test.tsx` | BASKET-01 | 0 | none | Value (schema compat) | PASS |

Disabled tests on requirements: 0. Circular patterns: 0. Insufficient assertions: 0.

### Decision Coverage

All trackable CONTEXT.md decisions are honored by shipped artifacts. (7/7 — `check.decision-coverage-verify`.)

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| `src/styles.css` | 411-413,69-72,503-507 | Missing long-text wrap backstop | 🛑 Blocker | Gap 1 — long labels can force horizontal scroll |
| `src/lib/basket.ts` | 325-330 | Unreachable branch (dead D-02 code) | 🛑 Blocker | Gap 2 — approved UI promise never rendered |
| `src/styles.css` | 34-36,509-513,383-385 | Typography/spacing deviations from UI-SPEC | ⚠️ Warning | IN-03 / UI-REVIEW typography 2/4; visual hierarchy diluted; not a must-have truth |
| `src/App.tsx` | 77,116 | Hardcoded `version: 2` instead of `STATE_VERSION` | ℹ️ Info | IN-02 — maintenance hazard; current behavior correct |
| `src/components/ShoppingList.tsx` | 38-44 | `sumLines` legacy fallback guards unreachable state | ℹ️ Info | IN-04 — harmless; all production baskets carry totals |

No `TBD`/`FIXME`/`XXX` markers, no disabled tests, no circular test patterns, no stub implementations. `return null` matches in `basket.ts`/`App.tsx` are legitimate guards (no offers, no state, error catch), not stubs.

### Human Verification Required

1. **Narrow-width overflow backstop**
   **Test:** At a 375px viewport, open the shopping list with a populated basket containing long item names; inspect the store tables.
   **Expected:** Tables stay inside `.table-scroll` with no clipping and no horizontal page scroll.
   **Why human:** `.table-scroll { overflow-x: auto }` is present in source, but jsdom cannot measure layout and screenshots could not be captured in this session (`04-UI-REVIEW.md:5,120`).

2. **Long-label wrapping backstop**
   **Test:** At a 375px viewport, view a basket with long premise names, addresses and ingredient names.
   **Expected:** Labels wrap without horizontal page scroll.
   **Why human:** Visual layout cannot be asserted programmatically; note the code-level `overflow-wrap: anywhere` mechanism is itself missing (Gap 1) and must be fixed first.

### Gaps Summary

The core phase goal is achieved: all 5 ROADMAP success criteria are implemented and behaviorally proven, both requirements BASKET-01/BASKET-02 are satisfied, 7/7 locked decisions are honored, and the arithmetic, isolation, provenance and empty-state invariants hold across all 165 districts. Two must-have truths nonetheless fail at the code level and block a clean pass:

1. **D-02 selected-source estimate label is unreachable (WR-01).** `buildBasket` classifies every ticked-stocked ingredient as confirmed, so the `estimateSource='selected'` branch and its approved label can never render in production. Documented as assumption A1 but never user-confirmed, and the code-review disposition still marks WR-01 open. Requires a developer decision (Option A vs Option B in `04-REVIEW.md`).

2. **Long-text overflow-wrap backstop missing.** The approved UI-SPEC requires `overflow-wrap: anywhere` on premise names, addresses and ingredient names; `styles.css` does not declare it on those selectors. Add the declarations and confirm visually.

A held-out narrow-width overflow check remains human-unverifiable, but does not on its own change the status (gaps_found takes precedence).

---

_Verified: 2026-12-02T00:34:17Z_
_Verifier: the agent (gsd-verifier)_
