# English Meal Names Plan

## Scope

Rename every recipe `name` in `src/data/recipes.ts` to a natural English-only display name.

## Constraints

- Preserve recipe IDs, ingredients, kcal values, tags, slots, schema, UI, and planner logic.
- Use the exact English concept “Quarter, Quarter, Half” for the suku-suku-separuh plate.
- Keep a Bahasa Melayu term only if no accurate English equivalent exists; flag any such exception in the final summary.

## Verification

- Confirm all 40 recipe IDs are unchanged.
- Confirm only recipe `name` values changed.
- Run the existing test suite and production build.
