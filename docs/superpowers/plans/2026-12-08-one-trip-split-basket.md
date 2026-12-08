# One-Trip vs Split-Basket Preview Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add an accessible tabbed preview comparing complete single-store baskets with the cheapest split basket across the selected grocery stores.

**Architecture:** Keep `compareBaskets(plan, selected)` as the public comparison entry point, but make it obtain ingredient input from `aggregateWeekIngredients(plan)` and delegate to an aggregated-input pricing helper. Preserve the existing whole-pack selection and tie-breaking algorithm. Keep `buildBasket()` and the weekly ingredient-list markup unchanged. `ShoppingScreen` will own only the active tab state and render the comparison result.

**Tech Stack:** React 19, TypeScript, plain CSS, Vitest, Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-08-one-trip-split-basket-design.md`

## Global Constraints

- Use the PR 1 `aggregateWeekIngredients()` module as the basket ingredient input; do not re-derive ingredients in the comparison path.
- Do not modify `src/lib/ingredients.ts`, meal JSON/schema, committed price values, or the weekly ingredient-list presentation.
- Price only selected stores resolved from the selected area; never add stores or widen the selection.
- Exclude ingredients without a valid nutrition conversion, alias mapping, or usable selected-store pack from totals and flag them clearly.
- Preserve offline behavior, PriceCatcher CC BY 4.0 attribution, deterministic output, and existing `buildBasket()` behavior.
- Use the project's existing 4px spacing scale and strict TypeScript conventions.

## Review Focus

- Aggregated quantities over 1 kg and cooked-to-purchase yield conversion must price the same weekly need shown by PR 1; cover in basket unit tests.
- An ingredient missing from `ITEM_ALIASES`, nutrition, or selected-store usable packs must be excluded from both totals and shown in one unmapped warning; cover in basket and UI tests.
- A selected store with no assigned split lines must still produce a correct one-trip missing state and must not be silently replaced by an unselected store; cover selected-store tests.
- Tied item prices must use deterministic store/item-code ordering and show each split item under exactly one source store; cover split grouping tests.
- Changing the plan input must recompute quantities/totals rather than reuse a previous comparison; cover pure comparison tests and a component rerender assertion.

---

### Task 1: Make basket comparison consume aggregated ingredients

**Files:**
- Modify: `src/lib/basket.ts:1-97, 115-129`
- Test: `tests/basket.test.ts:1-125`

**Interfaces:**
- Consumes: `aggregateWeekIngredients(plan)` and `AggregatedIngredient` from `src/lib/ingredients.ts`.
- Produces: the existing comparison result shape plus a normalized `unmapped` string array for UI reporting; `compareBaskets(plan, selected)` remains the public entry point.

- [ ] **Step 1: Write failing tests for aggregation-first pricing**

Add tests that prove:

- `compareBaskets()` prices the same aggregated weekly quantities as `aggregateWeekIngredients()` and applies existing purchase-yield conversion before pack choice.
- an unknown nutrition ingredient and an ingredient with no alias/usable selected-store pack are both present in `unmapped`, absent from `splitTotal`, and absent from every basket line.
- two selected stores produce one split assignment per ingredient, grouped under the store that supplied the chosen pack; one-trip totals remain independently calculated for each store.
- changing the same plan’s ingredient quantity changes the comparison total.

- [ ] **Step 2: Run the focused basket tests and verify the new assertions fail**

Run: `npm test -- --run tests/basket.test.ts`

Expected: the new aggregation-source and unified-unmapped assertions fail because the current implementation derives amounts with `recipeAmounts()` and exposes separate `unknown`/`missing` paths.

- [ ] **Step 3: Refactor `src/lib/basket.ts`**

Implement an internal aggregated-input comparison helper with an explicit input such as:

```ts
function compareAggregatedBaskets(
  ingredients: readonly AggregatedIngredient[],
  selected: PremisePrice[],
): BasketComparison
```

Convert supported `g`/`kg` aggregate rows to grams, apply `purchaseGrams`, resolve aliases through the existing `collectOffers`, and add invalid/conflicting/unpriceable rows to one deduplicated `unmapped` result. Keep the existing `lowestSpend`, single-store completeness rule, split cheapest-choice rule, rounding, and deterministic ordering. Make `compareBaskets()` call `aggregateWeekIngredients(plan)` and delegate; do not change `buildBasket()` or the aggregation module.

- [ ] **Step 4: Run focused basket tests and verify they pass**

Run: `npm test -- --run tests/basket.test.ts`

Expected: all basket tests pass, including existing pack-cost and selected-store coverage plus the new aggregation/unmapped/recomputation cases.

- [ ] **Step 5: Commit the comparison refactor**

```bash
git add src/lib/basket.ts tests/basket.test.ts
git commit -m "feat: price baskets from aggregated ingredients"
```

### Task 2: Add separate accessible basket tabs

**Files:**
- Modify: `src/components/ShoppingScreen.tsx:18-106`
- Test: `tests/app.test.tsx:50-100`

**Interfaces:**
- Consumes: `BasketComparison` from Task 1, `shopping.selectedCodes`, and the existing selected-area shop resolution.
- Produces: a `tablist` with `One trip` and `Split basket` tabs, one visible `tabpanel`, store-specific totals/assignments, and the exact savings tradeoff copy when both comparisons are complete.

- [ ] **Step 1: Write failing integration tests**

Extend `tests/app.test.tsx` to assert:

- after selecting an area and two stores, the screen exposes exactly two tabs and defaults to the One trip panel;
- only the selected store cards appear in One trip, with the cheapest complete store marked;
- switching to Split basket hides the One trip panel and shows every priced ingredient under exactly one source-store group;
- the tradeoff text contains `Save RM X by splitting across N stores vs. one trip to [store].` when split savings are positive, and the unmapped warning lists excluded ingredients;
- changing the supplied plan through a rerender changes a displayed quantity/total rather than keeping stale comparison output.

- [ ] **Step 2: Run the focused app test and verify it fails**

Run: `npm test -- --run tests/app.test.tsx`

Expected: FAIL because the current screen has no `tablist`/`tabpanel`, renders both sections simultaneously, and does not use the unified unmapped result.

- [ ] **Step 3: Implement tab state and panel rendering**

Add local active-tab state with `one-trip` as the default. Use native buttons with `role="tab"`, `aria-selected`, `aria-controls`, and `tabIndex`; render only the active `role="tabpanel"`. Keep area/store controls and the weekly ingredient preview untouched.

Render One trip as one card per selected store, show complete totals only for stores without gaps, identify the cheapest complete store, and show gaps/unmapped items separately. Render Split basket as cards grouped by the selected source store, with each ingredient line shown once and a split total. Use the exact tradeoff line from the spec when `savings !== null` and `savings > 0`; otherwise explain that splitting does not save or that a full comparison is unavailable.

- [ ] **Step 4: Add minimal responsive tab/comparison styles**

Update `src/styles.css` only for the new tab strip, active state, panel spacing, store groups, and unmapped warning. Preserve the existing weekly ingredient-list selectors and basket data behavior. Keep all new spacing values on the existing 4px scale.

- [ ] **Step 5: Run focused app tests and verify they pass**

Run: `npm test -- --run tests/app.test.tsx`

Expected: all app tests pass, including tab visibility, selected-store rendering, split grouping, savings copy, unmapped flags, and recomputation.

- [ ] **Step 6: Commit the tabbed preview**

```bash
git add src/components/ShoppingScreen.tsx src/styles.css tests/app.test.tsx
git commit -m "feat: add one-trip and split-basket tabs"
```

### Task 3: Full verification and PR readiness

**Files:**
- Verify: `src/lib/basket.ts`
- Verify: `src/components/ShoppingScreen.tsx`
- Verify: `src/styles.css`
- Verify: `tests/basket.test.ts`
- Verify: `tests/app.test.tsx`

- [ ] **Step 1: Run the full test suite**

Run: `npm test`

Expected: all test files and tests pass.

- [ ] **Step 2: Run the production build**

Run: `npm run build`

Expected: TypeScript compilation and Vite production build succeed.

- [ ] **Step 3: Check formatting and scope**

Run:

```bash
git diff --check
git status --short --branch
git diff main...HEAD --stat
```

Expected: no whitespace errors, only the PR 2 implementation/docs are changed, and the branch is clean after commits.

- [ ] **Step 4: Push the same branch and open a separate PR**

```bash
git push origin fix/shopping-list
gh pr create --base main --head fix/shopping-list \
  --title "feat: compare one-trip and split baskets" \
  --body-file /tmp/pr-2-body.md
```

The PR body must summarize the diagnosed bugs, aggregation-first math, unmapped-item exclusion/flags, selected-store behavior, verification results, and explicitly state that meal schema, price values, and weekly ingredient-list code were not changed.
