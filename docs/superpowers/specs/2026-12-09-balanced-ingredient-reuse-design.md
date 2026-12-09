# Balanced Ingredient Reuse Design

## Intent

Reduce weekly grocery cost by preferring meal candidates that share ingredients
across the week, while preserving calorie accuracy, halal filtering, protein
rotation, meal variety, and offline operation.

## Design

The planner will continue generating deterministic candidate weeks from the
existing recipe catalogue. After each candidate is calorie-scaled, a balanced
ingredient-reuse score will prefer candidates with fewer unique ingredients and
more repeated ingredients. Calorie and safety constraints remain hard
requirements; ingredient reuse is a tie-break preference among valid plans.

The score is catalogue-driven rather than dependent on a hard-coded ingredient
list, so available local ingredients such as onion, tomato, egg, chicken,
cabbage, carrot, and rice naturally benefit when recipes reuse them.

The optimization does not use runtime prices because the plan is generated
before a grocery area or store is selected. The existing basket optimizer
continues to merge weekly needs and select packs.

## Guardrails

- Preserve existing calorie tolerance and safety-floor behavior.
- Preserve halal and PriceCatcher availability filtering.
- Preserve protein-family rotation.
- Keep exact recipe repetition bounded by the existing candidate generation.
- Keep deterministic output for the same profile, catalogue, recipes, and seed.
- Do not remove ingredients from recipes or add unavailable ingredients.
