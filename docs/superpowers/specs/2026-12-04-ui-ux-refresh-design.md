# UI/UX Refresh — Stage 1 Design

**Date:** 2026-12-04
**Branch:** `design/ui-ux-refresh` (from `main`, where v1.0 was merged)
**Status:** Revision 2 proposed — awaiting human approval. This revision supersedes the table-height, scroll-cue and dashboard-card decisions below after the first implementation failed human browser review.
**Milestone note:** This is preparation before a new milestone is opened. Stage 1 is a polish pass inside the v1.0 design contracts; stage 2 is a separate, later project.

## Intent and why

The app works and all 264 tests pass, but it reads like a tool built by engineers: eight equally loud numbers on the dashboard, one long page with four `h1`s and no signpost, a form where the area search is squeezed into half a row, and tables whose columns shift when data changes.

The human partner's reason, in their own words: a user comes back because they forget **what to cook today**. Groceries are a once-or-twice-a-week errand, so the meal plan is the product and the shopping list is secondary. They asked for the redesign to be judged from the user's point of view and to follow Nielsen Norman Group and Baymard guidance on spacing, visual/information hierarchy, proximity, and table stabilization.

## Goals

1. One 8px-based spacing rhythm across the whole app, with documented exceptions.
2. One clear focal element per screen: on the dashboard, today's target and status.
3. Form fields visibly grouped by task: body → grocery area → plan.
4. Both tables stay readable: heading and identifier column remain visible, column widths do not shift, numbers align.
5. No new dependencies, no new network calls, no data-shape changes. Wording stays fixed everywhere except the two dashboard status labels, where better copy is explicitly authorized.
6. All existing tests stay green.

## Non-goals

- No new screens, routes, tabs, navigation, wizard steps, or page reordering.
- No card/list replacement of the week or basket tables on phones (that is stage 2).
- No changes to colors, ARIA names, selection rules, prices, planner math, or storage. Copy is unchanged except the two dashboard status labels and the new form group labels; other locked copy (chooser, basket, empty states, provenance) stays byte-for-byte.
- No change to the v1.0 git tag or released history.

## Anti-goals (what would make this a failure)

- A "prettier" app where the user still has to hunt for today's answer.
- Breaking the 264-test suite or the strict build to gain visual polish.
- Silently overriding a locked UI-SPEC rule without recording an amendment.

## Constraints

- Plain `src/styles.css` only. No framework, preprocessor, CSS-in-JS, or new package.
- Palette stays within the approved greens, `#f1f8e9` tint, amber focus ring, error red/orange, and muted `#436b47`.
- Locked numeric contracts: combined data ≤ 2,097,152 bytes; table `min-width: 44rem`; pinned first column `width: 10rem`; pressed-state contrast pair `#1b5e20` on `#f1f8e9` at 7.25:1; focus ring `#ff8f00` 3px with 2px offset.
- Locked copy and DOM hooks in `areapicker.test.tsx`, `storechooser.test.tsx`, `shoppinglist.test.tsx`, `weekplan.test.tsx`, `settings.test.tsx`, `dashboard.test.tsx`, `app.test.tsx`.
- `tests/phase04-presentation.test.tsx` reads `src/styles.css` and string-matches exact rule bodies; `tests/contrast.test.ts` requires exactly one `background` and one `color` declaration in each pressed-state rule.
- `tests/build-gate.test.ts` requires a fresh `npm run build` before it validates the dist byte ceiling.
- UI-SPECs in `.planning/milestones/v1.0-phases/*` record earlier rulings. Already-superseded items must not be revived; any new override gets a dated amendment note.

## Approaches considered

1. **Polish in place** — keep screens, words and colors; change spacing, hierarchy, grouping and table behaviour. Chosen for stage 1: lowest risk, satisfies all four focus areas, keeps tests and locked rules intact.
2. **Restructure the journey** — guided steps, navigation, cards instead of tables on narrow screens, rewritten copy. Higher potential benefit, but changes approved design contracts and many tests. Deferred to stage 2.
3. **Do nothing** — rejected; the user explicitly asked for the refresh.

The human partner chose "two stages": do 1 now, decide on 2 later after seeing the result.

## Decisions made with the human partner

