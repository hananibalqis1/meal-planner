# Ingredient Preview Readability Design

## Intent

Make the weekly ingredient preview easier to scan without changing its data,
aggregation, or basket-comparison behavior. The current rows repeat status text
such as “to buy” and “in recipe” even though the list itself already means
“ingredients for this week.”

## Approach

Use a compact scan list:

- Keep each ingredient name as the primary visual label.
- Present quantity and unit as the secondary value.
- Replace repeated “to buy” text with one concise summary/legend above the list.
- Keep exceptional information inline only where needed, such as an
  unreconciled-unit warning or unknown purchase quantity.
- Preserve the existing `ul` list semantics and current aggregation output.

Grouped sections were rejected because they add vertical structure for little
benefit on short lists. Checklist rows were rejected because they introduce
shopping state and interaction outside this presentation-only change.

## Scope

- Update the weekly ingredient preview markup and minimal styling.
- Add or update focused component assertions for the compact hierarchy and
  non-repeated copy.
- Do not change ingredient aggregation, meal JSON/schema, basket comparison,
  pricing, or shopping-list actions.

## Success criteria

- Ingredient names are visually primary and quantities are easy to scan.
- The repeated “to buy” suffix is removed.
- Warnings remain visible only on affected rows.
- Existing tests and build remain green.
