# UI/UX Refresh — Responsive Revision Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the failed fixed-height table layout and crowded dashboard with a responsive design: four aligned dashboard cards on all screens, plain tables on desktop, labelled cards on phones.

**Architecture:** CSS-only responsive switches at 48rem; React markup gains `data-label` attributes and two small section labels. No new packages, routes, data or state.

**Tech Stack:** TypeScript 7 strict, React 19, Vite 8, Vitest 5 + jsdom, plain `src/styles.css`, Node 24+.

**Spec:** `docs/superpowers/specs/2026-12-04-ui-ux-refresh-design.md` — read **Revision 2**; it supersedes the earlier table-height and dashboard-card decisions.

## Global Constraints

- Branch `design/ui-ux-refresh`; no push, tag or merge without a new human decision.
- Baseline: 272 tests / 28 files green; `npm run build` exits 0; `dist/` ≤ 2,097,152 bytes (rebuild before `tests/build-gate.test.ts`).
- No new dependency; no CSS variables inside rules that CSS-reading tests string-match.
- Keep locked: 44rem table minimum, first-column `left: 0` pinning, `z-index: 1/2/4` stacking, `overflow-wrap: anywhere` on rowheaders, scoped `white-space: nowrap`, pressed-state hexes and contrast, focus ring, chooser/basket/empty/provenance copy, `data-status` values.
- The literal `width: 10rem` pinned-column rule is **amended** by the human-approved Revision 2 to percentage widths; the pinned behaviour is not removed.
- `@types/node` is absent — prefix `node:fs` imports in tests with `// @ts-expect-error`.

## Review Focus

The first implementation failed on exactly these; each is pinned below.

1. Desktop table whose first column absorbs leftover width → Task 2 asserts percentage column widths summing to 100%.
2. Inner vertical scrollbar from a bounded table wrapper → Task 2 asserts no `max-height`/`overflow-y` on wrappers.
3. Phone viewport with a two-axis scrolling table → Task 3 asserts card-mode CSS and `data-label` hooks on real rendered rows.
4. Dashboard cards misaligned and unexplained → Task 1 asserts four labelled regions and the aligned grid rule.
5. Printed list carrying a phantom scroll cue → Task 2 asserts the cue media query is gone.

---

### Task 1: Four aligned dashboard cards with context

**Files:** `src/components/Dashboard.tsx`, `src/styles.css`, `tests/dashboard.test.tsx`

**Interfaces:**
- Consumes: `DashboardProps`; `STATUS_WORD` already exported.
- Produces: regions `Today's plan`, `Weekly budget`, `BMI`, `Cheat limit`; section labels `Your daily plan` and `At a glance`.

- [ ] **Step 1: Write failing tests.** In `tests/dashboard.test.tsx`: remove the two `/budget check/i` assertions; assert regions `/today's plan/i`, `/weekly budget/i`, `/^BMI$/i`, `/cheat limit/i` and that `/target BMI/i`, `/TDEE/i`, `/weeks to goal/i`, `/budget check/i` are absent; assert the two section labels are present. Add a CSS assertion that `.cards` has `grid-template-columns: repeat(2, minmax(0, 1fr))` in the ≥40rem media block and that `.hero-plan` spans all columns.
- [ ] **Step 2:** Run `npm test -- tests/dashboard.test.tsx` — expect FAIL on the absent `Budget check` card.
- [ ] **Step 3: Implement.** In `Dashboard.tsx` keep the hero, `Weekly budget`, `BMI` and `Cheat limit` metrics; delete Target BMI, TDEE, Weeks to goal and the old Budget check card; add `<p className="section-label">Your daily plan</p>` before the hero and `<p className="section-label">At a glance</p>` before the remaining `.cards`. Keep warnings and `data-status` unchanged. In CSS make `.cards` two columns at ≥40rem, `.hero-plan { grid-column: 1 / -1; }`, and style `.section-label` with on-scale margins.
- [ ] **Step 4:** Run `npm test -- tests/dashboard.test.tsx && npm test` — expect PASS, full suite green.
- [ ] **Step 5:** Commit with message `feat(ux): reduce dashboard to four aligned, labelled cards`.

### Task 2: Plain desktop tables — no fixed height, no inner scroll

