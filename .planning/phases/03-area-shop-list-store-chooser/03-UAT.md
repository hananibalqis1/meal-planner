---
status: testing
phase: 03-area-shop-list-store-chooser
source: [03-VERIFICATION.md]
started: 2026-11-27T08:32:31Z
updated: 2026-11-30T09:04:05.911Z
---

## Current Test

number: 14
name: Refined grocery-area field
expected: |
  Title "Search your grocery area"; placeholder with example; no leading-zero tip; no default "No areas found"; town results rank above postcode.
awaiting: user response

## Tests

### 1. Overflow — long shop list at narrow width
expected: In a real browser, choose an area with a long shop list and narrow the window; rows remain reachable by scrolling inside the 18rem container with no clipping or horizontal page scroll.
result: issue
reported: "The long shop list at narrow width is fine for now. However, the form copywriting in this section makes user think they only can enter postcode for their grocery area. Even the visual hierarchy of the information and the text are mixed up."
severity: major

### 2. Long text — premise name and address wrapping
expected: Inspect a premise with an unusually long name and a free-text address; both wrap inside the row with no horizontal scroll or clipped text, and the 44px row target holds.
result: pass
note: "Wrapping is clean. User also asked to clean up text formatting, e.g. add a space after commas in addresses."

### 3. Affordances — selected row and focus ring
expected: Visually confirm the selected-row border/tint and the keyboard focus ring on a checkbox and both bulk buttons: selected row shows #1b5e20 border + #f1f8e9 tint; focus-visible shows a 3px #ff8f00 ring at 2px offset.
result: pass
note: "Re-checked and still passing."

### 4. MVP user-flow walk-through
expected: In a real browser: fresh app → choose an area → see its shops → tick shops → observe live count → select all → clear → change area → confirm reset. Each step matches the UI-SPEC copy and the selected set resets on area change; no shop is selected on first load or after reload.
result: issue
reported: "Button functions are fine, but UX needs enhancement: after entering a grocery area, the 'shops in your area' section should become visible (previously hidden). Also replace the two buttons (Select all / Clear selection) with a single toggle button whose label changes: 'Select all shops' until all are selected, then 'Clear all selection'."
severity: major
reported: "User reported during UI check: (1) after typing a grocery area query and pressing Enter, the app navigates away to the dashboard/meal-plan summary, losing the user's context and with no way to go back to the form they were filling; (2) store names, addresses and item names are shown in ALL CAPS, which is distracting; (3) the weekly plan should be a table for easier scanning rather than a list of points."
severity: major


### 5. Title-case label readability
expected: In a real browser, open the chooser, shopping list and area-picker rows; premise names, addresses, item names and town labels read as natural title case and are not distracting.
result: pass

### 6. Weekly table narrow-width layout
expected: The table scrolls horizontally inside .week-table-scroll, the day column stays sticky/visible, all four meal slots stay column-aligned, and print/preview output is unchanged.
result: issue
reported: "1. Day column header not sticky as the days column. 2. Suggest adding meal times in headers, e.g. Breakfast (8-10am), Lunch (12-2pm). 3. Cheat day CTA buttons: selected vs not selected all same hierarchy, not clear which is selected. 4. Don't include daily kcal as '2077 kcal of 2078 kcal target' — use a shorter version; user is clear what they took. 5. Weekly roll-up card is unclear — what is it for, and what does the [Under] tag mean?"
severity: major

### 7. MVP user-flow re-walk (Enter symptom)
expected: Fresh app → type a Grocery area query and press Enter → the form stays intact with query/chooser/submit (no navigation) → see shops → tick shops → live count → select all → clear → change area → reset.
result: pass


### 8. Area-field copy hierarchy (postcode OR town)
expected: In a real browser before typing, "Search by postcode or town" reads as the primary instruction above the Grocery area input, the placeholder shows an example, and the leading-zero tip is visibly secondary.
result: issue
reported: "1. Title maybe can change to 'Search your grocery area' only, 'Search by postcode or town' can be in placeholder with the example. 2. Remove 'Postcode include a leading zero' text, because people will know it. 3. No areas found should only appear when user already input a text and there's no area found. For default state, hide. 4. Hierarchy should be town first, then postcode."
severity: major

### 9. Single bulk-toggle pressed state
expected: Select all shops → the single button shows "Clear all selection" and a visible pressed style; clear → it shows "Select all shops"; focus ring remains visible.
result: issue
reported: "Button function is okay, but the 'Clear all selection' button fails WCAG text contrast — white text on a light background is unreadable."
severity: major

