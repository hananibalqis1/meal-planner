---
status: testing
phase: 05-coverage-size-attribution-offline-hardening
source: [05-VERIFICATION.md]
started: 2026-12-03T08:50:00Z
updated: 2026-12-03T08:50:00Z
---

## Current Test

number: 1
name: Install the built PWA from the locally served dist/ (HTTPS or localhost), disconnect the network, then complete area search → store selection → priced basket.
expected: |
  No failed requests; the full flow completes offline with the freshness and CC BY 4.0 footer visible in both choosers.
awaiting: user response

## Tests

### 1. Install the built PWA from the locally served dist/ (HTTPS or localhost), disconnect the network, then complete area search → store selection → priced basket.
expected: No failed requests; the full flow completes offline with the freshness and CC BY 4.0 footer visible in both choosers.
result: [pending]

### 2. With browser devtools Network tab open, run area search and store selection against the served build.
expected: Zero requests to geocoders or price APIs; no runtime network activity from the area/store flow.
result: [pending]

### 3. At 375px viewport, inspect long premise names, addresses and the CC BY 4.0 license line in both choosers and the shopping list.
expected: Text wraps via overflow-wrap: anywhere with no horizontal scroll. Note: UI-REVIEW found the .as-of/.copy-status/.attribution rule at src/styles.css:399-404 lacks overflow-wrap: anywhere; verify the license line specifically.
result: [pending]

### 4. At 375px viewport, open a chooser with many shops and the basket table.
expected: Chooser lists stay within the 18rem scroll cap and the basket table's 10rem wrapped Item rowheader within the 44rem min-width shows no horizontal overflow of the page.
result: [pending]

## Summary

total: 4
passed: 0
issues: 0
pending: 4
skipped: 0
blocked: 0

## Gaps
