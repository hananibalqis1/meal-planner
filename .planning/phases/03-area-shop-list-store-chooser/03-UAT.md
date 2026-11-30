---
status: complete
phase: 03-area-shop-list-store-chooser
source: [03-VERIFICATION.md]
started: 2026-11-27T08:32:31Z
updated: 2026-11-30T01:35:44.197Z
---

## Current Test

[testing complete]

## Tests

### 1. Overflow — long shop list at narrow width
expected: In a real browser, choose an area with a long shop list and narrow the window; rows remain reachable by scrolling inside the 18rem container with no clipping or horizontal page scroll.
result: pass

### 2. Long text — premise name and address wrapping
expected: Inspect a premise with an unusually long name and a free-text address; both wrap inside the row with no horizontal scroll or clipped text, and the 44px row target holds.
result: pass

### 3. Affordances — selected row and focus ring
expected: Visually confirm the selected-row border/tint and the keyboard focus ring on a checkbox and both bulk buttons: selected row shows #1b5e20 border + #f1f8e9 tint; focus-visible shows a 3px #ff8f00 ring at 2px offset.
result: pass

### 4. MVP user-flow walk-through
expected: In a real browser: fresh app → choose an area → see its shops → tick shops → observe live count → select all → clear → change area → confirm reset. Each step matches the UI-SPEC copy and the selected set resets on area change; no shop is selected on first load or after reload.
result: issue
reported: "User reported during UI check: (1) after typing a grocery area query and pressing Enter, the app navigates away to the dashboard/meal-plan summary, losing the user's context and with no way to go back to the form they were filling; (2) store names, addresses and item names are shown in ALL CAPS, which is distracting; (3) the weekly plan should be a table for easier scanning rather than a list of points."
severity: major

## Summary

total: 4
passed: 3
issues: 1
pending: 0
skipped: 0
blocked: 0

## Gaps

- gap_id: G-03-4
  truth: "MVP user-flow walk-through: choosing an area and pressing Enter must keep the user in the form with their context intact; data labels must not be ALL CAPS; the weekly plan is scannable as a table."
  status: failed
  reason: "User reported: User reported during UI check: (1) after typing a grocery area query and pressing Enter, the app navigates away to the dashboard/meal-plan summary, losing the user's context and with no way to go back to the form they were filling; (2) store names, addresses and item names are shown in ALL CAPS, which is distracting; (3) the weekly plan should be a table for easier scanning rather than a list of points."
  severity: major
  test: 4
  artifacts: []
  missing: []
