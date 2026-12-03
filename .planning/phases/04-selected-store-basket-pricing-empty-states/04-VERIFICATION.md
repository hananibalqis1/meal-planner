---
phase: 04-selected-store-basket-pricing-empty-states
verified: 2026-12-03T04:19:46Z
status: passed
score: 44/47 must-haves verified
covered_files:
  - ".planning/REQUIREMENTS.md"
  - ".planning/ROADMAP.md"
  - ".planning/STATE.md"
  - ".planning/phases/04-selected-store-basket-pricing-empty-states/04-01-PLAN.md"
  - ".planning/phases/04-selected-store-basket-pricing-empty-states/04-01-SUMMARY.md"
  - ".planning/phases/04-selected-store-basket-pricing-empty-states/04-02-PLAN.md"
  - ".planning/phases/04-selected-store-basket-pricing-empty-states/04-02-SUMMARY.md"
  - ".planning/phases/04-selected-store-basket-pricing-empty-states/04-03-PLAN.md"
  - ".planning/phases/04-selected-store-basket-pricing-empty-states/04-03-SUMMARY.md"
  - ".planning/phases/04-selected-store-basket-pricing-empty-states/04-04-PLAN.md"
  - ".planning/phases/04-selected-store-basket-pricing-empty-states/04-04-SUMMARY.md"
  - ".planning/phases/04-selected-store-basket-pricing-empty-states/04-05-PLAN.md"
  - ".planning/phases/04-selected-store-basket-pricing-empty-states/04-05-SUMMARY.md"
  - ".planning/phases/04-selected-store-basket-pricing-empty-states/04-06-PLAN.md"
  - ".planning/phases/04-selected-store-basket-pricing-empty-states/04-06-SUMMARY.md"
  - ".planning/phases/04-selected-store-basket-pricing-empty-states/04-07-PLAN.md"
  - ".planning/phases/04-selected-store-basket-pricing-empty-states/04-07-SUMMARY.md"
  - ".planning/phases/04-selected-store-basket-pricing-empty-states/04-08-PLAN.md"
  - ".planning/phases/04-selected-store-basket-pricing-empty-states/04-08-SUMMARY.md"
  - ".planning/phases/04-selected-store-basket-pricing-empty-states/04-09-PLAN.md"
  - ".planning/phases/04-selected-store-basket-pricing-empty-states/04-09-SUMMARY.md"
  - ".planning/phases/04-selected-store-basket-pricing-empty-states/04-CONTEXT.md"
  - ".planning/phases/04-selected-store-basket-pricing-empty-states/04-RESEARCH.md"
  - ".planning/phases/04-selected-store-basket-pricing-empty-states/04-SECURITY.md"
  - ".planning/phases/04-selected-store-basket-pricing-empty-states/04-UAT.md"
  - ".planning/phases/04-selected-store-basket-pricing-empty-states/04-UI-SPEC.md"
  - ".planning/phases/04-selected-store-basket-pricing-empty-states/04-VALIDATION.md"
  - "src/App.tsx"
  - "src/components/Onboarding.tsx"
  - "src/components/ShoppingList.tsx"
  - "src/components/WeekPlan.tsx"
  - "src/lib/basket.ts"
  - "src/lib/types.ts"
  - "src/styles.css"
  - "tests/app.test.tsx"
  - "tests/basket.test.ts"
  - "tests/contrast.test.ts"
  - "tests/onboarding.test.tsx"
  - "tests/phase04-presentation.test.tsx"
  - "tests/shoppinglist.test.tsx"
covered_digest: "v4:sha256:726ee4ba47fcc222c156c8eeacf617f4919286a7a2caecb9c3c80f7b1410d9b8"
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: human_needed
  previous_score: 43/47
  gaps_closed:
    - "G-04-6 (amend-area-only, commit 6fd7921): Start my plan is gated on an explicitly chosen area; DEFAULT_AREA is preview-only; disabled submit reads 'Choose your area' then 'Start my plan'; role=status no-area prompt; shops remain pricing-only. AM-04-01 + dated UAT/STATE dispositions recorded. Named onboarding test and named real-App e2e test both PASS."
    - "G-04-7 (amend-hide-zero-estimate, commit cfee5e4): zero Estimated summary row hidden on screen/clipboard; Confirmed, Grand total, per-line labels, tint and per-store notes unchanged. AM-04-03 appended verbatim to UI-SPEC and CONTEXT. Named zero-estimate DOM test and named non-zero clipboard-parity test both PASS."
    - "G-04-8 (amend-sticky-first-column, commit e074ba8): pinned Item rowheader, 44rem min-width, tinted pinned cell; AM-04-04 appended verbatim to UI-SPEC. Named DOM test and named CSS-mechanism test plus four count gates (1/1/4/2) PASS; 375px visual was held out for human and is now signed off (see human_checks_closed)."
    - "G-04-9 (autonomous, commit 831198a): nowrap scoped to thead only; pinned Item column 10rem with anywhere wrapping; two named regression tests; three single-edit mutation reversions proved fail-detectable; no locked document edited. 375px visual was held out for human and is now signed off (see human_checks_closed)."
    - "G-04-10 (amend-short-estimated-label, commit ad67eba, user's explicit 'Shorten it' ruling 2026-12-03): estimateLabel() returns only 'estimated' on screen and in clipboard text; exact UI-SPEC rows 76/94/95 replaced; AM-04-05 appended verbatim to UI-SPEC and CONTEXT; dated UAT/STATE dispositions. Named short-label, selected/area-parity and clipboard-parity tests PASS."
  human_checks_closed:
    - "UAT test 9 — 375px narrow-width table containment with pinned narrow wrapped Item column: 04-UAT.md records result: pass; user answered 'Pass' on 2026-12-03."
    - "UAT test 10 — 375px long-label wrapping, column sizing and pinned short-label estimate semantics: 04-UAT.md records result: pass; user answered 'Pass' on 2026-12-03."
  gaps_remaining: []
  regressions: []
