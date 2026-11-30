---
phase: 03-area-shop-list-store-chooser
verified: 2026-11-30T07:52:55Z
status: human_needed
score: 36/36 must-haves verified
covered_files:
  - ".planning/STATE.md"
  - ".planning/phases/02-area-search-picker-ui/02-UI-SPEC.md"
  - ".planning/phases/03-area-shop-list-store-chooser/03-01-PLAN.md"
  - ".planning/phases/03-area-shop-list-store-chooser/03-01-SUMMARY.md"
  - ".planning/phases/03-area-shop-list-store-chooser/03-02-PLAN.md"
  - ".planning/phases/03-area-shop-list-store-chooser/03-02-SUMMARY.md"
  - ".planning/phases/03-area-shop-list-store-chooser/03-03-PLAN.md"
  - ".planning/phases/03-area-shop-list-store-chooser/03-03-SUMMARY.md"
  - ".planning/phases/03-area-shop-list-store-chooser/03-04-PLAN.md"
  - ".planning/phases/03-area-shop-list-store-chooser/03-04-SUMMARY.md"
  - ".planning/phases/03-area-shop-list-store-chooser/03-05-PLAN.md"
  - ".planning/phases/03-area-shop-list-store-chooser/03-05-SUMMARY.md"
  - ".planning/phases/03-area-shop-list-store-chooser/03-06-PLAN.md"
  - ".planning/phases/03-area-shop-list-store-chooser/03-06-SUMMARY.md"
  - ".planning/phases/03-area-shop-list-store-chooser/03-07-PLAN.md"
  - ".planning/phases/03-area-shop-list-store-chooser/03-07-SUMMARY.md"
  - ".planning/phases/03-area-shop-list-store-chooser/03-08-PLAN.md"
  - ".planning/phases/03-area-shop-list-store-chooser/03-08-SUMMARY.md"
  - ".planning/phases/03-area-shop-list-store-chooser/03-09-PLAN.md"
  - ".planning/phases/03-area-shop-list-store-chooser/03-09-SUMMARY.md"
  - ".planning/phases/03-area-shop-list-store-chooser/03-10-PLAN.md"
  - ".planning/phases/03-area-shop-list-store-chooser/03-10-SUMMARY.md"
  - ".planning/phases/03-area-shop-list-store-chooser/03-11-PLAN.md"
  - ".planning/phases/03-area-shop-list-store-chooser/03-11-SUMMARY.md"
  - ".planning/phases/03-area-shop-list-store-chooser/03-UI-SPEC.md"
  - "src/App.tsx"
  - "src/components/AreaPicker.tsx"
  - "src/components/Onboarding.tsx"
  - "src/components/Settings.tsx"
  - "src/components/ShoppingList.tsx"
  - "src/components/StoreChooser.tsx"
  - "src/components/WeekPlan.tsx"
  - "src/lib/display.ts"
  - "src/lib/shops.ts"
  - "src/styles.css"
  - "tests/app.test.tsx"
  - "tests/areapicker.test.tsx"
  - "tests/display.test.ts"
  - "tests/onboarding.test.tsx"
  - "tests/settings.test.tsx"
  - "tests/shoppinglist.test.tsx"
  - "tests/shops.test.ts"
  - "tests/storechooser.test.tsx"
  - "tests/weekplan.test.tsx"
covered_digest: "v4:sha256:0577804b5a6febdfb2fecdb20c2fa18a612e12e171c6fc4087a7d67522e87d82"
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: human_needed
  previous_score: 21/21
  gaps_closed:
    - "G-03-5 / D-COPY — visible 'Search by postcode or town' capability line, placeholder and demoted leading-zero tip with correct DOM hierarchy (plan 03-07)"
    - "G-03-6 / D-PUNCT — exactly one space after every comma at the display boundary, including lowercase-only labels, across visual/aria/clipboard (plan 03-08)"
    - "G-03-7 / D-TOGGLE — 'Shops in your area' gated on explicit area entry; one derived Select all shops / Clear all selection toggle with aria-pressed (plan 03-09)"
    - "G-03-9 / D-TABLE2 — sticky Day header, suggested meal times in slot headers, selected cheat CTA, concise daily kcal and explained roll-up status legend (plan 03-10)"
    - "G-03-8 / G-03-10 / D-COVERAGE — honest unselected-options copy, up-to-2-best-covered-shops disclosure and coverage-aware empty state; PREMISES_PER_DISTRICT=2 and generated snapshot unchanged, DATA-03 targeted expansion deferred to v2 (plan 03-11)"
  gaps_remaining: []
  regressions: []
