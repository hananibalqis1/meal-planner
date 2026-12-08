---
status: resolved
trigger: "Fix weekly ingredients list; keep basket comparison out of PR 1"
created: 2026-12-08
updated: 2026-12-08
---

# Weekly ingredients list

## Symptoms

- The weekly list is rendered inline in `src/components/ShoppingScreen.tsx` from
  the `compareBaskets` result.
- The existing aggregation is a private `recipeAmounts` helper in
  `src/lib/basket.ts`, so the list has no reusable ingredient-list module.
- Aggregation keys are exact ingredient names and sums normalized grams only.
  It does not normalize names or reconcile quantity units.
- The UI renders raw names and a hard-coded `g` suffix rather than Sentence case
  ingredient names plus an explicit aggregated quantity/unit.
- There is no visible flag for quantities whose units cannot be reconciled.
- The current traversal covers the passed plan's days and meals, but no focused
  regression test proves all selected days are included and replaced plans do
  not leave stale list data.
- Basket comparison and shopping-list projection are coupled in the same
  component; PR 1 must extract only the ingredient aggregation, not alter the
  basket comparison sections.

## Current Focus

- hypothesis: The weekly-list defects come from using basket-comparison state as
  the list's data source instead of a dedicated, unit-aware pure aggregation
  function.
- test: Add focused unit tests for week scope, deduplication, compatible-unit
  conversion, incompatible-unit flags, and fresh results after plan changes.
- expecting: The tests fail before the new module exists and pass after the
  component consumes it.
- next_action: completed

## Resolution

- root_cause: The ingredient list had no standalone aggregation boundary and
  reused a grams-only map embedded in basket logic, so display behavior could
  not preserve units, detect conflicts, or be consumed independently.
- fix: Added `src/lib/ingredients.ts`, wired `ShoppingScreen` to derive its
  weekly list from the current `plan`, and added unit, scope, and deduplication
  tests.
- verification: `npm test` (30 files, 273 tests) and `npm run build` pass.
- files_changed: `src/lib/ingredients.ts`, `src/components/ShoppingScreen.tsx`,
  `tests/ingredients.test.ts`
