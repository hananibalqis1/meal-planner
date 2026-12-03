# Phase 4: Selected-Store Basket Pricing & Empty States - Context

**Gathered:** 2026-12-01
**Status:** Ready for planning

<domain>
## Phase Boundary

This phase makes the weekly shopping list price only from the shops the user ticked in the Phase 3 chooser, with per-store sections, subtotals, a summary separating confirmed from estimated amounts, and clear empty/missing states. It owns BASKET-01 and BASKET-02. It does not change the meal plan, the cheat day, or the data pipeline.
</domain>

<decisions>
## Implementation Decisions

### Which shops price the basket

- **D-01:** Only the user's ticked shops are used to price the basket. The basket must never silently add a shop the user did not select. — **Reversibility:** costly — the basket contract and its tests change together.
- **D-02:** If a ticked shop has no price for an ingredient, show an estimated price = the average price of that ingredient across the *selected* shops that do stock it, clearly labelled as an estimate. — **Reversibility:** reversible — pricing policy only.
- **D-03:** If none of the selected shops stocks the ingredient, estimate from **all shops in the chosen area** and label the estimate with that broader source. — **Reversibility:** reversible — pricing policy only.
- **D-04:** Estimated amounts are included in per-store subtotals and the grand total, but the summary shows a separate "estimated" figure so the user knows how much of the total is a guess. — **Reversibility:** reversible — presentation and arithmetic only.

### Empty and missing states

- **D-05:** No shops selected → prompt to pick shops; no area chosen → prompt to choose an area first; some items unpriced → show them in their own group; no ingredients at all → say the meal plan is empty. None of these crash or show a misleading total. — **Reversibility:** reversible — UI copy and branches.

### Layout

- **D-06:** One section per store with its items, subtotal, and an estimate note where needed, followed by a single summary showing confirmed total + estimated total + grand total. — **Reversibility:** reversible — presentation only.

### Keeping the plan intact

- **D-07:** Changing selected shops recomputes only the basket. Meals, cheat-day weekday, and logged cheat kcal stay untouched. — **Reversibility:** costly — touches the App regeneration path and its tests.

### the agent's Discretion

Exact wording of empty-state copy, rounding of estimated prices, and how estimates are visually marked are left to the planner within the locked decisions above.
</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project and scope
- `.planning/PROJECT.md` — product goal and constraints.
- `.planning/REQUIREMENTS.md` — BASKET-01 and BASKET-02 owned by this phase.
- `.planning/ROADMAP.md` § Phase 4 — goal, mode and success criteria.
- `.planning/STATE.md` — current project position.

### Prior decisions
- `.planning/phases/03-area-shop-list-store-chooser/03-CONTEXT.md` — how selected shops are produced and that v1 selection is ephemeral React state.
- `.planning/phases/03-area-shop-list-store-chooser/03-UI-SPEC.md` — approved copy/interaction contract for the chooser that feeds this phase.

### Codebase
- `.planning/codebase/STRUCTURE.md` — where components, libs and tests live.
- `.planning/codebase/CONVENTIONS.md` — naming, styling and error handling.
</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/App.tsx` — owns `selectedCodes` and calls `buildBasket`; the place to pass selection into the basket and to avoid regenerating the plan.
- `src/lib/basket.ts` — existing `buildBasket(plan, catalog)`; per-store candidates, pack selection, totals and `unpriced` list already exist and can be extended.
- `src/lib/shops.ts` — resolves the chosen area's `premiseCodes` to shops; the "all shops in the area" fallback in D-03 uses this.
- `src/data/generated/prices.json` + `src/lib/price-data.ts` — decoded price data with 2,137 premises for estimates.
- `src/components/ShoppingList.tsx` — existing per-store sections, subtotals, copy/print and provenance footer.
- `tests/basket.test.ts`, `tests/shoppinglist.test.tsx`, `tests/app.test.tsx` — relevant tests.

### Established Patterns
- Pure domain logic in `src/lib/`, presentational components in `src/components/`, all CSS in `src/styles.css`.
- Static JSON imports only — no runtime fetch, no new dependencies.
- `import type` for type-only imports; `role="status"`/`role="alert"` for messages.

### Integration Points
- `src/App.tsx` — pass `selectedCodes` into `buildBasket` and recompute only the basket on selection change.
- `src/lib/basket.ts` — accept selected shop codes; produce estimated lines and separate estimate totals.
</code_context>

<specifics>
## Specific Ideas

- User's words: "Only the shops I ticked"; "suggest estimate price with ingredient compare to other store available within the selected stores"; "Estimate from all shops in the area" when none of the selected shops has it; "Yes, but show them separately" for totals; "One section per store, then a summary".
</specifics>

<deferred>
## Deferred Ideas

- Cross-session persistence of selected shops is v2 (STORE-03), not this phase.
- Per-item shop choice by the user is not in scope.
</deferred>

---

*Phase: 4-Selected-Store Basket Pricing & Empty States*
*Context gathered: 2026-12-01*

## Amendments (post-UAT)

- **AM-04-01** (authored 2026-12-02): Supersedes the deterministic default-area assumption recorded in STATE.md: a fresh Onboarding submit no longer uses DEFAULT_AREA as a chosen area; Start my plan is disabled until an area is explicitly selected. Rationale: UAT G-04-6, explicit user ruling recorded 2026-12-02.
- AM-04-03 (supersedes UI-SPEC rows 92/140/144/156 and narrows 04-CONTEXT.md D-04/D-06): the summary estimate figure and its explanatory note, and the matching clipboard rows, are shown only when estimatedTotal > 0. Rationale: UAT G-04-7, explicit user ruling recorded 2026-12-02. Per-line estimate labels, row tint, per-store notes and the text-first WCAG 1.4.1 rule at rows 76/153 are unchanged.

- AM-04-05 (supersedes UI-SPEC rows 76/94/95 and narrows 04-CONTEXT.md D-02/D-03): every estimated line and its matching clipboard row show only the short text-first label "estimated"; the provenance suffix is removed. Rationale: UAT G-04-10, explicit user ruling recorded 2026-12-03. The `#f1f8e9` estimated-row tint, the text-first WCAG 1.4.1 guarantee, the narrow wrapped rowheader from AM-04-04 and clipboard/screen parity are unchanged; price data, basket arithmetic, totals, STATE_VERSION and every other UI-SPEC row are untouched.