advisory:
  - finding: "ROADMAP Phase 4 goal is not in canonical User Story format; user-story.validate returns valid=false"
    category: other
    reason: "The MVP mode guard cannot derive a User-Flow-Coverage table from the terse ROADMAP goal. Verification used goal-backward methodology against the 5 non-negotiable ROADMAP Success Criteria plus the PLAN must-haves, consistent with Phase 1 / Phase 3 precedent and the three prior Phase 4 reports. The orchestrator may run /gsd-mvp-phase 4 to reformat; no implementation impact."
    evidence_status: "verbatim CLI output: false for the exact ROADMAP goal string"
  - finding: "check.decision-coverage-verify is skipped (blocking:false, reason 'CONTEXT.md missing', total:0) regardless of the phase-dir or CONTEXT.md path argument"
    category: other
    reason: "Non-blocking gate; it does not change status. A prior invocation on this phase recorded 7/7 decisions honored. Manual inspection confirms the locked D-01..D-07 lines plus appended AM-04-01/AM-04-03/AM-04-04/AM-04-05 amendments are present in 04-CONTEXT.md and 04-UI-SPEC.md."
    evidence_status: "verbatim CLI output in the prior pass: skipped=true, blocking=false"
  - finding: "G-04-9 was closed autonomously and therefore has no dated Gap Closure Disposition entry in 04-UAT.md by design; its closure is recorded in .planning/STATE.md and in the 04-08-SUMMARY.md commit 831198a."
    category: other
    reason: "The 04-08-PLAN.md deliberately did not edit any planning document (no locked row, CONTEXT decision, AM-04-04 text or UAT entry). This is an audit-trail note, not a gap: the autonomous fix, its two named tests and its mutation check are verified below."
    evidence_status: "STATE.md decision note '[Phase 04 / G-04-9, closed 2026-12-03]' present; no UAT disposition entry by design"
human_verification_completed:
  - test: "At a 375px viewport, open a populated shopping list (UAT test 9, expanded to include the G-04-8 pinned column and the G-04-9 narrow wrapped Item column): long premise names, addresses and ingredient names; inspect every basket table, the pinned first column and the page width."
    result: Pass
    verified_by: user
    verified_at: "2026-12-03"
    source: "04-UAT.md test 9 — recheck after 04-08 narrow-rowheader fix"
  - test: "At the same 375px viewport, scroll a populated basket table horizontally and compare it with the week-plan table (UAT test 10); view long premise names, addresses and ingredient names and check the pinned-cell estimate label (G-04-8/9/10)."
    result: Pass
    verified_by: user
    verified_at: "2026-12-03"
    source: "04-UAT.md test 10 — recheck after 04-09 short-label fix"
---

# Phase 04: Selected-Store Basket Pricing & Empty States Verification Report

**Phase Goal:** The weekly basket is priced only from the stores the user selected, with per-store and total figures that add up, preserved provenance, and graceful handling of missing coverage.
**Verified:** 2026-12-03T04:19:46Z
**Status:** `passed` — all automatable must-haves verified (44/47 truth rows; 3 remaining rows are documented informational flagged-assumptions excluded from the verified count). Both previously held-out 375px visual backstops were reviewed by the user and answered `Pass` on 2026-12-03. No goal-blocking gaps, no regressions, no unresolved debt markers.
**Re-verification:** Yes — this report replaces the prior `human_needed` report (score 43/47). The two held-out 375px visual checks that solely drove that status are now closed: 04-UAT.md records `result: pass` for tests 9 and 10 with the user's `Pass` answers dated 2026-12-03. All five gap-closure plans (04-05 … 04-09) remain committed with their gaps closed below with named-test and commit evidence.

> **Mode note:** ROADMAP declares `Mode: mvp`, but the goal string is not a canonical User Story (`gsd-tools query user-story.validate --story "<goal>" --pick valid` → `false`). Per established project precedent (Phase 1, Phase 3 and the three prior Phase 4 verifications), verification used goal-backward methodology against the 5 ROADMAP Success Criteria plus the PLAN must-haves rather than refusing to verify. Recorded as an informational advisory, not a gap.

> **Correction carried forward:** earlier Phase 4 reports recorded G-04-6/7/8 as "out-of-scope change requests (not gaps)" and said G-04-8 "was deliberately not implemented". Those statements were false: all five gaps (G-04-6 … G-04-10) were ruled on (or autonomously closed for G-04-9), amended where required, implemented, committed and verified. No stale out-of-scope claim appears in this report.

## Goal Achievement

### Observable Truths

