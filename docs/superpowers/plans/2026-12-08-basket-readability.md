# Basket Readability Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Improve casing, hierarchy, and mobile readability for the existing One trip and Split basket tabs without changing any basket data or calculations.

**Architecture:** Keep `ShoppingScreen` as the display boundary. Add one shared basket-card/item-row markup pattern used by both tabs, with local sentence-case formatting for rendered source labels. Add CSS grid rows that align ingredient, quantity/unit, and price on larger screens and stack safely on narrow screens. No library or domain-layer changes.

**Tech Stack:** React 19, TypeScript, plain CSS, Vitest, Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-08-basket-readability-design.md`

## Global Constraints

- Use sentence case for every rendered human-readable basket label.
- Do not change basket math, totals, price values, `src/lib/basket.ts`, `src/lib/ingredients.ts`, meal JSON/schema, or the weekly ingredient preview.
- Preserve the existing tab roles, selected-store behavior, unmapped flags, tradeoff text, and PriceCatcher attribution.
- Use consistent item rows in both tabs: ingredient, quantity/unit, and price.
- Keep new spacing values on the repository’s existing 4px spacing scale.
- Ensure long labels wrap and mobile layouts do not create horizontal overflow.

## Review Focus

- Uppercase PriceCatcher store/item/address labels must render in sentence case without changing their source values; cover rendered basket rows.
- A row with a long ingredient or item label must wrap without hiding quantity or price; cover CSS selectors and responsive markup.
- Empty split groups and unmapped warnings must remain semantically separate from item rows; cover existing missing-price rendering.
- Subtotals and the overall tradeoff callout must remain visibly distinct and retain their existing exact text/value; cover DOM structure without asserting changed math.
- Both tabs must use the same row classes and column labels so typography cannot drift; cover one-trip and split DOM queries.

---

### Task 1: Normalize basket markup and sentence-case labels

**Files:**
- Modify: `src/components/ShoppingScreen.tsx:1-180`
- Test: `tests/app.test.tsx:79-103`

**Interfaces:**
- Consumes: Existing `BasketComparison` output, `PremisePrice` display fields, and `BasketLine` display fields.
- Produces: Shared `.basket-store`, `.basket-item-row`, `.basket-item-name`, `.basket-item-quantity`, `.basket-item-price`, `.basket-subtotal`, and `.basket-tradeoff` markup in both tabs; no changed result values.

- [ ] **Step 1: Write failing integration assertions**

Extend the selected-store basket test to switch through both tabs and assert:

- store names and item labels are rendered without all-caps source casing;
- each visible item row has the same three named regions: ingredient, quantity/unit, and price;
- both tabs use `.basket-item-row` and `.basket-item-price`;
- subtotal is outside the item list in `.basket-subtotal`;
- the savings/no-savings message is outside the store cards in `.basket-tradeoff`.

- [ ] **Step 2: Run the focused test and verify it fails**

Run: `npm test -- --run tests/app.test.tsx`

Expected: FAIL because current rows are inline text, use `<strong>` inconsistently, and have no shared row/total/tradeoff classes.

- [ ] **Step 3: Implement display-boundary formatting and shared row markup**

In `ShoppingScreen.tsx`:

- Add a local `sentenceCaseLabel(value: string): string` helper for rendered source labels; lowercase the label and capitalize only its first character.
- Apply it to store names, addresses, item names, ingredient names, and relevant unmapped/missing labels. Keep units and numeric values as values, normalizing unit text only for display if needed.
- Replace both inline item lists with the same row structure:
  - `.basket-item-row`
  - `.basket-item-name`
  - `.basket-item-quantity`
  - `.basket-item-price`
- Render store heading and address/date metadata in distinct elements.
- Render each store subtotal in `.basket-subtotal`, and render the existing tradeoff message in a separate `.basket-tradeoff` callout.
- Preserve exact money values, missing/unmapped behavior, tab semantics, and all comparison expressions.

- [ ] **Step 4: Run focused tests and verify they pass**

Run: `npm test -- --run tests/app.test.tsx`

Expected: all app tests pass with both tabs using the shared row and total structure.

- [ ] **Step 5: Commit**

```bash
git add src/components/ShoppingScreen.tsx tests/app.test.tsx
git commit -m "fix: structure basket rows for readability"
```

### Task 2: Add visual hierarchy and mobile-safe layout

**Files:**
- Modify: `src/styles.css:838-913`
- Test: `tests/phase04-presentation.test.tsx`

**Interfaces:**
- Consumes: Task 1’s shared basket class contract.
- Produces: aligned desktop rows, separated store groups and totals, restrained metadata, and stacked mobile rows without horizontal overflow.

- [ ] **Step 1: Write failing CSS contract assertions**

Add assertions that:

- `.basket-item-row` uses a three-column grid with a minimum-width-safe layout;
- `.basket-item-price` is right-aligned on wide screens;
- `.basket-store` has internal separation for header, rows, and subtotal;
- `.basket-subtotal` has a top divider and stronger size/spacing without relying on bold alone;
- the mobile media rule changes `.basket-item-row` to a stacked or two-line layout and allows wrapping.

- [ ] **Step 2: Run the focused presentation tests and verify they fail**

Run: `npm test -- --run tests/phase04-presentation.test.tsx`

Expected: FAIL because the new basket row and total selectors do not yet exist.

- [ ] **Step 3: Implement CSS hierarchy**

Add CSS for:

- quiet store metadata and clear heading spacing;
- `.basket-item-list` group spacing and divider;
- `.basket-item-row` grid columns such as `minmax(0, 1fr) auto auto`;
- `.basket-item-name` overflow wrapping;
- `.basket-item-quantity` restrained secondary color;
- `.basket-item-price` aligned numeric value;
- `.basket-subtotal` separated total band with clear label/value alignment;
- `.basket-tradeoff` distinct summary surface;
- narrow-screen rules that stack or wrap rows, keep prices visible, and avoid `white-space: nowrap` on long labels.

Do not alter the weekly ingredient-list selectors or basket values.

- [ ] **Step 4: Run focused CSS tests and verify they pass**

Run: `npm test -- --run tests/phase04-presentation.test.tsx`

Expected: all presentation contract tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/styles.css tests/phase04-presentation.test.tsx
git commit -m "fix: improve basket visual hierarchy"
```

