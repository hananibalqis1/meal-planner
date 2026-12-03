---
status: diagnosed
phase: 04-selected-store-basket-pricing-empty-states
source: [04-01-SUMMARY.md]
started: 2026-12-02T00:49:45Z
updated: 2026-12-03T03:14:07.212Z
---

## Current Test

[testing complete]

## Tests

### 1. Basket priced only from ticked shops; unselected shops never rendered or counted
expected: Basket priced only from ticked shops; unselected shops never rendered or counted
result: pass
source: automated
coverage_id: D1

### 2. Labelled D-02/D-03 estimates averaged from real packs, included in totals and split out separately
expected: Labelled D-02/D-03 estimates averaged from real packs, included in totals and split out separately
result: pass
source: automated
coverage_id: D2

### 3. Per-store subtotals and confirmed+estimated exactly equal the grand total across all 165 districts
expected: Per-store subtotals and confirmed+estimated exactly equal the grand total across all 165 districts
result: pass
source: automated
coverage_id: D3

### 4. Shop-only changes recompute the basket without persisting or touching plan, cheat day or log
expected: Shop-only changes recompute the basket without persisting or touching plan, cheat day or log
result: pass
source: automated
coverage_id: D4

### 5. No persisted schema or version change; STATE_VERSION stays 2, isBasket stays shallow, no new key
expected: No persisted schema or version change; STATE_VERSION stays 2, isBasket stays shallow, no new key
result: pass
source: automated
coverage_id: D7

### 6. Ordered non-crashing empty states and defensive error with no misleading total
expected: On the shopping-list screen, the four empty states render in order with their approved copy and role="status": no grocery area → "Choose a grocery area first"; no shops found in the area → "No shops found in this area"; no shops selected → "No shops selected"; empty meal plan → "Your meal plan is empty". Ingredients with no price appear under "Not priced from your shops". None of these crash or show a grand total. A basket-resolution failure shows the defensive role="alert" copy, never raw exception text.
result: issue
reported: "I still can click [ Start my plan ] even though i dont choose any grocery area. And if i did choose the grocery area but not select any stores.. still also can click the button and preview the meal plan. There's no empty states happens for all these empty state scenarios. Only the shopping list shows \"No shops selected\"."
severity: major
rationale: validation_failed — SUMMARY coverage entry D5 has an invalid verification kind ("component"); treated as a human checkpoint, never dropped.

### 7. Provenance, pack size, as-of dates, CC BY 4.0 and clipboard parity preserved with estimate labels
expected: Every priced line still shows pack size, "as of" date and CC BY 4.0 attribution. Copying the list includes the same estimate labels and Confirmed/Estimated/Grand-total breakdown shown on screen. Verbatim snapshot values are title-cased only at the display boundary.
result: issue
reported: "Estimated price if RM0.00 dont need to show the info because no value to it, plus it requires a lot more things for user to read. Only show certain information when the value of that feature is needed."
severity: minor
rationale: validation_failed — SUMMARY coverage entry D6 has an invalid verification kind ("component"); treated as a human checkpoint, never dropped.

### 8. Basket tables and long labels do not clip or cause horizontal scroll at narrow widths
expected: At a narrow viewport, basket tables stay inside their scroll container with no clipping, and long premise names, addresses and ingredient names wrap without causing horizontal page scroll. Estimate labels remain visible as text, not colour alone.
result: issue
reported: "Allow table to be similar type with meal plan table where the first column is fixed, and the other column can be scrollable. Do not compact the column to be too narrow or too wide."
severity: cosmetic
rationale: Visual backstop from the approved 04-UI-SPEC; jsdom cannot measure overflow or layout.

### 9. Narrow-width table containment at 375px
expected: Tables stay inside .basket-table-scroll/.table-scroll with no clipping and no horizontal page scroll; the first Item column stays in view as a rowheader while the other columns scroll; columns are neither compressed below min-width:44rem nor stretched; long labels wrap via overflow-wrap:anywhere; estimated rows keep the #f1f8e9 tint on the opaque pinned cell and the estimate label remains text-first; no "Grand total" in any empty state.
result: issue
reported: "Is item column min width is 375px? Because when i see it in smaller screen width, the item column are not fixed like day column in meal planner table. Instead, it makes me to scroll to the other side to see the details which i think the item column is too long. Correct the table design, following UX best practices"
severity: major
source: 04-VERIFICATION.md — recheck after 04-07 sticky-column change