| Question | Decision | Why (their words / plain translation) |
|---|---|---|
| How far to go | Two stages, polish first | See the result before committing to restructuring |
| Dashboard focal element | **Today's target + status** (option B) | "User should be coming back every day to see the meal for that day" |
| What is first on open | **Dashboard stays first** (option C), styled as above | Explicit choice after being offered meal-first and week-first layouts |
| Today's meals inside the dashboard | **No — leave meals out** | "I rather to leave the meals out of the dashboard" |
| Forms | **Three labelled groups** (option B) | Body, grocery area, plan; related things close, groups apart |
| Tables | **Stabilise the existing tables** (option A) | Keep 44rem/10rem locked rules; cards on phones deferred to stage 2 |
| Spacing scope | **Full sweep of spacing onto the 8px scale** | "Every value on the 8px scale" — larger visual change accepted; locked exceptions stay and are documented |
| Duplicate status | **Keep both status elements**, improve the wording | "Keep both, but suggest better copywriting" |

## Detailed design

### 1. Spacing

- Full sweep: every margin, padding and gap in `src/styles.css` moves onto an 8px rhythm with 4px half-steps (4 / 8 / 16 / 24 / 32 / 48 / 64 px), unless the value is one of the documented locked exceptions below. This is a larger visual change than a two-line fix and the human partner chose it knowingly.
- Locked exceptions that stay as-is: 12px grid gap, 10px control padding, 44px minimum touch target, 18rem chooser scroll cap, 44rem table minimum, 10rem pinned column. Font sizes and line heights are not spacing and are only touched where the hierarchy section says so.
- Convert all off-scale values, including `.summary-figures p` `0.35rem` (≈5.6px) → `0.5rem`, `.field` `0.75rem`, `.area-picker` `0.75rem / 1.5rem`, `.status-ring` `0.3rem`, button `0.6rem`, and the differing table-scroll margins. Unify both table scroll wrappers to the same 16px vertical margin.
- Do **not** replace literal values inside CSS rules that the CSS-reading tests match with `var(--token)`; add a short comment at the top of `src/styles.css` documenting the scale and its exceptions instead.
- Where a sweep changes a value that a CSS-reading test matches, update the assertion to the new on-scale value and record why. Never delete a test to make it pass.

### 2. Visual / information hierarchy

- Promote the existing "Six-day target" metric into a hero card titled **"Today's plan"** at the top of the dashboard: keep the exact number from `budget.plannedDayTarget`. The status chip reuses the existing `plan.status` value (`met` / `over` / `under`) — no new data and no new computation. The "Deficit status" card stays (human partner chose to keep both), so the status appears twice by design.
- New plain-language copy for the two status displays (the only copy change allowed in stage 1), proposed by the designer and open to correction at design approval:
  - Hero chip: **On track** / **Above target** / **Below target** instead of Met / Over / Under.
  - Existing card label: **Budget check** instead of "Deficit status", with the same three plain-language chip words.
  - Update the two `dashboard.test.tsx` assertions that currently expect `Met` / `Over` / `Under` and the region name "Deficit status". Keep `data-status` and the underlying `plan.status` values unchanged so tests still key off the machine value.
- The hero card's accessible name changes from "Six-day target" to "Today's plan"; update `tests/dashboard.test.tsx:27` accordingly. Retitle only this card — all other metric labels, values, units and `aria-label`s stay exactly as today.
- Reduce the remaining seven metric cards to a compact grid: `.metric-value` from `1.5rem/700` to `1.25rem/600`; keep every label, value, unit and `aria-label` exactly as today, and keep the warnings block unchanged. The hero card is the only large element on the dashboard.
- Reduce `.subtotal` from weight 700 to 600 so the grand total (1.3rem/700) is the only bold total, restoring the approved visual anchor. Verify no test pins the old weight before changing.
- Move the cheat row's tint/border out of `CHEAT_STYLE` inline JSX into the existing `.cheat-row` CSS rule so visual tuning works from one place. Final borders are **top and bottom 2px `#1b5e20` only** (the inline all-four-sides style is the drift); keep `data-cheat` and all bucket `aria-pressed` hooks unchanged.
- Keep four `h1`s and the page order untouched in stage 1.

### 3. Proximity / form grouping