human_verification:
  - test: "Visual backstop — visible dual-mode area-field hierarchy (G-03-5 / 03-07 D1): in a real browser, open Onboarding and Settings and read the Grocery area field before typing."
    expected: "'Search by postcode or town' reads as the primary instruction above the input, the 'e.g. 01000 or Batu Pahat' placeholder is visible, and the leading-zero tip is visibly secondary — the mixed-up hierarchy the user reported is resolved."
    why_human: "The regression test proves the copy is in the default DOM and precedes the input (compareDocumentPosition), but visual prominence and readable hierarchy as perceived by a sighted user require a browser eye (plan 03-07 D1, human_judgment: true)."
  - test: "Visual backstop — single bulk-toggle pressed state (03-09 D5): in a real browser, select all shops and inspect the toggle button, then clear and inspect again."
    expected: "The selected-state border/tint (#1b5e20 / #f1f8e9) appears only when every listed shop is selected, with no layout shift, and the focus ring remains visible."
    why_human: "aria-pressed and the click payload are asserted in tests/storechooser.test.tsx, but computed CSS colour/border rendering is a visual-affordance judgment no DOM test makes (plan 03-09 D5, human_judgment: true)."
  - test: "Visual backstop — weekly table narrow-width stickiness and print (03-10 D2 / 03-06 D3): in a real browser narrow the viewport below 44rem, scroll the table horizontally, then print/preview."
    expected: "The 'Day' column header stays pinned above the sticky day cells, all four meal slots stay column-aligned, and print output is unchanged."
    why_human: "jsdom does not lay out CSS. Sticky thead positioning, horizontal scroll and print output are browser-rendering behaviours; only the CSS rule and DOM structure can be asserted programmatically (plan 03-10 D2, human_judgment: true)."
  - test: "Visual backstop — cheat-bucket selected state (03-10 D4): in a real browser click a quick-log bucket and inspect its border/tint, then type a custom kcal value."
    expected: "Exactly the clicked bucket shows the #1b5e20 border + #f1f8e9 tint with no 2px layout shift; a custom value leaves all three unpressed."
    why_human: "aria-pressed and the selected class are asserted in tests/weekplan.test.tsx, but colour/border rendering and layout stability are visual judgments (plan 03-10 D4, human_judgment: true)."
  - test: "UX judgment — coverage/selection copy honesty (03-11 D7, plus 03-07 D4 / 03-09 D6 / 03-11 D4 contract review): at zero selected, read the chooser's instruction, coverage disclosure and empty state; review the approved 02/03-UI-SPEC copy rows and pending checker sign-off boxes."
    expected: "The wording clearly dispels 'are these just suggestions?' and 'why only two shops?' without blaming the area choice; the UI-SPEC copy rows match the shipped text and the checker sign-off boxes are reviewed."
    why_human: "Tests prove the exact phrases are present and placed before the first checkbox, but whether the wording reads as honest/explanatory to a user and whether the contract is correctly worded/enforceable are human UX/contract judgments (human_judgment: true)."
  - test: "MVP user-flow walk-through re-run in a real browser (UAT test 4/7): fresh app → type a Grocery area query and press Enter → choose a result row → see the revealed shops section → tick shops → observe the live count → toggle all/clear → change area → confirm reset; optionally reload."
    expected: "Enter keeps the form, query and (still hidden) chooser intact with no navigation; the chooser appears only after explicit area selection; one toggle handles all/none with the correct label; selection starts empty, updates live, resets on area change and never returns after reload."
    why_human: "MVP mode requires the complete user flow observed end to end. Green isolated DOM tests are not a substitute, and the round-2 visibility gate + single toggle changed the flow after the earlier UAT pass."
---

# Phase 03: Area Shop List & Store Chooser — Verification Report

**Phase Goal (ROADMAP):** After choosing an area, users can see its real shops and pick exactly which ones will price their basket.
**MVP user story used (validated `true` by `user-story.validate`; restated in all 11 PLANs with no new scope):** As a user who has just chosen a grocery area, I want to see every real shop in that area and tick the ones I actually visit, so that my grocery list will later be priced only from those shops.
**Verified:** 2026-11-30T07:52:55Z
**Status:** `human_needed` — all automated must-haves pass (36/36); human sign-off remains for round-2 visual/UX backstops and the final MVP flow. No goal-blocking gaps, no blockers.
**Re-verification:** Yes — after round-2 UAT gap closure of G-03-5 through G-03-10 by plans 03-07 … 03-11. Prior sign-off (G-03-4) is regression-checked below.

> Goal-format note: the ROADMAP goal string fails the centralized `user-story.validate` check (`valid: false`) while the story restated in the PLANs passes (`valid: true`). Verification uses the validated story, consistent with the initial pass. Aligning the ROADMAP string with `/gsd-mvp-phase 03` is recommended but not goal-blocking.

## User Flow Coverage (MVP mode)

User story: «As a user who has just chosen a grocery area, I want to see every real shop in that area and tick the ones I actually visit, so that my grocery list will later be priced only from those shops.»

| Step | Expected | Evidence | Status |
|------|----------|----------|--------|
| Open / fresh onboarding | Area field shows visible dual-mode capability line + placeholder; "Shops in your area" section hidden | `AreaPicker.tsx:17-18,78-89`; `Onboarding.tsx:56-57,143`; `tests/areapicker.test.tsx:51-66`; `tests/onboarding.test.tsx:116-118` | ✓ |
| Enter in search (context-loss guard) | Enter while typing stays on the form with query intact; no navigation | `AreaPicker.tsx:68-72,85`; `tests/areapicker.test.tsx:126-144`; `tests/onboarding.test.tsx:141-160` | ✓ |
| Choose an area (row click / row Enter) | `areaEntered` set; chooser revealed; shops resolved from `premiseCodes` | `Onboarding.tsx:84-92,143`; `Settings.tsx:83-88,149-155`; `shops.ts:46-56`; `tests/onboarding.test.tsx:119-123`; `tests/settings.test.tsx:211-214` | ✓ |
| Tick shops / live count | Native labelled checkbox toggles; count reads 0/1/N; copy says rows are unselected options | `StoreChooser.tsx:13-16,36-52,87-97`; `tests/storechooser.test.tsx:76-115,117-132` | ✓ |
| Select all / clear | One toggle button flips label + aria-pressed; emits all codes or `[]` | `StoreChooser.tsx:36-38,64-72`; `tests/storechooser.test.tsx:134-168` | ✓ |
| Change area / reset | Previous selection cleared in both hosts; chooser stays visible with new shops | `Onboarding.tsx:84-92`; `Settings.tsx:83-88`; named tests green | ✓ |
| See the week plan | Seven-day table: sticky Day header, timed slot headers, selected cheat bucket, concise kcal, explained roll-up | `WeekPlan.tsx:13-18,120,141-243`; `styles.css:426-433,338-341`; `tests/weekplan.test.tsx:46-92,154-170` | ✓ |
| Outcome (selection available for later pricing) | Codes held in App React state only; absent from persisted payload and reload (2-shop cap disclosed honestly, unchanged) | `App.tsx:29-30,48-51,82-94`; `StoreChooser.tsx:15-16,17-19`; `tests/app.test.tsx:165-245`; `scripts/refresh-data.mjs:57` | ✓ |

User-flow coverage is complete at the code/DOM level. The interactive walk-through itself remains under Human Verification Required (MVP rule: a green unit suite is not a substitute).

