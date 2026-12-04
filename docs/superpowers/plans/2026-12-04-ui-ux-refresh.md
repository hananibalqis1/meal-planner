# UI/UX Refresh Stage 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Polish the existing meal-planner UI without changing screens, data or product behaviour: one 8px spacing scale, a clear dashboard focal card, grouped forms, and stable tables — with every test still green.

**Architecture:** All visual rules live in plain `src/styles.css`; React components in `src/components/` only receive new presentational markup and a small status-word map. No new modules, packages, network calls, routes or state. CSS-reading tests pin the locked visual contracts, so each task writes or updates its own assertion before editing CSS or JSX.

**Tech Stack:** TypeScript 7 (strict), React 19, Vite 8, Vitest 5 + jsdom + @testing-library/react, plain CSS, Node 24+.

**Spec:** `docs/superpowers/specs/2026-12-04-ui-ux-refresh-design.md` (read it before starting; it records the human decisions and locked exceptions).

## Global Constraints

- Work only on branch `design/ui-ux-refresh`. No push, no tag change, no merge to `main`.
- `npm test` baseline is **264 passed / 27 files**; `npm run build` must exit 0.
- Plain `src/styles.css` only; no CSS framework, preprocessor, CSS-in-JS, or new dependency. `@types/node` is deliberately absent — use `// @ts-expect-error` before `node:fs` imports in tests.
- Palette and locked tokens: `#e8f5e9`, `#ffffff`, `#c8e6c9`, `#1b5e20`, `#436b47`, `#f1f8e9`, `#fff8e1`, `#ff8f00` (focus ring 3px, 2px offset), pressed pair `#1b5e20` on `#f1f8e9` at ≥4.5:1.
- Locked numbers: combined data ≤ **2,097,152 bytes**; table `min-width: 44rem`; pinned first column `width: 10rem`; 18rem chooser scroll cap; 44px minimum touch target; 10px control padding exception.
- Locked copy everywhere except: the two dashboard status labels, the new hero card title, and the three new form group titles. Chooser, basket, empty-state and provenance copy stays byte-for-byte.
- `tests/phase04-presentation.test.tsx` locates rules with `css.indexOf('<selector> {')` — keep selector text and the single space before `{` exactly; keep `overflow-wrap: anywhere` in `.store-card h2`, `.store-address`, `.ingredient`, `.basket-table th[scope='row']`; keep `overflow-x: auto` in `.table-scroll` and `.basket-table-scroll`; keep `max-width: 100%` in `.basket-table-scroll`; keep pinned-column `left: 0` / `z-index: 1` / `z-index: 2`; keep `white-space: nowrap` only in the two `thead` selectors and `.basket-table td:nth-child(n + 3)`; keep `.grand-total` at `1.3rem/700`.
- `tests/contrast.test.ts` requires each pressed-state selector to appear exactly once with exactly one `background:` and one `color:` 6-digit hex declaration. Do not touch those two rules.
- Commit after every task. Never delete or skip a test to make it pass; update an assertion only when the design deliberately changes its intent, and say why in the commit message.

## Review Focus

These inputs/conditions are not covered by an existing test but would bite a user. Each is pinned to an owning task below.

1. Narrow 375px viewport with long premise/item text → Task 4 asserts pinned rowheaders still wrap and wrappers keep `max-width: 100%`.
2. Printed shopping list with bounded table scroll → Task 4 asserts print CSS uncaps height and removes sticky headers.
3. Legacy saved plan with `days: []` still renders the new dashboard hero and status chip → Task 2 extends the legacy-plan test.
4. Settings before an area is chosen: chooser stays hidden while the new group labels are visible → Task 3 adds that assertion.
5. CSS growth pushing `dist/` past the byte ceiling → Task 6 rebuilds before running `tests/build-gate.test.ts`.

---

### Task 1: Spacing scale guard and full sweep

**Files:**
- Create: `tests/spacing-scale.test.ts`
- Modify: `src/styles.css` (all `margin`, `padding`, `gap`, `row-gap`, `column-gap` declarations)

