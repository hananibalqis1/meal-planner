# Calorie-Deficit Meal Variety Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add a broad set of healthy, calorie-deficit-friendly recipes to the
existing typed meal catalog without changing application behavior.

**Architecture:** Extend the existing `templates` array in
`src/data/recipes.ts`. Keep kcal derived by `recipeKcal()` and keep all
ingredient names within the existing nutrition and price-mapping vocabulary.
Validation is read-only or temporary; no validation harness is committed so the
source diff remains limited to meal entries.

**Tech Stack:** TypeScript, React/Vite data module, Vitest, existing planner and
nutrition helpers.

**Spec:** `docs/superpowers/specs/2026-12-07-meal-variety-deficit-design.md`

## Global Constraints

- Work on a new branch `data/meal-variety-deficit` based on
  `origin/refactor/hierarchy-shopping-flow`; do not modify `main`.
- Additive only: do not delete or rename existing recipes or IDs.
- Modify only meal entries in `src/data/recipes.ts`.
- Do not change the schema, planner logic, ingredient quantities in existing
  recipes, descriptions/instructions in existing recipes, nutrition data,
  aliases, generated prices, UI, or build configuration.
- Use only existing canonical ingredients; report missing ingredients instead
  of adding them.
- All new supper entries must be light/fruit options and include the `light`
  tag.

## Review Focus

- Duplicate IDs or names: add a uniqueness audit covering all recipes.
- Invalid ingredient vocabulary: verify every new ingredient exists in the
  nutrition table and has a usable price alias.
- Supper leakage: verify every new supper recipe has only `supper` in its slot
  list and includes `light`; verify no new main-course supper entry exists.
- Calorie plausibility: report every new computed kcal value grouped by slot and
  flag values that are high for that slot.
- Weekly rotation: simulate a seven-day plan and assert no recipe ID repeats,
  all supper selections are light, and the planner produces its normal weekly
  calorie result.

---

### Task 1: Create the data branch and baseline audit

**Files:**
- Modify: none
- Test: temporary validation output outside the repository

**Interfaces:**
- Consumes: `origin/refactor/hierarchy-shopping-flow`
- Produces: clean branch `data/meal-variety-deficit` and a baseline count of
  recipes by slot

- [ ] **Step 1: Fetch the merged remote refs**

Run:

```bash
git fetch origin
```

- [ ] **Step 2: Create the feature branch without touching `main`**

Run:

```bash
git switch -c data/meal-variety-deficit origin/refactor/hierarchy-shopping-flow
```

If the branch already exists locally, verify it points at the refactor commit
before continuing.

- [ ] **Step 3: Record baseline catalog counts**

Inspect `src/data/recipes.ts` and record the current total and per-slot counts:
7 breakfast, 7 lunch, 6 dinner, and 7 supper entries.

- [ ] **Step 4: Commit no source changes**

Confirm:

```bash
git status --short
```

Expected: clean working tree.

### Task 2: Add healthy meal entries

**Files:**
- Modify: `src/data/recipes.ts` in the existing `templates` array

**Interfaces:**
- Consumes: `RecipeTemplate`, existing ingredient names, existing
  `ProteinFamily` values, and existing `MealSlot` values.
- Produces: at least 7 new recipes in each slot, with unique IDs/names and
  computed kcal values.

- [ ] **Step 1: Add breakfast entries**

Add at least 7 distinct light breakfast recipes using existing ingredients,
favoring eggs, oats, yogurt, fruit, vegetables, and controlled rice/noodle
portions. Every entry must have a breakfast slot and a valid protein family.

- [ ] **Step 2: Add lunch entries**

Add at least 7 distinct lighter lunch recipes using existing lean proteins,
fish/seafood, eggs, vegetables, rice, or vermicelli. Avoid heavy/rich staple
dishes and use existing ingredients only.

- [ ] **Step 3: Add dinner entries**

Add at least 7 distinct lighter dinner recipes, prioritizing grilled, steamed,
soup, salad, tofu-like existing equivalents, egg, fish, or chicken
preparations. Do not add a main-course supper fallback.

- [ ] **Step 4: Add supper entries**

Add at least 7 distinct fruit, yogurt, or similarly light supper recipes.
Each must use `slots: ['supper']` and include `tags: ['halal', 'light', ...]`.

- [ ] **Step 5: Run the type/build check**

Run:

```bash
npm run build
```

Expected: TypeScript and Vite build pass; kcal values are derived without
schema changes.

- [ ] **Step 6: Commit the additive catalog change**

Run:

```bash
git add src/data/recipes.ts
git diff --cached --check
git commit -m "feat(data): expand calorie-deficit meal variety"
```

### Task 3: Validate catalog integrity and planner rotation

**Files:**
- Modify: none
- Test: temporary validation harness outside the repository

**Interfaces:**
- Consumes: `RECIPES`, existing nutrition/alias/catalog helpers, and
  `generateBalancedWeek`.
- Produces: summary table, missing-ingredient report, calorie flags, and
  seven-day simulation result.

- [ ] **Step 1: Validate new-entry identity and vocabulary**

Compare the new recipe IDs and names against the baseline. Confirm:

- no duplicate ID or name exists;
- every new ingredient is in the nutrition table;
- every new ingredient resolves through the existing price aliases;
- no existing recipe was deleted, renamed, or changed.

- [ ] **Step 2: Validate slot and supper rules**

Confirm every new entry has the intended meal slot. For every new supper entry,
assert `slots` contains only `supper` and `tags` contains `light`.

- [ ] **Step 3: Generate the kcal summary**

Use the derived `kcalPerServing` values to report every new meal grouped by
slot. Flag any value that is unusually high for its slot; do not alter
ingredients solely to hide a high value.

- [ ] **Step 4: Run the weekly planner simulation**

Use a representative valid health profile and generated budget from the
existing profile helpers. Generate a seven-day plan with the expanded catalog
and assert:

- all seven days are produced;
- no recipe ID is repeated within the week;
- every supper meal is tagged light and is a supper recipe;
- weekly actual kcal remains within the planner's existing tolerance or the
  planner reports its normal target miss warning.

Record the exact profile/budget setup and result in the final PR summary.

- [ ] **Step 5: Run the complete verification gates**

Run:

```bash
npm test
npm run build
npm test -- tests/build-gate.test.ts
```

Expected: all tests pass, the production build passes, and the size gate
passes.

- [ ] **Step 6: Confirm the final diff is data-only**

Run:

```bash
git status --short
git diff origin/refactor/hierarchy-shopping-flow...HEAD --stat
git diff origin/refactor/hierarchy-shopping-flow...HEAD -- src/data/recipes.ts
```

Expected: only `src/data/recipes.ts` contains implementation changes; no
ingredient, nutrition, alias, planner, UI, or generated-price file is modified.

## Final Deliverables

- Branch `data/meal-variety-deficit`.
- Additive recipe entries only.
- A summary table of added recipes and derived kcal by slot.
- A list of unavailable ingredients, or an explicit statement that none were
  needed.
- The weekly planner simulation setup and result.
- Any unusually high kcal values or decisions requiring user approval.