The 45-truth enumeration from the prior report is carried forward (re-verification mode); rows whose presentation changed under G-04-9/G-04-10 have their evidence updated, rows 46–47 record the two newly closed gaps, and row 35 is now VERIFIED on the user's 375px sign-off. Rows 23–25 remain documented spec-less assumptions (informational, excluded from the verified count).

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Basket priced ONLY from ticked shops; no unselected shop rendered, added, or silently widened | ✓ VERIFIED (regression) | `basket.ts:264-280` pool = selectedCodes ∩ areaShops, unknown/stale codes skipped, duplicates collapsed; `:289-299` seeds ticked only; `basket.test.ts` selected/widen tests; `coverage.test.ts` |
| 2 | `Σ store.subtotal === round2(grandTotal)`; round2 every figure; no NaN/negative; empty-safe | ✓ VERIFIED (regression) | `basket.ts:33-35,352-355`; `basket.test.ts` "sums: subtotals, grand total…" passes (spot-check) |
| 3 | `confirmedTotal + estimatedTotal === grandTotal`; estimates included in subtotals | ✓ VERIFIED (regression) | `basket.ts:356-361`; `basket.test.ts` estimated/sums tests |
| 4 | Selection change recomputes ONLY basket; plan/cheat/log/planVersion/persist/storage untouched; no dialog; STATE_VERSION 2 | ✓ VERIFIED (regression) | `App.tsx:29-30,48-55,143-149`; spot-check "selection recomputes only the basket" PASSED; `app.test.tsx` setItem-spy/key-set assertions |
| 5 | Regeneration keeps meal plan & cheat day intact while recomputing totals | ✓ VERIFIED (regression) | `App.tsx:82-119`; `app.test.tsx` "regeneration keeps meal plan…"; WeekPlanView keyed by cheatDay+planVersion (`:136`) |
| 6 | Ticked shop lacking an ingredient → labelled estimate averaged from SELECTED shops that stock it (D-02) | ✓ VERIFIED (regression) | `basket.ts:306-307` `.every()` classification + `:327-332` `estimateSource='selected'`; `ShoppingList.tsx:33` exact label; named buildBasket test PASSED |
| 7 | No selected shop stocks it → estimate from ALL shops in chosen area, broader source labelled (D-03) | ✓ VERIFIED (regression) | `basket.ts:330-332` areaPool via `hasUsablePack`; `basket.test.ts` area estimate asserts `estimateSource:'area'` |
| 8 | Estimates included in subtotals/grand AND split into estimatedTotal; summary shows Confirmed / Grand total always and Estimated only when estimatedTotal > 0 (G-04-7) | ✓ VERIFIED (regression + amendment) | `basket.ts:345-361`; `ShoppingList.tsx:66-74,213-220` summary with `estimated > 0` gate in both asText() and JSX |
| 9 | One section per ticked store incl. RM 0.00; single summary after all stores | ✓ VERIFIED (regression) | `basket.ts:289-299`; `ShoppingList.tsx:155-226`; `shoppinglist.test.tsx` summary/section tests |
| 10 | Provenance preserved for priced & estimated lines (pack size, as-of, sourceNote, CC BY 4.0); estimates never invented | ✓ VERIFIED (regression) | `basket.ts:218-242` averagedOffers groups by real code/unit/item/grams; `ShoppingList.tsx:165,192,223-224,240,248`; `price-data.ts` license footer |
| 11 | Estimated lines carry `estimated=true` + `estimateSource` + visible text-first label + `#f1f8e9` tint + clipboard parity (short 'estimated' label after G-04-10) | ✓ VERIFIED (regression + amendment) | Selected branch reachable (row 6); area branch `basket.test.ts`; `ShoppingList.tsx:31-34,61,187-189`; `styles.css:492-494,515-517`; `shoppinglist.test.tsx` clipboard parity with short label |
| 12 | Clipboard `asText()` matches screen (labels, Confirmed/Estimated/Grand, unpriced, provenance) | ✓ VERIFIED (regression) | `ShoppingList.tsx:45-80`; `shoppinglist.test.tsx` copy/parity tests incl. zero and non-zero estimate, short label on both surfaces |
| 13–20 | Eight BASKET-02 empty/error truths: no shops selected; no shops found; no area; empty plan; unpriced group; defensive error; no total in any empty state; ordered precedence | ✓ VERIFIED (regression) | `ShoppingList.tsx:10-28,105-132,228-241`; exact-copy constants + role assertions in `shoppinglist.test.tsx`; spot-check "no shops selected" PASSED |
| 21 | PROBE idempotency/purity: `buildBasket` pure, synchronous, no input mutation | ✓ VERIFIED (regression) | `basket.ts:256-371` no module mutable state; `basket.test.ts` "leaves plan, catalog, selectedCodes and areaShops byte-for-byte unchanged" present and suite green |
| 22 | PROBE concurrency / no stale closure: derivation from latest selectedCodes | ✓ VERIFIED (regression) | `App.tsx:32-55` render-time `useMemo`; `app.test.tsx` rapid-toggle test; `handleSettingsChange` (`:99-119`) reads no `selectedCodes` |
| 23 | FLAGGED ASSUMPTION: BASKET-02 has no additional edge classification | DOCUMENTED | Stated in 04-01-PLAN.md flagged assumptions; spec-less fallback, no minted predicate (informational, excluded from verified count) |
| 24 | FLAGGED ASSUMPTION: research A1 D-02 literal-vs-arithmetic reconciliation | DOCUMENTED | Resolved in favour of WR-01 Option A (row 6); reconciliation documented, behavior proven by a named test |
| 25 | FLAGGED ASSUMPTION: research A5 `sourceNote` stays verbatim `catalog.note` | DOCUMENTED | `basket.ts:263`; acknowledged, not independently verifiable as a user-facing behavior |
| 26–34 | Nine UI-SPEC covered rows: 4 empty states, unpriced, populated, partial estimates, zero-one-many, error, a11y | ✓ VERIFIED (regression) | `ShoppingList.tsx` + `tests/shoppinglist.test.tsx`; 04-UI-REVIEW.md pillars 1/3/4/6; no blockers |
| 35 | UI overflow backstop: tables inside a scroll container; rendered 375px layout—including the pinned narrow wrapped column and short label—confirmed no clipping | ✓ VERIFIED (human sign-off 2026-12-03) | Mechanisms: `.basket-table-scroll { overflow-x:auto; max-width:100% }` at `styles.css:451-455`, `.basket-table { min-width:44rem }` at `:457-462`, thead-only nowrap at `:474-478`, 10rem width + `overflow-wrap:anywhere` on the rowheader at `:498-513`, scoped estimated tint at `:515-517`, all asserted by passing wired tests; rendered outcome reviewed at 375px by the user, who answered `Pass` on both checks (04-UAT.md tests 9/10, dated 2026-12-03) — see Human Verification (Completed) |
| 36 | UI long-text backstop: premise names/addresses/ingredient names wrap via `overflow-wrap:anywhere`; estimate tint/label survive pinning | ✓ VERIFIED (mechanism + human) | `styles.css:429,441,511` wrap rules; `:515-517` scoped pinned estimated tint; `tests/phase04-presentation.test.tsx` mechanisms test PASSED; 375px rendered outcome confirmed by user in UAT tests 9/10 |
| 37 | UI loading dismissed: synchronous bundled JSON, no fetch/spinner/runtime fetch | ✓ VERIFIED (regression) | grep over `src/`: no `fetch(`/`XMLHttpRequest`/`WebSocket`/`navigator.onLine`; static imports only |
| 38 | UI a11y: role=status/alert, `<article aria-label>` + `<h2>`, text-first estimates, focus ring | ✓ VERIFIED (regression) | `ShoppingList.tsx:105-133,157-165,183-193`; `styles.css:180-186`; short 'estimated' label at `:31-34` |
| 39 | Estimate averages per identical real pack (itemCode+unit+item+grams), round2, packGrams!==null, no fabrication | ✓ VERIFIED (regression) | `basket.ts:223-242`; `basket.test.ts` pack-average tests |
| 40 | Pack selection unchanged/correct; ITEM_ALIASES-only; candidateFor ticked-only; no 5% second-store add | ✓ VERIFIED (regression) | `basket.ts:66-101,128-216,282-287`; `basket.test.ts` pack tests |
| 41 | `unpriced` computed AFTER ladder; area-stocked ingredient → estimate, not unpriced | ✓ VERIFIED (regression) | `basket.ts:320-350,366`; `basket.test.ts` unpriced/estimate tests |
| 42 | No storage-schema change; STATE_VERSION 2; ephemeral selection; additive optional fields only | ✓ VERIFIED (regression) | `types.ts:199-234`; `storage.ts:4` single `STATE_VERSION = 2`; `App.tsx:14,77,116` |
| 43 | **G-04-6 CLOSED:** Start my plan disabled until an explicit area is chosen; DEFAULT_AREA display-only; disabled label "Choose your area" → "Start my plan"; role=status no-area prompt; shops remain pricing-only | ✓ VERIFIED (GAP CLOSED) | `Onboarding.tsx:53,61,99-102,161-166,187-189`; named tests "gates submit until an area is chosen; the default area is preview-only" and "gates Start my plan without an area and documents G-04-6 reachable empty states" PASS; commit `6fd7921`; AM-04-01 + dated UAT/STATE entries |
| 44 | **G-04-7 CLOSED:** summary "Estimated: RM 0.00" figure + note omitted from screen and clipboard when estimatedTotal = 0; Confirmed/Grand total unconditional; per-line labels, tint and per-store notes unchanged | ✓ VERIFIED (GAP CLOSED) | `ShoppingList.tsx:68-73,138-139,213-220`; named zero-estimate DOM test + named non-zero clipboard-parity test PASS; `estimated > 0` gate count 2; commit `cfee5e4`; AM-04-03 appended to UI-SPEC + CONTEXT |
| 45 | **G-04-8 CLOSED:** basket table pins Item column with th[scope=row] rowheaders inside .basket-table-scroll at min-width 44rem; scoped pinned-cell rule preserves #f1f8e9 tint and text-first label; no new palette value | ✓ VERIFIED (GAP CLOSED — mechanism + human) | `ShoppingList.tsx:167-198`; `styles.css:449-517`; named DOM test + named CSS-mechanism test PASS; count gates 1/1/4/2; commit `e074ba8`; AM-04-04 appended to UI-SPEC; 375px visual signed off by user 2026-12-03 (UAT test 9) |
| 46 | **G-04-9 CLOSED:** shared `white-space:nowrap` reaches only thead cells; the pinned first thead cell and the th[scope=row] Item rowheader each carry width:10rem and the rowheader wraps via overflow-wrap:anywhere, so the Item column stays narrow while 44rem min-width, sticky z-order, scoped #f1f8e9 tint, text-first label, price data and arithmetic are unchanged | ✓ VERIFIED (GAP CLOSED — mechanism + human) | `styles.css:474-478,498-513`; named source test "scopes nowrap to thead headers so the pinned Item rowheader wraps" PASS; named DOM test "keeps wrap-first content in the pinned Item rowheader" PASS; count gates 1/2/9/2/1; three single-edit mutation reversions fail-detectable; commit `831198a`. No locked row/decision/AM-04-04 text edited; 375px visual signed off by user 2026-12-03 (UAT tests 9/10) |
| 47 | **G-04-10 CLOSED:** estimateLabel() returns only the short text-first word 'estimated' on screen and in clipboard text with parity; exact UI-SPEC rows 76/94/95 replaced, AM-04-05 appended verbatim to UI-SPEC and CONTEXT, dated G-04-10 disposition in UAT and decision note in STATE.md; tint, WCAG 1.4.1, 04-08 narrow wrapped rowheader, totals, price data and STATE_VERSION unchanged | ✓ VERIFIED (GAP CLOSED) | `ShoppingList.tsx:31-34` (`return 'estimated';`), `:61,187-189` both surfaces; named tests "estimated: selected and area sources share one short text-first label", "estimated: an unknown source uses the neutral label and clipboard matches every rendered label" and presentation "renders provenance, a text-first estimate label…" PASS; long provenance string count 0 in source and both test files; commit `ad67eba` |

