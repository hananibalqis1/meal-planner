# Grocery List Actions Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Move copy/print actions to the priced grocery-list result and produce a detailed, useful grocery-trip document.

**Architecture:** Keep Step 1 focused on meal-plan ingredients and Step 3 focused on the selected basket. Add a dedicated formatter in `ShoppingScreen.tsx` (or a nearby pure helper if the output becomes large) so clipboard content is intentional rather than derived from rendered UI text. Keep print scoped to the grocery-list result through the existing page print behavior and preserve attribution.

**Tech Stack:** React 19, TypeScript, Vitest, Testing Library, existing `ShoppingScreen` basket comparison and `window.print`.

**Spec:** Approved conversation direction: copy/print belongs with Step 3 after area/shop selection; content should preserve detail rather than compacting it.

## Global Constraints

- Preserve offline-first behavior and bundled price data.
- Preserve selected-shop, single-basket, split-basket, missing-item, estimated-price, date, and attribution behavior.
- Do not add runtime dependencies or network calls.
- Keep accessible button names and status feedback.

## Review Focus

- No area or shops selected: actions remain hidden because there is no final grocery list.
- Single-basket view: copied content includes every compared shop and its explicit items/totals.
- Split-basket view: copied content groups each item under the shop where it will be bought.
- Missing and estimated items: both remain explicit and are not silently folded into totals.
- Clipboard failure: existing status/error feedback remains available.

### Task 1: Build detailed grocery-list clipboard output

**Files:**
- Modify: `src/components/ShoppingScreen.tsx`
- Test: `tests/shopping-usability.test.tsx`

- [ ] Write a failing test asserting the copied output has clear headings, shop grouping, item quantity/unit/price lines, subtotals, totals, missing items, price date, and attribution, without UI helper copy.
- [ ] Run the focused shopping usability test and confirm it fails because the current implementation copies rendered page text.
- [ ] Replace DOM `innerText` collection with an intentional formatter based on the active basket view and current selected shops. Preserve full item detail and use separate sections for ingredients/context, stores, missing items, totals, estimates, dates, and attribution.
- [ ] Keep the action disabled/hidden until priced basket results exist and retain the current copy status message.
- [ ] Run the focused test and confirm it passes.
- [ ] Commit with `copy: format detailed grocery list`.

### Task 2: Align action placement and labels with the result content

**Files:**
- Modify: `src/components/ShoppingScreen.tsx`
- Modify: `src/styles.css` if action spacing needs adjustment
- Test: `tests/shopping-usability.test.tsx`

- [ ] Write a failing test asserting the actions appear under Step 3 results, use `Copy grocery list` and `Print grocery list`, and are absent before an area/shop result exists.
- [ ] Run the focused test and confirm it fails with the current always-visible generic actions.
- [ ] Render the actions inside the Step 3 result branch after the active basket and before provenance; keep Step 1 free of copy/print actions.
- [ ] Update print labeling and preserve `window.print()` behavior.
- [ ] Run focused tests and then the full test suite plus production build.
- [ ] Commit with `ui: place grocery list actions with basket results`.

