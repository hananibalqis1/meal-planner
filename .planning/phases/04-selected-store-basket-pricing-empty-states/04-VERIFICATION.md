---
phase: 04-selected-store-basket-pricing-empty-states
verified: 2026-12-02T06:50:01Z
status: human_needed
score: 38/42 must-haves verified
covered_files:
  - ".planning/REQUIREMENTS.md"
  - ".planning/ROADMAP.md"
  - ".planning/phases/04-selected-store-basket-pricing-empty-states/04-01-PLAN.md"
  - ".planning/phases/04-selected-store-basket-pricing-empty-states/04-01-SUMMARY.md"
  - ".planning/phases/04-selected-store-basket-pricing-empty-states/04-02-PLAN.md"
  - ".planning/phases/04-selected-store-basket-pricing-empty-states/04-02-SUMMARY.md"
  - ".planning/phases/04-selected-store-basket-pricing-empty-states/04-03-PLAN.md"
  - ".planning/phases/04-selected-store-basket-pricing-empty-states/04-03-SUMMARY.md"
  - ".planning/phases/04-selected-store-basket-pricing-empty-states/04-04-PLAN.md"
  - ".planning/phases/04-selected-store-basket-pricing-empty-states/04-04-SUMMARY.md"
  - ".planning/phases/04-selected-store-basket-pricing-empty-states/04-CONTEXT.md"
  - ".planning/phases/04-selected-store-basket-pricing-empty-states/04-RESEARCH.md"
  - ".planning/phases/04-selected-store-basket-pricing-empty-states/04-SECURITY.md"
  - ".planning/phases/04-selected-store-basket-pricing-empty-states/04-UI-SPEC.md"
  - ".planning/phases/04-selected-store-basket-pricing-empty-states/04-VALIDATION.md"
  - "src/App.tsx"
  - "src/components/ShoppingList.tsx"
  - "src/lib/basket.ts"
  - "src/lib/types.ts"
  - "src/styles.css"
  - "tests/app.test.tsx"
  - "tests/basket.test.ts"
  - "tests/contrast.test.ts"
  - "tests/phase04-presentation.test.tsx"
  - "tests/shoppinglist.test.tsx"
covered_digest: "v4:sha256:73226cbd657fc83a501d4dc4ee4d87df41dd6605d4644b8dfb267a87c4f1c62a"
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: gaps_found
  previous_score: 35/42
  gaps_closed:
    - "D-02 selected-source estimate label reachable from production buildBasket (WR-01): confirmedNames uses .every() (basket.ts:306-307), strict-subset selectedPool emits estimateSource 'selected' (basket.ts:327-332), exact approved label renders (ShoppingList.tsx:33); named buildBasket test passes."
    - "Long-text overflow-wrap:anywhere backstop: declarations present on .store-card h2 (styles.css:429), .store-address (:441) and .ingredient (:536); asserted by tests/phase04-presentation.test.tsx, which passes."
  gaps_remaining: []
  regressions: []
advisory:
  - finding: "ROADMAP Phase 4 goal is not in canonical User Story format; user-story.validate returns valid=false"
    category: other
    reason: "The MVP mode guard cannot derive a User-Flow-Coverage table from the terse ROADMAP goal. Verification used goal-backward methodology against the 5 non-negotiable ROADMAP Success Criteria, consistent with the Phase 1 and Phase 3 verification precedent for this project. The orchestrator may run /gsd-mvp-phase 4 to reformat; no implementation impact."
    evidence_status: "verbatim CLI output: valid=false for the exact ROADMAP goal string"
human_verification:
  - test: "At a 375px viewport, open the shopping list with a populated basket whose premise names, addresses and ingredient names are long; inspect every store table and the page width."
    expected: "Tables stay inside .table-scroll without clipping or horizontal page scroll; long labels wrap via overflow-wrap:anywhere; estimate labels remain visible as text (not colour alone); no 'Grand total' appears in any empty state."
    why_human: "jsdom cannot measure layout, scroll containers or clipped text. The mechanisms (.table-scroll overflow-x:auto; overflow-wrap:anywhere on .store-card h2/.store-address/.ingredient) are present and asserted by a passing wired test, but the rendered narrow-width outcome requires a real browser. Harvested from the 04-04-PLAN.md Task 2 <human-check> block and the two UI-SPEC ## UI Considerations backstops."
  - test: "At the same 375px viewport, scroll a populated basket table horizontally and compare it with the week-plan table; confirm no column is compressed to unusable width or stretched."
    expected: "All table columns remain readable and contained; the basket surface does not cause horizontal page scroll."
    why_human: "CSS containment/wrapping is machine-asserted, but perceived column sizing at a narrow viewport is a visual judgment. Note: UAT G-04-8 requests a sticky first column and explicit min/max widths; that is a UI-SPEC change request, not a phase-goal gap, and was deliberately not implemented (see Gaps Summary)."