### 10. Weekly table sticky Day header and narrow width
expected: Below 44rem the table scrolls horizontally in its container, the Day header stays pinned above the sticky day cells, all four meal slots stay column-aligned, and print output is unchanged.
result: pass

### 11. Cheat-bucket selected state and concise kcal
expected: Clicking a quick-log bucket highlights exactly that bucket; a custom kcal value leaves all buckets unpressed; daily kcal cell is concise with no verbose "of target" text.
result: issue
reported: "1. The disabled button fails WCAG contrast. 2. Custom value leaves buckets unpressed — OK. 3. Concise kcal — OK. Additionally: supper food looks like a heavy intake; suggest changing supper data to only fruits or simple snacks with small kcal compared to main meals."
severity: major

### 12. Coverage/selection copy honesty
expected: At zero selected, the chooser clearly says rows are unselected options to tick and discloses the 2-shop offline snapshot limit, without blaming the area choice.
result: issue
reported: "Lets not limit to 2 shop, allow user to choose all shop available within the search area." — user explicitly overrides the locked PREMISES_PER_DISTRICT=2 cap; wants full shop choice in the searched area.
severity: major

### 13. Final MVP walk-through
expected: Fresh app → type a Grocery area query and press Enter → form stays intact → choose a row → shops section appears → tick shops → live count → toggle all/clear → change area → reset → reload → no selection restored.
result: pass


### 14. Refined grocery-area field
expected: Title "Search your grocery area"; placeholder "Search by postcode or town, e.g. ..."; no leading-zero tip; no "No areas found" by default; town results rank above postcode.
result: [pending]

### 15. Bulk toggle + WCAG legibility
expected: Single toggle with readable "Clear all selection" text (dark green on light), pressed state visible; no white-on-light.
result: [pending]

### 16. Full-area shop chooser
expected: All priced shops in the searched area appear (no 2-shop cap), with honest unselected-options copy; list scrolls in 18rem container.
result: [pending]

### 17. Light suppers
expected: Supper slots show fruit/dairy snacks only (~100-150 kcal), clearly lighter than main meals.
result: [pending]

### 18. Weekly table + final flow
expected: Sticky Day header, meal times in column headers, selected cheat bucket visible, concise kcal, roll-up/status explained; full flow works end-to-end.
result: [pending]

## Summary

total: 18
passed: 6
issues: 9
pending: 5
skipped: 0
blocked: 0


## Diagnoses (final UAT round)

- D-CAP: `scripts/refresh-data.mjs:57,246-251` top-2 cap + full-object serialization; columnar encoding measured ~1.6MB for all ~2,137 priced premises + ~0.37MB area index = ~1.94MB under 2MiB gate. Fix: emit all priced premises, columnar prices, pure decode module, derive areas from all; keep static imports/offline. (`.planning/debug/full-shop-index.md`)
- D-COPY2: four sites — `AreaPicker.tsx:77` label, `:17/78` capability paragraph, `:16/89` leading-zero tip, `:93` ungated empty-state (`searchAreas('')` → [] at `areas.ts:62-63`), `areas.ts:112-128` postcode-first ranking. Fix: title "Search your grocery area", capability in placeholder, remove tip, gate empty state on non-empty query, town-first ranking. (`.planning/debug/area-copy-refinements.md`)
- D-WCAG: `styles.css:253-256,338-341` pressed rules override background but not color → white on #f1f8e9 = 1.09:1; fix add `color:#1b5e20` (7.25:1). No genuine disabled attribute exists — the "disabled" bucket is the pressed one. (`.planning/debug/wcag-button-contrast.md`)
- D-SUPPER: data-model defect — `recipes.ts:121-214` supper pool built from rice/noodle/fish/ch main-meal ingredients; `SUPPER_CAP=0.2` is only a relative-share filter so 200-350 kcal suppers pass. Fix: data-only replace 7 heavy templates with fruit/yogurt/milk snacks at 100-150 kcal base (verified 62-194 kcal in plan, daily targets still met); keep plan.ts untouched. (`.planning/debug/supper-light-data.md`)

## Diagnoses (UAT re-check round 2)

