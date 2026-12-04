---
status: diagnosed
trigger: "[UAT Test 9 / G-04-9] At a phone-width screen the Item column is not pinned like the meal-plan Day column; it is too long and forces a long sideways scroll to see the details."
created: 2026-12-03T03:15:00Z
updated: 2026-12-03T03:15:00Z
audit_acknowledged:
  milestone: v1.0
  at: 2026-12-03
  status: diagnosed
---

## Current Focus

hypothesis: CONFIRMED — the shared CSS rule `.basket-table th, .week-table thead th { ... white-space: nowrap }` (src/styles.css:474-478) applies `white-space: nowrap` to *every* basket header cell, including the `th[scope="row"]` Item cells. The week table applies the same rule only to `thead th`, so its Day rowheaders wrap. Because the Item cell cannot wrap, long item names plus the `.ingredient` "for ..." line and the estimate label force the first column to grow very wide inside a table whose `min-width` is 44rem. The pinned column then occupies most of a 375px viewport, so the price columns are pushed far to the right and the result looks and behaves unlike the meal-plan table.

test: Read src/styles.css:474-478 and compared with the equivalent week-table rule at :525-543; read the markup in src/components/ShoppingList.tsx:170-202 and src/components/WeekPlan.tsx:141-162; confirmed 375px is the test viewport while the table minimum is 44rem (src/styles.css:459).
expecting: Only the `<thead>` cells should get `white-space: nowrap`; rowheaders should wrap, and the pinned Item column should have a deliberate narrow width so the scrolling columns remain reachable on a phone-width screen.

## Symptoms

expected: Item column behaves like the meal-plan Day column — narrow, wrapped, pinned; other columns scroll within reach.
actual: User report (UAT Test 9): "Is item column min width is 375px? Because when i see it in smaller screen width, the item column are not fixed like day column in meal planner table. Instead, it makes me to scroll to the other side to see the details which i think the item column is too long. Correct the table design, following UX best practices."

## Root Cause

- Primary: `white-space: nowrap` is applied to all `.basket-table th` cells, including rowheaders, so the Item column can never wrap and becomes too wide (src/styles.css:474-478).
- Contributing: the Item column has no width constraint, so auto table layout gives the long unwrapped content most of the 44rem table width, leaving the price columns off-screen on a 375px viewport.
- Not the cause: the sticky/rowheader mechanism itself (`.basket-table th[scope="row"] { position: sticky; left: 0 }` at src/styles.css:505-510) matches the approved week-table pattern and is intact.

## Suggested Fix Direction (non-binding)

Scope `white-space: nowrap` to `.basket-table thead th` only (as the week table does), give the pinned Item column an explicit reasonable width, keep long text wrapping with `overflow-wrap: anywhere`, keep the `#f1f8e9` estimated-row tint and text-first estimate label on the pinned cell, and add a regression test that detects the nowrap-on-rowheader pattern. Update 04-UI-SPEC.md only if the user explicitly amends the locked table rows.