## Goal Achievement

### Observable Truths

Dedup note: the four ROADMAP success criteria are non-negotiable and kept verbatim (rows 1–4). PLAN 01–03 truths that restate them were merged into those rows; gap-closure truths from plans 04–06 are rows 19–21 (regression-checked this pass), and the 15 round-2 truths from plans 07–11 are rows 22–36. Total: 21 consolidated prior truths + 15 round-2 truths = 36.

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | User can see every shop in the chosen area with premise name and address before committing a selection (ROADMAP SC1; merges PLAN 01 T1, PLAN 02 T2 population half) | ✓ VERIFIED | Regression: `shopsForArea` resolves area `premiseCodes` (`shops.ts:46-56`); title-cased rows (`StoreChooser.tsx:90-96`); `tests/shops.test.ts` + `tests/storechooser.test.tsx:76-97` green |
| 2 | User can multi-select stores from that list and sees a live count (ROADMAP SC2; merges PLAN 02 T3) | ✓ VERIFIED | Regression: native checkboxes + `role="status"` count (`StoreChooser.tsx:51-53,87-93`); `tests/storechooser.test.tsx:99-115` asserts 0/1/N |
| 3 | User can select all shops or clear the selection in one action (ROADMAP SC3; merges PLAN 01 T4, PLAN 02 T5) | ✓ VERIFIED | Regression: single derived toggle emits `shops.map(code)` / `[]` (`StoreChooser.tsx:36-38,64-72`); `tests/storechooser.test.tsx:134-168` asserts exact payloads (one button) |
| 4 | Shop list is scoped to the chosen area with state/district context, not a nationwide catalog (ROADMAP SC4 per D-02) | ✓ VERIFIED | Regression: key-based `premiseCodes` lookup with no widening branch (`shops.ts:28-56`); `tests/shops.test.ts`; area context from Phase 2 picker, D-02 forbids per-row labels |
| 5 | Each row is a native checkbox labelled `Select {premise} — {address}`; label click toggles only that shop, count beside heading (D-06) | ✓ VERIFIED | Regression: `htmlFor` + aria-label + text spans (`StoreChooser.tsx:87-97`); `tests/storechooser.test.tsx:76-97,169-189` |
| 6 | No shop selected on first area choice; changing the area clears the previous selection (D-07, D-08) | ✓ VERIFIED | Regression: `onSelectionChange([])` in `selectArea` (`Onboarding.tsx:84-92`, `Settings.tsx:83-88`); named tests green |
| 7 | Chosen codes live only in App React state; no selection field in localStorage; v2 shape and STATE_VERSION unchanged (D-04) | ✓ VERIFIED | Regression: `App.tsx:29-30,48-51`; `storage.ts:3-4` (`STATE_VERSION = 2`); git log shows no storage change this phase; `tests/app.test.tsx:165-221` |
| 8 | UI states handled synchronously: empty, populated, zero-one-many, partial skip, defensive error copy, 18rem cap, long-text wrap; loading dismissed (UI-SPEC § UI Considerations) | ✓ VERIFIED | Regression: branches in `StoreChooser.tsx:54-103`; cap/wrap in `styles.css:211-271`; no fetch/spinner path. Visual effect remains a human backstop |
| 9 | No fetch, geocoder, map/GPS or new runtime dependency on the path | ✓ VERIFIED | Regression: grep over phase source returns zero matches for `fetch(`/`geocod`/`navigator.geolocation`; runtime deps still react + react-dom |
| 10 | Empty state renders "No shops found in this area" + coverage-aware next step, never a blank panel or raw error (D-03) | ✓ VERIFIED | Regression: `StoreChooser.tsx:12,17-19,56-60`; `tests/storechooser.test.tsx:47-73` (revised empty-state copy asserted) |
| 11 | Partial resolution keeps all surviving rows; defensive throw yields documented `role="alert"` copy with no raw exception text | ✓ VERIFIED | Regression: skip-unknown + dedupe (`shops.ts:28-38`); `safeShops` try/catch (`StoreChooser.tsx:23-30`); `tests/storechooser.test.tsx:190-229` |
| 12 | 18rem capped scroll, 44px row target, #1b5e20 selected border, #f1f8e9 tint, #ff8f00 focus ring, `overflow-wrap: anywhere` match UI-SPEC with no off-scale token | ✓ VERIFIED | Regression: `styles.css:211-278` contains every named rule; visual appearance previously signed off as pass in `03-UAT.md` tests 1–3 |
| 13 | Settings renders the chooser inline after its AreaPicker; both hosts expose the same list/multi-select (D-05) | ✓ VERIFIED | Regression: `Settings.tsx:148-155`; `App.tsx:112-118`; `tests/settings.test.tsx:202-214` |
| 14 | Changing area in Settings clears ephemeral selection; persistence only on submit/confirm (D-08) | ✓ VERIFIED | Regression: `Settings.tsx:83-88,99-107`; `tests/settings.test.tsx:250-282` (WR-01 cancel caveat is documented non-blocking) |
| 15 | Selection never enters the draft Profile or saved AppState; no `selectedCodes`/`shops` key; STATE_VERSION stays 2 (D-04) | ✓ VERIFIED | Regression: `tests/settings.test.tsx:245-247,279-281`; `tests/app.test.tsx:192-221`; `storage.ts:4` |
| 16 | After a simulated reload the chosen shop set is not restored (D-04) | ✓ VERIFIED | Regression: named test "restores no checked shop after a simulated reload without submit" passes (`tests/app.test.tsx:230-245`); `App.tsx:30` initializes `[]` |
| 17 | Settings provenance block, area-change confirmation dialog and save/regeneration flow unchanged | ✓ VERIFIED | Regression: `Settings.tsx:175-201`; `tests/settings.test.tsx:263-282` asserts `catalog.note` + `data.meta.license` after confirm |
| 18 | No runtime network call, map/GPS, new dependency or store-selection persistence introduced | ✓ VERIFIED | Regression: same evidence as #7/#9; `git status` clean, `package.json` unchanged; no selection key in any persist payload |
| 19 | **G-03-4 / D-ENTER:** Enter in the Grocery area search does not submit the host form; user stays with typed query and fields intact; result-row Enter/click and explicit submit still work in both hosts (plan 03-04) | ✓ VERIFIED | Regression: `AreaPicker.tsx:54-72,85` `onSearchKeyDown` guards Enter, result-row `onRowKeyDown` unchanged; `tests/areapicker.test.tsx:126-144` + `tests/onboarding.test.tsx:141-160` green. Real-browser symptom is a human backstop |
| 20 | **G-03-4 / D-CAPS:** Store names, addresses, item names, town labels render in readable title case in visual text, accessible names and clipboard; generated JSON, search results, persisted labels, prices, units and provenance stay verbatim (plan 03-05) | ✓ VERIFIED | Regression: `display.ts:20-26` pure idempotent formatter; wired in `StoreChooser.tsx:1,90,95-96`, `ShoppingList.tsx:3,22-29,82-86,104`, `AreaPicker.tsx:4,117`; `tests/display.test.ts`, `tests/areapicker.test.tsx:146-160` green; no CSS `text-transform` or runtime uppercase of generated data. Visual readability is a human backstop |
| 21 | **G-03-4 / D-TABLE:** Seven-day plan is a semantic table (days as rows, four meal slots as columns); cheat row keeps input/buckets/`role="status"`; narrow viewports scroll with sticky day column; print unchanged (plan 03-06) | ✓ VERIFIED | Regression: `WeekPlan.tsx:141-222` `<table class="week-table">`, six `scope="col"` headers, seven `scope="row"` headers, `colSpan={5}` cheat cell; `styles.css:438-455` scroll container + sticky row headers; `tests/weekplan.test.tsx:33-70`, `tests/app.test.tsx:38` green. Narrow-width/print behaviour remains a human backstop |
| 22 | **03-07 T1:** Before any search a sighted user sees an explicit "Search by postcode or town" capability line above the grocery-area input, not only in an aria-label or after a failed search | ✓ VERIFIED | `AreaPicker.tsx:17,78` renders `CAPABILITY_COPY` as `.area-picker__capability` before the input; `tests/areapicker.test.tsx:51-66` asserts presence + DOM order (compareDocumentPosition). Visual prominence is human item #1 |
| 23 | **03-07 T2:** The input carries a placeholder example and the leading-zero tip is visibly secondary to the dual-mode capability statement | ✓ VERIFIED | `AreaPicker.tsx:18,86` `placeholder="e.g. 01000 or Batu Pahat"`; `:16,89` tip moved after field as `.area-picker__tip`; `styles.css:105-115` primary 1rem/600 vs de-emphasised 0.9rem; test asserts placeholder matches `\d{5}` and `[A-Za-z]` and tip persists (`areapicker.test.tsx:58-63`) |
| 24 | **03-07 T3:** DOM order reads label → capability → input → secondary tip → count/empty/error; existing aria-label and Enter-guard behaviour unchanged | ✓ VERIFIED | `AreaPicker.tsx:77-97` matches that order; `tests/areapicker.test.tsx:51-66` proves capability precedes input, tip present, `getByLabelText('Search area by postcode or town')` still resolves, and `:126-144` proves Enter guard intact |
| 25 | **03-08 T1:** Every rendered PriceCatcher-derived address inserts exactly one space after each comma, including addresses with no uppercase letter | ✓ VERIFIED | `display.ts:18,21-25` `normalizeCommaSpacing` (`/,\s*/` → `', '`) applied before the uppercase early return; `tests/display.test.ts:51-73` asserts no bare comma, unchanged comma count/digits/separators; lowercase-only case at `:96-99` |
| 26 | **03-08 T2:** Visual text, accessible names and copied clipboard text inherit the same comma spacing through one pure display formatter | ✓ VERIFIED | `StoreChooser.tsx:90,95-96`, `ShoppingList.tsx:22-23,28,82-86,104`, `AreaPicker.tsx:117` all call `titleCaseLabel`; `tests/shoppinglist.test.tsx:149-180` proves rendered address cell and `navigator.clipboard.writeText` payload both carry the spacing; no component edits needed |
| 27 | **03-08 T3:** Digit runs, hyphens, other separators, acronym casing, idempotence and all source data stay unchanged | ✓ VERIFIED | `tests/display.test.ts:51-73,86-94` asserts separator/digit/hyphen preservation + idempotence on snapshot-derived fixtures; git log confirms `src/data/generated/*.json`, `areas.ts`, `storage.ts`, `refresh-data.mjs` untouched this phase |
| 28 | **03-09 T1:** "Shops in your area" section appears only after the user has explicitly chosen a grocery area in Onboarding or Settings | ✓ VERIFIED | `Onboarding.tsx:57,86,143` and `Settings.tsx:58,85,149-155` set transient `areaEntered` only in `selectArea` and gate `<StoreChooser>`; `tests/onboarding.test.tsx:116-123,163-164` + `tests/settings.test.tsx:211-214` assert hidden before entry, visible after explicit row click (behavioral tests) |
| 29 | **03-09 T2:** Bulk selection is one button labelled "Select all shops" until every listed shop is selected, then "Clear all selection", with aria-pressed reflecting that derived state | ✓ VERIFIED | `StoreChooser.tsx:36-38,64-72` derives `allSelected` from listed shops vs `selectedCodes`, drives `bulkLabel`, `aria-pressed` and the click payload; `tests/storechooser.test.tsx:134-168` asserts one button, both labels, both pressed states and exact all/empty payloads, plus partial-selection case |
| 30 | **03-09 T3:** Selection payloads, live count, area-change reset, ephemerality and all submit/confirm flows behave exactly as before | ✓ VERIFIED | Regression: no change to `onSelectionChange` payloads or App/Settings persistence; `tests/storechooser.test.tsx:99-115,169-245`, `tests/onboarding.test.tsx`, `tests/settings.test.tsx`, `tests/app.test.tsx:165-245` all green; `storage.ts` and generated JSON absent from diff |
| 31 | **03-10 T1:** At narrow widths the "Day" column header stays visible while horizontal scrolling, matching the pinned day cells | ✓ VERIFIED (code) | `WeekPlan.tsx:145` first `<th scope="col">Day</th>`; `styles.css:426-433` `.week-table thead th[scope='col']:first-child { position: sticky; left: 0; z-index: 2 }` above `.week-table th[scope='row']` z-index 1 (`:451-455`); `.week-table-scroll` overflow-x auto (`:438-443`). Rendered stickiness is human item #3 |
| 32 | **03-10 T2:** Meal-slot column headers carry suggested times and the cheat-day CTA shows an unambiguous selected state via aria-pressed and styling | ✓ VERIFIED | `WeekPlan.tsx:13-18` `SLOT_TIME` map, `:146` timed headers; `tests/weekplan.test.tsx:46-56` asserts exact `['Day','Breakfast (8-10am)','Lunch (12-2pm)','Dinner (7-9pm)','Supper (light)','Daily kcal']`; `:120,182-183` derived `activeBucket` + aria-pressed + selected class; `tests/weekplan.test.tsx:71-92` asserts only the clicked bucket pressed and custom value clears all. Visual styling is human item #4 |
| 33 | **03-10 T3:** The daily kcal cell is concise and the weekly roll-up states its purpose and defines each status tag including "Under" | ✓ VERIFIED | `WeekPlan.tsx:214` bare `{planned.totalKcal}`; `tests/weekplan.test.tsx:65` asserts exact cell text; `:225-237` purpose sentence + `Met = within 1% … Over = more than 1% above … Under = more than 1% below your weekly budget.` legend matching `weeklyStatus()` ±1%; `tests/weekplan.test.tsx:154-170` asserts purpose, "more than 1% below" and status-pill-scoped Met/Over/Under; `.day-kcal` rule removed from CSS |
| 34 | **03-11 T1:** With zero selected, the chooser visibly says the listed rows are unselected options the user ticks, not suggestions or a current-shops display | ✓ VERIFIED | `StoreChooser.tsx:13-14,63` static `SELECTION_HINT` rendered between count and toggle; `tests/storechooser.test.tsx:117-132` asserts `/unselected options/i` present and precedes the first checkbox (compareDocumentPosition) |
| 35 | **03-11 T2:** The chooser discloses that the offline snapshot contains up to two best-covered shops per area, and the empty state explains coverage instead of blaming the user's choice | ✓ VERIFIED | `StoreChooser.tsx:15-16,73` `COVERAGE_NOTE` before the list; `:17-19,57-60` revised `EMPTY_BODY` names the cap and suggests a nearby town/district; `tests/storechooser.test.tsx:47-73,117-132` asserts both phrases and placement; `03-UI-SPEC.md:84-89` records the copy rows |
| 36 | **03-11 T3:** The build-time cap and generated snapshot are untouched; targeted expansion is recorded as a deferred v2 option, not implemented | ✓ VERIFIED | `scripts/refresh-data.mjs:57` still `PREMISES_PER_DISTRICT = 2` (`:250-251` slice unchanged); git log confirms no commit touching generated JSON, storage, pipeline or package.json this phase; `STATE.md:141,157-159` records DATA-03 targeted expansion deferred to v2; no fetch/pagination/display limit added |