**Interfaces:**
- Consumes: nothing (first task).
- Produces: a passing guard test that later tasks must keep green.

- [ ] **Step 1: Write the failing guard test**

Create `tests/spacing-scale.test.ts` with `// @ts-expect-error` + `import { readFileSync } from 'node:fs'`, load `src/styles.css`, and:
  - scan every `margin|padding|gap|row-gap|column-gap` declaration with a global regex;
  - split shorthand values on whitespace, convert `Nrem` with ×16 and `Npx` directly, round to nearest integer;
  - ignore `0`, `auto`, `%`, `inherit`, `initial`;
  - assert every remaining number is in `new Set([4, 8, 12, 16, 20, 24, 28, 32, 48, 64, 10])` — 10px is the UI-SPEC's locked control-padding exception; 12px is the 4px half-step for the grid gap.
  - add one explicit assertion that the file begins with a comment naming the scale and its exceptions.

The core of the guard is this (implementer may factor helpers the same way):

```ts
const ALLOWED = new Set([4, 8, 12, 16, 20, 24, 28, 32, 48, 64, 10]);
const declarations = [...css.matchAll(/\b(margin|padding|gap|row-gap|column-gap)\s*:\s*([^;]+);/g)];
for (const [, property, value] of declarations) {
  for (const token of value.trim().split(/\s+/)) {
    const match = token.match(/^(-?\d*\.?\d+)(rem|px)$/);
    if (!match) continue; // 0, auto, %, inherit
    const px = Math.round(Number(match[1]) * (match[2] === 'rem' ? 16 : 1));
    if (px === 0) continue;
    expect([...ALLOWED], `${property}: ${token}`).toContain(px);
  }
}
```

- [ ] **Step 2: Run the test and confirm it fails**

Run: `npm test -- tests/spacing-scale.test.ts`
Expected: FAIL on the first off-scale value (`.summary-figures p` `0.35rem` ≈ 5.6px, or `.status-ring` `0.3rem`).

- [ ] **Step 3: Sweep `src/styles.css` onto the scale**

Convert every off-scale value to the nearest allowed step, keeping all locked declarations listed in Global Constraints byte-for-byte. Specific known conversions: `.summary-figures p` `0.35rem` → `0.5rem`; `.status-ring` `0.3rem 0.8rem` → `0.25rem 0.75rem`; `.cheat-buckets button` `0.4rem 0.6rem` → `0.5rem 0.625rem` (10px exception); button `0.6rem 1rem` → `0.625rem 1rem`; `.table-scroll` and `.basket-table-scroll` margins → `1rem 0`. Add the scale comment at the top of the file. Do not introduce `var()` into any rule a test string-matches.

- [ ] **Step 4: Run the guard and full suite**

Run: `npm test -- tests/spacing-scale.test.ts && npm test`
Expected: guard PASS; full suite 264+1 passing / 28 files.

- [ ] **Step 5: Commit**

`git add tests/spacing-scale.test.ts src/styles.css` — message: `test(ux): enforce 8px spacing scale and sweep styles.css`.

---

### Task 2: Dashboard hero and plain-language status copy

**Files:**
- Modify: `src/components/Dashboard.tsx`
- Modify: `tests/dashboard.test.tsx:27-32,48-53,55-60`
- Modify: `tests/phase04-presentation.test.tsx` (one CSS assertion for the sole bold total)

**Interfaces:**
- Consumes: `DashboardProps { budget: Budget; plan: WeekPlan }`; `budget.plannedDayTarget` and `plan.status` are the only new inputs used.
- Produces: `STATUS_WORD: Record<WeekPlanStatus, string>` exported from `Dashboard.tsx`; rendered regions `Today's plan` and `Budget check`.

- [ ] **Step 1: Write the failing test**

