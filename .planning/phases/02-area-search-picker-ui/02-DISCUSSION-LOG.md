# Phase 2: Area Search & Picker UI - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-11-27
**Phase:** 2-area-search-picker-ui
**Areas discussed:** Picker placement

---

## Picker placement

| Option | Description | Selected |
|--------|-------------|----------|
| Onboarding + Settings | Replace state/district dropdowns where location is already chosen | ✓ |
| Shopping-list screen | Put the picker next to the basket | |
| Dedicated Area view | Separate screen/tab for choosing area | |

**User's choice:** Onboarding + Settings.

## Old fields

| Option | Description | Selected |
|--------|-------------|----------|
| Replace them with the picker | One control; district fallback inside picker | ✓ |
| Keep as fallback | Dropdowns if search returns nothing | |
| Keep both visible | Picker plus dropdowns side by side | |

**User's choice:** Replace them with the picker.

## On select

| Option | Description | Selected |
|--------|-------------|----------|
| Set area, then use existing save flow | Onboarding submit / Settings confirm regenerates | ✓ |
| Regenerate immediately on selection | Instant rebuild, no confirmation | |
| Only remember the area | Wait until shopping-list screen | |

**User's choice:** Set area, then use existing save flow.

## Persistence

| Option | Description | Selected |
|--------|-------------|----------|
| Yes — part of saved profile | Replaces state/district fields; survives reload | ✓ |
| No — session only | Re-pick on every load | |

**User's choice:** Yes — part of saved profile.

---

## the agent's Discretion

Result ranking, exact row labels, result limits, empty/no-result wording and unusual-input handling were not discussed; planner has discretion under locked constraints.

## Deferred Ideas

None. Store-selection persistence remains v2 (STORE-03).
