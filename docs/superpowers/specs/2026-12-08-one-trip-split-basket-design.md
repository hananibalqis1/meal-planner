# One-Trip vs Split-Basket Preview

## Intent

Help a shopper compare the cost of buying the current week's aggregated
ingredients from one selected store versus splitting items across the selected
stores. The comparison must use the exact grocery area and store selection,
remain offline, and show unmapped ingredients honestly.

## Confirmed findings

- The current comparison re-derives ingredient amounts in `basket.ts` instead
  of consuming PR 1's `aggregateWeekIngredients()` output.
- One-trip and split-basket results are rendered side by side, not as separate
  tabs.
- Missing nutrition entries and missing aliases/usable packs use different
  flags (`unknown` versus `missing`), so the UI does not present one consistent
  unmapped-item explanation.
- Existing unit tests confirm pack-cost arithmetic and selected-store filtering,
  but the current screen has no focused tab/assignment integration coverage.
- Store selection is currently applied through `selectedCodes` and the chosen
  area's resolved shops; no store-selection bug was reproduced.
- Plan changes currently invalidate the comparison memo through `plan`; no
  stale-plan bug was reproduced.
- Existing split assignment chooses the lowest complete pack cost per
  ingredient, but it lacks the requested dedicated tab presentation and
  contract-level UI coverage.

## Approach

Refactor the existing comparison path. `compareBaskets(plan, selected)` will
obtain its ingredient input from `aggregateWeekIngredients(plan)` and delegate
pricing to an aggregated-input helper. The existing pack-selection algorithm
will be preserved, with normalized aggregated quantities converted to purchase
grams through the existing nutrition/yield rules.

The screen will expose two accessible tabs:

- **One trip:** one complete basket total per selected store; highlight the
  cheapest complete store.
- **Split basket:** choose the cheapest valid pack cost per ingredient across
  selected stores, group each chosen line under its source store, and show the
  summed split total.

The tradeoff message will use the cheapest complete one-trip store:
`Save RM X by splitting across N stores vs. one trip to [store].`

## Unmapped ingredients

An ingredient is unmapped when it has no nutrition conversion, no
`ITEM_ALIASES` code, or no usable priced pack in the selected stores. It is
excluded from one-trip and split totals and listed in a visible unmapped
warning. No estimated or invented price is used in this comparison.

Unit-conflict rows from the aggregation module are not silently merged. They
are flagged and excluded from pricing unless the aggregated unit can be
converted to grams and has a valid ingredient mapping.

## Scope

- Modify basket comparison logic and its tests.
- Modify only the basket portion of `ShoppingScreen` and its styling/tabs.
- Add integration coverage for tabs, selected-store totals, split grouping,
  savings copy, unmapped flags, and plan updates.
- Reuse PR 1's aggregation module without changing its implementation.
- Do not change price snapshot values, meal JSON/schema, or the weekly
  ingredient-list markup/behavior.

## Non-goals

- No runtime network calls or new pricing data.
- No changes to `buildBasket()`'s legacy persisted-basket behavior unless
  required to share a pure helper without changing its output.
- No automatic store selection or app-added stores.