### Task 3: Full verification and publishing

**Files:**
- Verify: `src/components/ShoppingScreen.tsx`
- Verify: `src/styles.css`
- Verify: `tests/app.test.tsx`
- Verify: `tests/phase04-presentation.test.tsx`

- [ ] **Step 1: Run the complete test suite**

Run: `npm test`

Expected: all test files and tests pass.

- [ ] **Step 2: Run the production build**

Run: `npm run build`

Expected: TypeScript and Vite build pass.

- [ ] **Step 3: Check scope and whitespace**

Run:

```bash
git diff --check
git status --short --branch
git diff origin/main...HEAD --stat
```

Expected: no whitespace errors; only basket UI, tests, and approved design/plan docs are changed; no domain/data files are modified.

- [ ] **Step 4: Review the visual result**

Use the existing dev server or production preview to inspect both tabs at desktop and a narrow mobile width. Confirm the before/after description:

- Before: inline item text, mixed source casing, weak subtotal/tradeoff distinction.
- After: sentence-case store/item labels, aligned ingredient/quantity/price rows, separated subtotal bands, distinct tradeoff summary, and wrapped mobile rows.

- [ ] **Step 5: Publish**

Because GitHub currently reports PR #7 as open, first confirm its state:

```bash
gh pr view 7 --json state,url
```

If PR #7 is merged or closed, push `fix/shopping-list` and create a new PR against `main`. If it remains open, do not create a duplicate PR; update PR #7 or ask for it to be merged/closed first.
