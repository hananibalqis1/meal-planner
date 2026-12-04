---
status: diagnosed
trigger: "UAT gap G-03-9, Test 6 — weekly table clarity gaps: (1) day column header not sticky; (2) meal times in slot headers; (3) cheat CTA selected state; (4) concise daily kcal; (5) weekly roll-up / [Under] tag unclear"
created: 2026-11-30T00:00:00Z
updated: 2026-11-30T00:10:00Z
audit_acknowledged:
  milestone: v1.0
  at: 2026-12-03
  status: diagnosed
---

## Current Focus

hypothesis: CONFIRMED — five independent, deterministic presentation/copy gaps in WeekPlan.tsx + styles.css (one per reported symptom). No domain/data/state bug; all five are visible on every render at narrow width.
known_pattern_candidate: "weekly-plan-table — the prior table conversion pinned the day-column body cells but never pinned the matching 'Day' column header, and carried the old card copy verbatim into the table."
test: Read WeekPlan.tsx markup, styles.css sticky/button/status rules, Dashboard.tsx + plan.ts status propagation, weekplan.test.tsx assertions, 03-UI-SPEC.md and 03-06-PLAN.md; grep src for any meal-time data.
expecting: Exact file:line cause for each of the five issues, plus where Met/Over/Under labels are rendered.
next_action: "Return ROOT CAUSE FOUND (find_root_cause_only mode). No source files modified."
bug_class: Bohrbug — each symptom reproduces deterministically on every render; no timing/state/concurrency involvement.

## Symptoms

expected: A scannable weekly table with sticky day header, meal times in headers, clear cheat-day selected state, concise kcal, and a self-explanatory weekly roll-up/status tag.
actual: "1. Day column header not sticky as the days column. 2. Suggesting to add time for meal time in the header as well. For example; Breakfast (8-10am), Lunch (12-2pm), .. 3. Cheat day rows: CTA button not clear which is selected, the CTA are all same hierarchy (selected/not selected) 4. Dont need to include daily kcal as 2077 kcal of 2078 kcal target. Just use a shorter version, user is clear what they took 5. Weekly roll-up; not clear what this card is for. Also what is [ Under ] tag? Its not clear"
errors: None reported
reproduction: UAT gap G-03-9, Test 6 (narrow-width weekly table)
started: Discovered during UAT re-check

## Eliminated

- hypothesis: Planner/data/state defect (wrong kcal, missing meals, wrong weekly status).
  evidence: `weeklyStatus()` (WeekPlan.tsx:28-31) and the roll-up math (WeekPlan.tsx:64-70) are correct; each complaint targets literal markup/CSS/copy, and no error is reported. The prior `weekly-plan-table.md` diagnosis likewise ruled out domain defects for the table conversion.
  timestamp: 2026-11-30T00:08:00Z
- hypothesis: Meal times exist somewhere in the data model and are simply not surfaced in the header.
  evidence: grep over `src/` for time patterns (`8-10am`, `12-2pm`, `[0-9]am/pm`, morning/noon/evening) returned zero matches; `src/data/recipes.ts` stores only `slots` arrays with no time field; `03-UI-SPEC.md` covers only the shop chooser; `03-06-PLAN.md:122` explicitly specifies the header texts as bare `Day, Breakfast, Lunch, Dinner, Supper, Daily kcal`. Meal times are new static copy, not hidden existing data.
  timestamp: 2026-11-30T00:09:00Z

## Evidence

- timestamp: 2026-11-30T00:06:00Z
  checked: `src/components/WeekPlan.tsx:134-159` + `src/styles.css:398-402,409-427`
  found: `<th scope="col">Day</th>` (line 138) has no class/attribute; only `.week-table th[scope='row']` is `position: sticky; left: 0; z-index: 1` (styles.css:422-427). `.week-table thead th` has only background + `white-space: nowrap` (398-402). Scroll container `.week-table-scroll` is `overflow-x: auto` (409-413) and `.week-table` is `min-width: 44rem` (415-420).
  implication: ISSUE 1 — below 44rem the day cells stay pinned but the "Day" column header scrolls away; the sticky rule targets tbody row headers only, never the matching thead column header.
- timestamp: 2026-11-30T00:06:30Z
  checked: `src/components/WeekPlan.tsx:139-142` + `03-06-PLAN.md:122` + `tests/weekplan.test.tsx:50-51`
  found: Four literal headers `Breakfast`, `Lunch`, `Dinner`, `Supper` with no time range; no time data anywhere in `src/`; the test asserts the exact array `['Day','Breakfast','Lunch','Dinner','Supper','Daily kcal']`.
  implication: ISSUE 2 — adding e.g. "Breakfast (8–10am)" requires new static label copy plus a test update; there is no data field to expose.
- timestamp: 2026-11-30T00:07:00Z
  checked: `src/components/WeekPlan.tsx:57-59,67,109-113,173-182` + `src/styles.css:165-174,317-320` (contrast 129-132, 237-240)
  found: The three bucket buttons are rendered from identical markup — `aria-label={\`Log ${kcal} kcal (${label})\`}`, text `{label} · {kcal} kcal`, `onClick={() => logCheat(...)}` — with no `aria-pressed`, no className, and no comparison against the current `kcalInput`/`loggedKcal`. CSS gives all buttons the same base style and `.cheat-buckets button` only font-size/padding. Selected-state tokens DO exist elsewhere (`.area-picker__row[aria-selected='true']`, `.store-chooser__row--selected`) but are not applied here.
  implication: ISSUE 3 — no selected state is computed or rendered, so all CTAs share one visual hierarchy. A custom typed value matches no bucket at all.