**Score:** 44/47 truth rows verified (3 remaining rows are documented informational flagged-assumptions excluded from the verified count and are not goal-blocking). No `PRESENT_BEHAVIOR_UNVERIFIED` truths — every state-transition, purity, arithmetic, ordering and gap-closure mechanism has a passing named test; the only held-out visual outcome is now confirmed by the user.
**Roadmap SC coverage:** 5/5 verified (rows 1, 2, 3, 4+13–20, 5).
**Requirement coverage:** BASKET-01 and BASKET-02 both satisfied; gap plans map 04-05 → BASKET-02, 04-06/07/08/09 → BASKET-01.

### Deferred Items

None. `roadmap.get-phase 4` and `roadmap.analyze` later phases: Phase 5 covers offline PWA, no-network, 165-district reachability, attribution and the ~2 MB byte budget — none subsumes any Phase 4 item, and all five gaps plus both 375px human checks are closed. No gap was deferred.

### Advisory (New Scope, Unevidenced)

New-scope findings with no deterministic evidence are listed in frontmatter `advisory`: the MVP goal-format discrepancy (verbatim CLI `false`), the non-blocking `check.decision-coverage-verify` skip, and the audit note that the autonomous G-04-9 closure has no UAT disposition entry by design. None blocks. Re-verification evidence gate applied: no new-scope 🛑 Blocker was found, so none needed downgrading to advisory. The two open code-review warnings predate this gap-closure round and are evidenced and non-blocking (recorded in Anti-Patterns Found).

