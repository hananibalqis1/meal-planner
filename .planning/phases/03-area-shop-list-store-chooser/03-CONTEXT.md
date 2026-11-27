# Phase 3: Area Shop List & Store Chooser - Context

**Gathered:** 2026-11-27
**Status:** Ready for planning

<domain>
## Phase Boundary

This phase shows the real shops available in the user's chosen area and lets them multi-select which shops will price the basket. It owns requirements STORE-01 and STORE-02. Selections are ephemeral (session-only); persistence is v2 (STORE-03). Basket pricing from the selected stores is Phase 4.
</domain>

<decisions>
## Implementation Decisions

### Shop list scoping

- **D-01:** Resolve the chosen area to shops using the selected area record's `premiseCodes` from `src/data/generated/areas.json`, not by filtering `prices.json` on the derived district alone. This naturally includes shops across multiple districts for one postcode and addresses code-review finding WR-02. — **Reversibility:** costly — the area-to-shop contract is shared with Phase 4 basket pricing.
- **D-02:** Shop rows show premise name and address only; do not add state/district detail to each row, even for multi-district postcodes. — **Reversibility:** reversible — presentation only.
  - **Conflict note:** ROADMAP Phase 3 success criterion 4 says "scoped to the chosen area with state/district context". The user locked D-02 to hide per-row district detail; interpret that criterion as *scoping* the list to the chosen area (not a nationwide catalog), not as a per-row label requirement. The area context is already confirmed by the selected area from Phase 2.
- **D-03:** If an area record references a premise missing from `prices.json`, skip it; show the documented no-shops state if no valid shops remain. — **Reversibility:** reversible — fallback behavior only.
- **D-04:** The selected store set lives ephemerally in React state (`src/App.tsx` / component state) and is never written to `localStorage` in v1. — **Reversibility:** costly — moving to persistence later requires a storage shape change and migration (STORE-03).

### Selection UX

- **D-05:** The shop list and multi-select are presented inline in Onboarding and Settings directly after the area picker. — **Reversibility:** reversible — both hosts already render the picker.
- **D-06:** Each shop row has a checkbox with an accessible label; a live "N selected" count sits near the shop-list heading. — **Reversibility:** reversible — UI contract only.
- **D-07:** No shops are selected by default when an area is first chosen; the user picks explicitly. — **Reversibility:** reversible — default state only.
- **D-08:** Changing the area clears the current selection, since those shops belong to the previous area. — **Reversibility:** reversible — selection reset rule.

### the agent's Discretion

Select-all/clear-all details, result limits and empty-state copy were offered but not selected for discussion. The planner has discretion within the locked constraints: offline-first, no new runtime dependencies, no map/GPS, and no store-selection persistence in v1.
</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project and scope
- `.planning/PROJECT.md` — full product goal and locked constraints.
- `.planning/REQUIREMENTS.md` — v1 requirements STORE-01 and STORE-02; v2 STORE-03/04.
- `.planning/ROADMAP.md` § Phase 3 — goal, mode and success criteria.
- `.planning/STATE.md` — current project position.

### Prior decisions and known issues
- `.planning/phases/02-area-search-picker-ui/02-CONTEXT.md` — locked area-picker and persistence decisions from Phase 2.
- `.planning/phases/02-area-search-picker-ui/02-REVIEW.md` — finding WR-02 (multi-district postcodes) that D-01 addresses.
- `.planning/research/SUMMARY.md` — store-selection research and shop-count policy.

### Codebase
- `.planning/codebase/STRUCTURE.md` — file layout and where to add components/tests.
- `.planning/codebase/CONVENTIONS.md` — naming, styling and error-handling patterns.
- `.planning/codebase/STACK.md` — toolchain and dependency constraints.
</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/lib/areas.ts` — `searchAreas` and `AreaIndex`-related types; the selected area record is the input to shop resolution.
- `src/data/generated/areas.json` — postcode/town/district records with `premiseCodes` arrays; the shop-list source per D-01.
- `src/data/generated/prices.json` — premise name, address, state, district and prices; resolve each `premiseCode` here.
- `src/components/AreaPicker.tsx` — reusable picker with controlled state and `onSelect` callback; the store chooser should mirror this pattern.
- `src/components/Onboarding.tsx` / `src/components/Settings.tsx` — the two hosts where the shop list appears inline (D-05).
- `src/App.tsx` — owns `AppState` and regeneration callbacks; the ephemeral selection is passed upward from here (D-04).
- `src/lib/types.ts` — shared domain types; extend with a store-selection type rather than redefining.
- `tests/areapicker.test.tsx`, `tests/areas.test.ts` — existing component and data-wide test patterns.

### Established Patterns
- Pure domain logic in `src/lib/`, presentational components in `src/components/`, all styles in `src/styles.css`.
- Controlled components with named props interfaces and `onChange`/`onSelect` callbacks.
- Literal string matching only; no runtime network; no new dependencies.
- `import type` for type-only imports; `role="alert"` / `role="status"` for user-facing messages.

### Integration Points
- `src/App.tsx` — pass selected premiseCodes to the basket in Phase 4; this phase only produces the selection.
- `src/lib/storage.ts` — do NOT change the v2 schema; v1 selection is ephemeral.
</code_context>

<specifics>
## Specific Ideas

- User's goal: "allow user to choose their groceries location area so when they see their groceries list, the store and price will list out based on their location."
- One postcode can reference shops in multiple districts; include all of them via `premiseCodes` (D-01) but do not show district detail on rows (D-02).
- Keep the current pair of hosts (Onboarding and Settings) so user flow stays unchanged.
</specifics>

<deferred>
## Deferred Ideas

- STORE-03: persist selected store set across sessions — v2, not this phase.
- STORE-04: favourite/default store set and filtering or sorting by chain — v2.
- Select-all/clear-all details, result limits and empty-state copy are left to the planner's discretion under locked constraints.
</deferred>

---

*Phase: 3-Area Shop List & Store Chooser*
*Context gathered: 2026-11-27*