### 10. Long-label wrapping, column sizing and pinned estimate semantics at 375px
expected: All columns remain readable and contained; no horizontal page scroll; labels wrap without clipping; columns are neither compressed nor stretched; the pinned estimated cell retains its tint and a text-first estimate label.
result: issue
reported: "Show estimated text only, without \"average from your selected shops\""
severity: minor
source: 04-VERIFICATION.md — recheck after 04-07 sticky-column change

## Deferred Follow-Ups

<!-- The former test-10 label idea was promoted to an active issue (G-04-10) on 2026-12-03. -->

## Summary

total: 10
passed: 5
issues: 5
pending: 0
skipped: 0
blocked: 0

## Gaps

<!-- YAML format for plan-phase --gaps consumption -->
- gap_id: G-04-6
  truth: "On the shopping-list screen, the four empty states render in order with their approved copy and role=\"status\": no grocery area, no shops found in area, no shops selected, empty meal plan; none crash or show a grand total; defensive error shows documented copy only."
  status: resolved
  resolved_by: 04-05-PLAN.md
  resolved_at: 2026-12-03
  reason: "User reported: I still can click [ Start my plan ] even though i dont choose any grocery area. And if i did choose the grocery area but not select any stores.. still also can click the button and preview the meal plan. There's no empty states happens for all these empty state scenarios. Only the shopping list shows \"No shops selected\"."
  severity: major
  test: 6
  root_cause: 'Expectation mismatch with locked decisions plus a verification-scope gap, not a Phase 4 implementation defect: Onboarding.submit validates only body stats; area is always DEFAULT_AREA (Johor|Batu Pahat) and shop selection is pricing-only and deliberately optional for plan generation per Phase 3 D-04/D-07/D-08 and Phase 4 CONTEXT domain + D-07. Three of four empty states are unreachable end-to-end (hasArea always true, planEmpty always false, no zero-premise area); tests inject props, and D5 SUMMARY coverage used invalid kind "component", so real-flow reachability was never verified.'
  artifacts:
    - path: 'src/components/Onboarding.tsx'
      issue: 'submit validates only body stats; no disabled gate; DEFAULT_AREA makes "no area chosen" unreachable'
    - path: 'src/App.tsx'
      issue: 'hasArea always true; plan generation independent of selectedCodes; planEmpty always false'
    - path: 'src/components/ShoppingList.tsx'
      issue: 'four states implemented but three unreachable via real props'
    - path: 'tests/shoppinglist.test.tsx'
      issue: 'states tested with forced props, not through App'
    - path: '.planning/phases/04-selected-store-basket-pricing-empty-states/04-01-SUMMARY.md'
      issue: 'coverage D5 verification kind "component" invalid'
  missing:
    - 'Explicit user decision: keep locked behavior and replace D5 with a valid end-to-end App test documenting reachable states, OR amend Phase 2/3/4 decisions to require area/shop selection before plan preview.'
    - 'If amending: remove default-area assumption and decide whether shop selection blocks plan generation.'
  debug_session: .planning/debug/start-plan-not-gated-on-area-or-shops.md
