---
status: diagnosed
trigger: "[UAT Test 10 / G-04-10] Show estimated text only, without 'average from your selected shops'."
created: 2026-12-03T03:15:00Z
updated: 2026-12-03T03:15:00Z
audit_acknowledged:
  milestone: v1.0
  at: 2026-12-03
  status: diagnosed
---

## Current Focus

hypothesis: CONFIRMED — this is a copy/length change request against an approved, locked UI-SPEC, not an implementation defect. `estimateLabel()` in src/components/ShoppingList.tsx:32-37 returns three long strings ('estimated — average from your selected shops', 'estimated — average from shops in this area', 'estimated — average price'), used both in the DOM (:190-192) and in clipboard text (:64). Those exact strings are pinned by 04-UI-SPEC.md rows 76, 94 and 95 and were left to planner discretion pre-populated as prescriptive defaults, so shortening them requires an explicit user amendment before any code change.

test: Read src/components/ShoppingList.tsx:29-37, :61-66 and :188-192; read 04-UI-SPEC.md:76, :94-95, :104 and the existing amendments at :189-191; confirmed the same idea was previously deferred in 04-UAT.md and is now an active request.

## Symptoms

expected: Estimated lines show a short text-first label such as 'estimated', still visible on screen and in copied text, with the `#f1f8e9` row tint unchanged.
actual: User report (UAT Test 10): "Show estimated text only, without \"average from your selected shops\"" — previously recorded as a deferred follow-up, now promoted to an active change request.

## Root Cause

- The label strings in `estimateLabel()` are deliberately verbose to explain provenance; the user now finds them too long and wants only the word 'estimated'.
- The exact strings are locked in 04-UI-SPEC.md rows 76/94/95 and D-02/D-03, so the change is a contract amendment, not a bug fix.

## Suggested Fix Direction (non-binding)

At a blocking-human checkpoint, ask the user to confirm replacing the three long label strings with a short 'estimated' label on both screen and clipboard, keep the tint and text-first WCAG 1.4.1 guarantee at rows 76/153, and record a dated amendment superseding UI-SPEC rows 76/94/95 plus a matching D-02/D-03 note in 04-CONTEXT.md. Update the pinned tests in tests/shoppinglist.test.tsx accordingly. No new palette value or dependency.
