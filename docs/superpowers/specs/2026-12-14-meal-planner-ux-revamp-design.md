# Meal Planner UX Revamp Design

**Date:** 2026-12-14
**Status:** Approved

## Intent

Transform Meal Planner from a form-first utility into a clear, supportive journey:

> Understand the promise → enter a minimal profile → receive a weekly meal plan → shop ingredients affordably nearby.

The redesign covers onboarding, weekly planning, and shopping equally while preserving the existing planning and pricing logic.

## Goals

- Explain the app's value before requesting health information.
- Replace technical jargon with plain, contextual English.
- Improve visual hierarchy, spacing, grouping, and scanability.
- Establish a consistent visual system across the app.
- Make the weekly plan easy to understand and use.
- Make grocery selection, prices, estimates, and totals easy to interpret.
- Improve responsive mobile and desktop layouts.
- Keep English primary while allowing future Bahasa Melayu expansion.
- Preserve accessibility, offline behavior, halal filtering, attribution, and data integrity.

## Non-goals

- Rewriting calorie, budget, recipe, or pricing algorithms.
- Adding live price fetching, accounts, payments, maps, or GPS.
- Adding Bahasa Melayu in this milestone.
- Changing the underlying meaning of the flexible-day calculation.
- Adding decorative imagery that competes with task-focused information.

## Product approach

Use a journey-first redesign supported by a content and information audit:

1. Integrated onboarding explains the product and collects the minimal profile.
2. The weekly plan presents the primary result before technical details.
3. Shopping presents area, stores, totals, items, and provenance in task order.
4. A shared design system makes controls, spacing, states, and copy consistent.

The visual language is hybrid: calm and supportive during onboarding and planning;
practical and highly scannable during shopping.

## Content decisions

- Use “Flexible day” in primary UI copy; explain that it is the less structured day
  with a higher calorie allowance.
- Explain BMI, TDEE, activity levels, estimated prices, and missing prices in context.
- Keep technical values available as supporting information, not as the first
  information a new user must understand.
- Use reusable copy boundaries so future Bahasa Melayu localization can expand labels
  without breaking layout.

## Design principles

The implementation will apply:

- NN/g: visibility of system status, match with the real world, user control,
  consistency, error prevention, recognition over recall, and minimalist design.
- Baymard: scannable grocery lists, clear totals, explicit selection state,
  progressive disclosure, mobile-friendly product/list presentation, and clear
  handling of unavailable or estimated items.

## Success criteria

- A first-time user can explain the app's purpose before filling in the form.
- A user can complete the health profile without technical knowledge.
- A user can explain what the weekly calorie target means.
- A user can find a day's meals quickly.
- A user can identify the flexible day without confusion.
- A user can identify selected shops and why prices may be estimated.
- A user can find the grocery total and copy or print the list.
- A user can recover from missing area, missing shop, invalid input, or unavailable prices.

## Constraints

- Preserve the current domain calculations, recipes, price snapshot, and offline-first
  behavior unless a presentation problem cannot be solved without a model change.
- Keep halal filtering and CC BY 4.0 attribution intact.
- Keep the existing React, TypeScript, Vitest, Tailwind/shadcn-style UI layer, and
  dependency set unless a new dependency is justified.
- Support mobile layouts and keyboard/screen-reader interaction.
