# Phase 4: Selected-Store Basket Pricing & Empty States - Discussion Log

> Audit trail only. Decisions are captured in 04-CONTEXT.md.

**Date:** 2026-12-01
**Areas discussed:** Which shops price the basket; Empty/missing states; Layout; Keeping the plan intact

## Which shops price the basket
- Chose "Only the shops I ticked" (recommended) — never silently add unselected shops.
- For a missing price at a ticked shop: user asked for an estimate from other selected shops; chose **average** across selected shops that stock it, labelled as estimate.
- If none of the selected shops stocks it: **estimate from all shops in the chosen area**.
- Estimated amounts included in totals but shown separately.

## Empty and missing states
- Chose all four: no shops selected → prompt to pick; no area → prompt to choose area first; unpriced items → own group; no ingredients → say plan is empty.

## Layout
- Chose one section per store with subtotal and estimate note, then a single summary with confirmed + estimated + grand total.

## Keeping the plan intact
- Chose meals and cheat day unchanged; recompute only the basket when selected shops change.

## Deferred
- Cross-session store selection persistence (v2); per-item shop choice (out of scope).