- D-COPY: `AreaPicker.tsx:16,85` shows only a postcode-specific hint visibly; "postcode or town" exists only as aria-label/failure copy; no placeholder; hierarchy inverted. Fix: visible dual-mode capability line above input, demote leading-zero tip, regression test. (`.planning/debug/area-form-copy-hierarchy.md`)
- D-PUNCT: `display.ts:16-20` `titleCaseLabel` preserves separators byte-for-byte; source addresses have `,NO` with no space in 325/325. Fix: normalize `,\s*` → `', '` outside uppercase early-return, update `tests/display.test.ts`. (`.planning/debug/punctuation-spacing.md`)
- D-TOGGLE: `StoreChooser.tsx:15-16,56-61` has two static bulk buttons; hosts render section unconditionally with pre-seeded area. Fix: gate section on explicit user-area entry; one derived toggle button with aria-pressed; update tests/UI-SPEC. (`.planning/debug/shops-visibility-toggle.md`)
- D-TABLE2: `WeekPlan.tsx/styles.css` five issues — sticky thead Day cell, meal-time copy in headers, cheat CTA aria-pressed/selected style, concise kcal, roll-up explanation + status legend. (`.planning/debug/weekly-table-clarity.md`)
- D-COVERAGE: merged G-03-8/G-03-10 — (a) `StoreChooser.tsx` has no visible copy that rows are unselected options and no coverage disclosure; (b) `PREMISES_PER_DISTRICT=2` in `scripts/refresh-data.mjs:57,246-251` intentionally keeps 325 premises (165 districts, ~1.67 MiB vs 2 MiB gate) — join intact, cap is a ruled-on build-time policy. Fix now: honest copy + tests, do NOT change cap; v2 options are targeted expansion / larger bundle. (`.planning/debug/shop-coverage-clarity.md`)

## Gaps

- gap_id: G-03-14
  truth: "User can choose from ALL priced shops available within the searched area; the 2-per-district cap is removed. This overrides the prior v1 ruling and requires a build-time pipeline + offline-bundle-size decision."
  status: resolved
  resolved_by: final gap plans 03-12..03-17
  resolved_at: 2026-11-30
  reason: "User explicitly requested removing the 2-shop limit and showing all shops in the search area."
  severity: major
  test: 12
  artifacts: []
  missing: []

- gap_id: G-03-13
  truth: "Disabled/quick-log cheat buttons meet WCAG contrast, and supper meals are light (fruit/simple snacks with low kcal relative to main meals)."
  status: resolved
  resolved_by: final gap plans 03-12..03-17
  resolved_at: 2026-11-30
  reason: "User reported disabled-button WCAG contrast failure and that supper suggestions look like heavy meals; wants fruit/simple low-kcal snacks."
  severity: major
  test: 11
  artifacts: []
  missing: []

- gap_id: G-03-12
  truth: "The bulk toggle button meets WCAG text contrast in both states, including 'Clear all selection' (no white text on a light background)."
  status: resolved
  resolved_by: final gap plans 03-12..03-17
  resolved_at: 2026-11-30
  reason: "User reported white text on light background for the 'Clear all selection' state; WCAG contrast failure."
  severity: major
  test: 9
  artifacts: []
  missing: []

- gap_id: G-03-11
  truth: "Grocery area field title is 'Search your grocery area'; 'Search by postcode or town' with an example lives in the placeholder only; no leading-zero tip; 'No areas found' only after a text query with no matches; result ranking puts town matches before postcode matches."
  status: resolved
  resolved_by: final gap plans 03-12..03-17
  resolved_at: 2026-11-30
  reason: "User reported four refinements to the just-shipped 03-07 copy/hierarchy fix."
  severity: major
  test: 8
  artifacts: []
  missing: []

- gap_id: G-03-10 (merged with G-03-8 for diagnosis — one UX confusion: 2-shop cap + unclear selection state)
  truth: "The area picker/shop list covers the full available premise dataset (or clearly explains the coverage limit), so users are not shown only 2 shops per area with no explanation."
  status: resolved
  resolved_by: round-2 gap plans 03-07..03-11
  resolved_at: 2026-11-30
  reason: "User noticed only 2 shops per area and 0-area results despite many premises in the source data; root cause is the Phase 1 PREMISES_PER_DISTRICT=2 cap plus the ~16MB→2MB size trade-off, not a broken three-table join."
  severity: major
  test: 7
  artifacts: []
  missing: []

- gap_id: G-03-9
  truth: "Weekly plan table: sticky day-column header; meal-slot headers include suggested meal times; cheat-day CTA buttons show clear selected state; concise daily kcal display; weekly roll-up card and status tags are self-explanatory."
  status: resolved
  resolved_by: round-2 gap plans 03-07..03-11
  resolved_at: 2026-11-30
  reason: "User reported five clarity issues on the weekly table (sticky header, meal times in headers, cheat CTA selected state, concise kcal, roll-up/Under tag explanation)."
  severity: major
  test: 6
  artifacts: []
  missing: []