- gap_id: G-04-7
  truth: "Every priced line still shows pack size, \"as of\" date and CC BY 4.0 attribution; copying the list includes the same estimate labels and Confirmed/Estimated/Grand-total breakdown shown on screen."
  status: resolved
  resolved_by: 04-06-PLAN.md
  resolved_at: 2026-12-03
  reason: "User reported: Estimated price if RM0.00 dont need to show the info because no value to it, plus it requires a lot more things for user to read. Only show certain information when the value of that feature is needed."
  severity: minor
  test: 7
  root_cause: 'Change request that conflicts with the locked UI-SPEC, not an implementation defect: ShoppingList.tsx:208-214 renders the Estimated row + note unconditionally and asText():68-74 mirrors it, exactly as 04-UI-SPEC.md:92/:140/:156 and D-04/D-06 prescribe. Per-line labels are already conditional. An individual estimate can never be RM0.00 (snapshot minimum RM1.00); estimatedTotal=0 means no estimates exist.'
  artifacts:
    - path: 'src/components/ShoppingList.tsx'
      issue: 'unconditional summary Estimated row/note and clipboard rows'
    - path: 'src/lib/basket.ts'
      issue: 'estimatedTotal arithmetic; no zero-priced packs'
    - path: '.planning/phases/04-selected-store-basket-pricing-empty-states/04-UI-SPEC.md'
      issue: 'rows 92, 140, 144, 156 and D-04/D-06 lock unconditional transparency'
    - path: 'tests/shoppinglist.test.tsx'
      issue: 'lines 169-170 and 278-282 pin Estimated RM 0.00 + note'
  missing:
    - 'Explicit user amendment of 04-UI-SPEC rows 92/140/156 and D-04/D-06 before hiding the zero summary row.'
    - 'If adopted: gate only the summary Estimated <p> + note and matching asText rows on estimated>0; leave per-line labels/tint intact; update pinned tests.'
  debug_session: .planning/debug/zero-estimate-info-shown.md
- gap_id: G-04-8
  truth: "At a narrow viewport, basket tables stay inside their scroll container with no clipping, and long premise names, addresses and ingredient names wrap without causing horizontal page scroll."
  status: resolved
  resolved_by: 04-07-PLAN.md
  resolved_at: 2026-12-03
  reason: "User reported: Allow table to be similar type with meal plan table where the first column is fixed, and the other column can be scrollable. Do not compact the column to be too narrow or too wide."
  severity: cosmetic
  test: 8
  root_cause: 'New design request, not a defect against the approved UI-SPEC: 04-UI-SPEC.md:129/:130 require only containment and wrapping. The basket table lacks the min-width and sticky rules the meal plan table has (styles.css:467-485) and uses td rather than th[scope=row]; no locked requirement exists for a sticky first column or width bounds.'
  artifacts:
    - path: 'src/styles.css'
      issue: 'basket table has no min-width/max-width:100% and no sticky rules; week table has them'
    - path: 'src/components/ShoppingList.tsx'
      issue: 'first body cells are td, wrapper is bare .table-scroll'
    - path: 'src/components/WeekPlan.tsx'
      issue: 'source pattern requested: th[scope=row] + .week-table-scroll'
    - path: '.planning/phases/04-selected-store-basket-pricing-empty-states/04-UI-SPEC.md'
      issue: 'rows 29, 47, 125, 129, 130 need amendment if adopted'
  missing:
    - 'Explicit user amendment of UI-SPEC rows 29/47/125/129/130 (and estimate label/tint rows 76/153 if affected).'
    - 'If adopted: mirror week table (rowheader th, min-width, sticky first column + thead cell with z-index order), preserve estimate label/tint, add human narrow-viewport check.'
  debug_session: .planning/debug/basket-table-sticky-first-column.md

- gap_id: G-04-9
  truth: "At a phone-width screen the basket table's Item column stays narrow and pinned like the meal-plan Day column; the other columns scroll and remain reachable, and no column is too long or squished."
  status: failed
  reason: "User reported: Is item column min width is 375px? Because when i see it in smaller screen width, the item column are not fixed like day column in meal planner table. Instead, it makes me to scroll to the other side to see the details which i think the item column is too long. Correct the table design, following UX best practices"
  severity: major
  test: 9
  root_cause: 'The shared rule at src/styles.css:474-478 applies white-space:nowrap to every .basket-table th, including the th[scope=row] Item cells, so item names and the "for ..." line cannot wrap. With no width constraint on the first column, auto table layout gives it most of the 44rem table width, pushing the price columns far off-screen on a 375px viewport. The week table scopes nowrap to thead th only, which is why its Day column stays narrow and wrapped; the sticky mechanism itself is intact and correct.'
  artifacts:
    - path: 'src/styles.css'
      issue: 'white-space:nowrap applied to all .basket-table th including rowheaders; first column has no width constraint'
    - path: 'src/components/ShoppingList.tsx'
      issue: 'Item rowheader holds item name, .ingredient line and optional .estimate-label with no width budget'
    - path: 'src/components/WeekPlan.tsx'
      issue: 'source pattern: nowrap scoped to thead th only, narrow sticky rowheader'
  missing:
    - 'Scope nowrap to .basket-table thead th only and give the pinned Item column a deliberate narrow width while keeping long text wrapped.'
    - 'Add a source-level regression test that fails when rowheader nowrap returns.'
    - 'Only amend 04-UI-SPEC table rows if the user explicitly rules to do so.'
  debug_session: .planning/debug/basket-item-column-too-wide.md

