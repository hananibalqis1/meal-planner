# Phase 2: Area Search & Picker UI - Context

**Gathered:** 2026-11-27
**Status:** Ready for planning

<domain>
## Phase Boundary

This phase lets users find and choose their grocery area by postcode or town name using the Phase 1 build-time area index, with a labeled district fallback, entirely offline. It replaces the state/district dropdowns in Onboarding and Settings and persists the chosen area in the profile. It owns requirements AREA-01 and AREA-03. Shop selection, store filtering and basket pricing belong to later phases.
</domain>

<decisions>
## Implementation Decisions

### Picker placement

- **D-01:** The area picker lives in Onboarding and Settings, replacing the existing state and district dropdowns. — **Reversibility:** one-way — the persisted `Profile` location fields change shape, so restoring the dropdowns later requires a `STATE_VERSION` migration.
- **D-02:** District fallback is a labeled result inside the same picker; there is no separate fallback dropdown. — **Reversibility:** reversible — presentation concern only.
- **D-03:** Selecting an area sets the profile's location; regeneration uses the existing save flow (Onboarding submit, Settings confirmation), not an immediate rebuild on selection. — **Reversibility:** reversible — the save flow already exists in `src/App.tsx`.
- **D-04:** The chosen area persists as part of the saved profile across sessions. Store-selection persistence remains v2 (STORE-03) and is not in this phase. — **Reversibility:** costly — depends on the D-01 profile shape change and its migration.

### the agent's Discretion

Result ranking, exact row labels, result limits, empty/no-result wording and unusual-input handling were offered but not selected for discussion. The planner has discretion within the locked constraints below.
</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project and scope
- `.planning/PROJECT.md` — full product goal and locked constraints.
- `.planning/REQUIREMENTS.md` — v1 requirements AREA-01 and AREA-03 owned by this phase.
- `.planning/ROADMAP.md` § Phase 2 — goal, mode and success criteria.
- `.planning/STATE.md` — current project position.

### Prior phase decisions and research
- `.planning/phases/01-build-time-area-index-pipeline/01-CONTEXT.md` — locked postcode/town parsing decisions D-01..D-08 that define the index contract.
- `.planning/phases/01-build-time-area-index-pipeline/01-RESEARCH.md` — parser/index pitfalls and validation architecture.
- `.planning/research/SUMMARY.md` — synthesized area-index and store-selection research.

### Codebase
- `.planning/codebase/STRUCTURE.md` — file layout and where to add new components/tests.
- `.planning/codebase/CONVENTIONS.md` — naming, styling and error-handling patterns.
- `.planning/codebase/STACK.md` — toolchain and dependency constraints.
</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/data/generated/areas.json` — committed Phase 1 index with `meta`, `postcodes`, `towns`, `districts`; lowercase tuple keys and 5-char postcode strings.
- `src/lib/types.ts` — `AreaIndex` and related types added in Phase 1; extend rather than redefine.
- `src/lib/catalog.ts` — existing `districtCatalog` and slot-coverage checks; area selection should feed the same catalog funnel.
- `src/components/Onboarding.tsx` — existing controlled form with live validation and submit flow; the picker replaces its state/district fields.
- `src/components/Settings.tsx` — existing profile editor with confirm-dialog regeneration; the picker replaces its state/district fields.
- `src/App.tsx` — owns `AppState` and the regeneration/persistence callbacks.
- `src/lib/storage.ts` — versioned `localStorage` guards; profile shape change requires a migration.
- `tests/coverage.test.ts`, `tests/areas.test.ts` — existing data-wide invariant test patterns.

### Established Patterns
- Pure search/ranking logic belongs in `src/lib/`; UI components render results and emit callbacks only.
- No runtime network calls and no new runtime dependencies.
- Never build a `RegExp` from user input; use literal `startsWith`/`includes` on normalized strings.
- Normalize for matching, preserve raw address-derived labels for display.
- Component tests use Vitest + Testing Library in `tests/*.test.tsx`; component styles go in `src/styles.css`.

### Integration Points
- `src/App.tsx` — pass the chosen area into catalog/plan/basket regeneration.
- `src/lib/storage.ts` — persist the area in `Profile` with a version migration.
</code_context>

<specifics>
## Specific Ideas

- User's phrasing: "allow user to choose their groceries location area so when they see their groceries list, the store and price will list out based on their location."
- Every one of the 325 bundled shops and all 165 districts must remain reachable, including shops with no parsed postcode.
- Postcode `01000` must remain searchable as a 5-character string.
</specifics>

<deferred>
## Deferred Ideas

None. Result ranking, display labels, empty states and unusual-input handling are left to the planner's discretion under the locked constraints; store-selection persistence is explicitly v2 (STORE-03).
</deferred>

---

*Phase: 2-Area Search & Picker UI*
*Context gathered: 2026-11-27*
