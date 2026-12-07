# Meal Planner shadcn/ui Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Apply the approved accessible green interface to the three active screens.

**Architecture:** Own shadcn primitives in `src/components/ui/`, with semantic theme variables in the stylesheet. Keep state and domain behavior in the existing screens and libraries.

**Tech Stack:** React, TypeScript, Vite, shadcn/ui, Tailwind CSS, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-04-shadcn-interface.md`.

## Global Constraints

Use `refactor/hierarchy-shopping-flow`. No remote assets at runtime; `dist/` ≤ 2,097,152 bytes. No changes to nutrition, prices, migrations or storage schema.

## Review Focus

Keyboard-only area selection; validation announced at the offending field; Cancel focus and focus restoration; responsive meal cells and long store names at 375px; offline and print behavior after introducing styles and dialog portals.

### Task 1: Foundation and active navigation

- [ ] Capture baseline production size with `npm run build && npm test -- tests/build-gate.test.ts`.
- [ ] Configure the Vite integration, `components.json`, TypeScript import resolution, `src/lib/utils.ts`, green semantic tokens and registry primitives under `src/components/ui/`. Scope old global control styles so they cannot override new component variants. Start with Button on the `src/App.tsx` header and planner actions.
- [ ] Verify cart naming, visible focus, navigation and the primary shopping CTA with `tests/app.test.tsx`; rebuild and verify the size gate before migrating other screens. Commit.

### Task 2: Profile and week replacement

- [ ] Extend `tests/onboarding.test.tsx` to submit an invalid age and assert `aria-invalid`, a linked error description, and no completion callback. Exercise keyboard cancellation in `tests/app.test.tsx`: open replacement, assert Cancel focus, Escape, then assert trigger focus and an unchanged week. Run the new assertions red.
- [ ] Use Label, Input, native select styling and grouped fields in `Onboarding.tsx`. Keep both initial and edit modes. Adapt `Dialog.tsx` to a shadcn AlertDialog without changing callers' confirmation callbacks. Keep safe focus and explicit confirmation.
- [ ] Rerun the two component suites and existing dialog callers' tests. Commit.

### Task 3: Planner presentation

- [ ] In `MealPlanner.tsx` use Table for the seven-day matrix, Card for mobile days and Badge for cheat day. Preserve row and column headings, actual kcal sums, warnings, and the legacy log input. The table must not introduce a second scrolling surface.
- [ ] Verify desktop, 375px and the breakpoint with populated meals: only one representation visible, no page overflow, cheat explanation reachable by touch and keyboard. Run `tests/app.test.tsx` and commit.

### Task 4: Shopping presentation and acceptance

- [ ] Add keyboard coverage in `tests/areapicker.test.tsx`: ArrowDown selects an active suggestion, Enter commits it, Escape closes without changing the area. Keep focus on the search input while navigating. Assert the selected store remains operable by label in `tests/storechooser.test.tsx`. Run regressions red before implementation.
- [ ] Migrate `AreaPicker.tsx`, `StoreChooser.tsx` and `ShoppingScreen.tsx` to matching labelled controls and cards. Keep empty states actionable, price coverage explicit in text, and the split/single comparison side by side only where it fits. Continue printing the displayed results while hiding selection controls and navigation.
- [ ] Run `npm run build && npm test`. Browser-check the three screens at desktop and 375px, the keyboard flows above, long labels, contrast, print rendering and offline reload with saved stores. Commit and report verification and final bundle size.
