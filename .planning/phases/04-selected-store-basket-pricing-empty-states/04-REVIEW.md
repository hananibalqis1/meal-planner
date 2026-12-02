---
phase: 04-selected-store-basket-pricing-empty-states
reviewed: 2026-12-02T06:44:26Z
depth: standard
files_reviewed: 8
files_reviewed_list:
  - src/App.tsx
  - src/lib/basket.ts
  - src/components/ShoppingList.tsx
  - src/styles.css
  - tests/app.test.tsx
  - tests/basket.test.ts
  - tests/phase04-presentation.test.tsx
  - tests/shoppinglist.test.tsx
findings:
  critical: 0
  warning: 2
  info: 0
  total: 2
  necessity: 1
status: issues_found
---

# Phase 4: Code Review Report

**Reviewed:** 2026-12-02T06:44:26Z
**Depth:** standard
**Files Reviewed:** 8
**Status:** issues_found

## Summary

Reviewed the eight source/test files changed across plans 04-01…04-04 (`c1d41c9..aa8928f`), cross-referencing `src/lib/types.ts`, `src/lib/shops.ts`, `src/lib/storage.ts`, `src/lib/catalog.ts`, the approved `04-UI-SPEC.md`, `04-CONTEXT.md` and the four plan summaries. `npm test` is green (25 files / 243 tests) and `npm run build` (`tsc -b && vite build`) succeeds; neither gate covers the two findings below.

The prior review's four substantive findings were verified and confirmed fixed in the current tree: WR-01 (dead D-02 branch) is resolved by the `.some()` → `.every()` confirmed-classification change at `basket.ts:306-307` plus the live `estimateSource: 'selected'` path at `:327-332`; IN-01 by the neutral `estimateLabel` third branch (`ShoppingList.tsx:32-37`); IN-02 by importing and using `STATE_VERSION` in both App writers (`App.tsx:14,77,116`); and IN-03 by the scoped summary/store typography rules. The D-02/D-03/D-04 arithmetic invariants (`confirmed + estimated = grand total`, `sum(subtotals) = grand total`, counted-once) are pinned by `tests/basket.test.ts:423-445` and hold. No security issues were found: no `eval`, `innerHTML`, network calls, hardcoded secrets or injection sinks; all user/price text is React-escaped; the clipboard path is fail-soft; state writes remain confined to `saveState` under one key; and the defensive error never renders raw exception text.

Two issues remain. The approved typography contract is still violated by the pre-existing `.subtotal` 700 weight, which the phase's new CSS comment and "sole bold grand total" test incorrectly claim to have closed (WR-01). The `sumLines` legacy-basket fallback still guards a state no caller can produce (WR-02, necessity). Necessity review was performed at standard depth; no structural findings or external-reviewer evidence were supplied for this pass.

## Narrative Findings (AI reviewer)

## Warnings

### WR-01: Per-store subtotal still renders at 700 — approved typography contract not met

**File:** `src/styles.css:539-540` (supporting: `src/components/ShoppingList.tsx:201`, `src/styles.css:387-397,423-442`, `tests/phase04-presentation.test.tsx:52-59`, `.planning/phases/04-selected-store-basket-pricing-empty-states/04-UI-SPEC.md:60,80`, `04-04-SUMMARY.md:36`)
**Issue:** The approved UI-SPEC prescribes "per-store subtotals stay at 16px/600 and must never be styled larger or bolder than the grand total" and states that weights are limited to 400/600 with `.grand-total` being "the only 700 in scope". Plan 04-04 explicitly claims "`.grand-total` remains the only 700 weight" and adds a CSS comment saying exactly that (`src/styles.css:387-388`). But `.subtotal { font-weight: 700; }` is unchanged at `src/styles.css:539-540`, and that class is applied to every per-store subtotal (`ShoppingList.tsx:201`). The new "sole bold grand total" gate in `tests/phase04-presentation.test.tsx:52-59` only asserts `.grand-total` is 700; it never asserts `.subtotal` is 600, so the contract violation passes every automated check. This is a documented contract deviation, not a style preference — the spec uses prescriptive "must" language and the phase asserts compliance it does not achieve.
**Fix:**
```css
/* src/styles.css:539 — make the grand total genuinely the sole 700 weight */
.subtotal {
  font-weight: 600;
  text-align: right;
  margin: 0.5rem 0 0;
}
```
And close the test gap so the claim is fail-detectable:
```ts
// tests/phase04-presentation.test.tsx, 'keeps the approved summary typography…'
expect(ruleBody('.subtotal')).toMatch(/font-weight:\s*600/);
```

### WR-02: Impossible-state guard — `sumLines` legacy-total fallback cannot fire

**File:** `src/components/ShoppingList.tsx:40-45,71-72,136-137`
**Category:** necessity
**Issue:** `sumLines` exists to support "older baskets that predate the additive optional totals," but that state cannot occur in this stack. `buildBasket` sets both `confirmedTotal` and `estimatedTotal` on every return path — `emptyBasket` at `src/lib/basket.ts:38-47` and the priced return at `:363-370` — and `safeBasket` (`:374-385`) only delegates to it. `ShoppingList`'s sole production caller (`src/App.tsx:48-55,143-149`) always passes the freshly derived basket; the persisted `state.basket` is deliberately computed for schema compatibility only and never rendered (`App.tsx:74,107`). Both consumers of the fallback (DOM at `:136-137` and clipboard at `:71-72`) therefore always take the left side of `??`. This is a generality-without-instantiation / impossible-state guard: real code runs on every render but defends against nothing. (Carried over as open from the prior review's IN-04; still present after 04-04.)
**Fix:** Remove `sumLines` and read the totals directly, or narrow the rendered-basket type so the totals are required while leaving them optional only in the persisted `Basket` schema:
```ts
const confirmed = basket.confirmedTotal ?? 0;
const estimated = basket.estimatedTotal ?? 0;
```
If legacy rendering is genuinely intended, add a test that feeds a totals-less basket through the real `App` path; otherwise document that all rendered baskets are freshly derived.

---

_Reviewed: 2026-12-02T06:44:26Z_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: standard_