- gap_id: G-03-8
  truth: "The shop chooser makes clear that visible shops are selectable options (not pre-selected suggestions) when zero shops are selected, and the app shows/explains the full set of shops available for an area rather than an unexplained two-shop cap."
  status: resolved
  resolved_by: round-2 gap plans 03-07..03-11
  resolved_at: 2026-11-30
  reason: "User reported: with 0 selected, the visible shop list looks like suggestions rather than unselected options; only 2 shops display and the reason is not communicated."
  severity: major
  test: 4
  artifacts: []
  missing: []

- gap_id: G-03-7
  truth: "After a grocery area is entered, the 'Shops in your area' section is visible; bulk selection uses ONE toggle button labelled 'Select all shops' / 'Clear all selection' based on selection state."
  status: resolved
  resolved_by: round-2 gap plans 03-07..03-11
  resolved_at: 2026-11-30
  reason: "User reported during re-check: button functions fine but UX needs enhancement — show shops section after area entry; merge the two bulk buttons into one label-changing toggle."
  severity: major
  test: 4
  note2: "User also asked why only 2 shops are displayed when 0 are selected."
  artifacts: []
  missing: []

- gap_id: G-03-6
  truth: "Displayed address/label text uses correct punctuation spacing (a space after commas), in addition to normal title case."
  status: resolved
  resolved_by: round-2 gap plans 03-07..03-11
  resolved_at: 2026-11-30
  reason: "User reported during re-check: clean up the text writing to a correct format, e.g. a space after ','"
  severity: minor
  test: 2
  artifacts: []
  missing: []

- gap_id: G-03-5
  truth: "Grocery area form copy and visual hierarchy clearly communicate that users can search by postcode OR town name, with information arranged in a readable order."
  status: resolved
  resolved_by: round-2 gap plans 03-07..03-11
  resolved_at: 2026-11-30
  reason: "User reported during re-check: form copywriting makes user think they can only enter postcode; visual hierarchy of information and text is mixed up."
  severity: major
  test: 1
  artifacts: []
  missing: []

- gap_id: G-03-4
  truth: "MVP user-flow walk-through: choosing an area and pressing Enter must keep the user in the form with their context intact; data labels must not be ALL CAPS; the weekly plan is scannable as a table."
  status: resolved
  resolved_by: round-2 gap plans 03-07..03-11
  resolved_at: 2026-11-30
  recheck_note: "Overflow passes but new copywriting/hierarchy issue reported during re-check of test 1; needs a fresh gap."
  resolved_by: [03-04-PLAN.md, 03-05-PLAN.md, 03-06-PLAN.md]
  resolved_at: 2026-11-30
  reason: "User reported: User reported during UI check: (1) after typing a grocery area query and pressing Enter, the app navigates away to the dashboard/meal-plan summary, losing the user's context and with no way to go back to the form they were filling; (2) store names, addresses and item names are shown in ALL CAPS, which is distracting; (3) the weekly plan should be a table for easier scanning rather than a list of points."
  severity: major
  test: 4
  artifacts:
    - .planning/debug/enter-navigation-context-loss.md
    - .planning/debug/allcaps-labels.md
    - .planning/debug/weekly-plan-table.md
  missing: []
  diagnoses:
    - id: D-ENTER
      root_cause: "Search input inside <form onSubmit>; Enter triggers implicit form submit with no onKeyDown preventDefault (AreaPicker.tsx:65-71, Onboarding.tsx:105/160, App.tsx:43-52/88-96). No back/edit affordance after one-way navigation."
      fix_direction: "Add onKeyDown to AreaPicker search input to preventDefault on Enter; optionally select first result; add regression test with <form> ancestor; consider back/edit affordance."
    - id: D-CAPS
      root_cause: "PriceCatcher strings are ALL CAPS in generated prices.json/areas.json (324/325 premises, 19,759/19,855 items); rendered verbatim by StoreChooser/ShoppingList/AreaPicker; no CSS uppercase."
      fix_direction: "Add display-time title-case formatter (e.g. src/lib/display.ts) applied to store names, addresses, item cells, aria-labels and clipboard text plus area-picker town labels; do not edit generated JSON."
    - id: D-TABLE
      root_cause: "WeekPlanView renders 7 day-cards with <ul> meal lists in a CSS grid (WeekPlan.tsx:133-196, styles.css:47-60/468-484); no aligned columns, so not scannable."
      fix_direction: "Presentational refactor to semantic <table>, days as rows and meal slots as columns; cheat row keeps input/buckets; mobile horizontal scroll with sticky day column; update tests/weekplan.test.tsx card assertions to row/cell assertions."
