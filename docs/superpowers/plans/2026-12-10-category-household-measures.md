# Category-Based Household Measures Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (recommended) to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make every recipe ingredient use a sensible household measure.

**Architecture:** Replace the tolerance-only fallback behavior with explicit category rules and complete coverage for all recipe ingredient names. Keep the formatter display-only; gram calculations remain untouched.

**Tech Stack:** TypeScript, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-10-category-household-measures-design.md`

## Global Constraints

- Keep calories, scaling, and grocery quantities gram-based internally.
- Do not expose grams in the ingredient panel.
- Keep all mappings bundled and offline.
- Do not use “small” as a displayed size label.

## Review Focus

- Partial milk and yogurt portions use cups or tablespoons.
- Small oil portions use teaspoons.
- Countable produce avoids awkward fractions and forbidden size wording.
- Leafy greens use handfuls.
- Every ingredient currently used by `src/data/recipes.ts` gets a deliberate display rule.

---

### Task 1: Complete category-based formatter

**Files:**
- Modify: `src/lib/measurements.ts`
- Test: `tests/measurements.test.ts`

- [ ] Add failing tests for partial milk, yogurt, oil, onion, leafy greens, coconut milk, lime, and noodles.
- [ ] Add a coverage test that every recipe ingredient formats without grams or “palm-sized” unless it is a protein/fallback category.
- [ ] Implement category-specific labels and remove misleading fallbacks.
- [ ] Run the focused measurement tests.

### Task 2: Verify and finalize

- [ ] Run `npm run build`, `npm test`, and `git diff --check`.
- [ ] Commit with `feat: improve household measure logic`.