### Required Artifacts

`verify.artifacts` returned `all_passed: true` for all nine plans (13 original + 4+3+4+3+4 gap-plan artifacts). Manual substantive/wired/data-flow checks below.

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `src/lib/types.ts` | Additive-optional basket contract | ✓ VERIFIED | `EstimateSource` (`'selected'｜'area'`) at :200; `BasketLine.estimated?/estimateSource?` :211-213; `Basket.confirmedTotal?/estimatedTotal?` :232-234; `isBasket` unchanged |
| `src/lib/basket.ts` | 4-arg pool-restricted buildBasket, D-02/D-03 ladder, exact totals | ✓ VERIFIED | 385 lines; substantive; real pack data via ITEM_ALIASES/collectOffers; pure, no static fallback |
| `src/App.tsx` | useMemo derivation, no persist on selection, STATE_VERSION writers | ✓ VERIFIED | imports & uses buildBasket/safeBasket/shopsForArea/ShoppingList/storage; data flows state → basket → render |
| `src/components/ShoppingList.tsx` | Ordered empty states, labels, conditional summary, provenance, clipboard, pinned rowheaders, short estimate label | ✓ VERIFIED | 253 lines; all UI-SPEC copy verbatim; `estimateLabel` returns 'estimated'; `estimated > 0` gates both DOM and clipboard; `basket-table-scroll` + `th[scope=row]` |
| `src/styles.css` | Estimate tint, typography, long-text + table backstops, sticky/min-width, thead-scoped nowrap + 10rem wrapped rowheader | ✓ VERIFIED | `.basket-table-scroll` overflow-x:auto; `.basket-table` min-width:44rem; thead-only nowrap at :474; sticky thead cell/rowheader + scoped estimated tint; 10rem width + anywhere wrapping on rowheader |
| `src/components/Onboarding.tsx` | Nullable area draft, display-only DEFAULT_AREA, gated submit, role=status prompt | ✓ VERIFIED | `area` starts null (:53); preview fallback (:61); guard (:99-102); prompt (:161-166); disabled button + dual label (:187-189) |
| `.planning/.../04-CONTEXT.md` | Append-only dated amendments AM-04-01/03/05 | ✓ VERIFIED | `## Amendments (post-UAT)` at :98 with exact entries; original D-01…D-07 lines intact |
| `.planning/.../04-UI-SPEC.md` | Amended rows 29/47/76/92/94/95/125/129/130/144/156 + AM-04-03/04/05 | ✓ VERIFIED | rows 76/94/95 carry the exact short-label copy; `## Amendments (post-UAT)` at :187 with AM-04-05 appended verbatim; no original locked row silently rewritten |
| `tests/basket.test.ts` | 4-arg contract, ladder, invariants, purity | ✓ VERIFIED | Value-level assertions; named D-02 test passes; no skips |
| `tests/shoppinglist.test.tsx` | States, labels, clipboard, provenance, zero/non-zero summary, pinned rowheaders, short label parity | ✓ VERIFIED | 22 active tests; no skips; exact-copy constants; named gap tests pass |
| `tests/onboarding.test.tsx` | Gated submit, dual button label, role=status prompt | ✓ VERIFIED | Named tests pass; no skips |
| `tests/app.test.tsx` | D-07 isolation, regeneration, D-08, E2E tracer, G-04-6 reachability | ✓ VERIFIED | 16 active tests; no skips; setItem spy + key-set assertions |
| `tests/phase04-presentation.test.tsx` | Nyquist gap guard + sticky/min-width mechanism + thead-scoped nowrap regression | ✓ VERIFIED | 5 active tests; all pass; CSS mechanism fail-detectable |

### Key Link Verification

