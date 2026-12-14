# Meal Planner UX Revamp Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign onboarding, weekly planning, and shopping as one clear English-first journey with a consistent visual system while preserving the existing planning, pricing, offline, and accessibility behavior.

**Architecture:** Keep `App.tsx` as the state and screen orchestrator. Improve the existing `Onboarding`, `MealPlanner`, and `ShoppingScreen` components in place, add a small shared copy boundary for repeated user-facing terminology, and consolidate visual decisions in the existing CSS/Tailwind token layer. Domain calculations and bundled data remain unchanged.

**Tech Stack:** React 19, TypeScript, Tailwind/shadcn-style UI components, plain CSS tokens, Vitest, Testing Library, jsdom, Vite.

**Spec:** `docs/superpowers/specs/2026-12-14-meal-planner-ux-revamp-design.md`

## Global Constraints

- Preserve the current domain calculations, recipes, price snapshot, and offline-first behavior.
- Keep halal filtering and CC BY 4.0 attribution intact.
- Keep the existing React, TypeScript, Vitest, Tailwind/shadcn-style UI layer, and dependency set unless a new dependency is justified.
- Support mobile layouts and keyboard/screen-reader interaction.
- English is primary; copy must be structured so future Bahasa Melayu text can expand safely.
- Existing tests and the strict TypeScript/Vite build must remain green.

## Review Focus

- Long English labels and future localization expansion must wrap without horizontal overflow; pin mobile layout tests to onboarding, planner, and shopping.
- Invalid or incomplete profile input must remain understandable and recoverable; pin validation and accessible error assertions to onboarding tests.
- Legacy persisted state must still render the redesigned planner and preserve existing behavior; pin migration/render assertions to app and storage tests.
- Missing areas, unselected shops, missing prices, and estimated prices must remain explicit without showing misleading totals; pin empty-state assertions to shopping-screen tests.
- Keyboard users must be able to move through primary navigation, form controls, tabs, dialogs, and shop selection with visible focus; pin interaction assertions to app, shopping, store chooser, and dialog tests.

---

### Task 1: Establish shared UX vocabulary and design tokens

**Files:**
- Create: `src/lib/ui-copy.ts`
- Modify: `src/styles.css`
- Modify: `src/App.tsx` only if shared shell token integration is needed before
  the shell extraction in Task 5
- Test: `tests/ui-copy.test.ts`
- Test: `tests/spacing-scale.test.ts`
- Test: `tests/contrast.test.ts`

**Interfaces:**
- Produces shared English-first labels and help copy for flexible day, activity,
  calorie target, estimated price, and shopping status.
- Produces semantic CSS variables/classes for page background, surface, text,
  muted text, primary action, accent, warning, error, spacing, radii, and focus.
- Does not change domain types or calculation outputs.

- [ ] **Step 1: Write failing copy-contract tests**

Add tests that assert:

- Primary UI terminology contains “Flexible day” and does not use “Cheat day” as
  the primary user-facing label.
- Activity-level help text explains the choice without internal calculation jargon.
- Price copy distinguishes confirmed, estimated, and unavailable values.
- Shared copy strings are stable and importable by components.

- [ ] **Step 2: Run the focused tests and verify they fail**

Run: `npm test -- --run tests/ui-copy.test.ts`

Expected: FAIL because the shared copy module does not yet exist.

- [ ] **Step 3: Implement the shared copy boundary**

Create typed constants/functions in `src/lib/ui-copy.ts` for repeated labels and
short contextual explanations. Keep copy in English, avoid concatenating
untranslatable fragments where practical, and keep strings independent of React.

- [ ] **Step 4: Write or update token/style regression tests**

Pin the existing 4/8/12/16/24/32/48/64 spacing rhythm, 44px minimum interactive
targets, focus contrast, and semantic status contrast. Add assertions only for
tokens/classes that the redesign actually uses.

- [ ] **Step 5: Implement the shared visual foundation**

Update `src/styles.css` and existing UI primitives without adding a dependency:
introduce semantic variables, consistent surface/card treatment, type scale,
section spacing, responsive container rules, and shared focus/status styles.
Remove or consolidate conflicting legacy declarations only when their existing
tests remain covered.

- [ ] **Step 6: Run focused tests and build**

Run: `npm test -- --run tests/ui-copy.test.ts tests/spacing-scale.test.ts tests/contrast.test.ts`

Expected: PASS.

Run: `npm run build`

Expected: strict TypeScript check and Vite build pass.

- [ ] **Step 7: Commit**

```bash
git add src/lib/ui-copy.ts src/styles.css src/App.tsx tests/ui-copy.test.ts tests/spacing-scale.test.ts tests/contrast.test.ts
git commit -m "feat: establish meal planner UX vocabulary and design tokens"
```

