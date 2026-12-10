# Recipe Variety Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (recommended) to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove obvious near-duplicate recipes, protect weekly meal variety, and offer fruit-only supper choices.

**Architecture:** Keep recipe data as curated templates and add a pure planner-level similarity score. Candidate week selection will use similarity only after calorie validity and existing reuse preferences, so nutrition and safety rules remain authoritative.

**Tech Stack:** TypeScript, React, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-09-recipe-variety-design.md`

## Global Constraints

- Preserve gram-based calorie derivation and scaling.
- Preserve halal filtering, priceability, ingredient reuse, and protein rotation.
- Keep all data bundled and offline-first.
- Do not force supper when main meals already meet the target.

## Review Focus

- Near-duplicate catalogue entries must not both remain in `RECIPES`.
- Similarity must normalize ingredient names and not reject valid plans when the pool is small.
- Fruit-only suppers must use existing nutrition and priceable ingredients.
- Similarity preferences must not override calorie validity or safety-floor behavior.
- Existing deterministic seed behavior must remain stable.

---

### Task 1: Curate recipe catalogue and supper variety

**Files:**
- Modify: `src/data/recipes.ts`
- Test: `tests/recipes.test.ts`

- [ ] Add failing assertions that the three approved near-duplicate recipe IDs are absent from `RECIPES`.
- [ ] Add failing assertions that `RECIPES` contains at least two fruit-only supper recipes.
- [ ] Remove the three near-duplicate templates and add practical fruit-only supper templates using existing ingredients.
- [ ] Run the recipe tests.

### Task 2: Add weekly meal similarity preference

**Files:**
- Modify: `src/lib/plan.ts`
- Test: `tests/plan.test.ts`

- [ ] Add a failing test proving similar ingredient signatures score worse than varied signatures.
- [ ] Add a failing integration assertion that generated regular days do not repeat the same core meal signature when alternatives exist.
- [ ] Implement normalized meal-signature scoring and use it as a tie-breaker after calorie validity and ingredient reuse.
- [ ] Run planner tests.

### Task 3: Verify and finalize

- [ ] Run `npm run build`, `npm test`, and `git diff --check`.
- [ ] Review generated meal IDs and supper composition in the regression tests.
- [ ] Commit with `feat: improve recipe variety and supper options`.