**Score:** 36/36 truths verified (0 behavior-unverified, 0 overrides applied). All behavior-dependent round-2 state transitions (visibility gate, single-toggle state, aria-pressed bucket) have passing named behavioral tests.

### Deferred Items

None — no failed truth was moved to a later phase. `PREMISES_PER_DISTRICT = 2` and the 2-shop coverage are a ruled-on v1 policy closed honestly by disclosure copy (truth #35); DATA-03 targeted expansion is explicitly a **v2/next-milestone** item in `STATE.md:157-159`, not a later phase of this milestone. BASKET-01/02 (Phase 4) and STORE-03/04 remain out of this phase's contract by design.

### Advisory (New Scope, Unevidenced)

None — no new-scope blocker was downgraded during this re-verification. The code-review finding WR-01 (Settings cancel does not restore a cleared selection) is a carried-forward, documented, non-blocking warning from `03-REVIEW-DISPOSITION.md` (selection is ephemeral by D-04/D-08); it predates the round-2 gap-closure round and is explicitly "open, none blocking phase completion." IN-01 (brittle `JSON.stringify` assertion) remains info-only. Neither is a new regression from this round.

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|--------|
| `src/lib/shops.ts` | Pure premise-code resolution | ✓ VERIFIED | L1/L2/L3 pass; exports `shopsForCodes`, `shopsForArea` |
| `src/components/StoreChooser.tsx` | Gated inline multi-select, single toggle, honest copy | ✓ VERIFIED | `areaEntered` gate in hosts; one `aria-pressed` toggle; SELECTION_HINT/COVERAGE_NOTE; title-cased rows |
| `src/components/AreaPicker.tsx` | Visible capability copy, placeholder, demoted tip, Enter guard | ✓ VERIFIED | `CAPABILITY_COPY`, `PLACEHOLDER_COPY`, `.area-picker__tip`, `onSearchKeyDown` |
| `src/lib/display.ts` | Pure formatter with comma normalization | ✓ VERIFIED | 26 lines; `normalizeCommaSpacing` before uppercase guard; zero imports |
| `src/components/Onboarding.tsx` | Area-entry gate + reset | ✓ VERIFIED | `areaEntered` L57/86/143; `onSelectionChange([])` L91 |
| `src/components/Settings.tsx` | Draft host gate + reset | ✓ VERIFIED | `areaEntered` L58/85/149-155; provenance/confirm intact |
| `src/components/WeekPlan.tsx` | Semantic table with clarity fixes | ✓ VERIFIED | `SLOT_TIME`, sticky Day header cell, `activeBucket`, concise kcal, roll-up legend |
| `src/components/ShoppingList.tsx` | Title-cased + comma-spaced text/aria/clipboard | ✓ VERIFIED | L3,22-29,82-86,104 |
| `src/App.tsx` | Ephemeral selectedCodes, no persistence | ✓ VERIFIED | L30 state; L92/L116 forwarded; persist payloads unchanged |
| `src/styles.css` | Approved-token chooser/table/bucket CSS | ✓ VERIFIED | capability L105-115; toggle pressed L253-257; bucket pressed L338-341; sticky thead L426-433 |
| `scripts/refresh-data.mjs` | Cap unchanged | ✓ VERIFIED | `PREMISES_PER_DISTRICT = 2` (L57); no diff this phase |
| `.planning/STATE.md` | DATA-03 deferred v2 | ✓ VERIFIED | L141,157-159 |
| `tests/areapicker.test.tsx` | Visible copy/DOM order + Enter guard + title case | ✓ VERIFIED | L51-66,126-160; 0 skipped |
| `tests/display.test.ts` | Formatter comma spacing + idempotence | ✓ VERIFIED | L51-73,86-99; 0 skipped |
| `tests/storechooser.test.tsx` | Toggle + coverage copy + full contract | ✓ VERIFIED | L76-245; 0 skipped |
| `tests/weekplan.test.tsx` | Headers, buckets, kcal, legend, roll-up | ✓ VERIFIED | L33-196; 0 skipped |
| `tests/shoppinglist.test.tsx` | Display + clipboard comma spacing | ✓ VERIFIED | L149-180; 0 skipped |
| `tests/onboarding.test.tsx` / `tests/settings.test.tsx` / `tests/app.test.tsx` | Gating, reset, ephemerality, no restore | ✓ VERIFIED | named tests green; 0 skipped |
| `tests/shops.test.ts` | Resolution invariants | ✓ VERIFIED | data-derived fixtures |

`verify.artifacts` returned `all_passed: true` for plans 01–02, 04–11. Plan 03 flags `tests/settings.test.tsx` "Missing pattern: Clear selection" — verb false positive: the literal two-button label was intentionally replaced by "Clear all selection" in plan 09; the file (283 lines) still proves its declared `provides` claim (inline placement L202-214, selection isolation L245-247, area-change reset L258, provenance/confirm L263-282), and the exact bulk payloads are asserted in `tests/storechooser.test.tsx:134-168`. No implementation gap.

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| StoreChooser.tsx | shops.ts | `shopsForArea` inside try/catch | ✓ WIRED | verb verified (plan 01) |
| Onboarding.tsx | StoreChooser.tsx | `areaEntered && <StoreChooser …>` | ✓ WIRED | verb verified (plan 09, 3/3) |
| App.tsx | Onboarding.tsx / Settings.tsx | controlled selection props | ✓ WIRED | verb verified (plans 01/03) |
| shops.ts | areas.json → prices.json | key → premiseCodes → premise rows | ✓ WIRED | verb verified (plan 01) |
| Settings.tsx | StoreChooser.tsx | same area-entry gate + reset | ✓ WIRED | verb verified (plan 09) |
| App.tsx | Settings.tsx | forwards same pair, no persist field | ✓ WIRED | verb verified (plan 03) |
| app.test.tsx | storage.ts | no setItem / exact keys / no restore | ✓ WIRED | verb verified (plan 03) |
| AreaPicker.tsx | Onboarding.tsx / Settings.tsx | search-input Enter guard stops implicit submit | ✓ WIRED | verb verified (plan 04, 3/3) |
| areapicker.test.tsx | AreaPicker.tsx | form-wrapped regression + visible copy | ✓ WIRED (manual) | plan 07 verb quoted-pattern false negative; `getByText('Search by postcode or town')` at L53 confirmed |
| StoreChooser/ShoppingList/AreaPicker | display.ts | import + apply `titleCaseLabel` | ✓ WIRED | verb verified (plans 05/08) |
| display.ts | prices.json | reads no data — pure render-boundary transform | ✓ WIRED (manual) | verb looked for literal "pure"; zero imports/data access confirmed |
| display.ts | tests/shoppinglist.test.tsx | one formatter propagates to clipboard via `asText` | ✓ WIRED (manual) | verb "asText" pattern missed; `asText` at `ShoppingList.tsx:13,60`, clipboard assertions at `shoppinglist.test.tsx:149-180` confirmed |
| WeekPlan.tsx | styles.css | sticky thead + selected bucket rules | ✓ WIRED | verb verified (plan 10, 3/3) |
| weekplan.test.tsx / app.test.tsx | WeekPlan.tsx | row/header/bucket assertions | ✓ WIRED (manual) | verb quoted-pattern false negatives; `getByRole('rowheader'…)` at `weekplan.test.tsx:39,41,58`, `closest('tr')` at `app.test.tsx:38` confirmed |
| storechooser.test.tsx | StoreChooser.tsx | checkbox/copy/toggle assertions | ✓ WIRED (manual) | plan 02 verb invalid-RE2 pattern; `getByRole('checkbox'…)` at L78-83 confirmed |
| StoreChooser.tsx | tests/storechooser.test.tsx | `unselected options` / `aria-pressed` contract | ✓ WIRED | verb verified (plans 09/11, 3/3 each) |
| STATE.md | REQUIREMENTS.md | DATA-03 targeted expansion deferred v2 | ✓ WIRED | verb verified (plan 11) |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|---------------|--------|--------------------|--------|
| `src/lib/shops.ts` | `premiseByCode` | Static import `prices.json`, keyed by premiseCode | Yes — real premise rows | ✓ FLOWING |
| `src/components/StoreChooser.tsx` | `shops` / `count` / `allSelected` | `shopsForArea(area)` → bundled JSON; derived from controlled `selectedCodes` | Yes — no static fallback shown as shops | ✓ FLOWING |
| `src/lib/display.ts` | `titleCaseLabel` return | Pure transform of caller-supplied snapshot string (comma spacing + casing) | Yes — display-only, raw data untouched | ✓ FLOWING |
| `src/App.tsx` | `selectedCodes` | Checkbox/toggle → `onSelectionChange` → App `useState` | Yes — live React state, deliberately not persisted (D-04) | ✓ FLOWING |
| `src/components/WeekPlan.tsx` | `activeBucket` | Derived from `loggedKcal` → `aria-pressed`/class | Yes — no new state; custom value matches none | ✓ FLOWING |
| `src/components/WeekPlan.tsx` | `viewPlan` / `cheatLog` | Planner output + cheat logging → `onChange` → App state | Yes — roll-up/status math unchanged | ✓ FLOWING |
| Persisted AppState | `version/profile/budget/plan/basket/cheatLog` | `persist()` → `saveState` only on submit/confirm | Yes — exact six-key shape asserted; selection excluded | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Whole suite (run once) | `npm test` | 21 files / **198 tests passed**, exit 0 | ✓ PASS |
| Strict type-check + PWA bundle (run once) | `npm run build` | `tsc -b && vite build` exit 0; only pre-existing >500 kB advisory | ✓ PASS |
| Visible copy + DOM hierarchy (03-07) | `tests/areapicker.test.tsx` "states both search modes visibly above the input…" | passes within full suite | ✓ PASS |
| Enter guard (03-04, regression) | `tests/areapicker.test.tsx:126` + `tests/onboarding.test.tsx:141` | pass within full suite | ✓ PASS |
| Comma spacing + lowercase case (03-08) | `tests/display.test.ts:51` + `:96` | pass within full suite | ✓ PASS |
| Clipboard/visual comma propagation (03-08) | `tests/shoppinglist.test.tsx:149` | passes within full suite | ✓ PASS |
| Area-entry visibility gate (03-09) | `tests/onboarding.test.tsx:116-123` + `tests/settings.test.tsx:211-214` | pass within full suite | ✓ PASS |
| Single toggle label/pressed/payload (03-09) | `tests/storechooser.test.tsx:134` + `:158` | pass within full suite | ✓ PASS |
| Timed headers + concise kcal (03-10) | `tests/weekplan.test.tsx:46` | passes within full suite | ✓ PASS |
| Selected cheat bucket / custom clears (03-10) | `tests/weekplan.test.tsx:71` | passes within full suite | ✓ PASS |
| Roll-up purpose + legend + status (03-10) | `tests/weekplan.test.tsx:154` | passes within full suite | ✓ PASS |
| Coverage/selection copy placement (03-11) | `tests/storechooser.test.tsx:117` | passes within full suite | ✓ PASS |
| No restore after reload (App, regression) | `tests/app.test.tsx` "restores no checked shop after a simulated reload…" | passes within full suite | ✓ PASS |

### Probe Execution

SKIPPED — the phase declares no probes (grep of all PLANs/SUMMARYs found no `probe-*.sh` paths) and no conventional `scripts/*/tests/probe-*.sh` file exists.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|-------------|-------------|--------|----------|
| STORE-01 | 03-01 … 03-11 (all) | See shops in chosen area with premise name/address before committing | ✓ SATISFIED | `shops.ts` premiseCodes resolution; title-cased, comma-spaced chooser rows; visible dual-mode copy; area-entry gate; coverage disclosure; `tests/shops.test.ts`, `tests/storechooser.test.tsx`, `tests/areapicker.test.tsx`; ROADMAP SC1/SC4 |
| STORE-02 | 03-01 … 03-11 (all) | Multi-select with select-all/none and visible selected count | ✓ SATISFIED | `StoreChooser.tsx:36-72,87-97` single toggle + live count; `tests/storechooser.test.tsx:99-168`; `tests/app.test.tsx:165-245`; ROADMAP SC2/SC3 |

Orphan check: `REQUIREMENTS.md` maps exactly STORE-01 and STORE-02 to Phase 3; both declared in all 11 plans. No orphaned requirements.

### Decision Coverage

`check.decision-coverage-verify` → 8 trackable CONTEXT.md decisions, 8 honored, 0 not honored: "All trackable CONTEXT.md decisions are honored by shipped artifacts." Non-blocking gate. The D-02 / ROADMAP-SC4 conflict remains resolved as scoping (not per-row labels), reflected in truth #4.

### Test Quality Audit

| Test File | Linked Req | Active | Skipped | Circular | Assertion Level | Verdict |
|-----------|-----------|--------|---------|----------|-----------------|---------|
| `tests/shops.test.ts` | STORE-01 | 5 | 0 | none | value + invariant | PASS |
| `tests/display.test.ts` | STORE-01 | 7 | 0 | none | value + idempotence | PASS |
| `tests/areapicker.test.tsx` | STORE-01/02 | 10 | 0 | none | behavioral + value | PASS |
| `tests/storechooser.test.tsx` | STORE-02 | 12 | 0 | none | value + behavioral | PASS |
| `tests/onboarding.test.tsx` | STORE-02 | 10 | 0 | none | behavioral | PASS |
| `tests/settings.test.tsx` | STORE-02 | 12 | 0 | none | value + behavioral | PASS |
| `tests/weekplan.test.tsx` | STORE-02 | 10 | 0 | none | value + behavioral | PASS |
| `tests/shoppinglist.test.tsx` | STORE-02 | 10 | 0 | none | value + behavioral | PASS |
| `tests/app.test.tsx` | STORE-02 | 8 | 0 | none | value + behavioral | PASS |

Disabled tests on requirements: 0. Circular patterns: 0 (no fixture-writing scripts; grep for `writeFileSync`/`fs.write` in tests returned nothing). Fixtures derive from the committed `areas.json`/`prices.json` snapshot (external provenance). Assertion strength meets value/behavioral level for every linked requirement (e.g. exact header arrays, exact toggle payloads, compareDocumentPosition ordering, status-pill-scoped roll-up assertions). No BLOCKERs. Caveat: the jsdom Enter-guard and sticky-header tests assert wired contracts/CSS source, not real-browser implicit submission or computed sticky layout (routed to human verification).

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| `src/components/AreaPicker.tsx` | 18,86 | `PLACEHOLDER_COPY` constant / `placeholder=` attribute | ℹ️ Info | Legitimate input placeholder example required by 03-07, not a placeholder implementation |
| `src/components/WeekPlan.tsx` | 153 | `if (!planned) return null` | ℹ️ Info | Defensive skip for a missing day inside `.map`; all seven planned days render |
| `src/components/Settings.tsx` | 104 | `if (pending === null) return` | ℹ️ Info | Legitimate guard in `confirm`; not an empty implementation |
| `tests/storechooser.test.tsx` / `tests/settings.test.tsx` | — | accessible-name expectations trimmed for trailing comma space | ℹ️ Info | Intentional DOM whitespace normalization from 03-08, not a masked assertion |
| `tests/app.test.tsx` | 208 | `JSON.stringify(state)` assertion | ⚠️ Warning (IN-01) | Brittle but redundant with explicit key assertions; dispositioned non-blocking in `03-REVIEW-DISPOSITION.md` |
| Settings cancel after area change | `Settings.tsx:198` | WR-01 — clearing App-owned selection is not restored on dialog cancel | ⚠️ Warning | Carried-forward, documented open UX follow-up (`03-REVIEW-DISPOSITION.md`); outside the v1 goal (selection ephemeral by D-04/D-08), non-blocking |

No `TBD`/`FIXME`/`XXX`, no TODO/HACK/coming-soon markers, no `dangerouslySetInnerHTML`, no `fetch`, no geolocation, no `toUpperCase()` of generated data, no new dependency, no stub or console-log-only implementation in any phase-touched file. Stub classification: all zero-value matches are legitimate null guards / initial state overwritten by real data. No BLOCKER.

### Human Verification Required

1. **Visual backstop — visible dual-mode area-field hierarchy (03-07 D1)**
   **Test:** In a real browser, open Onboarding and Settings and read the Grocery area field before typing.
   **Expected:** "Search by postcode or town" reads as primary above the input, the placeholder cites a postcode and a town, and the leading-zero tip is visibly secondary.
   **Why human:** DOM presence/order is asserted, but visual prominence and hierarchy need a sighted eye (human_judgment: true).

2. **Visual backstop — single bulk-toggle pressed state (03-09 D5)**
   **Test:** Select all shops, inspect the toggle, then clear and inspect again.
   **Expected:** Selected border/tint appears only when all shops are selected, no layout shift, focus ring visible.
   **Why human:** aria-pressed/payload are tested; computed CSS colour/border is a visual-affordance judgment (human_judgment: true).

3. **Visual backstop — weekly table narrow-width stickiness and print (03-10 D2 / 03-06 D3)**
   **Test:** Narrow the viewport below 44rem, scroll the table horizontally, then print/preview.
   **Expected:** "Day" header stays pinned above sticky day cells, four meal slots stay aligned, print unchanged.
   **Why human:** jsdom does not lay out CSS; sticky/scroll/print are browser-rendering behaviours (human_judgment: true).

4. **Visual backstop — cheat-bucket selected state (03-10 D4)**
   **Test:** Click a quick-log bucket, inspect its border/tint, then type a custom kcal value.
   **Expected:** Only the clicked bucket shows #1b5e20 border + #f1f8e9 tint with no 2px shift; a custom value presses none.
   **Why human:** aria-pressed/class are tested; colour/border rendering and layout stability are visual judgments (human_judgment: true).

5. **UX judgment — coverage/selection copy honesty and copy-contract review (03-11 D7; 03-07 D4 / 03-09 D6 / 03-11 D4)**
   **Test:** At zero selected, read the instruction, coverage disclosure and empty state; review the approved 02/03-UI-SPEC copy rows and pending checker sign-off boxes.
   **Expected:** Wording dispels "suggestions?" and "why two shops?" without blaming the area choice; contract rows match shipped text.
   **Why human:** Tests prove placement/exact phrases, not whether the wording reads as honest or the contract is correctly worded/enforceable (human_judgment: true).

6. **MVP user-flow walk-through re-run (UAT tests 4/7)**
   **Test:** Fresh app → type a Grocery area query and press Enter → choose a result row → see revealed shops → tick → live count → toggle all/clear → change area → confirm reset; optionally reload.
   **Expected:** Enter keeps form/query intact with chooser still hidden; chooser appears only after explicit area selection; one toggle handles all/none; selection starts empty, updates live, resets on area change and never returns after reload.
   **Why human:** MVP mode requires the complete flow observed end to end; green DOM tests are not a substitute, and the round-2 visibility gate + single toggle changed the flow after the earlier UAT pass.

Earlier UAT visual backstops (long-text wrap, selected-row/focus affordances, title-case readability) were signed off as `pass` in `03-UAT.md` tests 2, 3 and 5; the title-case + comma-spacing appearance is covered by human item #5's copy review and item #1's field reading.

### Gaps Summary

No goal-blocking gaps. All four ROADMAP success criteria, both requirements (STORE-01, STORE-02), all 36 consolidated must-have truths (including all six round-2 gap closures, G-03-5 … G-03-10), all declared artifacts and all key links are satisfied. Seven verb warnings were manually confirmed as tooling false positives (an invalid-RE2 pattern, a stale "Clear selection" literal replaced by "Clear all selection", quoted-pattern lookups, the "pure" negative claim, the `asText` clipboard link) — no implementation gap. 198/198 tests, clean build, 8/8 decisions honored, `threats_open: 0`, no debt markers, no new dependency, cap and generated data untouched. Status is `human_needed` solely because the round-2 visual/UX backstops and the final MVP end-to-end re-walk require human sign-off; no `/gsd-plan-phase --gaps` cycle is required.

---

_Verified: 2026-11-30T07:52:55Z_
_Verifier: the agent (gsd-verifier)_