---

# Phase 04: Selected-Store Basket Pricing & Empty States Verification Report

**Phase Goal:** The weekly basket is priced only from the stores the user selected, with per-store and total figures that add up, preserved provenance, and graceful handling of missing coverage.
**Verified:** 2026-12-02T06:50:01Z
**Status:** `human_needed` — all automated must-haves pass (38/42 verified; 3 documented spec-less assumptions; 1 backstop routed to human). No goal-blocking gaps, no regressions, no debt markers. Two held-out 375px visual backstops need human sign-off.
**Re-verification:** Yes — initial report (2026-12-02T00:34:17Z) was `gaps_found` with 2 gaps; both are closed in this pass. This report replaces the stale, pre-replan report outright.

> **Mode note:** ROADMAP declares `Mode: mvp`, but the goal string is not a canonical User Story (`gsd_run query user-story.validate --story "<goal>" --pick valid` → `false`, re-run this pass). Per the established project precedent (Phase 1 and Phase 3 verifications, and the prior Phase 4 report), verification used goal-backward methodology against the 5 ROADMAP Success Criteria plus the PLAN must-haves rather than refusing to verify. Recorded as an informational advisory, not a gap.

## Goal Achievement

### Observable Truths

The 42-truth enumeration from the prior VERIFICATION.md is carried forward verbatim (re-verification mode). Rows 6, 11 and 36 were the previously failing/partial items and are now VERIFIED; row 35 remains a held-out backstop. Rows 23–25 are documented spec-less assumptions (informational, excluded from the score).

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Basket priced ONLY from ticked shops; no unselected shop rendered, added, or silently widened | ✓ VERIFIED (regression) | `basket.ts:264-280` pool = selectedCodes ∩ areaShops, unknown/stale codes skipped, duplicates collapsed; `:289-299` seeds ticked only; `basket.test.ts` selected/widen tests; `coverage.test.ts` |
| 2 | `Σ store.subtotal === round2(grandTotal)`; round2 every figure; no NaN/negative; empty-safe | ✓ VERIFIED (regression) | `basket.ts:33-35,352-355`; `basket.test.ts` "sums: subtotals, grand total…" passes (spot-check) |
| 3 | `confirmedTotal + estimatedTotal === grandTotal`; estimates included in subtotals | ✓ VERIFIED (regression) | `basket.ts:356-361`; `basket.test.ts` estimated/sums tests |
| 4 | Selection change recomputes ONLY basket; plan/cheat/log/planVersion/persist/storage untouched; no dialog; STATE_VERSION 2 | ✓ VERIFIED (regression) | `App.tsx:29-30,48-55,143-149`; spot-check "selection recomputes only the basket" PASSED; `app.test.tsx` setItem-spy/key-set assertions |
| 5 | Regeneration keeps meal plan & cheat day intact while recomputing totals | ✓ VERIFIED (regression) | `App.tsx:82-119`; `app.test.tsx` "regeneration keeps meal plan…"; WeekPlanView keyed by cheatDay+planVersion (`:136`) |
| 6 | Ticked shop lacking an ingredient → labelled estimate averaged from SELECTED shops that stock it (D-02) | ✓ VERIFIED (GAP CLOSED) | `basket.ts:306-307` `.every()` classification + `:327-332` `estimateSource='selected'`; `ShoppingList.tsx:33` exact label; named test "strict ticked subset yields a D-02 selected-source estimate" PASSED (1/24) |
| 7 | No selected shop stocks it → estimate from ALL shops in chosen area, broader source labelled (D-03) | ✓ VERIFIED (regression) | `basket.ts:330-332` areaPool via `hasUsablePack`; `basket.test.ts` area estimate asserts `estimateSource:'area'` |
| 8 | Estimates included in subtotals/grand AND split into estimatedTotal; summary shows Confirmed/Estimated/Grand | ✓ VERIFIED (regression) | `basket.ts:345-361`; `ShoppingList.tsx:209-219` |
| 9 | One section per ticked store incl. RM 0.00; single summary after all stores | ✓ VERIFIED (regression) | `basket.ts:289-299`; `ShoppingList.tsx:156-223`; `shoppinglist.test.tsx` summary/section tests |
| 10 | Provenance preserved for priced & estimated lines (pack size, as-of, sourceNote, CC BY 4.0); estimates never invented | ✓ VERIFIED (regression) | `basket.ts:218-242` averagedOffers groups by real code/unit/item/grams; `ShoppingList.tsx:166,192,220-221,237,245`; `price-data.ts` license footer |
| 11 | Estimated lines carry `estimated=true` + `estimateSource` + visible text label + `#f1f8e9` tint + clipboard parity | ✓ VERIFIED (GAP CLOSED) | Selected branch now reachable (row 6); area branch `basket.test.ts`; `ShoppingList.tsx:183-190,64`; `styles.css:483-485`; `shoppinglist.test.tsx` clipboard parity |
| 12 | Clipboard `asText()` matches screen (labels, Confirmed/Estimated/Grand, unpriced, provenance) | ✓ VERIFIED (regression) | `ShoppingList.tsx:48-81`; `shoppinglist.test.tsx` copy/parity tests |
| 13–20 | Eight BASKET-02 empty/error truths: no shops selected; no shops found; no area; empty plan; unpriced group; defensive error; no total in any empty state; ordered precedence | ✓ VERIFIED (regression) | `ShoppingList.tsx:10-28,106-133,225-233`; exact-copy constants + role assertions in `shoppinglist.test.tsx`; spot-check "no shops selected" PASSED |
| 21 | PROBE idempotency/purity: `buildBasket` pure, synchronous, no input mutation | ✓ VERIFIED (regression) | `basket.ts:256-371` no module mutable state; `basket.test.ts` "leaves plan, catalog, selectedCodes and areaShops byte-for-byte unchanged" present and suite green |
| 22 | PROBE concurrency / no stale closure: derivation from latest selectedCodes | ✓ VERIFIED (regression) | `App.tsx:32-55` render-time `useMemo`; `app.test.tsx` rapid-toggle test; `handleSettingsChange` (`:99-119`) reads no `selectedCodes` |
| 23 | FLAGGED ASSUMPTION: BASKET-02 has no additional edge classification | DOCUMENTED | Stated in 04-01-PLAN.md flagged assumptions; spec-less fallback, no minted predicate (informational) |
| 24 | FLAGGED ASSUMPTION: research A1 D-02 literal-vs-arithmetic reconciliation | DOCUMENTED | Resolved in favour of WR-01 Option A (row 6); reconciliation documented, behavior now proven by a named test |
| 25 | FLAGGED ASSUMPTION: research A5 `sourceNote` stays verbatim `catalog.note` | DOCUMENTED | `basket.ts:263`; acknowledged, not independently verifiable as a user-facing behavior |
| 26–34 | Nine UI-SPEC covered rows: 4 empty states, unpriced, populated, partial estimates, zero-one-many, error, a11y | ✓ VERIFIED (regression) | `ShoppingList.tsx` + `tests/shoppinglist.test.tsx`; 04-UI-REVIEW.md pillars 1/3/4/6; no blockers |
| 35 | UI overflow backstop: tables inside `.table-scroll` (`overflow-x:auto`); narrow-width visual check confirms no clipping | ⚠️ BACKSTOP — mechanism VERIFIED, visual outcome held out for human | `.table-scroll { overflow-x: auto }` at `styles.css:444-447`, asserted by `tests/phase04-presentation.test.tsx` (PASSED); rendered 375px layout not capturable in jsdom — see Human Verification |
| 36 | UI long-text backstop: premise names/addresses/ingredient names wrap via `overflow-wrap:anywhere` | ✓ VERIFIED (GAP CLOSED — mechanism) | `styles.css:429,441,536` each contain `overflow-wrap: anywhere`; `tests/phase04-presentation.test.tsx` "keeps the wrap and table-containment mechanisms in CSS" PASSED (1/3). Rendered 375px outcome remains a human check (row 35 / Human Verification) |
| 37 | UI loading dismissed: synchronous bundled JSON, no fetch/spinner/runtime fetch | ✓ VERIFIED (regression) | grep over `src/`: no `fetch(`/`XMLHttpRequest`/`WebSocket`/`navigator.onLine`; static imports only |
| 38 | UI a11y: role=status/alert, `<article aria-label>` + `<h2>`, text-first estimates, focus ring | ✓ VERIFIED (regression) | `ShoppingList.tsx:106-133,157-163,185-190`; `styles.css:180-186,487-493` |
| 39 | Estimate averages per identical real pack (itemCode+unit+item+grams), round2, packGrams!==null, no fabrication | ✓ VERIFIED (regression) | `basket.ts:223-242`; `basket.test.ts` pack-average tests |
| 40 | Pack selection unchanged/correct; ITEM_ALIASES-only; candidateFor ticked-only; no 5% second-store add | ✓ VERIFIED (regression) | `basket.ts:66-101,128-216,282-287`; `basket.test.ts` pack tests |
| 41 | `unpriced` computed AFTER ladder; area-stocked ingredient → estimate, not unpriced | ✓ VERIFIED (regression) | `basket.ts:320-350,366`; `basket.test.ts` unpriced/estimate tests |
| 42 | No storage-schema change; STATE_VERSION 2; ephemeral selection; additive optional fields only | ✓ VERIFIED (regression) | `types.ts:199-234` (EstimateSource + additive optionals); `storage.ts:4` single `STATE_VERSION = 2`; `App.tsx:14,77,116` |

