# Calorie-Deficit Meal Variety Design

## Intent

Expand the curated halal meal catalog so the weekly planner has enough healthy,
lower-calorie choices to vary meals across all seven days without repeating a
recipe.

## Scope

- Add new recipe entries only in `src/data/recipes.ts`.
- Add approximately seven new entries for each meal slot:
  breakfast, lunch, dinner, and supper.
- Preserve the existing `Recipe` schema and derive kcal with `recipeKcal()`.
- Reuse only canonical ingredients already present in the nutrition and price
  data.
- Do not delete, rename, or modify existing recipes, quantities, notes,
  nutrition values, aliases, planner logic, UI, or generated price data.

## Content Rules

- New meals must be suitable for a calorie-deficit plan and use lighter
  preparation styles such as boiled, steamed, grilled, soup, salad, or
  controlled portions.
- Do not add nasi lemak, nasi kerabu, laksa, roti canai, mee goreng, or similar
  heavy/rich staples.
- Supper recipes must use `slots: ['supper']` and include the `light` tag.
  Supper additions are limited to fruit, yogurt, or similarly light options;
  no main-course recipe may be added to supper.
- New names and IDs must be unique and must not duplicate existing entries.
- Any ingredient unavailable in the current data is reported for a follow-up
  rather than added in this PR.

## Validation

- Audit new IDs, names, slots, tags, and ingredient availability.
- Review computed kcal values by slot and flag any unusually high value.
- Run a seven-day planner simulation against a representative calorie target,
  confirming no recipe repeats, supper remains light-only, and the weekly
  calorie result remains within the planner's existing tolerance.
- Run the complete test suite, production build, and size gate.

## Non-Goals

This PR does not change meal descriptions/instructions, ingredient quantities
in existing meals, nutrition data, price mappings, planner behavior, UI, or
the JSON/generated price snapshot.