In `tests/dashboard.test.tsx`:
  - change line 27 to `expect(screen.getByRole('region', { name: /today's plan/i })).toHaveTextContent('2078')`;
  - change lines 30–31 to expect a region named `/budget check/i` containing `/below target/i`;
  - change line 51 to expect `/above target/i`;
  - add a `met` case expecting `/on track/i` in both status displays;
  - extend the legacy-plan test to assert the hero renders with `2078` and a status chip when `days` is `[]`;
  - append to `tests/phase04-presentation.test.tsx`'s typography test: `expect(ruleBody('.subtotal')).toMatch(/font-weight:\s*600/)` so the grand total remains the only 700 figure.

- [ ] **Step 2: Run the test and confirm it fails**

Run: `npm test -- tests/dashboard.test.tsx`
Expected: FAIL — `region name /today's plan/i` not found.

- [ ] **Step 3: Implement the hero and status words**

In `src/components/Dashboard.tsx`:
  - replace `STATUS_LABEL` with `export const STATUS_WORD: Record<WeekPlanStatus, string> = { met: 'On track', over: 'Above target', under: 'Below target' }`;
  - remove the `Metric label="Six-day target"` entry from `.cards`;
  - insert before `.cards` a `<section className="card hero-plan" aria-label="Today's plan">` containing an eyebrow `<p className="hero-plan__eyebrow">Today's plan</p>`, a value `<p className="hero-plan__value">{budget.plannedDayTarget} kcal</p>`, and the same `status-ring` markup used elsewhere with `data-status={plan.status}` and text `STATUS_WORD[plan.status]`;
  - change the existing "Deficit status" card's `aria-label` and `<h2>` to `Budget check`, keeping its `status-ring`, `data-status` and the `budget.maintenance && plan.status === 'over'` note unchanged;
  - add CSS in `src/styles.css`: `.hero-plan__eyebrow` (0.75rem/600 `#436b47`, 0.5rem bottom margin), `.hero-plan__value` (1.5rem/700 `#1b5e20`, 0.5rem bottom margin). Keep `.metric-value` at 1.25rem/600 as stated in the spec;
  - change `.subtotal` from `font-weight: 700` to `600`, leaving `.grand-total` at 1.3rem/700.

- [ ] **Step 4: Run the test and full suite**

Run: `npm test -- tests/dashboard.test.tsx && npm test`
Expected: all PASS; no other suite regresses (note `app.test.tsx` pins region names for Week/Settings/Shopping only).

- [ ] **Step 5: Commit**

`git add src/components/Dashboard.tsx src/styles.css tests/dashboard.test.tsx tests/phase04-presentation.test.tsx` — message: `feat(ux): lead dashboard with today's target and plain status words`.

---

### Task 3: Form grouping in Onboarding and Settings

**Files:**
- Modify: `src/components/Onboarding.tsx`
- Modify: `src/components/Settings.tsx`
- Modify: `src/styles.css`
- Modify: `tests/onboarding.test.tsx`, `tests/settings.test.tsx`

**Interfaces:**
- Consumes: existing `OnboardingProps` (`onComplete`, `selectedCodes`, `onSelectionChange`) and `SettingsProps` (`profile`, `catalog`, `onChange`, `selectedCodes`, `onSelectionChange`).
- Produces: three non-heading elements with class `form-group-title` and exact text `1 · YOUR BODY`, `2 · YOUR GROCERY AREA`, `3 · YOUR PLAN` in both components.

- [ ] **Step 1: Write the failing tests**

Add one `it` to `tests/onboarding.test.tsx` rendering `<Onboarding onComplete={vi.fn()} selectedCodes={[]} onSelectionChange={vi.fn()} />` and asserting the three group titles exist in DOM order and that the Sex input appears after group 1 and before group 2. Add one `it` to `tests/settings.test.tsx` using the existing `profile` and `catalog` fixtures and the existing `<Settings ...>` render shape, asserting the same three titles and that the area search input is between group 1 and group 2.

- [ ] **Step 2: Run the tests and confirm they fail**

Run: `npm test -- tests/onboarding.test.tsx tests/settings.test.tsx`
Expected: two new tests FAIL (`Unable to find element with text: 1 · YOUR BODY`).

