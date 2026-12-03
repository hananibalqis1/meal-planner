---
phase: 05-coverage-size-attribution-offline-hardening
review: 05-REVIEW.md
status: triaged
open: 0
fixed: 0
deferred: 5
created: 2026-12-03
---

# Code Review Disposition — Phase 5

| Finding | Severity | Disposition | Reason |
|---------|----------|-------------|--------|
| WR-01 | warning | deferred | By design: 05-01/05-02/05-03 plans explicitly state the verify command runs `npm run build` before the build-gate tests; the tests are not intended to be self-contained under a bare `npm test`. VALIDATION.md records the build-first gate. No source change made. |
| WR-02 | warning | deferred | UI-SPEC (approved) mandates most-recent `priceData.meta.sourceDates` for the two choosers while ShoppingList/Settings retain their existing store/catalog `asOf` derivation; the research open question was resolved to assert only `/Prices as of/` so no exact date is pinned. Cross-screen date consistency remains a known advisory for a future phase. |
| IN-01 | info | deferred | Duplicated two-line `latestDate` expression is intentional: 05-02 prohibits a new shared constant module in a hardening phase. |
| IN-02 | info | deferred | Source guards pinning raw invariant text are the deliberate fail-detect mechanism for "do not weaken" prohibitions in 05-03. |
| IN-03 | info | deferred | Redundant `!name.includes('css')` is harmless defensive filtering of the hashed JS chunk name. |

**Summary:** 0 critical, 2 warnings deferred with rationale, 3 info noted. No code review finding blocks phase verification.
