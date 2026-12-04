---
phase: 04-selected-store-basket-pricing-empty-states
review: 04-REVIEW.md
generated: 2026-12-02
total: 2
open: 2
fixed: 0
skipped: 0
deferred: 0
---

# Code Review Disposition — Phase 4 (post-execution review)

One row per finding in the current `04-REVIEW.md`. Default disposition is `open`. Edit a row's Disposition cell to `fixed`, `skipped`, or `deferred` and put the reason in Source.

| ID | Severity | Disposition | Title | Source |
|----|----------|-------------|-------|--------|
| WR-01 | warning | open | Approved typography contract still violated — `.subtotal` at 700 instead of 600 | |
| WR-02 | warning | open | Necessity — `sumLines` legacy-total fallback guards a state no caller can produce | |

Legend: `open` = not yet triaged · `fixed` = resolved in code · `skipped` = intentionally not addressed · `deferred` = postponed, reason in Source.

## Earlier findings from the pre-execution review (`04-REVIEW.md` 2026-12-01)

These were superseded by the current review; recorded so no finding is silently lost:

| ID | Severity | Disposition | Title | Source |
|----|----------|-------------|-------|--------|
| WR-01 (prior) | warning | fixed | D-02 "average from your selected shops" estimate could never be emitted | Fixed by 79e3e47 + 040d551; current review independently verified the D-02 branch reachable |
| IN-01 | info | fixed | `estimateLabel` silently asserts "area" for unknown source | Fixed by 040d551 (neutral fallback label) |
| IN-02 | info | fixed | `App.tsx` hardcodes the state version | Fixed by e51a898 (uses `STATE_VERSION`) |
| IN-03 | info | fixed | Summary and store typography deviate from approved UI-SPEC | Largely fixed by c1dbe40; residual `.subtotal` weight is now current WR-01 |
| IN-04 | info | fixed | `sumLines` legacy-total fallback guards impossible state | Reclassified at higher confidence as current WR-02; same underlying code |
