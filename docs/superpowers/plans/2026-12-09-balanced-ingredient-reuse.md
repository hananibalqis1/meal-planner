# Balanced Ingredient Reuse Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Select a deterministic weekly meal plan that reduces unique grocery ingredients while preserving nutrition and variety constraints.

**Architecture:** Add a pure candidate scoring helper in the planner layer. Existing candidate generation and calorie scaling remain unchanged; the week selector compares calorie validity first, then ingredient reuse and variety as deterministic tie-breakers.

**Tech Stack:** TypeScript, React, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-09-balanced-ingredient-reuse-design.md`

## Global Constraints

- Offline-first: no runtime network calls.
- Calorie and safety constraints remain hard requirements.
- Halal filtering and PriceCatcher availability filtering remain unchanged.
- Existing protein-family rotation remains enforced.
- Output remains deterministic for the same inputs and seed.

## Review Focus

- Plans with missing or unavailable recipes must not receive misleading reuse credit.
- Zero-calorie no-supper entries must not count as ingredients.
- Ingredient names must be normalized so case differences do not create false unique items.
- A reuse preference must not replace a calorie-valid plan with a safety-invalid plan.
- Existing seed variation and basket aggregation must remain stable.

---

### Task 1: Add balanced candidate scoring

**Files:**
- Modify: `src/lib/plan.ts`
- Test: `tests/plan.test.ts`

- [ ] Add a failing test proving a valid candidate with more shared ingredients is preferred over an equally valid fragmented candidate.
- [ ] Add a failing test proving no-supper and unavailable entries do not contribute ingredient reuse.
- [ ] Implement a pure normalized ingredient reuse score and use it after calorie validity in week candidate selection.
- [ ] Run the planner tests.

### Task 2: Verify end-to-end grocery impact

**Files:**
- Test: `tests/basket.test.ts`, `tests/plan.test.ts`

- [ ] Add assertions that the generated plan remains calorie-valid, deterministic, and basket-compatible.
- [ ] Run the basket and planner suites.
- [ ] Run `npm run build` and the full `npm test` suite.

### Task 3: Finalize

- [ ] Review the diff and run `git diff --check`.
- [ ] Commit with `feat: optimize plans for ingredient reuse`.
