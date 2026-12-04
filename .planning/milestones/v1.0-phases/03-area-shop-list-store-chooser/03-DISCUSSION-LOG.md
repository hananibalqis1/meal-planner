# Phase 3: Area Shop List & Store Chooser - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-11-27
**Phase:** 3-area-shop-list-store-chooser
**Areas discussed:** Shop list scoping, Selection UX

---

## Shop list scoping

| Option | Description | Selected |
|--------|-------------|----------|
| Use the area record's premiseCodes | Resolve shops from the selected area record in areas.json | ✓ |
| Filter prices.json by derived district | Simpler but loses postcode/town precision | |
| Postcode/town first, district supplement | Add district shops when list is small | |

**User's choice:** Use the area record's premiseCodes.

## Multi-district display

| Option | Description | Selected |
|--------|-------------|----------|
| Show state · district on each row | Honest context for cross-district results | |
| Group shops by district | District subheadings | |
| Hide district detail | Premise name and address only | ✓ |

**User's choice:** Hide district detail.

## Missing premise references

| Option | Description | Selected |
|--------|-------------|----------|
| Skip it; empty list if none remain | Ignore stale refs, show no-shops state | ✓ |
| Show a placeholder row | Keep the reference visible | |
| Fall back to the district record | Use district premiseCodes instead | |

**User's choice:** Skip it; empty list if none remain.

## Selection state

| Option | Description | Selected |
|--------|-------------|----------|
| Ephemeral in App/component state | Never written to localStorage in v1 | ✓ |
| In AppState but excluded from save | Transient field with guard changes | |
| Persist it now | Brings STORE-03 into v1 | |

**User's choice:** Ephemeral in App/component state.

---

## Selection UX

| Option | Description | Selected |
|--------|-------------|----------|
| Inline in Onboarding/Settings after picker | Reuse existing hosts | ✓ |
| Dedicated store chooser view | Separate screen | |
| On the shopping-list screen | Adjacent to basket | |

**User's choice:** Inline in Onboarding/Settings after area selection.

## Marking and count

| Option | Description | Selected |
|--------|-------------|----------|
| Checkbox per row + count near header | Familiar multi-select with N selected | ✓ |
| Toggle chips with count in header | Compact but less standard | |
| Highlight rows, count in footer | Click to highlight | |

**User's choice:** Checkbox per row + count near the list header.

## Default selection

| Option | Description | Selected |
|--------|-------------|----------|
| None — user picks explicitly | Matches locked user choice | ✓ |
| All shops in the area | Convenient but unchosen shops priced | |
| Top two by item coverage | Mirrors old auto-pick | |

**User's choice:** None — user picks explicitly.

## Area change

| Option | Description | Selected |
|--------|-------------|----------|
| Clear the selection | Avoid pricing from an unrelated area | ✓ |
| Keep shops in both areas | Preserve overlap | |
| Keep all selections | Simplest but mixes areas | |

**User's choice:** Clear the selection.

---

## the agent's Discretion

Select-all/clear-all details, result limits and empty-state copy were not discussed; planner has discretion under locked constraints.

## Deferred Ideas

STORE-03 persistence and STORE-04 favourites/chain filters are v2.
