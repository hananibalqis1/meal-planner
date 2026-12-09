# Household Measures in Ingredient Panel Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Show practical household measures alongside exact grams for every ingredient in the meal ingredient panel.

**Architecture:** Keep recipe, calorie, portion-scaling, and grocery data in grams. Add display-only household measure metadata and a pure formatter that chooses the most useful measure while always retaining grams.

**Tech Stack:** TypeScript, React, Vitest.

**Spec:** User-approved conversation design: always show both household measure and grams in the ingredient side panel.

## Global Constraints

- Offline-first: all measure metadata is bundled at build time.
- Calorie and grocery calculations remain gram-based.
- Unknown or unsuitable conversions fall back to grams only.
- Existing halal recipes and PriceCatcher data remain unchanged.

## Review Focus

- Countable ingredients such as eggs should use counts without losing grams.
- Liquids and small quantities should use cups, tablespoons, or teaspoons where metadata exists.
- Irregular ingredients should remain grams-only rather than showing a misleading conversion.
- Fractional household quantities should be readable and rounded to common fractions.
- Existing panel focus behavior and all existing tests must remain intact.

---

### Task 1: Add household-measure formatting

**Files:**
- Create: `src/lib/measurements.ts`
- Modify: `src/data/nutrition.ts`
- Test: `tests/measurements.test.ts`

- [ ] Add failing tests for eggs, rice, oil, and gram-only protein display.
- [ ] Implement display-only measure metadata and a pure formatter returning household text plus grams.
- [ ] Run the focused measurement tests.

### Task 2: Use formatted measures in the side panel

**Files:**
- Modify: `src/components/IngredientPanel.tsx`
- Test: `tests/app.test.tsx`

- [ ] Add failing assertions for household measure and gram text in the panel.
- [ ] Render the formatter output for every ingredient while preserving sentence case and spacing.
- [ ] Run the panel tests and the full build/test suite.

### Task 3: Finalize

- [ ] Review the diff and run `git diff --check`.
- [ ] Commit with `feat: show household ingredient measures`.