- In both Onboarding and Settings, add three small group labels using a non-heading element (for example `<p class="form-group-title">`) so accessible heading order is unchanged:
  1. `1 · YOUR BODY` — Sex, Age, Weight, Height, Activity
  2. `2 · YOUR GROCERY AREA` — AreaPicker and the gated StoreChooser, with their existing copy and footers
  3. `3 · YOUR PLAN` — Cheat day, BMI preview, submit
- Do not change the DOM order of any field, chooser, gate message or error. Do not add or remove words from existing labels; the group labels are the only new copy.
- Settings grid at ≥40rem: give the AreaPicker/StoreChooser wrappers `grid-column: 1 / -1` so they span both columns, and set an explicit row gap (24px) instead of `gap: 0 1rem`.
- Keep top labels above inputs (already true); keep inline validation and error clearing behaviour unchanged.

### 4. Table stabilization

- Add `table-layout: fixed` and explicit column widths to both tables. Basket: Item 10rem pinned, remaining columns share the leftover width; Week: Day 10rem pinned, meal columns and Daily kcal share the rest. Keep `min-width: 44rem`.
- Keep the first-column sticky rules (`left: 0`, `z-index: 1` for rowheaders, `z-index: 2` for the pinned `thead` cell) and their opaque backgrounds, including the estimated-row `#f1f8e9` override.
- Make the heading row actually stick vertically. The current `overflow-x: auto` wrappers are implicit vertical scroll containers with no height bound, so `position: sticky; top: 0` alone would not follow the page. Preferred mechanism: give each scroll wrapper a bounded height (for example `max-height: 70vh`) plus `overflow-y: auto`, then add `position: sticky; top: 0; z-index: 3` to `thead th`. A builder may choose another mechanism only if it delivers the same observable result and keeps the pinned first column. Short tables must not show a scrollbar; print CSS must uncap the height and remove sticky positioning.
- Right-align numeric columns (`Qty`, `Unit price`, `Line total`, `Daily kcal`) while keeping item/meal/day cells left-aligned. Keep `white-space: nowrap` restricted to `thead` cells; body text wraps.
- Add a subtle right-edge scroll cue (inset box-shadow or gradient on the wrapper) so users know more columns exist. Pure CSS cannot detect overflow, so show it only under `@media (max-width: 48rem)`, where a 44rem table plus container padding is certain to overflow; hide it at wider viewports where all columns fit. No JavaScript, icons or assets.
- Keep the existing zebra/tint states: estimated basket rows `#f1f8e9`, cheat week row `#fff8e1` with its 2px `#1b5e20` borders.

### Files likely touched

`src/styles.css` (full spacing sweep), `src/components/Dashboard.tsx`, `src/components/Onboarding.tsx`, `src/components/Settings.tsx`, `src/components/WeekPlan.tsx`, and targeted assertions in `tests/phase04-presentation.test.tsx`, `tests/contrast.test.ts`, `tests/dashboard.test.tsx`. No source-data or pipeline files. Because the spacing sweep is full, more CSS-reading assertions than the three named may need updating; each change gets a reason in the implementation plan.

### Test strategy

1. Run `npm test` and `npm run build` before any edits to establish the baseline (264 tests / 27 files).
2. Make CSS and markup changes in small steps; after each step run the full suite.
3. Where a test pins an old visual value whose intent is deliberately changed (for example `.subtotal` weight), update the assertion to the new intent and record why — never delete a test to make it pass.
4. Rebuild before running `tests/build-gate.test.ts` so the byte ceiling is checked against the current `dist/`.
5. Finish with a human browser pass at desktop and 375px: confirm the dashboard focal card, grouped forms, sticky table headings while scrolling, first column while scrolling sideways, and no layout overflow.

## Designer calls (not human decisions)

A fresh builder review raised five ambiguities. Four were settled by the designer and are recorded here so they are not reopened later:

1. The hero's status reuses `plan.status`; no new status data is invented, and the "Deficit status" card remains because the human partner chose to keep both.
2. The hero is titled "Today's plan" and its one accessible-name assertion is updated; no hidden `aria-label` workaround, because a visible/invisible name mismatch would be worse for users.
3. The scroll cue is media-query based (`max-width: 48rem`) rather than JavaScript-based, keeping stage 1 CSS-only.
4. The cheat row keeps top and bottom 2px borders only; the inline four-sided `CHEAT_STYLE` is the drift, not the intended design.