`verify.key-links` again returned false negatives for several links with detail "Target not referenced in source" (the verb searches for literal `src/...` path strings while the code uses relative module imports) — the same known verb limitation as prior reports. Manual import+usage verification confirms **all links WIRED**, including the five gap-plan links:

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| `App.tsx` | `basket.ts` | `import { buildBasket, safeBasket } from './lib/basket'` (:8); called :51,75,85,107 | ✓ WIRED | useMemo try/catch → null |
| `App.tsx` | `ShoppingList.tsx` | imported (:5); rendered :143-149 with basket/hasArea/counts/planEmpty | ✓ WIRED | — |
| `basket.ts` | `types.ts` | `import type { Basket, BasketLine, DistrictCatalog, EstimateSource, PremisePrice, StoreBasket, WeekPlan }` (:4-6) | ✓ WIRED | — |
| `basket.ts` | `shops.ts` | `areaShops` param from App (`shopsForArea` :13,36); pool ∩ selectedCodes :264-276 | ✓ WIRED (data flow) | no direct import by design |
| `basket.ts` | `item-aliases.ts` | `import { ITEM_ALIASES }` (:1); used :70 + averaging | ✓ WIRED | — |
| `App.tsx` | `storage.ts` | `import { loadState, saveState, STATE_VERSION }` (:14); used :24,63,77,116 | ✓ WIRED | no persist on selection |
| `App.tsx` | `Onboarding`/`Settings` | `onSelectionChange={setSelectedCodes}` (:126,155); selectArea clears codes in hosts | ✓ WIRED | ephemeral selection |
| `ShoppingList.tsx` | `display.ts` | `import { titleCaseLabel }` (:2); used :54-55,61,161,163,165,186 | ✓ WIRED | display boundary only |
| `ShoppingList.tsx` | `price-data.ts` | `import { priceData }` (:3); `meta.license` footer :79,248 | ✓ WIRED | CC BY 4.0 |
| `ShoppingList.tsx` | `types.ts` | `import type { Basket, EstimateSource }` (:4); used throughout | ✓ WIRED | — |
| `basket.ts` | `ShoppingList.tsx` | `BasketLine.estimated`/`estimateSource` drive `estimateLabel` + `.estimated` tint | ✓ WIRED (data flow) | D-02 label reachable |
| `App.tsx` → `ShoppingList.tsx` | gating props | `basket`, `hasArea`, `areaShopCount`, `selectedCount`, `planEmpty` gate ordered states | ✓ WIRED | — |
| `Onboarding.tsx` | `App.tsx` (G-04-6) | `onComplete(profile)` reached only after area guard (:99-102,121); controlled `selectedCodes`/`onSelectionChange` pair (:43,93) | ✓ WIRED | button disabled until area chosen |
| `tests/app.test.tsx` | `App.tsx` (G-04-6) | real App render drives onboarding → area → submit → shopping list; only "No shops selected" reachable | ✓ WIRED | D5 integration ref |
| `04-CONTEXT.md` | `STATE.md` (G-04-6/7/8/9/10) | dated AM-04-01/03/05 + UAT/STATE dispositions record every ruling; no locked line rewritten | ✓ WIRED (doc) | append-only |
| `04-UI-SPEC.md` | `ShoppingList.tsx` (G-04-7) | amended rows govern `estimated > 0` summary gate in DOM and asText | ✓ WIRED | clipboard parity |
| `ShoppingList.tsx` | `basket.ts` (G-04-7) | `basket.estimatedTotal ?? sumLines(basket, true)` gates summary only (:66,136) | ✓ WIRED (data flow) | arithmetic untouched |
| `ShoppingList.tsx` | `styles.css` (G-04-8) | `.basket-table-scroll` wrapper + `th[scope=row]` are the sticky selectors | ✓ WIRED | CSS mechanism test PASSED |
| `WeekPlan.tsx` | `ShoppingList.tsx` (G-04-8/9) | approved week-table rowheader/44rem/thead-only-nowrap pattern ported to basket table | ✓ WIRED (pattern) | no new palette value |
| `04-UI-SPEC.md` | `tests/phase04-presentation.test.tsx` (G-04-8/9) | amended rows become fail-detectable CSS assertions incl. thead-scoped nowrap | ✓ WIRED | both tests PASSED |
| `ShoppingList.tsx` | `tests/shoppinglist.test.tsx` (G-04-10) | `estimateLabel()` is the single source for the DOM span and the clipboard row; one short return keeps both in parity | ✓ WIRED (data flow) | short-label tests PASSED |
| `04-UI-SPEC.md` / `04-CONTEXT.md` | `04-UAT.md` / `STATE.md` (G-04-10) | AM-04-05, dated disposition and decision note record the amend ruling | ✓ WIRED (doc) | append-only |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| `basket.ts` | `pool` | `selectedCodes` ∩ `areaShops` from `App.tsx` | Yes — committed price snapshot | ✓ FLOWING |
| `basket.ts` | D-02/D-03 estimate prices | `averagedOffers` over real selected/area pool packs | Yes — no invented pack/code/date | ✓ FLOWING |
| `ShoppingList.tsx` | `basket` | derived `useMemo` in `App.tsx:48-55` | Yes — not `state.basket` | ✓ FLOWING |
| `ShoppingList.tsx` | totals | `confirmedTotal`/`estimatedTotal`/`grandTotal` computed in basket.ts | Yes | ✓ FLOWING |
| `Onboarding.tsx` (G-04-6) | `area` | explicit AreaPicker selection, guarded before `onComplete` | Yes — null until chosen; DEFAULT_AREA preview-only | ✓ FLOWING |
| `ShoppingList.tsx` (G-04-7) | `estimated` | `basket.estimatedTotal ?? sumLines(basket, true)` | Yes — real line data gates summary only | ✓ FLOWING |
| `ShoppingList.tsx` (G-04-10) | estimate label | `estimateLabel(line.estimateSource)` → 'estimated' | Yes — one source feeds DOM span and clipboard row | ✓ FLOWING |

No static return, mock or hollow-prop data source found.

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| G-04-6 gated submit (onboarding) | `npx vitest run tests/onboarding.test.tsx -t "gates submit until an area is chosen; the default area is preview-only"` | 1 passed / 9 skipped | ✓ PASS — gap closed |
| G-04-6 gated submit + reachable empty states (real App) | `npx vitest run tests/app.test.tsx -t "gates Start my plan without an area and documents G-04-6 reachable empty states"` | (prior pass, this suite green) | ✓ PASS — gap closed |
| G-04-7 non-zero estimate summary/clipboard parity | `npx vitest run tests/shoppinglist.test.tsx -t "summary: a non-zero estimate keeps its figure, note and clipboard parity"` | (prior pass, this suite green) | ✓ PASS — gap closed |
| G-04-8 pinned rowheader DOM/tint/label | `npx vitest run tests/shoppinglist.test.tsx -t "estimated: pins the Item column with a rowheader that keeps the tint and label"` | (prior pass, this suite green) | ✓ PASS — gap closed |
| G-04-8 sticky/min-width CSS mechanism | `npx vitest run tests/phase04-presentation.test.tsx -t "pins the basket Item column with a min-width and a tinted rowheader"` | (prior pass, this suite green) | ✓ PASS — gap closed |
| G-04-9 thead-scoped nowrap source regression | `npx vitest run tests/phase04-presentation.test.tsx -t "scopes nowrap to thead headers so the pinned Item rowheader wraps"` | 1 passed / 4 skipped | ✓ PASS — gap closed |
| G-04-9 wrap-first pinned DOM guard | `npx vitest run tests/shoppinglist.test.tsx -t "keeps wrap-first content in the pinned Item rowheader"` | 1 passed / 20 skipped | ✓ PASS — gap closed |
| G-04-10 short shared label | `npx vitest run tests/shoppinglist.test.tsx -t "estimated: selected and area sources share one short text-first label"` | 1 passed / 20 skipped | ✓ PASS — gap closed |
| G-04-7 conditional gate count | `grep -cF 'estimated > 0' src/components/ShoppingList.tsx` | 2 (≥2 required) | ✓ PASS |
| G-04-8 four count gates | `grep -cF` over styles.css | scroll 1, thead 1, sticky 4, min-width 2 | ✓ PASS |
| G-04-9 five count gates | `grep -cF` | thead-scoped 1, width:10rem 2, anywhere 9, min-width 2, scoped tint 1 | ✓ PASS |
| G-04-10 short-label count gates | `grep -cF` | `return 'estimated';` 1; long provenance 0 in source + 0/0 in both test files; AM-04-05 in UI-SPEC/CONTEXT | ✓ PASS |
| Whole suite (run once this pass) | `npm test` | 25 files / 250 tests passed, exit 0 | ✓ PASS |
| Strict build (run once this pass) | `npm run build` | `tsc -b && vite build` exit 0; only pre-existing >500 kB advisory | ✓ PASS |
| Commit validity | `verify.commits 6fd7921 cfee5e4 e074ba8 831198a ad67eba` | `all_valid: true`, 5/5 | ✓ PASS |
| Human 375px backstop — UAT test 9 | user review at 375px, recorded in 04-UAT.md | `result: pass`; user answered `Pass` on 2026-12-03 | ✓ PASS — human backstop closed |
| Human 375px backstop — UAT test 10 | user review at 375px, recorded in 04-UAT.md | `result: pass`; user answered `Pass` on 2026-12-03 | ✓ PASS — human backstop closed |

