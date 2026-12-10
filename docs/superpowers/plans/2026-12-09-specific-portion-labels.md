# Specific Portion Labels Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (recommended) to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace vague ingredient-panel fallbacks with specific household portion labels.

**Architecture:** Add explicit display labels to the existing measurement metadata. The formatter will use those labels for known irregular ingredients and retain its current count/cup/spoon formatting for other ingredients.

**Tech Stack:** TypeScript, Vitest, React.

**Spec:** `docs/superpowers/specs/2026-12-09-specific-portion-labels-design.md`

## Global Constraints

- Keep calorie, scaling, and shopping calculations gram-based internally.
- Do not show grams in the ingredient panel.
- Do not label portions as “small”.
- Preserve offline operation and accessibility.

## Review Focus

- Chicken, fish, prawns, and tofu use actionable labels.
- Known labels do not accidentally receive count/fraction formatting.
- Unknown ingredients remain non-gram and non-empty.
- Existing banana, potato, egg, rice, and oil labels remain unchanged.

---

### Task 1: Add specific portion labels

**Files:**
- Modify: `src/lib/measurements.ts`
- Test: `tests/measurements.test.ts`

- [ ] Add failing assertions for chicken breast, chicken thigh, fish, prawns, and tofu.
- [ ] Implement explicit display labels with no “small” wording.
- [ ] Run the focused measurement tests.

### Task 2: Verify and finalize

- [ ] Run `npm run build`, `npm test`, and `git diff --check`.
- [ ] Commit with `feat: add specific ingredient portion labels`.
