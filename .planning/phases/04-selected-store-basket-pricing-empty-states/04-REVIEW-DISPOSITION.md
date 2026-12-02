---
phase: 04-selected-store-basket-pricing-empty-states
review: 04-REVIEW.md
generated: 2026-12-01
total: 5
open: 5
fixed: 0
skipped: 0
deferred: 0
---

# Code Review Disposition — Phase 4

One row per finding. Default disposition is `open`. Edit a row's Disposition cell to `fixed`, `skipped`, or `deferred` and put the reason in Source.

| ID | Severity | Disposition | Title | Source |
|----|----------|-------------|-------|--------|
| WR-01 | warning | open | D-02 "average from your selected shops" estimate can never be emitted | |
| IN-01 | info | open | `estimateLabel` silently asserts "area" for an unknown estimate source | |
| IN-02 | info | open | `App.tsx` hardcodes the state version instead of using `STATE_VERSION` | |
| IN-03 | info | open | Summary and store typography deviate from the approved UI-SPEC | |
| IN-04 | info | open | Necessity — `sumLines` legacy-total fallback guards a state no caller can produce | |

Legend: `open` = not yet triaged · `fixed` = resolved in code · `skipped` = intentionally not addressed · `deferred` = postponed, reason in Source.