- timestamp: 2026-11-30T00:07:30Z
  checked: `src/components/WeekPlan.tsx:143,208-210` + `.planning/debug/weekly-plan-table.md:38` + `src/styles.css:303-307` + `tests/weekplan.test.tsx` (no assertion on this string)
  found: Cell renders `{planned.totalKcal} kcal of {planned.targetKcal} kcal target` while the column header already reads "Daily kcal". This is the verbatim carry-over of the old card's `<p className="day-kcal">X kcal of Y kcal target</p>`; `.day-kcal` CSS is now dead. No test depends on the verbose string.
  implication: ISSUE 4 — pure redundant copy; shortening to the number (optionally with " kcal") is safe and untested by existing assertions.
- timestamp: 2026-11-30T00:08:00Z
  checked: `src/components/WeekPlan.tsx:13-17,28-31,64-70,220-234` + `src/components/Dashboard.tsx:6-10,41-46` + `src/lib/plan.ts:374` + `src/styles.css:269-291` + `tests/weekplan.test.tsx:127-139`
  found: The card is `<section className="card weekly-rollup" aria-label="Weekly roll-up">` with a bare `<h2>Weekly roll-up</h2>` and a raw equation paragraph; the status pill renders `{STATUS_LABEL[status]}` = one of `Met`/`Over`/`Under` with only `data-status` + colour classes. `weeklyStatus()` uses an undocumented ±1% tolerance: met = |Δ|≤1%, over = Δ>1%, under = Δ<−1%. The same bare labels are rendered as "Deficit status" in Dashboard.tsx:43-45. No aria-label/title/legend or visible definition exists for any status. Tests assert the rollup contains the planned number, weekly budget, `/under/i` then `/over/i`.
  implication: ISSUE 5 — copy/presentation gap: the card never states its purpose and the status tag has no definition; "Under" specifically means >1% below the weekly budget. Any copy change must keep the numeric strings and the words Met/Over/Under or update tests/weekplan.test.tsx:127-139.
- timestamp: 2026-11-30T00:05:00Z
  checked: `.planning/debug/weekly-plan-table.md` (prior diagnosis)
  found: The prior table conversion deliberately preserved the weekly-rollup section untouched and introduced the sticky day-cell rule; it did not address the thead day header or any of these copy gaps.
  implication: These are follow-on clarity gaps in the same component, not regressions of new logic introduced elsewhere.

## Resolution

root_cause: "Five deterministic presentation/copy gaps in `src/components/WeekPlan.tsx` + `src/styles.css`, all introduced/left by the prior card→table conversion (`weekly-plan-table.md`): (1) sticky CSS targets only `th[scope='row']` (styles.css:422-427), never the `<th scope='col'>Day</th>` header (WeekPlan.tsx:138), so the day header scrolls away while day cells pin; (2) meal-slot headers are literal bare slot names (WeekPlan.tsx:139-142) and no meal-time data exists anywhere in `src/`, so requested times are missing new static copy, not surfaced data; (3) the three cheat-bucket buttons share identical markup/CSS with no `aria-pressed`, class, or comparison to current `loggedKcal`/`kcalInput` (WeekPlan.tsx:173-182; styles.css:165-174,317-320), so no selected state is ever rendered; (4) the daily-kcal cell reuses the old card string `{totalKcal} kcal of {targetKcal} kcal target` (WeekPlan.tsx:208-210), redundant under the 'Daily kcal' header (line 143); (5) the weekly roll-up card has a generic heading + raw arithmetic equation and the status pill renders bare 'Met'/'Over'/'Under' with no legend or definition (WeekPlan.tsx:220-234, 13-17, 28-31; Dashboard.tsx:43-45; styles.css:269-291) — 'Under' means >1% below the weekly budget per `weeklyStatus()`."

fix: "(diagnose-only mode — no fix applied). Concrete directions: (1) add `position: sticky; left: 0; z-index: 2` to the first thead cell (Day column header) so it pins above the z-index:1 row headers during horizontal scroll; consider whether to also make thead sticky vertically (not reported). (2) Append display-only times to the four slot headers via a local SLOT_TIME label map (e.g. 'Breakfast (8–10am)', 'Lunch (12–2pm)'), then update tests/weekplan.test.tsx:50-51 which asserts the exact header text array. (3) derive the active bucket from loggedKcal/kcalInput, add `aria-pressed` + a selected class styled with existing tokens (2px #1b5e20 border + #f1f8e9 tint, cf. styles.css:129-132,237-240), handle the custom/no-bucket case, and add a focused test. (4) shorten the cell to `{planned.totalKcal}` (optionally ' kcal'), remove the now-dead `.day-kcal` rule (styles.css:303-307); no existing test asserts the verbose string. (5) give the roll-up card a purpose statement (e.g. 'How this week compares with your budget') and define each status (e.g. title/aria-label or visible legend: 'Under = more than 1% below your weekly budget'); keep the numeric strings and the words Met/Over/Under or update tests/weekplan.test.tsx:127-139."

verification: "(diagnose-only mode: no fix to verify). Diagnosis confirmed by direct inspection of WeekPlan.tsx, styles.css, Dashboard.tsx, plan.ts, weekplan.test.tsx, 03-UI-SPEC.md, 03-06-PLAN.md, prior weekly-plan-table.md and exhaustive grep of src/ for meal-time data. All five symptoms are deterministic and reproducible on each render at narrow width; no errors exist."
files_changed: []