**Score:** 38/42 truths verified (1 backstop routed to human; 3 documented spec-less assumptions). No `PRESENT_BEHAVIOR_UNVERIFIED` truths — every state-transition, purity, arithmetic and ordering invariant has a passing named test.
**Roadmap SC coverage:** 5/5 verified (rows 1, 2, 3, 4+13–20, 5).
**Requirement coverage:** BASKET-01 and BASKET-02 both satisfied.

### Deferred Items

None. `gsd_run query roadmap.analyze` later phases: Phase 5 covers offline PWA, no-network, 165-district reachability, attribution and the ~2 MB byte budget — none of which subsumes the two held-out 375px visual backstops, and both prior gaps are already closed. No gap was deferred.

### Advisory (New Scope, Unevidenced)

None — re-verification evidence gate applied: no new-scope 🛑 Blocker was found, so none was downgraded. The two open code-review warnings are evidenced and non-blocking (recorded in Anti-Patterns Found); the MVP goal-format discrepancy is recorded in frontmatter `advisory` and the Mode note above.

### Required Artifacts

`gsd_run query verify.artifacts` returned `all_passed: true` for all four plans (4+4+2+3 = 13/13 declared artifacts, exits 0). Manual substantive/wired/data-flow checks below.

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `src/lib/types.ts` | Additive-optional basket contract | ✓ VERIFIED | `EstimateSource` (`'selected'｜'area'`) at :200; `BasketLine.estimated?/estimateSource?` :211-213; `Basket.confirmedTotal?/estimatedTotal?` :232-234; `isBasket` unchanged |
| `src/lib/basket.ts` | 4-arg pool-restricted buildBasket, D-02/D-03 ladder, exact totals | ✓ VERIFIED | 385 lines; substantive; real pack data via ITEM_ALIASES/collectOffers; `.every()` confirmation + reachable selected estimate; pure, no static fallback |
| `src/App.tsx` | useMemo derivation, no persist on selection, STATE_VERSION writers | ✓ VERIFIED | imports & uses buildBasket/safeBasket/shopsForArea/ShoppingList/storage; data flows state → basket → render; `version: STATE_VERSION` at :77,116 |
| `src/components/ShoppingList.tsx` | Ordered empty states, labels, summary, provenance, clipboard | ✓ VERIFIED | 250 lines; all UI-SPEC copy verbatim; 3-branch `estimateLabel`; renders derived basket only |
| `src/styles.css` | Estimate tint, typography, long-text + table backstops | ✓ VERIFIED | `.store-card h2`/`.store-address`/`.ingredient` wrap rules; `.table-scroll` overflow-x:auto; `.summary-figures .label/.value`; `.grand-total` 1.3rem/700 |
| `tests/basket.test.ts` | 4-arg contract, ladder, invariants, purity | ✓ VERIFIED | Value-level assertions; named D-02 test passes; no skips |
| `tests/shoppinglist.test.tsx` | States, labels, clipboard, provenance | ✓ VERIFIED | 18 active tests; no skips; exact-copy constants |
| `tests/app.test.tsx` | D-07 isolation, regeneration, D-08, E2E tracer | ✓ VERIFIED | 15 active tests; no skips; setItem spy + key-set assertions |
| `tests/phase04-presentation.test.tsx` | Nyquist gap guard for 04-04-02's truncated `<automated>` | ✓ VERIFIED | 3 active tests; all pass; CSS mechanism fail-detectable |