The other two questions were answered by the human partner and are in the decisions table above.

## Stage 2 backlog (explicitly out of this design)

- Card/list rendering of the week and basket tables on narrow screens (Baymard's mobile-table guidance).
- Guided step-by-step onboarding and navigation/signposting across the long saved-state page.
- Revisiting whether the meal plan should own the first screen, now that the human partner chose a dashboard-first stage 1.

## What is left to the builder

- Exact CSS property values within the stated rhythm, provided the locked literals and test-matched rule bodies survive.
- The precise mechanism for vertical sticky headings, provided the observable behaviour matches and print is unaffected.
- Which existing assertions need updating, provided each change is documented and no coverage is dropped.
- Need a written implementation plan from `writing-plans` before touching code; this document is not approval to implement.

---

## Revision 2 — responsiveness (supersedes the original table and dashboard decisions)

### Why this revision exists

The first implementation passed every automated test but failed human browser review:

1. The dashboard's eight-card grid had no context and misaligned rows; the user could not tell what a section meant or scan it.
2. The forms passed; only their responsive behaviour is still wrong.
3. `max-height: 70vh` on the table wrappers created an inner vertical scrollbar, and `width: 100%` plus fixed rem column widths let the Day column absorb the extra desktop width. The user called this the worst part of the result.
4. The print/inner-scroll check was irrelevant — the inner scrollbar should never have existed.

### Revision decisions (human partner, 2026-12-04)

| Area | Decision |
|---|---|
| Dashboard | Keep **four** cards: Today's plan hero (target + plain status), Weekly budget, BMI, Cheat limit. Remove Target BMI, TDEE, Six-day target (already promoted), Weeks to goal and the separate Budget check card. Warnings stay. Add short section labels so each block has context. |
| Forms | Keep the three groups and their copy; fix responsiveness only. |
| Tables on desktop | No fixed height, no inner vertical scrollbar, no scroll cue, no horizontal scroll at widths where the table fits. Percentage column widths so no column absorbs leftover space; Day/Item stays about one-sixth/one-quarter of the table. Sticky heading works against the page, not an inner box. |
| Tables on phones | Below 48rem, render each table row as a labelled card. No sideways scroll, no inner scrollbar. This promotes the old stage-2 card idea into stage 1 because the user asked for it. |
| Print | No inner scroll to reset; sticky headings are harmless in print. Remove the now-pointless print scroll overrides and the narrow-width scroll cue. |

### Revised layout contract

- **Dashboard:** `.cards` becomes two columns at ≥40rem; the hero card spans all columns. On phones all four cards stack in the order hero → Weekly budget → BMI → Cheat limit. Add `Your daily plan` above the hero and `At a glance` above the three supporting cards as small non-heading labels. The hero keeps `data-status` and the plain status word; no separate status card exists, so `tests/dashboard.test.tsx` drops its `Budget check` assertions.
- **Desktop tables:** remove `max-height`, `overflow-y`, the inset scroll cue and the print scroll override. Keep `min-width: 44rem`. Replace the rem column widths with percentages summing to 100% (week: Day 16%, four meals 17% each, Daily kcal 16%; basket: Item 24%, Pack 18%, Qty 12%, Unit price 23%, Line total 23%). This is an explicit amendment to the locked `width: 10rem` pinned-column rule; the pinned behaviour stays, the literal width does not.
- **Phone tables:** add `data-label` attributes to week/basket body cells. Below 48rem, CSS turns tables, rows and cells into blocks; hides `thead`; shows `td::before { content: attr(data-label) }`; makes pinned cells `position: static`; and removes all overflow constraints from wrappers. The DOM and ARIA table structure stay intact for tests and screen readers; only the visual layout changes.
- **Context labels** are the only new copy in this revision. No chooser, basket, empty-state or provenance copy changes.

### What this costs

- The locked `width: 10rem` CSS assertion must be amended to an effective-width assertion; the 44rem minimum and pinning behaviour are unchanged.
- Mobile card rendering needs `data-label` markup in `WeekPlan.tsx` and `ShoppingList.tsx`; existing DOM tests keep passing because the table elements remain in the DOM.
- Stage 2 now starts without the mobile-table item; it keeps guided steps and page reordering.
