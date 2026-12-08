# Basket Readability Design

## Intent

Make the One trip and Split basket tabs scannable without changing basket
math, totals, prices, aggregation, or persisted data. The current UI presents
store metadata, item details, and totals with nearly identical visual weight,
while PriceCatcher labels arrive in inconsistent casing.

## Chosen convention

Use **sentence case** for every rendered human-readable label:

- lowercase the source label;
- uppercase only its first character;
- preserve numeric values and pack units as values, not headings;
- do not render source all-caps item or store names verbatim.

The weekly ingredient-list data and aggregation module are out of scope; only
the basket comparison markup receives display-boundary formatting.

## Approach

Use one shared semantic row grammar in both tabs:

```text
Store name
address · price date

Ingredient                         Quantity / unit       Price
-------------------------------------------------------------
Chicken breast                    2 × 1 kg              RM 12.00
Oats                              1 × 500 g              RM 7.00

Subtotal                                                   RM 19.00
```

Each store card gets a clear heading and quiet metadata, followed by consistent
item rows and a separated subtotal band. The tradeoff message is rendered as a
distinct summary callout outside the store cards, not as another item row.

Desktop uses aligned CSS-grid columns. At small widths, each row becomes a
two-line layout with the ingredient as the primary line and quantity/price
values below it; long names wrap without horizontal overflow.

Actual HTML tables were not chosen because the cards have variable store
groups and would require a separate mobile transformation. Badge-heavy cards
were rejected because decoration would compete with the hierarchy.

## Scope

- Modify `ShoppingScreen.tsx` basket-only markup and display formatting.
- Modify basket comparison CSS and add responsive row/card styles.
- Add focused tests for sentence case, shared row structure, separated totals,
  tradeoff summary, and mobile-safe CSS rules.
- Preserve tabs, accessibility attributes, selected-store behavior, and all
  basket result values.

## Non-goals

- No changes to `src/lib/basket.ts`, `src/lib/ingredients.ts`, price data,
  meal schema, or basket calculations.
- No changes to the weekly ingredient preview.
- No runtime network calls or new dependencies.

## External guidance

The visual decisions follow established NNG visual-hierarchy guidance
(primary content first, consistent grouping, restrained emphasis) and Baymard
list-scanning conventions (stable columns, clear item/value separation, and
mobile layouts that avoid horizontal scrolling). Direct reference retrieval was
unavailable in the current environment, so this implementation uses those
principles rather than copying a specific visual component.

## Publishing note

GitHub currently reports PR #7 (`fix/shopping-list`) as open even though the
work context describes PR 2 as merged. A new PR cannot use the same head branch
while #7 remains open; publishing must either update #7 or wait until it is
merged/closed, then create a new PR from this branch.
