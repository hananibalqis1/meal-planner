# Recipe Variety Design

## Intent

Reduce repetitive or near-duplicate meals in generated weeks and make supper
more practical by offering fruit-only choices alongside milk, yogurt, and oat
options.

## Approach

The recipe catalogue will remove obvious near-duplicate templates while the
planner will add a similarity preference when choosing weekly variants. The
planner keeps calorie, halal, ingredient-priceability, ingredient-reuse, and
protein-rotation rules intact; similarity is only a preference when valid
alternatives exist.

Supper will include a balanced mix of fruit-only, fruit-and-milk,
fruit-and-yogurt, and fruit-and-oats recipes. Existing light supper calorie
handling remains unchanged.

## Catalogue decisions

- Keep `sardine-potato-breakfast`; remove the near-identical tomato-potato
  variant.
- Keep `egg-vegetable-potato-breakfast`; remove the near-identical
  potato-egg vegetable bowl.
- Keep `lunch-qqh-chicken`; remove the near-identical chicken rice bowl.
- Add fruit-only supper choices using ingredients already present in the
  nutrition and price data.

## Guardrails

- Do not change calorie derivation or gram scaling.
- Do not remove halal tags or priceable ingredient aliases.
- Do not force supper when the main meals already meet the daily target.
- Do not make variety override calorie or safety constraints.