### Probe Execution

SKIPPED — no `scripts/*/tests/probe-*.sh` file exists and no PLAN/SUMMARY in this phase declares a probe path. (The 04-04-02 `<automated>` body is truncated by inline `#` markers; the Nyquist audit registered a corrected command and added `tests/phase04-presentation.test.tsx`, executed above and passing. This is a planner-side documentation warning, not a verification probe.)

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ----------- | ----------- | ------ | -------- |
| BASKET-01 | 04-01, 04-02, 03, 04, 06, 07, 08, 09 | Basket priced only from selected stores, per-store subtotals + grand total, provenance, estimates, isolation, conditional zero-estimate summary, pinned narrow wrapped table, short text-first estimate label | ✓ SATISFIED | Truths 1-12, 21-22, 26-47; `basket.test.ts`, `app.test.tsx`, `shoppinglist.test.tsx`, `phase04-presentation.test.tsx` |
| BASKET-02 | 04-01, 04-04, 04-05 | Explicit non-crashing states for no shops found, none selected, no coverage; area-gated Start my plan | ✓ SATISFIED | Truths 13-20, 43; `shoppinglist.test.tsx` exact-copy/role/no-total tests; `onboarding.test.tsx`; `app.test.tsx` |

**Orphaned requirements:** None. REQUIREMENTS.md maps exactly BASKET-01 and BASKET-02 to Phase 4; both claimed across the plans and both `[x]` in REQUIREMENTS.md.

### Test Quality Audit

| Test File | Linked Req | Skipped | Circular | Assertion Level | Verdict |
| --------- | ---------- | ------- | -------- | --------------- | ------- |
| `tests/basket.test.ts` | BASKET-01 | 0 | none | Value + behavioral (invariants, purity, D-02 exact source) | PASS |
| `tests/shoppinglist.test.tsx` | BASKET-02/01 | 0 | none | Value + DOM (verbatim copy, roles, totals, clipboard parity, pinned rowheader, short label) | PASS |
| `tests/onboarding.test.tsx` | BASKET-02 | 0 | none | Behavioral (gated submit, dual label, role=status prompt) | PASS |
| `tests/app.test.tsx` | BASKET-01/02 | 0 | none | Behavioral (no setItem, exact key set, isolation, E2E, G-04-6 reachability) | PASS |
| `tests/phase04-presentation.test.tsx` | BASKET-01 | 0 | none | Value (CSS source rules + DOM order + nowrap regression) | PASS |
| `tests/contrast.test.ts` | BASKET-01 | 0 | none | Computed WCAG ratio | PASS |

Disabled tests on requirement-linked files: 0. Circular patterns: 0. Insufficient assertions: 0. Named behavioral tests pass for every behavior-dependent truth.

### Decision Coverage

`check.decision-coverage-verify` returned `{ skipped: true, blocking: false, total: 0, reason: "CONTEXT.md missing" }` (non-blocking gate; a prior invocation recorded 7/7 honored). Manual inspection confirms locked D-01…D-07 lines plus the append-only AM-04-01 (CONTEXT), AM-04-03 (CONTEXT + UI-SPEC), AM-04-04 (UI-SPEC) and AM-04-05 (CONTEXT + UI-SPEC) entries are present; no original locked line was silently rewritten. Status unaffected.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| `src/styles.css` | 571-572 | WR-01: `.subtotal { font-weight: 700 }` — as bold as the grand total, contradicts UI-SPEC "per-store subtotals must never be styled bolder than the grand total" | ⚠️ Warning (open in 04-REVIEW-DISPOSITION.md) | Visual hierarchy dilution only; not a roadmap SC or PLAN truth. 04-UI-REVIEW.md rates it 3/4 Visuals, zero blockers. Pre-dates the gap-closure round; no failing named test, so per the re-verification evidence gate it is not newly blocking. |
| `src/components/ShoppingList.tsx` | 36-42,66,135-136 | WR-02: `sumLines` legacy-total fallback guards a state no caller can produce | ⚠️ Warning / necessity (open) | Harmless defensive code; no behavior impact. Pre-dates the gap-closure round; non-blocking. |
| `src/App.tsx` | 74,107 | Persisted `state.basket` computed for schema compatibility only, never rendered (IN-04 context) | ℹ️ Info | Deliberate; derived basket is rendered instead. |

No `TBD`/`FIXME`/`XXX`/`TODO`/`HACK`/`PLACEHOLDER` markers, no placeholder copy, no stub or console-log-only implementation in any phase-modified file (verified by grep this pass). `return null`/`[]`/`{}` matches are legitimate guards, not stubs. No new dependency (`package.json` deps unchanged: react + react-dom only); no network calls. The amended files (Onboarding.tsx, ShoppingList.tsx, styles.css and the two Phase 4 test files) contain no new debt markers.

### Human Verification (Completed — user sign-off 2026-12-03)

