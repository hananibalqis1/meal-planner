---
status: testing
phase: 03-area-shop-list-store-chooser
source: [03-VERIFICATION.md]
started: 2026-11-27T08:32:31Z
updated: 2026-11-27T08:32:31Z
---

## Current Test

number: 1
name: Overflow — long shop list at narrow width
expected: |
  In a real browser, choose an area with a long shop list and narrow the window; rows remain reachable by scrolling inside the 18rem container with no clipping or horizontal page scroll.
awaiting: user response

## Tests

### 1. Overflow — long shop list at narrow width
expected: In a real browser, choose an area with a long shop list and narrow the window; rows remain reachable by scrolling inside the 18rem container with no clipping or horizontal page scroll.
result: [pending]

### 2. Long text — premise name and address wrapping
expected: Inspect a premise with an unusually long name and a free-text address; both wrap inside the row with no horizontal scroll or clipped text, and the 44px row target holds.
result: [pending]

### 3. Affordances — selected row and focus ring
expected: Visually confirm the selected-row border/tint and the keyboard focus ring on a checkbox and both bulk buttons: selected row shows #1b5e20 border + #f1f8e9 tint; focus-visible shows a 3px #ff8f00 ring at 2px offset.
result: [pending]

### 4. MVP user-flow walk-through
expected: In a real browser: fresh app → choose an area → see its shops → tick shops → observe live count → select all → clear → change area → confirm reset. Each step matches the UI-SPEC copy and the selected set resets on area change; no shop is selected on first load or after reload.
result: [pending]

## Summary

total: 4
passed: 0
issues: 0
pending: 4
skipped: 0
blocked: 0

## Gaps