### Key Link Verification

`gsd_run query verify.key-links` returned `0/12` for all four plans with detail "Target not referenced in source" — the same verb false negative as the prior report: the verb searches for literal `src/...` path strings while the code uses relative module imports. Manual import+usage verification confirms **all 12 links WIRED**:

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| `App.tsx` | `basket.ts` | `import { buildBasket, safeBasket } from './lib/basket'` (:8); called :51,75,85,107 | ✓ WIRED | useMemo try/catch → null |
| `App.tsx` | `ShoppingList.tsx` | imported (:5); rendered :143-149 with basket/hasArea/counts/planEmpty | ✓ WIRED | — |
| `basket.ts` | `types.ts` | `import type { Basket, BasketLine, DistrictCatalog, EstimateSource, PremisePrice, StoreBasket, WeekPlan }` (:4-6) | ✓ WIRED | — |
| `basket.ts` | `shops.ts` | `areaShops` param from App (`shopsForArea` :13,36); pool ∩ selectedCodes :264-276 | ✓ WIRED (data flow) | no direct import by design |
| `basket.ts` | `item-aliases.ts` | `import { ITEM_ALIASES }` (:1); used :70 + averaging | ✓ WIRED | — |
| `App.tsx` | `storage.ts` | `import { loadState, saveState, STATE_VERSION }` (:14); used :24,63,77,116 | ✓ WIRED | no persist on selection |
| `App.tsx` | `Onboarding`/`Settings` | `onSelectionChange={setSelectedCodes}` (:126,155); selectArea clears codes in hosts | ✓ WIRED | ephemeral selection |
| `ShoppingList.tsx` | `display.ts` | `import { titleCaseLabel }` (:2); used :57-58,63,161,163,165,186 | ✓ WIRED | display boundary only |
| `ShoppingList.tsx` | `price-data.ts` | `import { priceData }` (:3); `meta.license` footer :79,245 | ✓ WIRED | CC BY 4.0 |
| `ShoppingList.tsx` | `types.ts` | `import type { Basket, EstimateSource }` (:4); used throughout | ✓ WIRED | — |
| `basket.ts` | `ShoppingList.tsx` | `BasketLine.estimated`/`estimateSource` drive `estimateLabel` + `.estimated` tint | ✓ WIRED (data flow) | D-02 label reachable |
| `App.tsx` → `ShoppingList.tsx` | gating props | `basket`, `hasArea`, `areaShopCount`, `selectedCount`, `planEmpty` gate ordered states | ✓ WIRED | — |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| `basket.ts` | `pool` | `selectedCodes` ∩ `areaShops` from `App.tsx` | Yes — committed price snapshot | ✓ FLOWING |
| `basket.ts` | D-02/D-03 estimate prices | `averagedOffers` over real selected/area pool packs | Yes — no invented pack/code/date | ✓ FLOWING |
| `ShoppingList.tsx` | `basket` | derived `useMemo` in `App.tsx:48-55` | Yes — not `state.basket` | ✓ FLOWING |
| `ShoppingList.tsx` | totals | `confirmedTotal`/`estimatedTotal`/`grandTotal` computed in basket.ts | Yes | ✓ FLOWING |

