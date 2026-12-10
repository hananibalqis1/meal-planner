# Household-Only Ingredient Measures Design

## Intent

Make the ingredient panel easy to use while cooking by showing friendly
household portions instead of exact gram calculations.

## Design

The planner continues using grams internally for calories, portion scaling, and
shopping quantities. `formatIngredientMeasure` becomes a display-only formatter
that returns household language without appending grams.

Examples:

- `130 g egg` → `2 eggs`
- `100 g banana` → `1 medium banana`
- `150 g potato` → `1 medium potato`
- `160 g cooked rice` → `1 cup cooked rice`
- `5 g cooking oil` → `1 tsp cooking oil`

Countable foods use size labels where practical. Liquids, grains, and small
quantities use cups, tablespoons, or teaspoons. Irregular foods use a simple
portion description. The panel does not expose grams.

## Guardrails

- Gram-based calculations and grocery basket quantities are unchanged.
- All conversions remain bundled and offline.
- Unknown ingredients use a plain household fallback rather than raw grams.
- Existing ingredient names, calories, accessibility, and panel layout remain
  intact.