### Task 2: Redesign integrated onboarding

**Files:**
- Modify: `src/components/Onboarding.tsx`
- Modify: `src/App.tsx` only if onboarding state/navigation copy needs coordination
- Modify: `src/components/ui/label.tsx`, `src/components/ui/input.tsx` only if
  shared primitive behavior is required
- Test: `tests/onboarding.test.tsx`
- Test: `tests/app.test.tsx`

**Interfaces:**
- Keeps `OnboardingProps` and `onComplete(profile)` unchanged.
- Keeps existing validation and `calculateBudget` behavior unchanged.
- Adds visible product promise, setup expectations, contextual help, and accessible
  field descriptions.

- [ ] **Step 1: Write failing onboarding behavior tests**

Extend `tests/onboarding.test.tsx` to assert:

- A first-time user sees the product promise before the form.
- The screen explains weekly meals, the flexible day, nearby prices, and offline use.
- Required fields have plain-language labels and contextual descriptions.
- The primary action communicates the outcome, such as “Create my weekly plan”.
- The flexible-day label replaces the primary “Cheat day” wording.
- Invalid input renders a specific recovery message in an accessible alert.
- Long labels/help text do not force horizontal overflow at a narrow viewport.

- [ ] **Step 2: Run focused tests and verify the new assertions fail**

Run: `npm test -- --run tests/onboarding.test.tsx`

Expected: FAIL on the new copy and hierarchy assertions.

- [ ] **Step 3: Implement the integrated onboarding hierarchy**

Refactor the JSX into semantic sections:

1. Intro/value proposition
2. “What you’ll get” benefits
3. Setup-time expectation
4. Body and routine fields
5. Flexible-day choice
6. Optional supporting BMI preview
7. Error/status region
8. Primary submit action

Use the shared copy module. Preserve existing defaults, validation ranges,
controlled inputs, and `initial` profile behavior.

- [ ] **Step 4: Add contextual help without increasing required input**

Explain activity choices and the flexible day beside the relevant controls using
visible helper text or accessible disclosure. Do not add account creation,
location selection, or extra onboarding steps.

- [ ] **Step 5: Implement responsive layout and visual hierarchy**

Use the new tokens to create a calm health-coach presentation on small screens and
a readable two-column form layout on larger screens. Keep the primary action easy
to find and preserve 44px touch targets and visible focus.

- [ ] **Step 6: Run focused tests and build**

Run: `npm test -- --run tests/onboarding.test.tsx tests/app.test.tsx`

Expected: PASS.

Run: `npm run build`

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add src/components/Onboarding.tsx src/App.tsx src/components/ui/label.tsx src/components/ui/input.tsx tests/onboarding.test.tsx tests/app.test.tsx
git commit -m "feat: redesign integrated onboarding experience"
```

### Task 3: Redesign weekly plan comprehension

**Files:**
- Modify: `src/components/MealPlanner.tsx`
- Modify: `src/components/IngredientPanel.tsx` if the ingredient action needs clearer
  hierarchy or copy
- Modify: `src/components/Dashboard.tsx` if its exported presentation is still used
- Modify: `src/styles.css`
- Test: `tests/phase04-presentation.test.tsx`
- Test: `tests/weekplan.test.tsx`
- Test: `tests/app.test.tsx`

**Interfaces:**
- Keeps `MealPlanner` props `{ plan, legacy, onLog }`.
- Keeps meal ingredient panel behavior and legacy cheat logging behavior.
- Keeps `WeekPlan`, `Budget`, and recipe data unchanged.

- [ ] **Step 1: Write failing weekly-plan behavior tests**

Assert that:

- The weekly target is the primary visual result and is explained in plain language.
- A user can scan days, meals, daily calories, and the flexible day.
- “Flexible day” is the primary label; detailed calculation guidance is secondary.
- “View ingredients” remains discoverable and accessible.
- Technical values such as BMI/TDEE are available as supporting information, not the
  page’s first headline.
- Warnings remain visible as status messages with recovery-oriented wording.
- The mobile card layout and desktop table both preserve the same information.

- [ ] **Step 2: Run focused tests and verify new assertions fail**

Run: `npm test -- --run tests/phase04-presentation.test.tsx tests/weekplan.test.tsx`

Expected: FAIL on the new hierarchy and terminology assertions.

- [ ] **Step 3: Implement weekly-plan information hierarchy**

Reorder the component into:

1. Friendly page title and explanation
2. Weekly target summary
3. Day navigation/overview
4. Meal details
5. Flexible-day guidance and logging
6. Ingredients affordances
7. Supporting technical details
8. Warnings and notes

Use real plan values; do not introduce placeholder data or alter planning math.

- [ ] **Step 4: Improve meal scanning and progressive disclosure**

Keep meal names and calorie values visually distinct, provide a clear day-level
total, use semantic labels for meal slots, and retain ingredient details behind
the existing accessible panel action.

- [ ] **Step 5: Implement responsive and state styling**

Make the calm planning presentation consistent with onboarding while ensuring
the flexible day and warnings have distinct, understandable status treatment.
Preserve table/card parity, keyboard access, focus visibility, and long-text
wrapping.

- [ ] **Step 6: Run focused tests and build**

Run: `npm test -- --run tests/phase04-presentation.test.tsx tests/weekplan.test.tsx tests/app.test.tsx`

Expected: PASS.

Run: `npm run build`

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add src/components/MealPlanner.tsx src/components/IngredientPanel.tsx src/components/Dashboard.tsx src/styles.css tests/phase04-presentation.test.tsx tests/weekplan.test.tsx tests/app.test.tsx
git commit -m "feat: redesign weekly meal plan hierarchy"
```