No static return, mock or hollow-prop data source found.

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| D-02 selected-source estimate (formerly Gap 2) | `npx vitest run tests/basket.test.ts -t "strict ticked subset yields a D-02 selected-source estimate"` | 1 passed / 23 skipped | ✓ PASS — gap closed |
| Long-text wrap + table containment mechanism (formerly Gap 1) | `npx vitest run tests/phase04-presentation.test.tsx -t "keeps the wrap and table-containment"` | 1 passed / 2 skipped | ✓ PASS — gap closed |
| One ticked shop → subtotal = grand total (E2E) | `npx vitest run tests/app.test.tsx -t "one ticked shop prices the basket end to end"` | 1 passed / 14 skipped | ✓ PASS |
| D-07 selection isolation | `npx vitest run tests/app.test.tsx -t "selection recomputes only the basket"` | 1 passed / 14 skipped | ✓ PASS |
| No-shops-selected empty state | `npx vitest run tests/shoppinglist.test.tsx -t "no shops selected: shows the exact copy"` | 1 passed / 17 skipped | ✓ PASS |
| Whole suite (run once) | `npm test` | 25 files / 243 tests passed, exit 0 | ✓ PASS |
| Strict build (run once) | `npm run build` | `tsc -b && vite build` exit 0; only pre-existing >500 kB advisory | ✓ PASS |

