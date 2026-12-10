# Category-Based Household Measures Design

## Intent

Ensure every ingredient shown in the meal panel has a natural household
description instead of falling through to an unrelated palm-sized fallback.

## Design

Use category-specific display rules for every ingredient in the recipe
catalogue:

- Countable produce: whole items with medium/large only when useful.
- Liquids and dairy: cups, tablespoons, or teaspoons.
- Leafy vegetables: handfuls.
- Aromatics: whole items, slices, or spoonfuls.
- Proteins: palm-sized pieces, fish fillets, handfuls, tins, or slices.
- Unknown ingredients: a clearly neutral household fallback that never claims
  to be a cup or a palm-sized protein incorrectly.

The display formatter remains separate from gram-based calorie and grocery
calculations. The test suite will audit all recipe ingredient names and ensure
they produce non-gram household text.

## Corrections

- Milk and yogurt must use volume measures even for partial servings.
- Small oil quantities use teaspoons rather than falling back.
- Potatoes and similar countable foods should not display awkward fractional
  item counts.
- Onion labels must not say “small”, per the approved display rule.
- Leafy greens should use handfuls rather than large cup fractions.
