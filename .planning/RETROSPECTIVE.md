# Project Retrospective

*A living document updated after each milestone. Lessons feed forward into future planning.*

## Milestone: v1.0 — MVP

**Shipped:** 2026-12-04
**Phases:** 5 | **Plans:** 36 | **Tasks:** 82

### What Was Built

- Build-time area index derived from all 2,137 priced premises, with validated postcodes, town names and labeled district fallbacks for all 165 districts.
- Offline area picker in Onboarding and Settings, persisted through a version-2 profile with a v1 → v2 migration.
- Store chooser scoped to the chosen area, with multi-select, select-all/clear and ephemeral React-only selection.
- Basket priced only from selected shops, with honest estimates, per-store subtotals, provenance and non-crashing empty states.
- Release hardening: zero runtime network, 2 MiB byte gates, CC BY 4.0 attribution, reachability invariants, and four human browser checks — all green at 264 tests.

### What Worked

- Research and UI-SPEC before planning kept scope decisions explicit; the user could rule on copy and layout with clear options and a recommended default.
- Each phase handed a stable contract to the next, so later work rarely rewrote earlier decisions.
- Dated amendment IDs (G-04-6 … G-04-10, D-xx) made late user rulings traceable to exact documents.
- End-of-phase human UAT caught the four browser-only checks that automated tests cannot prove.
- The pre-close audit surfaced stale paperwork before the irreversible archive instead of after.

### What Was Inefficient

- Phase 3 grew to 17 plans through repeated small gap closures; a single consolidated presentation phase would have reduced overhead.
- A free-usage limit stopped a running executor subagent mid-wave, so the remaining plans had to be finished inline.
- Editing files after phase verification left Phases 1–4 fingerprints stale, forcing an explicit override closeout instead of a clean one.
- 17 diagnosed debug notes and two table-shaped warnings stayed open until close; the CLI cannot acknowledge GFM table rows, so those needed a direct file edit.
- Quick decisions sometimes required long option lists; plain-language recommendations helped but could have been shorter.

### Patterns Established

- Every phase artifact carries a one-line summary; MILESTONES.md is generated from those summaries.
- Invariant tests encode product rules (reachability, no fetch, byte ceilings) rather than implementation details.
- Human-only checks are written into `*‑UAT.md` with explicit expected outcomes and a pass/defer record.
- Deferred items are disclosed in STATE.md and re-surface automatically when the underlying artifact changes.
- Milestone close uses a pre-close artifact audit, a dry-run archive preview, and a safety commit before deleting originals.

### Key Lessons

1. Write the human verification items while building the phase, not at the end — it avoids re-deriving expected behavior from code.
2. Keep a phase's files frozen after its verification pass, or record a re-verification step in the next phase; otherwise milestone close needs an override.
3. For table-shaped deferred items, edit the Status cell directly — the acknowledge CLI supports bullets and headings only.
4. Offer a recommended default for every user choice, explained in plain words; it kept a long, technical milestone moving.
5. Archive with a dry run first: the move list is the cheapest checkpoint before an irreversible milestone close.

### Cost Observations

- Model mix: not instrumented; most work ran inline in one session with subagents for cross-phase integration checking and UI review.
- Sessions: one continuous project session.
- Notable: the largest cost was Phase 3 gap-closure churn, not the core implementation.

---

## Cross-Milestone Trends

### Process Evolution

| Milestone | Sessions | Phases | Key Change |
|-----------|----------|--------|------------|
| v1.0 | 1 | 5 | First full GSD cycle: discuss → research → UI-SPEC → plan → execute → UAT → audit → archive |

### Cumulative Quality

| Milestone | Tests | Coverage | Zero-Dep Additions |
|-----------|-------|----------|--------------------|
| v1.0 | 264 passing / 27 files | 9/9 requirements validated | 0 new runtime dependencies |

### Top Lessons (Verified Across Milestones)

1. Single-milestone data point so far — re-evaluate after v1.1.
