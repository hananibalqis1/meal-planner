# Ingredient Preview Readability Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Make the weekly ingredient preview easier to scan by removing repeated row copy and strengthening name/quantity hierarchy.

**Architecture:** Keep `aggregateWeekIngredients(plan)` as the sole data source. Update only the weekly preview markup in `ShoppingScreen` and its existing CSS rules; basket comparison remains unchanged.

**Tech Stack:** React 19, TypeScript, plain CSS, Vitest, Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-08-ingredient-preview-readability-design.md`

## Global Constraints

- Do not change ingredient aggregation, meal JSON/schema, basket comparison, pricing, or shopping-list actions.
- Preserve the existing unordered-list semantics and responsive two-column/one-column behavior.
- Keep exceptional information visible only on affected rows.
- Use Sentence case ingredient names and clear quantity/unit hierarchy.

## Review Focus

- Normal weekly rows: names remain primary and quantity/unit is visible without “to buy” repetition; test in `tests/app.test.tsx`.
- Empty weekly plan: existing empty-state copy remains unchanged; test in `tests/app.test.tsx`.
- Unit-conflict and unknown-quantity rows: exception text remains available only when relevant; covered by existing aggregation tests and a focused rendering assertion if fixture setup permits.
- Narrow viewport CSS: list remains one column; verify the existing media rule is preserved during the full test/build cycle.
- Basket comparison: comparison headings and calculations remain untouched; verify via existing full suite.

---

### Task 1: Update weekly ingredient preview hierarchy

**Files:**
- Modify: `src/components/ShoppingScreen.tsx:50-64`
- Modify: `src/styles.css:840-846`
- Test: `tests/app.test.tsx:50-65`

**Interfaces:**
- Consumes: `aggregateWeekIngredients(plan)` and its existing `AggregatedIngredient` output.
- Produces: weekly preview rows with a primary ingredient label, a separate quantity/unit value, and inline exception text only for conflicts or unknown purchase quantities.

- [ ] **Step 1: Write the failing component assertions**

Extend the shopping-screen integration test to open the shopping screen and assert:

- the weekly preview contains ingredient rows with a primary `<strong>` name;
- quantity/unit is rendered in a distinct quantity element;
- the normal rows do not contain repeated `to buy` text;
- the preview provides one concise weekly-total cue rather than repeating the same cue per row.

- [ ] **Step 2: Run the focused test to verify it fails**

Run: `npm test -- --run tests/app.test.tsx`

Expected: FAIL because current rows have plain text names and append `· to buy` to each normal ingredient.

- [ ] **Step 3: Implement the compact preview**

In `ShoppingScreen.tsx`, retain the existing heading and list, but render each row with:

- `<strong>` for the Sentence case ingredient name;
- a dedicated quantity element containing `{quantity} {unit}`;
- conflict/unknown text only when the corresponding flag applies;
- one concise `Weekly totals` note near the heading/list, with no repeated normal-row status suffix.

In `styles.css`, add only the required `.weekly-needs` child rules to create a readable row hierarchy (flex alignment, spacing, and restrained secondary text) while preserving the existing column rules and mobile media query.

- [ ] **Step 4: Run the focused test to verify it passes**

Run: `npm test -- --run tests/app.test.tsx`

Expected: PASS.

- [ ] **Step 5: Run the full verification**

Run:

```bash
npm test
npm run build
git diff --check
```

Expected: all tests pass, the build succeeds, and there are no whitespace errors.

- [ ] **Step 6: Commit**

```bash
git add src/components/ShoppingScreen.tsx src/styles.css tests/app.test.tsx
git commit -m "fix: improve weekly ingredient preview readability"
```
