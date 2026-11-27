---
status: testing
phase: 02-area-search-picker-ui
source: [02-VERIFICATION.md]
started: 2026-11-27T07:24:29Z
updated: 2026-11-27T07:24:29Z
---

## Current Test

number: 1
name: Narrow-viewport (375px) picker layout
expected: |
  The result list scrolls inside its own max-height container with no horizontal page scroll; long raw town/address-derived labels wrap without clipping; each result row and the input meet a 44px touch target; the #ff8f00 focus ring is visible on the focused row.
awaiting: user response

## Tests

### 1. Narrow-viewport (375px) picker layout
expected: Open the app at a 375px viewport (narrow phone), focus the area search input, type a broad query such as 'batu' or a long town name, and inspect the result list; then open Settings and repeat. Confirm: result list scrolls in-container without horizontal page scroll; long labels wrap without clipping; rows and input meet 44px touch targets; #ff8f00 focus ring visible.
result: [pending]

## Summary

total: 1
passed: 0
issues: 0
pending: 1
skipped: 0
blocked: 0

## Gaps
