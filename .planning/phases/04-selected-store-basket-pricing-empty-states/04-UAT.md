---
status: complete
phase: 04-selected-store-basket-pricing-empty-states
source: [04-01-SUMMARY.md]
started: 2026-12-02T00:49:45Z
updated: 2026-12-02T01:16:11.579Z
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

## Summary

total: 8
passed: 5
issues: 3
pending: 0
skipped: 0
blocked: 0

## Gaps

<!-- YAML format for plan-phase --gaps consumption -->
- gap_id: G-04-6
  truth: "On the shopping-list screen, the four empty states render in order with their approved copy and role=\"status\": no grocery area, no shops found in area, no shops selected, empty meal plan; none crash or show a grand total; defensive error shows documented copy only."
  status: failed
  reason: "User reported: I still can click [ Start my plan ] even though i dont choose any grocery area. And if i did choose the grocery area but not select any stores.. still also can click the button and preview the meal plan. There's no empty states happens for all these empty state scenarios. Only the shopping list shows \"No shops selected\"."
  severity: major
  test: 6
  artifacts: []
  missing: []
- gap_id: G-04-7
  truth: "Every priced line still shows pack size, \"as of\" date and CC BY 4.0 attribution; copying the list includes the same estimate labels and Confirmed/Estimated/Grand-total breakdown shown on screen."
  status: failed
  reason: "User reported: Estimated price if RM0.00 dont need to show the info because no value to it, plus it requires a lot more things for user to read. Only show certain information when the value of that feature is needed."
  severity: minor
  test: 7
  artifacts: []
  missing: []
- gap_id: G-04-8
  truth: "At a narrow viewport, basket tables stay inside their scroll container with no clipping, and long premise names, addresses and ingredient names wrap without causing horizontal page scroll."
  status: failed
  reason: "User reported: Allow table to be similar type with meal plan table where the first column is fixed, and the other column can be scrollable. Do not compact the column to be too narrow or too wide."
  severity: cosmetic
  test: 8
  artifacts: []
  missing: []