**Files:** `src/styles.css`, `tests/phase04-presentation.test.tsx`

**Interfaces:**
- Consumes: current table and wrapper rules.
- Produces: percentage column widths, no bounded scroll, no scroll cue.

- [ ] **Step 1: Write failing assertions.** In the table stability test: assert both wrappers do **not** contain `max-height` or `overflow-y`; assert `.basket-table` and `.week-table` have no `table-layout: fixed` requirement but do contain percentage widths; assert the CSS does **not** contain `@media screen and (max-width: 48rem)` or the inset `box-shadow` cue; keep the pinned `left: 0`, `z-index`, `overflow-wrap: anywhere`, `min-width: 44rem` and `thead` sticky assertions; amend the old `width: 10rem` assertion to accept a 16% week Day column and a 24% basket Item column.
- [ ] **Step 2:** Run `npm test -- tests/phase04-presentation.test.tsx` — expect FAIL on `max-height`.
- [ ] **Step 3: Implement.** Remove `max-height: 70vh`, `overflow-y: auto`, the print scroll reset and the `@media screen and (max-width: 48rem)` cue block. Set wrappers to `overflow-x: auto; max-width: 100%; margin: 1rem 0;` (Task 3 will override below 48rem). Set table widths to percentages: week Day 16%, four meal columns 17%, Daily 16%; basket Item 24%, Pack 18%, Qty 12%, Unit price 23%, Line total 23%. Remove the old rem column-width rules, keep `min-width: 44rem`, sticky `thead`, pinned first columns and their stacking override.
- [ ] **Step 4:** Run `npm test -- tests/phase04-presentation.test.tsx tests/contrast.test.ts && npm test` — expect PASS.
- [ ] **Step 5:** Commit with message `fix(ux): remove fixed table height and stabilize desktop columns`.

### Task 3: Phone cards for both tables

**Files:** `src/components/WeekPlan.tsx`, `src/components/ShoppingList.tsx`, `src/styles.css`, new `tests/responsive-cards.test.tsx`

**Interfaces:**
- Consumes: existing `WeekPlanViewProps` and `ShoppingListProps`; existing test fixtures may be copied from those test files.
- Produces: `data-label` on every body cell, and a `@media screen and (max-width: 48rem)` block that renders table rows as cards.

- [ ] **Step 1: Write failing tests.** Create `tests/responsive-cards.test.tsx` rendering both components with the fixtures already used in their own test files, asserting: every `td` in the week table and basket table has a non-empty `data-label`; the cheat row cell has `data-label="Cheat day"`; the CSS contains `@media screen and (max-width: 48rem)` with `td::before { content: attr(data-label) }`, `thead { display: none }`, and `position: static` for pinned rowheaders.
- [ ] **Step 2:** Run `npm test -- tests/responsive-cards.test.tsx` — expect FAIL on missing `data-label`.
- [ ] **Step 3: Implement.** Add `data-label` to each `td` in both components (`Breakfast`, `Lunch`, `Dinner`, `Supper`, `Daily kcal`, `Pack`, `Qty`, `Unit price`, `Line total`, `Cheat day`). In CSS add the phone media block turning `table`, `tbody`, `tr`, `th[scope=row]` and `td` into blocks, hiding `thead`, showing labels with `td::before`, removing sticky positioning and setting wrapper overflow to visible. Keep desktop table semantics and all ARIA hooks unchanged.
- [ ] **Step 4:** Run `npm test -- tests/responsive-cards.test.tsx && npm test` — expect PASS.
- [ ] **Step 5:** Commit with message `feat(ux): render week and basket rows as cards on phones`.

### Task 4: Verification and human browser pass

- [ ] **Step 1:** Run `npm test` — expect all tests pass.
- [ ] **Step 2:** Run `npm run build && npm test -- tests/build-gate.test.ts` — expect build 0 and byte gate ≤ 2,097,152.
- [ ] **Step 3:** Serve `dist/` and ask the human to check desktop and 375px: four aligned dashboard cards with section labels; no inner scrollbar; table headings sticky on desktop without a fixed height; Day/Item column about one-sixth/one-quarter; phone rows are labelled cards with no sideways scroll.
- [ ] **Step 4:** Report and stop. No merge or push without a new decision.
