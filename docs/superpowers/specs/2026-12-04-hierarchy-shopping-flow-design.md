# Health profile → meal planner → shopping list

Branch: `refactor/hierarchy-shopping-flow`. Approved for implementation.

## Flow and boundaries

- Onboarding collects sex (required by the existing TDEE equation), age, weight, height, activity and cheat day. The profile editor uses the same health fields. Neither requires a location or a shop.
- The primary screen is the saved week. Show meal slots down the left, seven weekdays across the top, meals with kcal in the cells, actual totals beneath each day and a weekly total. Retain readable day cards on phones. Mark the cheat day with text and styling; its explanation must work by touch, keyboard or hover. Keep BMI, TDEE and target information distinct from actual planned calories. Remove deficit/weight-loss claims from the new maintenance-budget flow.
- **Build shopping list** opens the shopping screen. A labelled cart in the header returns there if an area is saved. Back returns to the same week. Move the existing area picker, store chooser, price attribution and print/copy actions here. Show ingredient requirements even before stores are chosen.
- Keep React, local storage and the offline PWA. `App` owns the current screen and persisted state; the health forms, `WeekPlan` and `ShoppingList` own presentation. Pricing and meal generation remain library functions.

## Generating and saving weeks

Keep a saved week until explicitly replaced. Offer **Generate a new week** on the planner, even after the first regeneration. Confirm replacement, including the old manual cheat log, before saving. Cancel keeps the original week. Profile changes that affect a plan must prompt before regenerating. Changing shopping preferences never regenerates meals.

Load valid version-2 saves with their original meals, totals, cheat log and area. Identify them as earlier plans; do not show a blank cheat day as a new four-meal day or count logged calories twice. New saves separate health profile from optional shopping preferences and retain selected store codes for the chosen area. Keep one consistent saved snapshot; a failed generation must not overwrite the working week.

## Calorie model and meal choice

Preserve activity factors and the existing BMI/BMR/TDEE calculation. Using the displayed rounded TDEE, set W = 7 × TDEE, C = round(1.5 × TDEE), R = W − C. The six-day average is context only. Plan meals on **all seven days**; do not use C in place of the cheat day's actual meal sum.

Extend the existing recipe rotation, gram scaling and nutrition functions with a bounded variation search over the bundled recipes, independent of shop coverage. Vary recipes and portions, use a new variation seed on explicit regeneration, and keep the saved result stable on reload. Rank feasible candidates by error against C, R and W, aiming for ≤1% error on each. Select for diversity among comparable candidates; reject a uniform six-day result. Compute kcal from the chosen portions, day totals from meals and the weekly total from days. If bounds prevent meeting tolerance, show the closest real result and the gap. Keep applicable safety-floor warnings. An exact solver is a possible follow-up if representative profiles frequently miss tolerance.

For **every** candidate path, including fallback and cheat day, supper requires both the `supper` slot and the existing `light` tag. All seven current supper recipes already have both. No recipe schema change, name heuristics or main-course fallback. If no light supper is available, explain the missing slot.

### Search and compatibility defaults

- Compare the existing calorie floor with each actual non-cheat day. Prefer candidates that meet it on every day. If the floor cannot be met within the requested budget, keep the targets visible and identify the affected days; never silently raise displayed totals.
- For the six non-cheat days, aim for a highest-to-lowest difference of at least 5% of their average (about 100 kcal at a 2,000 kcal average), alongside recipe variety. A one-kcal rounding difference is not meaningful variety. Prefer meeting the floor and calorie tolerances over this spread, and disclose when the spread is not achievable.
- Preserve editing of manual cheat entries on legacy weeks, including after reload. Newly generated weeks count their four planned cheat-day meals instead. Confirmation makes clear that replacing a legacy week also replaces its manual log.

## Shopping comparison

Reuse ingredient aggregation, the canonical ingredient → PriceCatcher item-code aliases, pack conversion and existing pack-cost selection. Compare the cost of buying enough packs for the week's quantities, not sticker prices for unequal pack sizes. From selected-store offers, compute (1) each single store's total and missing items, and (2) the cheapest purchase for each ingredient across those stores, grouped by supplying store. Preserve existing estimate/provenance logic as explicitly labelled context; estimates or missing prices never qualify a basket as complete.

Show both outputs side by side on larger screens and stacked on phones. Highlight the cheapest **complete** single-store basket. For comparable complete baskets, show “Save RM X by splitting across N stores vs. one trip to [store].” Count only stores actually supplying items. Explain ties/no savings, incomplete coverage and unavailable comparisons without treating unpriced items as free.

## Approaches and checks

This design uses explicit regeneration rather than replacing old weeks on load; the user chose this to keep saved weeks available. Extend the existing bounded search rather than introducing a solver dependency. Keep the existing mapping rather than adding fuzzy matching that could silently price the wrong product.

Acceptance covers new onboarding without an area, legacy restore/cancel/replace, repeated generation, weekly sums and tolerance, light-only suppers, mobile and desktop navigation, missing/partial prices, competing pack sizes, split savings, and offline reload. Run the full suite, production build and size gate. Deliver the component, algorithm, schema and mapping changes in a PR-ready summary; leave `main` unchanged.