- gap_id: G-04-10
  truth: "The estimate label shown on an estimated line and in copied text is short ('estimated' only) while remaining text-first and keeping the estimated-row tint."
  status: failed
  reason: "User reported: Show estimated text only, without \"average from your selected shops\". Previously deferred idea; promoted to an active change request on 2026-12-03."
  severity: minor
  test: 10
  root_cause: 'Copy-length change request against locked text, not a code defect: estimateLabel() at src/components/ShoppingList.tsx:32-37 returns long provenance strings that are used on screen (:190-192) and in clipboard text (:64), and the exact strings are pinned by 04-UI-SPEC.md rows 76/94/95. Shortening them supersedes those approved rows and D-02/D-03, so an explicit user amendment is required before editing.'
  artifacts:
    - path: 'src/components/ShoppingList.tsx'
      issue: 'estimateLabel() returns the long provenance strings used in DOM and clipboard'
    - path: '.planning/phases/04-selected-store-basket-pricing-empty-states/04-UI-SPEC.md'
      issue: 'rows 76/94/95 lock the exact long estimate label copy'
    - path: 'tests/shoppinglist.test.tsx'
      issue: 'pinned assertions expect the long label strings'
  missing:
    - 'Explicit user amendment of UI-SPEC rows 76/94/95 before shortening the label copy.'
    - 'Keep the text-first WCAG 1.4.1 guarantee and the #f1f8e9 tint; update clipboard text and pinned tests together.'
  debug_session: .planning/debug/estimate-label-too-long.md

## Gap Closure Dispositions

- 2026-12-03 — G-04-6 closed with **amend-area-only** (the user's recorded ruling): only the deterministic default-area assumption was superseded, gating the existing Start my plan button on an explicitly chosen area with a `role="status"` "Choose a grocery area first" prompt; per the user's additional instruction its disabled label reads "Choose your area" and reverts to "Start my plan" when enabled, while shops remain pricing-only and never block plan generation.
- 2026-12-03 — G-04-7 closed with **amend-hide-zero-estimate** (the user's recorded ruling, "Hide it"): the summary "Estimated: RM 0.00" figure and its explanatory note are omitted from both the screen and clipboard text when the basket has no estimated lines, because a zero-value estimate carries no information and adds reading load; Confirmed, Grand total, per-line text-first estimate labels, row tint and per-store notes stay unchanged.
- 2026-12-03 — G-04-8 closed with **amend-sticky-first-column** (the user's recorded ruling, "Make it like meal plan"): the basket table pins its first Item column while the other columns scroll inside a `.basket-table-scroll` wrapper, with an explicit `min-width:44rem` reusing the approved week-table value so columns are neither over-compacted nor stretched; the pinned rowheader keeps an opaque background that preserves the `#f1f8e9` estimated-row tint and the text-first estimate label. Rationale: the user asked for the meal-plan pinned-column layout, so UI-SPEC rows 29/47/125/129/130 are superseded by the exact AM-04-04 amendment (authored 2026-12-02); the 375px visual check remains an end-of-phase human backstop because jsdom cannot measure layout.

- 2026-12-03 — G-04-10 closed with **amend-short-estimated-label** (the user's recorded ruling, "Show estimated text only"): every estimated line and its clipboard row show only the short text-first label "estimated"; UI-SPEC rows 76/94/95 and D-02/D-03 are superseded by AM-04-05 dated 2026-12-03. The `#f1f8e9` tint, WCAG 1.4.1 text-first guarantee, clipboard/screen parity, price data and totals are unchanged; the previously closed G-04-6/7/8 dispositions and the promoted deferred test-10 entry stay untouched.