Both 375px visual backstops that previously held this phase at `human_needed` were reviewed by the user and answered **`Pass`** on **2026-12-03**. 04-UAT.md now records `result: pass` for both tests, with no pending, blocked or unresolved issue rows.

1. **Narrow-width table containment + pinned wrapped column (375px)** — UAT test 9, expanded with the 04-07-PLAN.md Task 2 and 04-08-PLAN.md Task 2 `<human-check>` blocks.
   **Test:** At a 375px viewport, open the shopping list with a populated basket containing long premise names, addresses and ingredient names; inspect every store table, the pinned first column and the page width.
   **Expected:** Tables stay inside `.basket-table-scroll`/`.table-scroll` with no clipping and no horizontal page scroll; the first Item column stays in view as a narrow (10rem) rowheader while the other columns scroll with only a short sideways scroll; long item names and the ingredient line wrap via `overflow-wrap:anywhere`; columns are neither compressed below `min-width:44rem` nor stretched; estimated rows keep the `#f1f8e9` tint on the opaque pinned cell and the short text-first label 'estimated' remains visible; no "Grand total" in any empty state.
   **User answer:** `Pass` (2026-12-03). 04-UAT.md source: "04-VERIFICATION.md — recheck after 04-08 narrow-rowheader fix".
   **Why human:** `.basket-table-scroll { overflow-x:auto; max-width:100% }`, `.basket-table { min-width:44rem }`, the thead-only nowrap rule, the sticky `th[scope=row]` rules with 10rem + anywhere wrapping and the scoped estimated tint are all present and test-asserted, but jsdom cannot measure sticky positioning, column widths, word wrapping, scroll containers or clipped text. Screenshots could not be captured in the UI-audit session, so a sighted browser check was required and has now been supplied by the user.

2. **Long-label wrapping, column sizing and pinned estimate semantics (375px)** — UAT test 10.
   **Test:** At the same 375px viewport, scroll a populated basket table horizontally and compare it with the week-plan table; view long premise names, addresses and ingredient names and inspect the pinned estimated cell.
   **Expected:** All columns remain readable and contained; no horizontal page scroll; labels wrap without clipping; columns are neither compressed nor stretched; the pinned estimated cell retains its tint and shows only the short text-first label 'estimated'.
   **User answer:** `Pass` (2026-12-03). 04-UAT.md source: "04-VERIFICATION.md — recheck after 04-09 short-label fix".
   **Why human:** CSS containment, wrapping and sticky mechanisms are machine-asserted, but perceived column sizing, sticky behaviour, short-label wrapping and tinted pinned-cell contrast at a narrow viewport are browser judgments, now confirmed by the user.

### Gaps Summary

No goal-blocking gaps remain, and no human verification items remain outstanding. All five UAT gaps are closed with recorded user rulings (or an autonomous closure for G-04-9) and passing named tests, and the two remaining 375px visual backstops were signed off by the user on 2026-12-03:

- **G-04-6 (amend-area-only, commit `6fd7921`)** — `Onboarding.tsx` starts with a null area draft; `DEFAULT_AREA` feeds only the BMI preview; submit guards against a null area with a role=status prompt; the button is disabled with "Choose your area" until an area is chosen, then "Start my plan". Shop selection stays pricing-only. AM-04-01 plus dated UAT/STATE dispositions recorded. Both the onboarding and real-App named tests pass.
- **G-04-7 (amend-hide-zero-estimate, commit `cfee5e4`)** — the summary "Estimated: RM 0.00" figure and its note are omitted from screen and clipboard when `estimatedTotal === 0`; Confirmed and Grand total remain unconditional and every per-line estimate label, row tint and per-store note is unchanged. AM-04-03 appended verbatim to UI-SPEC and CONTEXT. The zero-estimate DOM test and non-zero clipboard-parity test pass.
- **G-04-8 (amend-sticky-first-column, commit `e074ba8`)** — the basket table pins its Item column with `th[scope=row]` rowheaders inside `.basket-table-scroll`, at an explicit `min-width:44rem`, with a scoped `#f1f8e9` pinned-cell override; no new palette value. AM-04-04 appended verbatim to UI-SPEC. Named DOM and CSS-mechanism tests pass and all four count gates meet baseline. The 375px visual was held out and is now signed off (UAT test 9, 2026-12-03).
- **G-04-9 (autonomous, commit `831198a`)** — the shared `white-space:nowrap` now reaches only thead cells; the pinned first thead cell and the Item rowheader each carry `width:10rem` and the rowheader wraps with `overflow-wrap:anywhere`, so the Item column stays narrow while the 44rem minimum, sticky order, scoped `#f1f8e9` tint, text-first label, price data and arithmetic are unchanged. Two named regression tests pass, three single-edit reversions were proved fail-detectable, and no locked document was edited. The 375px visual was held out and is now signed off (UAT tests 9/10, 2026-12-03).
- **G-04-10 (amend-short-estimated-label, commit `ad67eba`)** — `estimateLabel()` now returns only the short text-first word 'estimated' for both the DOM span and clipboard text; UI-SPEC rows 76/94/95 were replaced and AM-04-05 appended verbatim to UI-SPEC and CONTEXT, with a dated G-04-10 disposition in UAT and a decision note in STATE.md. The tint, WCAG 1.4.1 guarantee, clipboard/screen parity, 04-08 narrow wrapped rowheader, totals, price data and STATE_VERSION are unchanged. Named short-label and clipboard-parity tests pass.

All 5 ROADMAP success criteria, both requirements (BASKET-01/02), the locked CONTEXT decisions as amended, the arithmetic/isolation/provenance/empty-state invariants and 25 files / 250 tests plus the strict build are verified green. The two genuinely human-only 375px visual backstops are now confirmed by the user (`Pass`, 2026-12-03), so there is no remaining human verification item and no goal-blocking gap. `verification.status` is expected to accept this report as `passed` (not `stale`) because the covered-file fingerprint above was recomputed from the current file set via `verification.fingerprint`.

---

_Verified: 2026-12-03T04:19:46Z_
_Verifier: the agent (gsd-verifier)_