### Probe Execution

SKIPPED — no `scripts/*/tests/probe-*.sh` file exists and no PLAN/SUMMARY in this phase declares a probe path. (The 04-04-02 `<automated>` body is truncated by inline `#` markers; the Nyquist audit registered a corrected command and added `tests/phase04-presentation.test.tsx`, which is executed above and passes. This is a planner-side documentation warning, not a verification probe.)

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ----------- | ----------- | ------ | -------- |
| BASKET-01 | 04-01, 04-02, 03, 04 | Basket priced only from selected stores, per-store subtotals + grand total, provenance, estimates, isolation | ✓ SATISFIED | Truths 1-12, 21-22, 26-42; `basket.test.ts`, `app.test.tsx`, `shoppinglist.test.tsx` |
| BASKET-02 | 04-01, 04-04 | Explicit non-crashing states for no shops found, none selected, no coverage | ✓ SATISFIED | Truths 13-20; `shoppinglist.test.tsx` exact-copy/role/no-total tests |

**Orphaned requirements:** None. REQUIREMENTS.md maps exactly BASKET-01 and BASKET-02 to Phase 4; both are claimed across the four plans and both are marked `[x]` in REQUIREMENTS.md.

### Test Quality Audit

| Test File | Linked Req | Skipped | Circular | Assertion Level | Verdict |
| --------- | ---------- | ------- | -------- | --------------- | ------- |
| `tests/basket.test.ts` | BASKET-01 | 0 | none | Value + behavioral (invariants, purity, D-02 exact source) | PASS |
| `tests/shoppinglist.test.tsx` | BASKET-02/01 | 0 | none | Value (verbatim copy, roles, totals, clipboard parity) | PASS |
| `tests/app.test.tsx` | BASKET-01 | 0 | none | Behavioral (no setItem, exact key set, isolation, E2E) | PASS |
| `tests/phase04-presentation.test.tsx` | BASKET-01 | 0 | none | Value (CSS source rules + DOM order) | PASS |
| `tests/contrast.test.ts` | BASKET-01 | 0 | none | Computed WCAG ratio | PASS |

Disabled tests on requirement-linked files: 0. Circular patterns: 0. Insufficient assertions: 0. Named behavioral tests pass for every behavior-dependent truth.

### Decision Coverage

`gsd_run query check.decision-coverage-verify` → `{ skipped: false, blocking: false, total: 7, honored: 7, not_honored: [] }`: "All trackable CONTEXT.md decisions are honored by shipped artifacts." D-01…D-07 all trace to shipped artifacts. Non-blocking gate; status unaffected.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| `src/styles.css` | 539-540 | WR-01: `.subtotal { font-weight: 700 }` — as bold as the grand total, contradicts UI-SPEC line 80 "per-store subtotals stay at 16px/600 … must never be styled … bolder than the grand total" | ⚠️ Warning (open in 04-REVIEW-DISPOSITION.md) | Visual hierarchy dilution only; not a roadmap SC or PLAN must-have truth. 04-UI-REVIEW.md rates it 3/4 Visuals, zero blockers. No failing test; human visual judgment. |
| `src/components/ShoppingList.tsx` | 40-45,71-72,136-137 | WR-02: `sumLines` legacy-total fallback guards a state no caller can produce (buildBasket always sets totals; App always renders the derived basket) | ⚠️ Warning / necessity (open) | Harmless defensive code; no behavior impact. |
| `src/App.tsx` | 74,107 | Persisted `state.basket` computed for schema compatibility only, never rendered (IN-04 context) | ℹ️ Info | Deliberate; derived basket is rendered instead. |

