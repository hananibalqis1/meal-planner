# Household-Only Ingredient Measures Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (recommended) to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace gram-inclusive ingredient panel text with plain household measures.

**Architecture:** Keep all domain calculations gram-based and change only the display formatter in `src/lib/measurements.ts`. The existing ingredient panel will continue consuming the formatter, so no calorie or basket logic changes.

**Tech Stack:** TypeScript, React, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-09-household-only-measures-design.md`

## Global Constraints

- Keep calories, scaling, and shopping quantities gram-based internally.
- Keep all measure metadata bundled for offline use.
- Do not expose grams in the ingredient panel.
- Preserve accessibility and existing panel layout.

## Review Focus

- Countable ingredients use natural forms such as `2 eggs` and `1 medium banana`.
- Produce uses size descriptors instead of awkward cup-only wording where practical.
- Cups, tablespoons, and teaspoons remain readable for rice, oil, milk, and yogurt.
- Unknown ingredients do not regress to raw gram text.
- Existing side-panel tests and nutrition calculations remain unchanged.

---

### Task 1: Update household formatter

**Files:**
- Modify: `src/lib/measurements.ts`
- Test: `tests/measurements.test.ts`

- [ ] Add failing assertions for grams-free egg, banana, potato, rice, and oil output.
- [ ] Add a failing assertion for an unknown ingredient's plain fallback.
- [ ] Update `formatIngredientMeasure(name, grams)` to return household-only text.
- [ ] Run the focused measurement tests.

### Task 2: Update panel regression expectations

**Files:**
- Modify: `tests/app.test.tsx`

- [ ] Replace the gram-inclusive panel assertion with a household-only assertion.
- [ ] Assert the panel does not contain the exact gram quantity for the displayed ingredient.
- [ ] Run the app panel tests.

### Task 3: Verify and finalize

- [ ] Run `npm run build`, `npm test`, and `git diff --check`.
- [ ] Commit with `feat: simplify ingredient measures`.
