---
status: diagnosed
trigger: "[prefilled] zero-estimate-info-shown — UAT Test 7: 'Estimated price if RM0.00 dont need to show the info because no value to it, plus it requires a lot more things for user to read. Only show certain information when the value of that feature is needed.'"
created: 2026-12-02T01:20:14Z
updated: 2026-12-02T01:20:14Z
audit_acknowledged:
  milestone: v1.0
  at: 2026-12-03
  status: diagnosed
---

## Current Focus

hypothesis: CONFIRMED — This is a CHANGE REQUEST / expectation mismatch with the approved, locked Phase 4 UI-SPEC, not an implementation defect. The UI renders the "Estimated: RM 0.00" summary row and "Estimated prices are included in the grand total." note unconditionally because 04-UI-SPEC.md prescribes exactly that. No estimated LINE can be RM0.00 (the snapshot's minimum price is RM 1.00), so the only RM0.00 estimate figure shown is the aggregate when there were no estimates at all.
test: Traced the summary/estimate render conditions, the estimate-total arithmetic, the committed price snapshot, the locked CONTEXT/UI-SPEC/PLAN decisions, and the tests that pin the behavior.
expecting: Demonstrate that conditional hiding contradicts the locked "every estimate is text-labelled / summary always shows Confirmed + Estimated + Grand total / clipboard parity" contract and would require explicit user amendment, not a bug fix.
next_action: Return ROOT CAUSE FOUND (diagnose-only); no fix applied. List exact locked decisions requiring amendment.

## Symptoms

expected: Information about an estimate should be shown only when the estimate has a meaningful value; hide estimate note/label when the value is RM0.00.
actual: "Estimated price if RM0.00 dont need to show the info because no value to it, plus it requires a lot more things for user to read. Only show certain information when the value of that feature is needed."
errors: None reported
reproduction: Test 7 in .planning/phases/04-selected-store-basket-pricing-empty-states/04-UAT.md
started: Discovered during UAT

## Eliminated

- hypothesis: "This is an implementation defect — the UI shows an estimate label for an estimated line whose price is actually RM0.00."
  evidence: Impossible with the committed data. `src/data/generated/prices.json` has 91,063 price pairs, min sen = 100 (RM 1.00), zero zero-valued and zero negative pairs. `basket.ts:119` computes `lineTotal = round2(qty * offer.price)` and `basket.ts:238-241` averages identical real packs, so every estimated line total is ≥ RM 0.01. There is no RM0.00 estimated line to label.
  timestamp: 2026-12-02T01:20:14Z
- hypothesis: "Estimate info leaks into zero-value states because the per-line/per-store gates are missing."
  evidence: The gates exist. `ShoppingList.tsx:187-189` renders the inline estimate label only under `line.estimated`; `:201-203` renders the per-store note only when `store.lines.some(line => line.estimated)`. Both are absent when there are no estimated lines. Only the summary row `:210-212` is unconditional.
  timestamp: 2026-12-02T01:20:14Z
- hypothesis: "Showing 'Estimated: RM 0.00' is an accidental regression from Phase 4."
  evidence: It is explicitly asserted by two tests (`tests/shoppinglist.test.tsx:169-170` clipboard and `:278-282` DOM) and explicitly required by the approved UI-SPEC (`:92`, `:140`, `:144`, `:156`) and locked PLAN (`:39`, `:251`, `:254`). It is intended behavior.
  timestamp: 2026-12-02T01:20:14Z

## Evidence

- timestamp: 2026-12-02T01:20:14Z
  checked: src/components/ShoppingList.tsx summary + estimate render paths
  found: `:208-214` always renders `<p>Confirmed: {money(confirmed)}</p>`, `<p>Estimated: {money(estimated)}</p>`, `<p className="estimate-note">Estimated prices are included in the grand total.</p>`, and `<p className="grand-total">Grand total: ...</p>` with no zero-value guard. `money()` (`:6-8`) formats 0 as "RM 0.00". Per-line labels (`:187-189`) and per-store notes (`:201-203`) ARE gated on `line.estimated` / `some(line => line.estimated)`. `asText()` (`:68-74`) unconditionally appends "Estimated:" + the note to clipboard text.
  implication: The reported "info" is precisely the unconditional summary row + note; the implementation matches the spec, it does not violate it.

- timestamp: 2026-12-02T01:20:14Z
  checked: src/lib/basket.ts estimate totals and zero states
  found: `:354-359` `estimatedTotal = round2(Σ estimated lineTotal)`; `:280` `emptyBasket()` returns all-zero totals; `:291-299` every ticked shop is seeded with `subtotal: 0` and rendered (comment at `:254` explicitly records "Every ticked shop is rendered, even with no assigned lines (D-06, RM 0.00)"). `:336-347` estimated lines always come from real pool packs with real prices.
  implication: `estimatedTotal === 0` means "no estimated lines", not "a zero-priced estimate". Suppressing the row is a display-policy change, not a correctness repair.

- timestamp: 2026-12-02T01:20:14Z
  checked: src/data/generated/prices.json (via src/lib/price-data.ts decode)
  found: 91,063 `[catalogIndex, sen]` pairs, 0 zero-valued, 0 negative, minimum sen = 100 (RM 1.00). `price-data.ts:36` converts sen → RM by `/100`. `basket.ts:238-241` averages positive prices, so averages stay positive.
  implication: Rules out the "RM0.00 estimated line" reading of the report; only the summary aggregate can read RM 0.00.

- timestamp: 2026-12-02T01:20:14Z
  checked: .planning/phases/04-selected-store-basket-pricing-empty-states/04-UI-SPEC.md (approved contract)
  found: `:76` "Estimate visual treatment (prescriptive): every estimated price carries a visible inline text label ... Meaning is conveyed in text first, never by color alone, and the label is included in clipboard text." `:92` "Summary — estimated | 'Estimated: {money}' + note 'Estimated prices are included in the grand total.'" `:104` copy was pre-populated as prescriptive defaults and "not re-asked". `:138` D-02/D-03 labels "are visible text". `:139-141` totals arithmetic, "summary box containing confirmed, estimated and grand-total figures (D-06)", clipboard parity. `:153` a11y: "Meaning conveyed in text, not colour alone (WCAG 1.4.1); survives clipboard". `:156` "Text labels 'Confirmed:', 'Estimated:', 'Grand total:' on separate `<p>` elements".
  implication: The contract is unconditional. Conditional display is a spec amendment, not a bug fix.

- timestamp: 2026-12-02T01:20:14Z
  checked: 04-CONTEXT.md and 04-01-PLAN.md locked decisions
  found: 04-CONTEXT.md `:20` D-04 "the summary shows a separate 'estimated' figure so the user knows how much of the total is a guess" (reversible); `:28` D-06 "single summary showing confirmed total + estimated total + grand total" (reversible); `:36` visual marking left to planner discretion *within* the locked decisions. PLAN `:39` requires "summary shows Confirmed + Estimated + Grand total"; `:42` requires text-first labels + row tint + clipboard; `:124` "MUST NOT ... hide the estimated share"; `:143` records D-01..D-07 as NON-NEGOTIABLE and UI-SPEC copy verbatim.
  implication: Even though D-04/D-06 are marked reversible, they are user-settled and cannot be changed by an implementation fix; explicit user sign-off is required.

- timestamp: 2026-12-02T01:20:14Z
  checked: tests/shoppinglist.test.tsx, tests/basket.test.ts
  found: `shoppinglist.test.tsx:169-170` clipboard test asserts `Estimated: RM 0.00` and the note; `:278-282` DOM test asserts both too; `:223-250` pins label + tint + per-store note + clipboard label; `:252-267` pins both verbatim label strings. `basket.test.ts:158`, `:369` assert `estimatedTotal ≈ 0`; `:396-411` pin the RM 0.00 ticked-store rendering.
  implication: Changing the display requires deliberately rewriting pinned regression tests, confirming the behavior is locked rather than accidental.

- timestamp: 2026-12-02T01:20:14Z
  checked: src/styles.css
  found: `:394-400` `.estimate-note` text-first muted style, `:454-456` `.basket-table tr.estimated` tint, `:458-464` `.estimate-label` italic text. No `:empty`/zero-value CSS suppression exists.
  implication: Visual treatment is intentionally always-on when the class/element is rendered; no hidden CSS-level defect.

- timestamp: 2026-12-02T01:20:14Z
  checked: npx vitest run tests/shoppinglist.test.tsx tests/basket.test.ts
  found: 2 files passed, 38 tests passed.
  implication: The automated suite is green while UAT Test 7 fails — consistent with a new requirement, not a broken implementation.

## Resolution

root_cause: "CHANGE REQUEST / expectation mismatch with a locked contract, not an implementation defect (diagnosis-only; no fix applied). The user asks for conditional display of estimate information when the estimated value is RM0.00. The implementation is behaving exactly as the approved, locked 04-UI-SPEC prescribes: `ShoppingList.tsx:208-214` always renders the `Estimated: {money}` summary row plus `Estimated prices are included in the grand total.` note with no zero guard, and `asText():68-74` mirrors that in clipboard text (UI-SPEC `:92`, `:139-141`, `:144`, `:156`; CONTEXT D-04/D-06; PLAN `:39`, `:251`, `:254`; tests `shoppinglist.test.tsx:169-170`, `:278-282`). The per-line estimate label and per-store note ARE already conditional on `line.estimated` (`ShoppingList.tsx:187-189`, `:201-203`), so there is no leak into zero-estimate states. Crucially, an individual estimate can never be RM0.00: the committed snapshot has 91,063 price pairs with minimum RM 1.00 and no zero/negative prices, and basket.ts averages real positive packs, so every estimated line is ≥ RM 0.01 and `estimatedTotal === 0` iff there are no estimated lines. The only RM0.00 figure is therefore the summary aggregate, whose always-visible display is a deliberate transparency choice ('so the user knows how much of the total is a guess', D-04). Suppressing it to reduce reading load reverses a user-settled presentation decision and would require explicit amendment of the locked contract and two pinned tests; it is not a bug fix."

fix: "N/A — diagnosis-only mode. If the user explicitly amends the spec, the smallest coherent change is to gate ONLY the summary `Estimated:` `<p>` and its explanatory note (and the two matching `asText()` rows) on `estimated > 0`, leaving per-line labels and row tint untouched so the text-first WCAG 1.4.1 contract is preserved. Update `tests/shoppinglist.test.tsx:169-170` and `:278-282` accordingly. Do NOT gate per-line `estimate-label` or per-store notes on `lineTotal === 0`: that would contradict 'every estimated price carries a visible inline text label' and 'text-first, not colour alone' for no practical benefit, since no RM0.00 estimated line can occur with the current data."

verification: "Static trace of render conditions, totals arithmetic, data values, locked artifacts and pinned tests; confirmed the snapshot minimum price is RM 1.00 and no zero/negative prices exist; re-ran the two relevant test files (38/38 pass) proving automated green alongside the UAT failure. No runtime code changed."

files_changed: []

## Conflict With Locked UI-SPEC — exact decisions requiring explicit user amendment

Primary scope (hide the `Estimated: RM 0.00` summary row and its note when the total is zero):

1. `04-UI-SPEC.md:92` — Copywriting Contract, **"Summary — estimated"**: `"Estimated: {money}" + note "Estimated prices are included in the grand total."` — prescriptive, no zero-value condition. Add an explicit exemption or new conditional copy.
2. `04-UI-SPEC.md:140` — locked interaction rule **"Summary placement" (D-06)**: "render one summary box containing confirmed, estimated and grand-total figures". Conditional omission of "estimated" needs sign-off.
3. `04-UI-SPEC.md:156` — Accessibility Contract **"Summary figures"**: "Text labels 'Confirmed:', 'Estimated:', 'Grand total:' on separate `<p>` elements". Removing one label changes this structure.
4. `04-UI-SPEC.md:144` — **"Clipboard / print"**: `asText()` must include the confirmed/estimated/grand-total breakdown so copied text matches the screen. A conditional screen display must be mirrored in clipboard text (and its pinned test).
5. `04-CONTEXT.md:20` **D-04** (user-settled, reversible): "the summary shows a separate 'estimated' figure so the user knows how much of the total is a guess"; and `04-CONTEXT.md:28` **D-06**: "single summary showing confirmed total + estimated total + grand total".
6. `04-UI-SPEC.md:104` — states this copy was "pre-populated here as prescriptive defaults, **not re-asked**"; any change is a new user ruling, not a planner adjustment.
7. Regression tests pinning the current behavior: `tests/shoppinglist.test.tsx:169-170` and `:278-282`.

If the request is meant more broadly (hide per-line estimate labels/notes/tint when a value is zero), these ADDITIONAL locked decisions conflict:

8. `04-UI-SPEC.md:76` — **"Estimate visual treatment (prescriptive): every estimated price carries a visible inline text label ... text first, never by color alone"**. Suppressing a label on a zero-value line contradicts "every" and the text-first rule.
9. `04-UI-SPEC.md:153` — Accessibility Contract **"Estimate labels"**: "Meaning conveyed in text, not colour alone (WCAG 1.4.1); survives clipboard".
10. `04-UI-SPEC.md:126` — UI Considerations "partial | estimated lines": "Both labels are visible text"; and `04-01-PLAN.md:42`, `:124`, `:250` ("MUST NOT ... hide the estimated share").
11. `src/lib/basket.ts:254` + `04-01-PLAN.md:40`, `tests/shoppinglist.test.tsx:285-295` — if "RM0.00" refers to a ticked store's `Subtotal: RM 0.00`, hiding that section contradicts the locked D-06 "render every ticked store even with no assigned lines" decision.

## Diagnosis Notes

- **Classification:** Bohrbug / deterministic — behavior is fully explained by code + locked contract; no concurrency or environment factor. Sub-type: expectation mismatch / change request.
- **Specialist hint:** typescript (React/TSX component and pure TS domain code; no platform-specific error).
- **Confidence:** High — direct evidence from source, data, approved artifacts, and pinned tests; competing "RM0.00 estimated line" reading disproved by the data.