No `TBD`/`FIXME`/`XXX`/`TODO`/`HACK`/`PLACEHOLDER` markers, no placeholder copy, no stub or console-log-only implementation in any phase-modified file. `return null`/`[]`/`{}` matches are legitimate guards (no offers, no state, error catch), not stubs. No new dependency (`package.json` deps unchanged: react + react-dom only); no network calls. Both phase warnings are non-blocking and were open before this verification pass (per the re-verification evidence gate they do not become blockers without a failing named test, and none was run red).

### Human Verification Required

1. **Narrow-width table containment (375px)** — harvested from 04-04-PLAN.md Task 2 `<human-check>` and UI-SPEC `overflow` backstop.
   **Test:** At a 375px viewport, open the shopping list with a populated basket containing long premise names, addresses and ingredient names; inspect every store table and the page width.
   **Expected:** Tables stay inside `.table-scroll` with no clipping and no horizontal page scroll; labels wrap without clipping; estimate labels remain visible as text.
   **Why human:** `.table-scroll { overflow-x: auto }` is present and test-asserted, but jsdom cannot measure layout, scroll containers or clipped text. Screenshots could not be captured in the UI-audit session (04-UI-REVIEW.md), so a sighted browser check is required.

2. **Long-label wrapping at 375px** — UI-SPEC `long-text` backstop; code-level mechanism closed this pass.
   **Test:** At a 375px viewport, view a basket with long premise names, addresses and ingredient names; scroll a table horizontally and compare column sizing with the week-plan table.
   **Expected:** Labels wrap via `overflow-wrap: anywhere` without horizontal page scroll; columns remain readable, neither compressed nor stretched.
   **Why human:** The CSS mechanism is machine-asserted, but rendered wrapping and perceived column width are browser judgments. UAT G-04-8 asks for a sticky first column/min-max widths — that is an out-of-scope UI-SPEC change request, not a phase-goal gap.

### Gaps Summary

No goal-blocking gaps remain. The stale pre-replan report's two gaps are both closed and proven by passing named tests:
- **WR-01 / D-02 selected-source estimate** — the confirmed classification now uses `.every()` (`basket.ts:306-307`) so a strict ticked subset falls through to a reachable `estimateSource: 'selected'` branch (`:327-332`) with the exact approved label; the named buildBasket test passes. The prior review's "dead branch" finding is confirmed fixed in `04-REVIEW.md`.
- **Long-text wrapping backstop** — `overflow-wrap: anywhere` is present on `.store-card h2`, `.store-address` and `.ingredient`, and `tests/phase04-presentation.test.tsx` makes the mechanism fail-detectable and green.

All 5 ROADMAP success criteria, both requirements (BASKET-01/02), all 7 locked CONTEXT decisions, the arithmetic/isolation/provenance/empty-state invariants across all 165 districts, and 25 files / 243 tests plus the strict build are verified green. Overall status is `human_needed` solely because the two genuinely human-only 375px visual backstops require a browser sign-off — not because of a missing or broken must-have.

**Out-of-scope change requests (not gaps):** 04-UAT.md records G-04-6 (gate plan generation on area/shop selection), G-04-7 (hide the Estimated RM 0.00 summary row) and G-04-8 (sticky basket-table first column with min/max widths). Each conflicts with a locked decision (Phase 3 D-04/D-07/D-08 or approved UI-SPEC rows) and was deliberately excluded by 04-01-PLAN.md; each requires an explicit user amendment before implementation. They do not affect the phase goal as specified and are not counted here.

---

_Verified: 2026-12-02T06:50:01Z_
_Verifier: the agent (gsd-verifier)_
