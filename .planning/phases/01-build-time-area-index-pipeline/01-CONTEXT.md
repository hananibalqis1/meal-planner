# Phase 1: Build-Time Area Index Pipeline - Context

**Gathered:** 2026-11-27
**Status:** Ready for planning

<domain>
## Phase Boundary

This phase derives validated postcode, town and district area records from all bundled shop addresses into a compact, offline-ready area index. It covers parsing and validation rules plus the build-time artifact — not the picker UI, store selection, or basket changes. It owns requirements AREA-02 and DATA-01 from `.planning/REQUIREMENTS.md`.
</domain>

<decisions>
## Implementation Decisions

### Postcode validation

- **D-01:** Score every 5-digit candidate with multiple signals — state-prefix sets, town adjacency, position in the address — and reject tokens preceded by LOT/PTD/PT/TB markers. — **Reversibility:** costly — the parser output feeds the committed area index and its invariant tests; changing the rule requires regenerating both.
- **D-02:** When an address contains both a lot number and a real postcode, prefer the last plausible token adjacent to a town name (the `LOT ... POSTCODE TOWN` pattern). — **Reversibility:** costly — changes which postcode a shop is indexed under, requiring a full index rebuild and fixture updates.
- **D-03:** If a validated postcode's prefix disagrees with the shop's recorded state, keep the postcode and treat the source state/district as authoritative context; cross-border prefixes stay searchable. — **Reversibility:** reversible — affects labels and context, not the address data itself.
- **D-04:** Keep postcodes as 5-character strings everywhere; normalize a 1–5 digit numeric query with `padStart(5, '0')` so `01000` round-trips. — **Reversibility:** costly — a later switch to numeric storage would require regenerating the index and migrating any saved area references.

### Town extraction

- **D-05:** For addresses with a validated postcode, the searchable town is the locality token adjacent to that postcode (e.g. `81900 KOTA TINGGI` → `KOTA TINGGI`). — **Reversibility:** costly — changes town labels across the index and its tests.
- **D-06:** For addresses without a postcode, derive the town from the last locality token before the state, using a stop-list that excludes street markers such as JALAN, LOT, TAMAN and NO. — **Reversibility:** costly — affects the town entries for roughly 178 shops.
- **D-07:** Key town records by the tuple (normalized town, state, district) so repeated town names stay distinct. — **Reversibility:** costly — key format is referenced by the index and will be referenced by saved selections in a later phase.
- **D-08:** Normalize town names for matching (case, whitespace, NFKD) but preserve the raw address-derived token for display. — **Reversibility:** reversible — presentation and search normalization can be changed independently of the stored record.

### the agent's Discretion

Index record shape, stable key formatting for postcode/town/district entries, shop coverage per area and the exact size-gate threshold were offered as discussion areas but not selected. The planner has discretion within the locked constraints: offline-first, no runtime parsing, no new runtime dependencies, CC BY 4.0 attribution, and a snapshot within the ~2 MB budget.
</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project and scope
- `.planning/PROJECT.md` — full product goal, Validated requirements and locked constraints.
- `.planning/REQUIREMENTS.md` — v1 requirements AREA-02 and DATA-01 owned by this phase.
- `.planning/ROADMAP.md` § Phase 1 — goal, mode and success criteria for this phase.
- `.planning/STATE.md` — current project position and carried concerns.

### Research
- `.planning/research/SUMMARY.md` — synthesized stack, pitfalls and five-phase dependency chain.
- `.planning/research/STACK.md` — no-new-dependency recommendation; state-prefix evidence (147/325 addresses with a 5-digit run, ~20 lot identifiers).
- `.planning/research/PITFALLS.md` — postcode/lot confusion, leading-zero coercion, town uniqueness and size-budget pitfalls.

### Codebase
- `.planning/codebase/STACK.md` — toolchain and dependency constraints.
- `.planning/codebase/ARCHITECTURE.md` — build-time pipeline → static JSON → pure domain layer pattern.
- `.planning/codebase/INTEGRATIONS.md` — data.gov.my PriceCatcher is build-time only; no runtime network calls.
</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `scripts/refresh-data.mjs` — existing Node CLI that reads pre-downloaded CSVs and writes `src/data/generated/prices.json`; the area-index derivation should extend this pipeline, not replace it.
- `scripts/csv.mjs` — dependency-free quoted-CSV parser already used by the pipeline and its fixture tests.
- `src/data/generated/prices.json` — the committed snapshot holding the 325 premises, their state/district and free-text addresses that this phase parses.
- `src/lib/packs.ts` — existing unit-parsing helper pattern; shows how parse failures return `null` rather than guessing.
- `tests/pipeline.test.mjs` — fixture-driven CLI test harness (works under both `node:test` and Vitest) for adding parser/index invariants.

### Established Patterns
- Build-time derivation into a committed generated JSON artifact, never runtime parsing in `.tsx`.
- Pure, synchronous domain functions under `src/lib/`; generated data under `src/data/generated/`.
- Fixture-based tests that assert real data invariants rather than mocked behavior.
- Deterministic output: sorted keys and stable reference values across rebuilds.

### Integration Points
- `scripts/refresh-data.mjs` output directory — emit the area index alongside `prices.json`.
- Future `src/lib/areas.ts` (Phase 2) will consume the generated index; this phase defines its data contract only.
</code_context>

<specifics>
## Specific Ideas

- Example that must parse correctly: `LOT 37087, TMN DAIMAN JAYA, 81900 KOTA TINGGI` — the lot number must not become the postcode; `81900` with `KOTA TINGGI` must win.
- Leading-zero example: `01000` must remain a searchable 5-character postcode, not become `1000`.
- Cross-border prefix warning: `68xxx` appears in more than one state, so prefix mismatches must not drop a postcode.
- Every one of the 325 bundled shops and all 165 districts must remain reachable through the index or district fallback.
</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope. Index shape/keys and coverage/size policy were explicitly offered but not selected for discussion and are left to the planner's discretion under the locked constraints.
</deferred>

---

*Phase: 1-Build-Time Area Index Pipeline*
*Context gathered: 2026-11-27*
