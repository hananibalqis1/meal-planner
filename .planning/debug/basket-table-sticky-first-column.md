---
status: diagnosed
trigger: "[UAT Test 8 / basket-table-sticky-first-column] Allow table to be similar type with meal plan table where the first column is fixed, and the other column can be scrollable. Do not compact the column to be too narrow or too wide."
created: 2026-12-02T09:21:00Z
updated: 2026-12-02T09:21:00Z
audit_acknowledged:
  milestone: v1.0
  at: 2026-12-03
  status: diagnosed
---

## Current Focus

hypothesis: CONFIRMED — This is a NEW DESIGN REQUEST / presentation preference, not a defect against the approved, locked Phase 4 UI-SPEC. The basket table implements exactly what 04-UI-SPEC.md prescribes (containment via `.table-scroll { overflow-x: auto }` + long-text wrapping backstops). The approved contract never required a sticky/fixed first column or a minimum column width, and explicitly carried `.table-scroll`/`.basket-table` over unchanged. The user is asking to port the Phase 3 `.week-table` sticky/min-width treatment into the basket table — a new ruling that needs explicit contract amendment.
test: Compared all approved Phase 4 artifacts (UI-SPEC, PLAN, UAT, CONTEXT) against the implemented DOM/CSS; traced the exact `.week-table` vs `.basket-table` delta; ran the component suites.
expecting: No approved requirement for basket sticky column or non-compacting widths; automated suite green alongside the UAT "issue" (as in the sibling G-04-7 diagnosis).
next_action: Return ROOT CAUSE FOUND (diagnose-only mode); no source changes. List exact locked UI-SPEC rows needing amendment.
bug_class: Bohrbug (deterministic presentation mismatch; no concurrency/environment factor) — sub-type: expectation mismatch / change request.
known_pattern_candidate: zero-estimate-info-shown — same phase, same pattern of a UAT visual/copy preference that contradicts an approved locked UI-SPEC rather than an implementation defect.

## Symptoms

expected: Basket table at narrow widths keeps the first column visible (sticky) while other columns scroll horizontally; column widths remain reasonable (not over-compacted or overly wide).
actual: User report (UAT Test 8): "Allow table to be similar type with meal plan table where the first column is fixed, and the other column can be scrollable. Do not compact the column to be too narrow or too wide."
errors: None reported
reproduction: Test 8 in .planning/phases/04-selected-store-basket-pricing-empty-states/04-UAT.md (visual backstop; jsdom cannot measure layout)
started: Discovered during Phase 4 UAT (2026-12-02)

## Eliminated

- hypothesis: "Implementation defect — the basket table fails the approved UI-SPEC overflow/long-text backstops (clipping or horizontal page scroll)."
  evidence: 04-UI-SPEC.md:129-130 require only that tables stay inside `.table-scroll` (`overflow-x: auto`) and that long labels wrap via `overflow-wrap: anywhere`. `src/styles.css:415-418` supplies `overflow-x: auto`, `:426-440` supplies shared cell/header tokens, `:450-452` keeps numeric columns nowrap while Item/Pack wrap, and the long-label classes carry `overflow-wrap: anywhere` (`:139-149`, `:252-262`, `:537-539`). The user did not report clipping; they asked for a different layout treatment. No spec violation demonstrated.
  timestamp: 2026-12-02T09:21:00Z
- hypothesis: "A locked decision already requires the basket first column to be sticky and the columns to have a minimum width; the implementation simply missed it."
  evidence: Grepped all Phase 4 artifacts for `sticky|first column|min-width|too narrow|too wide|compact|pinned|fixed column`; the only hits are the UAT report itself and this debug file. 04-UI-SPEC.md:29 lists `.table-scroll`/`.basket-table` as the reused assets; `:69-70` of 04-01-PLAN.md mark overflow/long-text as `verification: backstop`; `:249`/`:255` lock `.table-scroll` + `overflow-wrap: anywhere` with no sticky or min-width. No such requirement exists.
  timestamp: 2026-12-02T09:21:00Z
