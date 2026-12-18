# Meal Planner UX Review

## Verification

- `npm test`: **PASS** — 35 test files, 341 tests.
- `npm run build`: **PASS** — strict TypeScript build and Vite/PWA output completed.
- Review-fix pass: **PASS** — 35 test files, 342 tests.
- Offline behavior remains bundled/local: no runtime network calls were added.
- Existing price provenance and CC BY 4.0 attribution remain visible in shopping.
- Existing persistence, basket calculations, recipe data, and dialog behavior remain covered.

## Journey evidence

1. **First launch:** integrated onboarding explains the weekly halal, calorie-aware plan,
   flexible day, nearby prices, offline use, and setup time before the form.
2. **Planning:** the weekly target is the first result, followed by day/meal scan views,
   daily calories, ingredient actions, flexible-day guidance, and secondary BMI/TDEE details.
3. **Shopping:** weekly ingredients precede area selection, shop selection, basket strategy,
   totals, missing/estimated prices, and copy/print actions.
4. **Responsive structure:** desktop table and mobile meal cards preserve the same meal
   information; grocery basket rows use compact mobile-safe list structures.
5. **Accessibility:** labels, status regions, semantic headings, keyboard-operable area/store
   controls, focus-visible styling, and dialog focus restoration remain covered by tests.

## Known follow-ups

- A browser automation/MCP session was not available in this execution environment, so visual
  checks at real viewport widths are represented by DOM/CSS regression tests rather than
  screenshots.
- The production bundle retains the existing large bundled price snapshot; Vite reports the
  pre-existing chunk-size warning.

## Deliberate guidance choices

- NN/g: recognition over recall is favored through plain-language section titles, helper copy,
  visible selection counts, and progressive disclosure for technical details.
- Baymard: shopping keeps the ingredient context, area/shop choices, comparison strategy,
  missing items, totals, and provenance in task order; estimates are not included in totals.

## Review-fix pass

- Area search exposes and highlights the active result with `aria-activedescendant` and stable
  option IDs.
- Primary navigation marks only the actual screen with `aria-current="page"`.
- Legacy flexible-day logging and replacement confirmation use the shared “Flexible day”
  presentation language while retaining legacy storage fields.
- Shopping basket rows and unavailable-item messaging consume shared confirmed, estimated, and
  unavailable price-status copy.