- [ ] **Step 3: Add the group titles and settings layout**

In both components insert `<p className="form-group-title">…</p>` immediately before the Sex field, before `<AreaPicker>`, and before the Cheat day field. Do not change any other element order, label or live-validation code. In `src/styles.css` add `.form-group-title { color: #436b47; font-size: 0.75rem; font-weight: 600; letter-spacing: 0.06em; margin: 1.5rem 0 0.5rem; }`, change `.settings-form` gap to `1.5rem 1rem`, and add `.settings-form > .area-picker, .settings-form > .store-chooser { grid-column: 1 / -1; }` inside the existing `@media (min-width: 40rem)` block.

- [ ] **Step 4: Run the tests and full suite**

Run: `npm test -- tests/onboarding.test.tsx tests/settings.test.tsx && npm test`
Expected: all PASS; settings tests still confirm the chooser is hidden before explicit area entry.

- [ ] **Step 5: Commit**

`git add src/components/Onboarding.tsx src/components/Settings.tsx src/styles.css tests/onboarding.test.tsx tests/settings.test.tsx` — message: `feat(ux): group form fields by task in onboarding and settings`.

---

### Task 4: Stabilize both tables

**Files:**
- Modify: `src/styles.css`
- Modify: `tests/phase04-presentation.test.tsx`

**Interfaces:**
- Consumes: the existing `.basket-table`, `.week-table`, `.table-scroll`, `.basket-table-scroll`, `.week-table-scroll` rules.
- Produces: sticky `thead` at `top: 0`, `table-layout: fixed`, right-aligned numeric columns, bounded scroll wrappers, print overrides, narrow-width scroll cue.

- [ ] **Step 1: Write the failing CSS assertions**

Append to `tests/phase04-presentation.test.tsx` a new `it('keeps table headings and columns stable')` that asserts:
  - `ruleBody('.basket-table')` and `ruleBody('.week-table')` each contain `table-layout: fixed`;
  - the shared `thead` rule contains `position: sticky`, `top: 0` and `z-index: 3` while still matching the existing `white-space: nowrap` regex;
  - `ruleBody('.basket-table td:nth-child(n + 3)')` contains `text-align: right`;
  - a new `.week-table td:last-child` rule contains `text-align: right`;
  - `ruleBody('.basket-table-scroll')` and `ruleBody('.week-table-scroll')` contain `max-height: 70vh` and `overflow-y: auto`;
  - the CSS contains `@media print` and, inside it, a rule with `position: static` for table headers;
  - the CSS contains `@media (max-width: 48rem)` and an inset `box-shadow` scroll cue.
  Also assert the Review Focus case: `.basket-table th[scope='row']` still contains `overflow-wrap: anywhere`, and the wrapper rules still contain `max-width: 100%`.

- [ ] **Step 2: Run the test and confirm it fails**

Run: `npm test -- tests/phase04-presentation.test.tsx`
Expected: new test FAIL on `table-layout: fixed`.

- [ ] **Step 3: Implement table stability in CSS**

In `src/styles.css`:
  - add `position: sticky; top: 0; z-index: 3;` to the shared `.basket-table thead th, .week-table thead th` rule, preserving its existing `background` and `white-space: nowrap` exactly;
  - add `table-layout: fixed` to both table rules;
  - keep `.basket-table th[scope='row'] { width: 10rem }` and add `.basket-table thead th:not(:first-child) { width: 8.5rem; }`, `.week-table thead th:not(:first-child) { width: 6.8rem; }` so the 44rem minimum divides into stable columns;
  - change `.basket-table td:nth-child(n + 3)` to also declare `text-align: right`; add `.week-table td:last-child { text-align: right; }`;
  - add `max-height: 70vh; overflow-y: auto;` to `.table-scroll`, `.basket-table-scroll`, `.week-table-scroll`, keeping their `overflow-x: auto` and `max-width: 100%` declarations;
  - inside the existing `@media print` block add `.table-scroll, .basket-table-scroll, .week-table-scroll { max-height: none; overflow: visible; box-shadow: none; }` and `.basket-table thead th, .week-table thead th { position: static; }`;
  - add `@media (max-width: 48rem) { .basket-table-scroll, .week-table-scroll { box-shadow: inset -8px 0 8px -8px rgb(27 94 32 / 25%); } }`.
  Do not touch the two pressed-state rules read by `tests/contrast.test.ts`.