- hypothesis: "The sticky pattern is a shared table convention that basket was supposed to inherit."
  evidence: The sticky treatment is deliberately week-table-specific and was introduced by separate Phase 3 plans (03-06-PLAN.md, 03-10-PLAN.md), with 03-10-PLAN.md:106 explicitly scoping it to `.week-table thead th[scope='col']:first-child` and leaving `.week-table-scroll` and the 44rem min-width untouched. STATE.md:128,143 record it as a Phase 3 decision, not a global table rule. Phase 4's PLAN `:176`,`:255` explicitly keep `.table-scroll`/`.basket-table` as-is.
  timestamp: 2026-12-02T09:21:00Z

## Evidence

- timestamp: 2026-12-02T09:21:00Z
  checked: 04-UAT.md:59-64, 94-101 (Test 8 / gap G-04-8)
  found: `expected` = tables stay inside scroll container, no clipping, long labels wrap, no horizontal page scroll; `result: issue`, severity `cosmetic`; rationale "Visual backstop from the approved 04-UI-SPEC; jsdom cannot measure overflow or layout." The reported text asks for sticky first column + non-compacting widths — a new preference not present in the `expected` text or gap truth.
  implication: The acceptance criterion that failed is the human visual backstop, and the user's request reframes it as a new design preference.

- timestamp: 2026-12-02T09:21:00Z
  checked: 04-UI-SPEC.md UI Considerations rows 129-130; interaction rules 135-145; Design System row 29; Spacing Scale row 47
  found: Row 129 = "Tables stay inside `.table-scroll` (`overflow-x: auto`); held-out/visual check at narrow widths confirms no clipping"; row 130 = "Labels wrap via `overflow-wrap: anywhere`; ... no horizontal page scroll." No row specifies sticky positioning, a pinned/fixed column, a min-width, or a "not too narrow/too wide" column-width rule. Row 29 reuses `.table-scroll`/`.basket-table`. Row 47 records spacing/padding exceptions only.
  implication: The contract is satisfied by the current implementation; the request is a contract amendment, not a bug fix.

- timestamp: 2026-12-02T09:21:00Z
  checked: 04-01-PLAN.md:69-70, 176, 249, 255
  found: Overflow and long-text are explicitly `verification: backstop`; the task locks `.table-scroll`, `.basket-table` headers `Item/Pack/Qty/Unit price/Line total`, and CSS `.table-scroll{overflow-x:auto}` + `overflow-wrap:anywhere` retained. No sticky or min-width clause.
  implication: Independent confirmation from the execution plan that the current basket layout is intended.

- timestamp: 2026-12-02T09:21:00Z
  checked: src/components/WeekPlan.tsx:141-163 vs src/components/ShoppingList.tsx:167-199
  found: Week DOM = `<div className="table-scroll week-table-scroll">` → `<table className="week-table">`, thead first cell `<th scope="col">Day</th>`, every body row first cell `<th scope="row">{Day}</th>` (rowheader). Basket DOM = `<div className="table-scroll">` only → `<table className="basket-table">`, thead first cell `<th scope="col">Item</th>`, body first cell `<td>` (plain cell) containing the estimate label span.
  implication: Sticky targeting depends on `th[scope='row']`; basket has no rowheader cells to target.

- timestamp: 2026-12-02T09:21:00Z
  checked: src/styles.css:415-452 (basket) vs 442-448, 466-485 (week)
  found: Week scroll = `overflow-x:auto; max-width:100%`; week table = `width:100%; min-width:44rem`; sticky rules `.week-table thead th[scope='col']:first-child { position:sticky; left:0; z-index:2; background:#f1f8e9 }` and `.week-table th[scope='row'] { position:sticky; left:0; background:#fff; z-index:1 }`. Basket scroll = `overflow-x:auto` only (no max-width); basket table = `width:100%` with NO min-width; no `position:sticky` anywhere in basket selectors; `.basket-table td:nth-child(n+3){white-space:nowrap}`; `.basket-table tr.estimated{background:#f1f8e9}`.
  implication: Two concrete differences produce the reported behavior — (1) absence of min-width → browser compacts columns instead of scrolling; (2) absence of rowheader semantics + sticky rules → nothing is pinned.