### Task 4: Redesign shopping and store selection

**Files:**
- Modify: `src/components/ShoppingScreen.tsx`
- Modify: `src/components/AreaPicker.tsx`
- Modify: `src/components/StoreChooser.tsx`
- Modify: `src/styles.css`
- Test: `tests/shopping-screen.test.tsx`
- Test: `tests/shopping-usability.test.tsx`
- Test: `tests/storechooser.test.tsx`
- Test: `tests/areapicker.test.tsx`

**Interfaces:**
- Keeps `ShoppingScreen` props `{ plan, shopping, onChange }`.
- Keeps selected shop persistence and area-change clearing behavior.
- Keeps `compareBaskets`, `safeBasket`, estimates, provenance, copy, and print behavior.

- [ ] **Step 1: Write failing shopping hierarchy and state tests**

Assert that:

- The screen makes the shopping task and current plan context clear.
- The ingredient list, area selection, shop selection, and prices follow a clear
  task sequence.
- Selected area and selected shop count remain visible after selection.
- Single-shop and split-basket options explain their trade-offs before selection.
- Confirmed, estimated, missing, and nearby-not-in-total prices are visually and
  textually distinct.
- Empty states identify the missing prerequisite and the next action.
- The total and primary shopping actions remain easy to find.
- Mobile item rows do not require a wide table or horizontal page scroll.
- Store rows and area results remain keyboard-operable with visible focus.

- [ ] **Step 2: Run focused tests and verify new assertions fail**

Run: `npm test -- --run tests/shopping-screen.test.tsx tests/shopping-usability.test.tsx tests/storechooser.test.tsx tests/areapicker.test.tsx`

Expected: FAIL on the new hierarchy/copy assertions.

- [ ] **Step 3: Implement the practical shopping hierarchy**

Rework the screen into clear task sections:

1. Weekly ingredient context
2. Grocery area
3. Shops to use
4. Price strategy and comparison
5. Missing/estimated items
6. Copy/print actions
7. Attribution and price freshness

Use the shared vocabulary and preserve all existing basket calculations.

- [ ] **Step 4: Improve area and shop selection comprehension**

Make labels explain what the user is selecting, show current selection state,
preserve the existing capped lists and fallback labeling, and make “select all”
or clear actions unambiguous. Keep area changes clearing stale shop selections.

- [ ] **Step 5: Implement mobile-first grocery presentation**

Use practical list rows/cards for small screens and retain comparison detail on
larger screens. Give totals and missing-item messages a clear visual anchor.
Avoid relying on color alone for estimates or warnings.

- [ ] **Step 6: Run focused tests and build**

Run: `npm test -- --run tests/shopping-screen.test.tsx tests/shopping-usability.test.tsx tests/storechooser.test.tsx tests/areapicker.test.tsx`

Expected: PASS.