- [ ] **Step 4: Run the test and full suite**

Run: `npm test -- tests/phase04-presentation.test.tsx tests/contrast.test.ts && npm test`
Expected: all PASS; 44rem/10rem/nowrap scoping tests still green.

- [ ] **Step 5: Commit**

`git add src/styles.css tests/phase04-presentation.test.tsx` — message: `feat(ux): keep table headings and columns stable`.

---

### Task 5: Move the cheat-row style out of inline JSX

**Files:**
- Modify: `src/components/WeekPlan.tsx`
- Modify: `tests/weekplan.test.tsx`

**Interfaces:**
- Consumes: existing `WeekPlanViewProps`; fixtures `profile`, `budget`, `catalog`, `plan` already defined in the test.
- Produces: cheat row styled only by `.week-table .cheat-row` with top and bottom 2px `#1b5e20` borders.

- [ ] **Step 1: Write the failing test**

Add to `tests/weekplan.test.tsx` (with `// @ts-expect-error` + `readFileSync`):
  - a CSS assertion that `.week-table .cheat-row` contains `border-top: 2px solid #1b5e20` and `border-bottom: 2px solid #1b5e20`;
  - a DOM assertion, using the existing `render(<WeekPlanView ... />)` shape, that the row with `data-cheat` has no `style` attribute.

- [ ] **Step 2: Run the test and confirm it fails**

Run: `npm test -- tests/weekplan.test.tsx`
Expected: DOM assertion FAIL because the row carries the inline `CHEAT_STYLE`.

- [ ] **Step 3: Remove the inline override**

In `src/components/WeekPlan.tsx` delete the `CHEAT_STYLE` constant and remove `style={isCheat ? CHEAT_STYLE : undefined}` from the `<tr>`. Keep `data-cheat`, `className="cheat-row"`, the `colSpan={5}` cell and all bucket buttons unchanged. The existing CSS rule already supplies the tint and the two borders.

- [ ] **Step 4: Run the test and full suite**

Run: `npm test -- tests/weekplan.test.tsx && npm test`
Expected: all PASS.

- [ ] **Step 5: Commit**

`git add src/components/WeekPlan.tsx tests/weekplan.test.tsx` — message: `refactor(ux): style cheat row from CSS only`.

---

### Task 6: Whole-branch verification and human handoff

**Files:**
- No source changes; update this plan's checkboxes only if the harness requires it.

**Interfaces:**
- Consumes: all previous tasks.
- Produces: a verified branch ready for review.

- [ ] **Step 1: Run the full suite from a clean state**

Run: `npm test`
Expected: all test files pass (at least 268 tests / 28 files after Tasks 1 and 3 add files/tests).

- [ ] **Step 2: Build before the byte gate**

Run: `npm run build && npm test -- tests/build-gate.test.ts`
Expected: build exits 0; byte gate passes against the fresh `dist/`, total ≤ 2,097,152 bytes.

- [ ] **Step 3: Check the audit and git state**

Run: `node /home/hanan/.config/opencode/gsd-core/bin/gsd-tools.cjs query audit-open --json` (expect 0 open items) and `git status --short` (expect clean).

- [ ] **Step 4: Human browser pass**

Serve the build, then confirm at desktop and 375px: dashboard hero is the only large element and shows today's target + plain status; both status displays use the new words; three form group titles appear in order; both table headings stay visible while scrolling down; first columns stay visible while scrolling sideways; long item/premise names wrap; no horizontal page overflow; printed shopping list has no inner scrollbar.

- [ ] **Step 5: Report, do not merge**

Report results and stop. Do not push, tag or merge to `main` without a new human decision.
