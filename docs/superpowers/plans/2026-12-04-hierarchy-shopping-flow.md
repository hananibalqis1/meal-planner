# Hierarchy and Shopping Flow Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Generate a varied week from health information alone and compare real grocery costs only when the user opens Shopping.

**Architecture:** Keep the existing nutrition, recipe, pack and alias data. Make week generation and basket comparison separate pure operations. Persist the week and shopping preferences together, with a discriminator for old weeks and their logs.

**Tech Stack:** TypeScript, React, plain CSS, Vite PWA, Vitest/Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-04-hierarchy-shopping-flow-design.md`

## Global Constraints

- Work on `refactor/hierarchy-shopping-flow`; do not merge, push, or change `main`.
- Preserve TDEE logic, supported legacy saves, curated recipe schema, bundled price provenance, offline operation and the 2 MiB build gate.
- Targets are not meal totals. Estimates are not confirmed prices. Never count missing items as free.

## Review Focus

1. Reloading or cancelling replacement of a legacy week retains recorded cheat calories exactly once (tasks 2, 4).
2. Unsatisfiable calorie targets or an empty light-supper pool report the actual result (task 1).
3. Switching grocery areas cannot reuse stale shop selections or regenerate meals (tasks 2, 5).
4. A larger or multi-pack purchase can cost less than the closest-size pack (task 3).
5. Partial store coverage, estimates and equal totals do not produce misleading savings (tasks 3, 5).

### Task 1: Generate a location-independent week

**Files:** `src/lib/{types,profile,plan}.ts`, `tests/{profile,plan,recipes}.test.ts`. Reuse `recipeKcal`, `chooseMains`, `buildVariants`, `optionsFor`, and `scaleDay`.

**Interface:** `HealthProfile` contains sex, age, weightKg, heightCm, activity, cheatDay. Add `generateBalancedWeek(profile: HealthProfile, budget: Budget, recipes: Recipe[], seed: number): WeekPlan`. Keep legacy callers functional during integration.

- [ ] Add failing tests using representative profiles: `W === 7 * tdee`, `C === Math.round(1.5 * tdee)`, each meal's kcal matches its ingredients, each day and week sums exactly. Check C, W−C and W within 1%, and the 5% regular-day spread. Include a deliberately ineligible supper, empty pool, impossible budget, different seeds and reproducibility.
- [ ] Run `npm test -- tests/profile.test.ts tests/plan.test.ts tests/recipes.test.ts` and confirm missing behavior.
- [ ] Separate TDEE calculation from the old deficit budget. Parameterize generation for seven days and fourteen main meals, independent of prices. Filter supper by both slot and `light`; use deterministic seeded variants of recipes and bounded portions. Vary six regular-day search targets around their average, compensate remaining error using actual meal sums, and score the best feasible week. Warn about specific below-floor days or missed targets; do not relax the supper filter.
- [ ] Rerun targeted tests; commit the domain change.

### Task 2: Preserve saved weeks across the new flow

**Files:** `src/lib/{storage,types}.ts`, `tests/storage.test.ts`. Introduce version 3 under the existing storage key; keep the old migration reader.

**Interface:** Shopping preferences are `{ area: SelectedArea | null; selectedCodes: number[] }`, separate from `HealthProfile`. The saved plan distinguishes `legacy` from `balanced` and stores its seed; legacy saves retain their manual log.

- [ ] Exercise v1 → v2 → v3 and native v2 → v3 migration, with `expect(restored.plan).toEqual(original.plan)` and exact log preservation. Cover v3 with no area, selected codes in a saved area, invalid data and a failed save.
- [ ] Run `npm test -- tests/storage.test.ts` and observe the missing behavior. Implement the guards, migrations and atomic snapshot save; never regenerate as part of loading. Migrate the old area but do not guess previously ephemeral selected shops.
- [ ] Rerun and commit. Connect the v3 app entry point in task 4.

### Task 3: Compare the same ingredient quantities across shops

**Files:** `src/lib/{basket,types}.ts`, `tests/basket.test.ts`; reuse `packs.ts` and `item-aliases.ts`.

**Interface:** Export `collectNeeds(plan: WeekPlan): Map<string, number>` and `compareBaskets(plan: WeekPlan, selected: PremisePrice[]): BasketComparison`. Return each store's lines, subtotal and missing ingredients, the split assignments, missing ingredients, and the best complete single-store option if available.

- [ ] Add fixtures for two individually complete shops with cross-store savings, partial-only shops, a tie, cheaper oversized pack and cheaper combination of small packs. Assert exact assigned shop codes, counts, integer-cent savings and missing ingredients. No selected shops must still give the ingredient list.
- [ ] Run `npm test -- tests/basket.test.ts` to see new cases fail. Reuse needs, aliases, usable packs, and purchase-line generation. Existing `bestChoice` prefers least excess before cost; implement a cost-first mode for comparisons, preserving its legacy estimate behavior. For each store pick the cheapest covering combination; use stable ties, and assign each split ingredient once.
- [ ] Rerun and commit. Preserve existing labelled estimate logic separately from comparison totals.

### Task 4: Make the week the primary screen

**Files:** `src/App.tsx`, `src/components/{Onboarding,Settings,WeekPlan,Dashboard}.tsx`, `src/styles.css`, associated component and app tests.

**Interfaces:** Use tasks 1–2. Reuse the existing confirmation dialog. Keep legacy manual logging on its original budget rather than applying the new model.

- [ ] Test fresh health-only onboarding; four meal rows × seven weekdays; real kcal totals; keyboard/touch cheat-day explanation; mobile day cards. Test opening a restored legacy week, editing a log and reloading, cancelling replacement, then confirming a new week. Repeated explicit generation must vary the saved plan while ordinary navigation leaves it unchanged.
- [ ] Run affected tests to see contract failures. Move grocery controls out of both health forms. On confirm, generate and validate a replacement before saving it; on failure preserve the original. Put the health metrics in the planner, the generation action next to the week, and **Build shopping list** as its primary CTA. On profile edits use the same confirm-before-replace path.
- [ ] Rerun component, app and storage tests; commit.

### Task 5: Ship the on-demand shopping screen and verify

**Files:** `src/App.tsx`, `src/components/ShoppingList.tsx`, `src/styles.css`, `tests/{app,offline,shoppinglist,phase04-presentation}.test.tsx`. Reuse `AreaPicker`, `StoreChooser`, `shopsForArea`, and task 3.

- [ ] Test CTA and return navigation, cart visibility before/after setting an area, area changes clearing incompatible codes, store selection surviving reload, and an unchanged plan throughout. Verify two comparable complete baskets display the exact savings line, partial baskets disclose missing items, and print/copy use the displayed comparison.
- [ ] Run affected tests and observe missing behavior. Mount shopping on demand, render ingredient quantities before selection, show single/split outputs side by side on desktop and stacked on phones. Count supplying stores only; show explicit no-savings or incomplete states.
- [ ] Run `npm run build && npm test`, including the size gate against fresh `dist/`. Check fresh onboarding, restored weeks, mobile/desktop, offline reload and shopping print preview in a browser. Record any unverified checks.
- [ ] Commit and provide a PR-ready summary of navigation, components, generation, light-supper filter, legacy migration, mapping, pricing limits and verification. Leave the branch unmerged.