Run: `npm run build`

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add src/components/ShoppingScreen.tsx src/components/AreaPicker.tsx src/components/StoreChooser.tsx src/styles.css tests/shopping-screen.test.tsx tests/shopping-usability.test.tsx tests/storechooser.test.tsx tests/areapicker.test.tsx
git commit -m "feat: redesign shopping and store selection experience"
```

### Task 5: Unify app shell, navigation, and responsive states

**Files:**
- Modify: `src/App.tsx`
- Create: `src/components/AppHeader.tsx` if extracting the current inline header
- Modify: `src/components/Dialog.tsx` and/or `src/components/ui/dialog.tsx`
- Modify: `src/styles.css`
- Test: `tests/app.test.tsx`
- Test: `tests/button.test.tsx`
- Test: `tests/offline.test.tsx`

**Interfaces:**
- Keeps the existing `screen` values and `PlannerState` persistence contract.
- Keeps navigation available for planner, shopping, and profile.
- Keeps dialogs accessible and preserves focus restoration/cancel behavior.

- [ ] **Step 1: Write failing shell and state tests**

Assert that:

- The app shell names the product and exposes understandable navigation labels.
- The active screen is communicated to assistive technology.
- Primary navigation remains usable at narrow widths.
- Storage errors and generation status are visible without disrupting the current
  screen context.
- Regeneration confirmation explains what changes and what stays preserved.
- No runtime network calls are introduced.

- [ ] **Step 2: Run focused tests and verify new assertions fail**

Run: `npm test -- --run tests/app.test.tsx tests/button.test.tsx tests/offline.test.tsx`

Expected: FAIL on the new shell/state assertions.

- [ ] **Step 3: Extract and implement the shared app shell**

Create `AppHeader` only if it reduces the current inline responsibility. Provide
clear text labels, icon-plus-label treatment where useful, active state, and a
mobile-safe layout. Keep the shopping cart action understandable without relying
on the emoji alone.

- [ ] **Step 4: Normalize dialogs, focus, and status regions**

Ensure regeneration and ingredient dialogs retain accessible names, descriptions,
focus trapping/restoration, and explicit cancel actions. Normalize storage,
validation, and generation feedback using semantic status/alert regions.

- [ ] **Step 5: Complete responsive shell styling**

Apply shared page width, header, navigation, spacing, breakpoint, and focus rules.
Check the full flow at narrow mobile, tablet, and desktop widths without changing
offline or persistence behavior.

- [ ] **Step 6: Run focused tests and build**

Run: `npm test -- --run tests/app.test.tsx tests/button.test.tsx tests/offline.test.tsx`

Expected: PASS.

Run: `npm run build`

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add src/App.tsx src/components/AppHeader.tsx src/components/Dialog.tsx src/components/ui/dialog.tsx src/styles.css tests/app.test.tsx tests/button.test.tsx tests/offline.test.tsx
git commit -m "feat: unify meal planner app shell and responsive states"
```

### Task 6: Full journey verification and UX regression gate

**Files:**
- Modify: `tests/smoke.test.ts`
- Modify: `tests/coverage.test.ts`
- Modify: `tests/offline.test.tsx`
- Modify: `README.md` only if user-facing product description or screenshots/copy
  references the old flow
- Create: `docs/superpowers/reviews/2026-12-14-meal-planner-ux-review.md`

**Interfaces:**
- Verifies the integrated flow without changing domain behavior.
- Records UX evidence and known follow-up items separately from runtime code.

- [ ] **Step 1: Add end-to-end journey assertions**

Cover:

1. Fresh launch explains the app and accepts a valid profile.
2. Generated plan exposes weekly target, meals, flexible day, and ingredients.
3. Shopping flow accepts an area and shop selection.
4. Price presentation distinguishes totals, estimates, and unavailable items.
5. Reload preserves the expected profile/plan/shopping state.

- [ ] **Step 2: Add responsive/accessibility regression assertions**

Run existing and new DOM-level checks for labels, roles, focusable controls,
heading hierarchy, status regions, long content, and mobile-safe structure.

- [ ] **Step 3: Run the complete verification chain**

Run:

```bash
npm test
npm run build
```

Expected: all tests pass and the strict build completes successfully.

- [ ] **Step 4: Perform manual browser checks**

Check the fresh-user journey at mobile and desktop widths:

- Product purpose is clear before form completion.
- Form fields and explanations are understandable.
- Weekly plan can be scanned quickly.
- Shopping total and shop selection are obvious.
- Keyboard focus is visible.
- Empty/error states provide a next action.

- [ ] **Step 5: Record results**

Write the review with passed checks, screenshots or reproduction notes where
available, remaining copy/design issues, and any deliberate deviations from NN/g
or Baymard guidance.

- [ ] **Step 6: Commit**

```bash
git add tests/smoke.test.ts tests/coverage.test.ts tests/offline.test.tsx README.md docs/superpowers/reviews/2026-12-14-meal-planner-ux-review.md
git commit -m "test: verify redesigned meal planner journey"
```

## Self-review

- The approved design's goals map to Tasks 1–6.
- Domain calculations and data are explicitly preserved in every screen task.
- All three primary surfaces receive a dedicated redesign task.
- Copy, spacing, responsive behavior, accessibility, empty states, and provenance
  have explicit tests or verification steps.
- The plan avoids adding a localization framework before Bahasa Melayu is in scope.
- No new runtime dependency is required.