- timestamp: 2026-12-02T09:21:00Z
  checked: .planning/debug/weekly-plan-table.md, weekly-table-clarity.md, STATE.md:128,143, 03-10-PLAN.md:106
  found: The week-table sticky day column was introduced and refined as explicitly scoped Phase 3 work (sticky thead Day header with z-index 2 above z-index 1 row headers; min-width and print rules deliberately untouched). It was never a shared basket-table rule.
  implication: "Make basket like the meal plan table" is a request to extend a separately-approved Phase 3 treatment to Phase 4 — a new decision, not restoration of a lost one.

- timestamp: 2026-12-02T09:21:00Z
  checked: .planning/debug/zero-estimate-info-shown.md (sibling G-04-7 diagnosis)
  found: The immediately preceding UAT visual/copy issue was classified as a "CHANGE REQUEST / expectation mismatch with a locked contract, not an implementation defect", with an explicit list of UI-SPEC rows needing user amendment.
  implication: Consistent precedent for the classification and the deliverable format of this diagnosis.

- timestamp: 2026-12-02T09:21:00Z
  checked: tests/shoppinglist.test.tsx (grep for table/rowheader/columnheader/table-scroll) and `npx vitest run tests/shoppinglist.test.tsx tests/weekplan.test.tsx`
  found: No layout/table assertions exist in shoppinglist.test.tsx (tests cover copy, totals, provenance, empty states, clipboard). Both suites pass: 2 files, 27 tests. weekplan.test.tsx:39,58 pins rowheader/cell semantics only for the week table.
  implication: Automated suite green while UAT Test 8 is flagged — same signature as the sibling change request; jsdom cannot evaluate sticky/overflow, so any change here needs a human visual backstop.

## Resolution

root_cause: "NEW DESIGN REQUEST / presentation preference, not an implementation defect (diagnosis-only; no fix applied). 04-UI-SPEC.md approves only two basket-table layout backstops — row 129 ('Tables stay inside `.table-scroll` (`overflow-x: auto`); ... no clipping') and row 130 ('Labels wrap via `overflow-wrap: anywhere`; ... no horizontal page scroll') — reaffirmed by 04-01-PLAN.md:69-70,249,255. Neither the approved UI-SPEC, the CONTEXT, the PLAN nor the UAT expected text specifies a sticky/fixed first column, horizontal scrolling of remaining columns with a pinned column, or a minimum/not-too-narrow/not-too-wide column width. The implementation satisfies the contract: `.table-scroll{overflow-x:auto}` (styles.css:415-418) and wrapping backstops are present. The user is asking to port the Phase 3 `.week-table` treatment into `.basket-table`. The exact CSS/DOM gap is: (a) `ShoppingList.tsx:167` uses bare `.table-scroll` (no `week-table-scroll`) and `:184` renders first-column data cells as `<td>` rather than `<th scope='row'>` (WeekPlan.tsx:163), so there is no rowheader for sticky CSS to target; (b) `styles.css:420-424` `.basket-table` has `width:100%` but NO `min-width:44rem` (vs `:475`), so at narrow widths columns shrink/compact instead of scrolling; (c) `styles.css:415-418` lacks the `max-width:100%` present at `:469`; (d) no `position:sticky` rule exists for any basket selector (week has `:443-448` and `:480-485`). 'Too narrow/too wide' is undefined in the locked contract, confirming the request is a new subjective design ruling requiring explicit amendment plus a human visual backstop; it is not a regression."

fix: "N/A — diagnosis-only mode. If the user explicitly amends the contract, a non-binding direction is to mirror the week table: in ShoppingList.tsx make the first body cell `<th scope='row'>` and give the wrapper/table the basket equivalents of `.week-table-scroll`/`.week-table`; in styles.css add `max-width:100%` to the basket scroll wrapper, an explicit `min-width` (choose a value deliberately; week uses 44rem), and sticky rules for the first thead column and the rowheader with z-index ordering. Watch two interactions: the sticky cell needs an opaque background that must not erase the `#f1f8e9` estimated-row tint or the text-first estimate label (UI-SPEC:76,153), and the `white-space:nowrap` on `.basket-table td:nth-child(n+3)` (styles.css:450-452) governs which columns scroll. Add a human narrow-viewport visual check (jsdom cannot measure layout) and update the UI-SPEC rows listed below."

verification: "Static comparison of approved artifacts vs. source/DOM/CSS; full grep of Phase 4 docs for sticky/min-width/column-width requirements (none found except the UAT report); grep of src confirming sticky rules are week-table-only; component suites 27/27 pass while UAT Test 8 is flagged — the same green-tests/red-UAT signature as the sibling change request. No runtime code changed."

files_changed: []

## Conflict With Locked UI-SPEC — rows requiring explicit user amendment

Primary (must amend to adopt a sticky first column + controlled column widths):
1. `04-UI-SPEC.md:129` — UI Considerations, **overflow | basket tables, summary box** (🧪 backstop): "Tables stay inside `.table-scroll` (`overflow-x: auto`); held-out/visual check at narrow widths confirms no clipping." Must be rewritten to state the first column is pinned (`position: sticky; left: 0`) while other columns scroll, and to define the minimum width that prevents over-compaction.
2. `04-UI-SPEC.md:130` — UI Considerations, **long-text | premise names, addresses, ingredient names** (🧪 backstop): "Labels wrap via `overflow-wrap: anywhere`; ... no horizontal page scroll." With a min-width and a pinned column, wrapping/visibility for the pinned Item column and the newly widened columns must be restated (notably `.basket-table td:nth-child(n+3){white-space:nowrap}`, styles.css:450-452).
3. `04-UI-SPEC.md:29` — Design System, **Reusable hand-authored assets**: lists `.table-scroll` and `.basket-table` as the reused basket-table assets. Adding a week-table-scroll-style wrapper, sticky rules and `<th scope="row">` rowheaders changes this asset description.
4. `04-UI-SPEC.md:47` — Spacing Scale, **Exceptions**: records `.basket-table` cell padding only. A "not too narrow / not too wide" rule introduces a new width/min-width value that needs an explicit token/exception (subject to the multiple-of-4 rule).

Supporting / secondary rows to review:
5. `04-UI-SPEC.md:76` — **Estimate visual treatment (prescriptive)**: "every estimated price carries a visible inline text label ... plus a `#f1f8e9` tint on that table row." The estimate label lives inside the first-column cell (ShoppingList.tsx:187-189); pinning that cell requires deciding its opaque sticky background so the tint and text-first label remain visible.
6. `04-UI-SPEC.md:153` — Accessibility Contract, **Estimate labels**: "Meaning conveyed in text, not colour alone (WCAG 1.4.1); survives clipboard" — affected if the sticky first-column background masks the row tint.
7. `04-UI-SPEC.md:125` — UI Considerations, **populated | per-store sections + summary**: "One store card per ticked store with item table and subtotal" — the item-table structure changes (rowheader semantics).
8. Outside the UI-SPEC but also locked: `04-01-PLAN.md:69-70` (backstop verifications), `:249` (DOM structure), `:255` (CSS retained as-is), and the UAT criterion `04-UAT.md:60` / gap truth `:95`, which currently define success only as containment/no-clipping/no-page-scroll and would need the sticky + width requirement added.

## Diagnosis Notes

- **Classification:** Bohrbug / deterministic presentation mismatch; sub-type = expectation mismatch / change request against a locked contract. No data, state, network or environment factor.
- **Specialist hint:** typescript (React/TSX component + plain CSS; no platform-specific error).
- **Confidence:** High — direct evidence from the approved artifacts, source DOM/CSS, prior precedent, and passing automated suites; competing "spec defect" and "shared sticky convention" readings were disproved.
