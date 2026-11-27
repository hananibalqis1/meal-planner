# Project Research Summary

**Project:** Meal Planner
**Domain:** Offline-first Malaysian grocery area picker + store chooser in an installable PWA (no backend)
**Researched:** 2026-11-27
**Confidence:** MEDIUM overall — project-specific facts HIGH (local authoritative files + primary snapshot analysis); external Malaysian addressing/postcode facts LOW (single, flagged Wikipedia sources); library versions/capabilities HIGH (npm registry + official docs).

> **Locked decisions from PROJECT.md — reflected throughout this summary and the roadmap implications:**
> 1. **Searchable area = validated postcode + town name parsed from shop addresses, with district fallback** (not a state/district dropdown alone).
> 2. **User selects which shops in the chosen area price the basket** — store identity from the snapshot, no user-created store database.
> 3. **No map / GPS / current-location picker** — dataset has no coordinates; geocoding would break offline-first.
> 4. **Keep the build-time snapshot** — no runtime/network price fetching, no backend.
> Also binding: CC BY 4.0 attribution must stay visible; ~2 MB offline snapshot budget; 114-test suite must stay green.

## Executive Summary

This increment adds a location-aware grocery area picker and a user-selected store chooser to an already-built, offline-first meal-planner PWA. The product is a static bundle over a build-time PriceCatcher snapshot — there is no backend and no user account. Research is unanimous that experts solve this class of problem **without a runtime dependency**: a deterministic, build-time parser derives a small area index from the messy free-text `address` field, and a plain normalized prefix/substring scan with explicit ranking handles search. Runtime geocoding, map/GPS pickers, and fuzzy-search libraries (Fuse.js/MiniSearch) are explicitly rejected as either out of scope, offline-breaking, or unnecessary for a few hundred areas. This aligns exactly with the four locked decisions.

**Recommended approach:** extend `scripts/refresh-data.mjs` with pure Node helpers (`address-parse.mjs`, `area-index.mjs`) that find all 5-digit candidates, validate them against a per-state prefix table, reject lot/PTD/PT/TB identifiers, extract town tokens, and emit a compact `src/data/generated/areas.json` of `{ key, label, postcode?, town?, state, district, premiseCodes }`. Keep postcodes as strings (leading zeros matter). At runtime, `src/lib/areas.ts` ranks matches (exact postcode → prefix → town → substring → district fallback) with a linear scan; `src/lib/catalog.ts` becomes the single funnel converting area + selected `premiseCode[]` into a scoped premise list; `buildBasket(plan, catalog)` keeps its signature; selection persists in versioned state v2 with stale-ID pruning and a real migration that preserves the cheat log. Every one of the 325 shops must remain reachable via at least its district.

**Key risks and mitigation:** the dominant risk is data-quality misparsing — a bare `\d{5}` scan turns lot/PTD numbers into phantom postcodes, numeric coercion destroys `01000`-style leading zeros, and naively treating town strings as unique keys collides across states. Mitigate with state-scoped validation (a soft signal, not proof), tuple keys `(town, state, district)`, string-only postcodes, and invariant/fixture tests over the real 145 addresses that contain a 5-digit number. The second risk cluster is functional: selection that doesn't truly constrain pricing, silent store widening on empty coverage, and a `STATE_VERSION` bump that wipes saved plans. Mitigate by making selection the authoritative input to offer collection, showing explicit "no stores selected" / labelled-fallback states, and writing a migration branch instead of a hard version gate. A build-time byte gate keeps coverage growth under the ~2 MB cap.

## Key Findings

### Recommended Stack

See `STACK.md` for full detail. The central recommendation is **no new runtime dependency**. The whole increment is plain TypeScript in `scripts/`, `src/lib/`, and `src/components/`, using only the existing toolchain.

**Core technologies:**
- **Plain TS build-time parser** (ES2022 + `strict`) — extract/validate postcode + town from `address`; auditable, testable, geocoder-free, and the only place derived data can live without a backend.
- **State→postcode-prefix table** (~16 hardcoded entries) — soft false-positive filter that rejects lot/PTD/PT/TB identifiers; prefix mismatch is a hint, not proof (cross-border areas exist).
- **Compact derived `areas.json`** — labels + `premiseCode` references (no duplicated item/address arrays); bundled once and precached automatically by the existing `vite-plugin-pwa` 2.0.0 service worker — no SW config change.
- **Plain ranked `searchAreas` in `src/lib/areas.ts`** — NFKD/case/whitespace normalization + linear `startsWith`/`includes` scan over a few hundred strings; ranking, not algorithm complexity, makes the picker feel correct.
- **React 19 `useState` + `useMemo`** — optional `useDeferredValue` + `memo()` result list only if lists grow past ~100 rows; no debounce library.
- **Vitest 5.1.2 + node:test** (existing) — parser edge cases, index invariants, ranking, basket filtering.

**Conditional only (do NOT install by default):** MiniSearch 7.2.0 or Fuse.js 7.5.0 (basic build, ~6.8 kB gzip) *if* typo tolerance / multi-token full-text ranking is validated as a real need; isolate in `areas.ts`. Evidence from the primary snapshot: 147/325 addresses contain a 5-digit run; only 125 match the shop's state; 20 are lot/PTD identifiers; ~178 have no postcode and need district fallback.

### Expected Features

See `FEATURES.md` for the full landscape and competitor comparison.

**Must have (table stakes):**
- Postcode/town type-ahead search over a build-time index (locked) — users think in postcode/town, not administrative units.
- District fallback with explicit "District-level match" label (locked) — every shop stays reachable, no false precision.
- Shop list for the chosen area (premise name, address, parsed locality) before committing.
- Multi-select store picker with select-all/none and a visible selected count (locked).
- Basket priced **only** from selected stores, with correct per-store subtotals + grand total — the Core Value.
- Provenance on every price: pack size, `as of` date, CC BY 4.0 attribution; never presented as live.
- Full flow verified offline; selection persisted in versioned local state.
- Explicit empty / no-selection / no-coverage states (normal, not errors).

**Should have (differentiators):**
- Fully offline postcode/town index derived from address text — the core technical differentiator.
- Coverage-honest result labels (match level + shop count shown at selection time).
- More usable shops per area within the ~2 MB budget (rebalance coverage by area demand, deduplicate chains, guard with a size assertion).
- Explainable, deterministic per-store pricing with tests instead of UI cleverness.
- No account, no permission prompt, no sync.

**Defer (v1.x / v2+):**
- v1.x: favourite/default store set, "cheapest among *your* selected stores", filter/sort by chain, more shops per area if budget allows.
- v2+: unit-price (RM per 100 g/ml) comparison, multiple trips/areas per week, sharing/export of the priced list.

**Anti-features (explicitly not built):** map/GPS picker, live/runtime price fetching, "price every shop then sort cheapest", unlimited shop list, treating any 5-digit token as a postcode, accounts/sync/history, delivery/payments/loyalty/scanning.

### Architecture Approach

See `ARCHITECTURE.md` for boundaries, data-flow diagrams, and anti-patterns. Do **not** restructure the app. Extend the existing functional-core / imperative-shell design: add one build-time derived index and one new pure domain module, and make the **catalog the single funnel** through which area + store selection reach the basket. Keep `buildBasket(plan, catalog)`'s signature unchanged and persist by the stable `premiseCode`, never array position or shop name. Item rows are already pruned (~16 MB → 1.7 MB), so shop coverage is the only remaining size lever and must be guarded by a build-time byte assertion.

**Major components (build order: data shape → index → catalog → basket → persistence → UI):**
1. **Pipeline** (`scripts/address-parse.mjs`, `scripts/area-index.mjs`, extended `refresh-data.mjs`) — Node-only, never bundled; postcode validation, town extraction, stable area keys, size gate.
2. **Area index** (`src/lib/areas.ts` + `areas.json`) — pure `searchAreas(index, query, limit)` / `resolveArea(index, key)` with district fallback.
3. **Catalog** (`src/lib/catalog.ts`) — `areaCatalog(data, index, areaKey, selectedCodes)` returns the existing `DistrictCatalog` shape with a scoped premise list + honest provenance `note`.
4. **Basket** (`src/lib/basket.ts`) — reuses its existing "all premises" candidate path as the explicit user-selection path; signature untouched.
5. **Persistence** (`src/lib/storage.ts`) — bump `STATE_VERSION` 1→2 with a migration branch, prune vanished `premiseCode`s, preserve cheat log.
6. **UI choosers** (`AreaChooser.tsx`, `StoreChooser.tsx`) — fully controlled, props down / callbacks up; no raw snapshot import, no domain logic.

Key patterns: build-time derived index + runtime linear scan; selection as a catalog filter rather than a basket rewrite; versioned selection revalidated on load. Directory rule: data/results flow down, user intent flows up through callbacks only.

### Critical Pitfalls

See `PITFALLS.md` for all 11 pitfalls, tech-debt table, security/UX traps, and a "looks done but isn't" checklist. Top items:

1. **Every 5-digit number treated as a postcode** — validate candidates against per-state prefix sets + positional evidence (near end, town-adjacent, `POSKOD` label); reject bare `LOT 12345`; fixture-test real messy addresses; assert a plausible distinct-postcode count.
2. **Numeric coercion destroys leading zeros** — keep postcodes as strings everywhere; normalize input with `padStart(5,'0')` only on a 1–5 digit numeric string; round-trip test `01000`.
3. **State inferred from postcode prefix** — treat existing `state`/`district` as authoritative; prefixes are a *soft* validation signal with per-state sets + cross-border exception list, never a bijection.
4. **Town string treated as a unique place name** — key towns as tuple `(normalizedTown, state, district)`; always show district/state context; normalize for matching but preserve raw token for display.
5. **Area index leaves most shops unreachable** — model hierarchy postcode → town → district; assign every one of the 325 shops at least its district; make district fallback a first-class selectable area; invariant test that all shops and all 165 districts are covered.
6. **Runtime/render parsing or any new `fetch()`** — parse once at build time into a deterministic artifact; no regexes in `.tsx`, no network.
7. **Selection doesn't constrain the basket / loses provenance** — make selection the authoritative input to offer collection; gate/remove the cross-district widening fallback when a selection exists; carry a store id on every line; test that basket store set == selected set and subtotals sum to the total.
8. **Empty/zero-coverage states crash or silently widen stores** — explicit "no stores selected" prompt; uncovered ingredients shown plainly; labelled fallback with store count disclosed; firm store-count policy (report gaps, don't add stores).
9. **State bump without migration + cheat-log invariant** — extend `isAppState()`, write a migration branch, thread `cheatLogKcal` through every regeneration path; reload-after-save regression tests.
10. **Size/coverage miscalculation** — store index by `premiseCode` reference, not duplicated address strings; `< 2 MB` assertion in pipeline + CI.
11. **CC BY 4.0 attribution lost** — keep the constant in the pipeline and render it on every data-bearing screen, including new choosers.

Also: never compile user search text into `new RegExp()` unescaped (ReDoS), validate `selectedStoreIds` from storage against the snapshot, and never use `dangerouslySetInnerHTML` for address text.

## Implications for Roadmap

Suggested phase structure (five phases), following the dependency chain discovered across research: **data shape → index → catalog → basket → persistence → UI**, with a cross-cutting hardening phase last.

### Phase 1: Build-time area index pipeline
**Rationale:** Every downstream module depends on stable area keys and `premiseCode`s; fixing the data contract first avoids guaranteed rework and lets coverage/size decisions be resolved before UI work.
**Delivers:** `address-parse.mjs` + `area-index.mjs` pure Node helpers; extended `refresh-data.mjs`; validated `areas.json` with postcode/town/district records and leading-zero-safe string postcodes; state-prefix validation + lot/PTD rejection; district fallback for all unparsed addresses; build-time `< 2 MB` byte gate; fixture + invariant tests (all 325 shops and 165 districts reachable).
**Addresses (FEATURES.md):** build-time postcode/town index + validation, district fallback, "more shops per area within 2 MB".
**Avoids (PITFALLS.md):** #1 lot/PTD as postcode, #2 leading zeros, #3 state-from-prefix, #4 town collisions, #5 unreachable shops, #6 runtime parsing, #10 size blowout.

### Phase 2: Area search domain & area picker UI
**Rationale:** Search is pure and independent of pricing; a user can search without a basket, and ranking tests can be written against a fixed snapshot before any store logic exists.
**Delivers:** `src/lib/areas.ts` with explicit deterministic ranking and literal/normalized matching (no unescaped RegExp); `AreaChooser.tsx` controlled type-ahead with postcode/town entry; visible match-level + state/district context on every result; district fallback presented as a first-class, labelled area; input normalization with `padStart`.
**Uses (STACK.md):** plain `searchAreas` linear scan, React `useMemo` (+ optional `useDeferredValue`/`memo`), no search library.
**Implements (ARCHITECTURE.md):** area index module + UI chooser over typed props.
**Avoids:** #2 leading zeros at input, #4 result disambiguation, #5 fallback visibility, ReDoS, sticky-input performance.

### Phase 3: Store chooser & persisted selection (catalog funnel + storage v2)
**Rationale:** The picker is meaningless until an area resolves to a concrete shop list, and persistence must exist before UI can write selection; establishing the catalog as the single funnel keeps the basket signature stable.
**Delivers:** `areaCatalog(data, index, areaKey, selectedCodes)` in `catalog.ts` returning the existing `DistrictCatalog` shape with scoped premises + honest `note`; `StoreChooser.tsx` multi-select with select-all/none and selected count; `AppState` v2 selection (`areaKey`, `premiseCodes[]`) with migration branch, stale-ID pruning, and cheat-log preservation; empty/no-selection states.
**Addresses (FEATURES.md):** shop list for chosen area, multi-select store picker, persisted selection, explicit empty states.
**Avoids:** #3 filter consistency, #8 empty-selection handling, #9 state wipe / cheat-log regression, unvalidated IDs from storage, two-sources-of-truth anti-pattern.

### Phase 4: Selected-store basket pricing (the Core Value)
**Rationale:** Depends on the scoped catalog from Phase 3; this is where the core promise (prices from stores the user actually visits) is delivered, and where the existing widening fallback is the most dangerous regression risk.
**Delivers:** generalize `basket.ts`'s existing "all premises" candidate path into the explicit user-selection path; per-line store id; per-store subtotals summing to grand total; provenance (`as of`, pack size, source) retained; firm store-count policy with labelled fallback for thin coverage; tests proving the basket's store set equals the selected set and that changing selection changes totals.
**Addresses (FEATURES.md):** basket priced only from selected stores + per-store subtotals, deterministic explainable pricing, coverage-honest labels.
**Avoids:** #7 selection not constraining pricing / lost provenance, #8 silent widening / crashes, aggregate-fallback exceeding the two-store rule.

### Phase 5: Coverage, size, attribution & offline hardening (cross-cutting)
**Rationale:** These are verification and trust concerns that span all phases; research suggests they can fold into P1/P4, but a dedicated gate makes them auditable before the increment ships.
**Delivers:** CI byte/chunk-size reporting against the ~2 MB cap; CC BY 4.0 attribution asserted in `meta`, README, and every data-bearing screen (including choosers); `as of` freshness warning; manual service-worker offline-install check after data rebuild; full invariant/"looks done but isn't" checklist green, 114-test suite preserved.
**Avoids:** #10 size regression, #11 attribution loss, stale PWA precache after data change.

### Phase Ordering Rationale

- **Dependency-driven:** address parsing → index → catalog funnel → basket → persistence → UI; each phase hands a stable contract to the next, so later phases never rewrite earlier ones.
- **Data-phase decisions first:** coverage/byte-budget and postcode-validation rules are resolved in Phase 1 rather than discovered during UI work.
- **Core Value last among functional work:** basket pricing (Phase 4) consumes everything before it; hardening (Phase 5) verifies the whole chain.
- **Pitfall-aware:** each critical pitfall is assigned a prevention phase with a concrete verification, so no risk is left to "parity with PriceCatcher" creep.

### Research Flags

Phases likely needing deeper research during planning (`/gsd-plan-phase --research-phase <N>`):
- **Phase 1:** postcode-vs-lot/PTD heuristics are data-dependent and the external Malaysian postcode/addressing references are LOW confidence (flagged Wikipedia). Spike the parser against the actual 145 addresses containing a 5-digit number before fixing rules; validate the per-state prefix table and cross-border exceptions against the snapshot.
- **Phase 4:** confirm the existing all-premises candidate path preserves pack-selection correctness when extended to arbitrary user-selected store sets; settle the store-count policy (two-store rule vs. reporting gaps).

Phases with standard patterns (skip research-phase):
- **Phase 2:** plain normalized prefix/substring ranking is fully specified in STACK.md/ARCHITECTURE.md; no library needed.
- **Phase 3:** versioned `localStorage` pattern and the catalog funnel are established in the existing codebase and documented in ARCHITECTURE.md.
- **Phase 5:** byte gate, attribution constant, and offline check are mechanical verification steps.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | MEDIUM | Library versions/capabilities HIGH (npm registry + official docs); "no new dependency" recommendation HIGH given verified primary data (325 shops); extraction heuristics MEDIUM (postcode-prefix table is a soft signal with cross-border caveats). |
| Features | MEDIUM | Feature landscape is well cross-checked against official competitor docs and comparison sites, but those sources are mostly MEDIUM/LOW; scope is tightly bounded to this increment and locked decisions are authoritative. |
| Architecture | MEDIUM | Phase/component boundaries, contracts, and anti-patterns verified against local source (`types.ts`, `catalog.ts`, `basket.ts`, `refresh-data.mjs`); WebSearch returned HTTP 402, so no broad ecosystem survey was possible. |
| Pitfalls | MEDIUM | Project-specific facts HIGH (`PROJECT.md`, `CONCERNS.md`, primary snapshot); general Malaysian addressing facts LOW (single, flagged sources) — treat as hypotheses to verify in Phase 1. |

**Overall confidence:** MEDIUM. The recommended build-time/no-dependency architecture is robust and well-grounded in the local codebase and primary data; the only material uncertainty is the exact postcode-extraction heuristics, which Phase 1 is explicitly flagged to spike.

### Gaps to Address

- **Postcode extraction accuracy:** 20/147 5-digit tokens are lot/PTD identifiers and cross-border postcodes exist; the prefix table is a hint, not proof. Validate heuristics against the real snapshot in Phase 1; record parse confidence in the index and label derived areas honestly.
- **Town normalization:** external sources claim the town token is the handling post office, not the municipality, with multiple valid names per place (LOW confidence). Verify against snapshot addresses; key by tuple and preserve raw token for display.
- **Coverage vs. budget:** the current top-two-shops-per-district cap yields 325 shops; whether "more shops per area" meaningfully improves the chooser within ~2 MB is unmeasured. Decide by measurement in Phase 1/5, not assumption.
- **Pack-selection correctness under user-selected sets:** unconfirmed that reusing the all-premises candidate path preserves pack selection (Phase 4 flag).
- **Store-count policy:** whether the two-store rule still applies to user-selected sets, and how to report gaps, needs an explicit decision (Phase 3/4).

## Sources

### Primary (HIGH confidence)
- `PROJECT.md` — locked decisions, active requirements, constraints, data shape, snapshot facts.
- `CONCERNS.md` — two-store aggregate fallback bug, snapshot staleness, `STATE_VERSION` hard gate, cheat-log reload bug, 1.9 MB bundle, per-keystroke recompute, attribution constant, manual PWA offline check.
- `.planning/codebase/ARCHITECTURE.md`, `src/lib/types.ts`, `src/lib/catalog.ts`, `src/lib/basket.ts`, `scripts/refresh-data.mjs`, `src/data/generated/prices.json` — current-system shape and behavior (325 shops, 145 addresses with a 5-digit number).
- npm registry + official docs — Fuse.js 7.5.0, MiniSearch 7.2.0, React `useDeferredValue`, `vite-plugin-pwa` 2.0.0 versions/capabilities.

### Secondary (MEDIUM confidence)
- `https://en.wikipedia.org/wiki/Postal_codes_in_Malaysia` (edited 2026-10-04) — 5-digit format, state prefixes, cross-border caveat.
- Official feature docs — AnyList (Stores & Filters), PriceCatcher portal + Play listing (location search, best-value list, price disclaimer, outlet-filter review), MDN/web.dev PWA offline guidance, GroceriesTracker/ListAIse comparison blogs.

### Tertiary (LOW confidence — verify in Phase 1)
- `https://en.wikipedia.org/wiki/Addresses_in_Malaysia` — town token = post-office locality, multiple names per place (article flagged "single source"/"original research").
- GroceryChop App Store listing (vendor claim), Reddit r/Frugal anecdote, mylocation.app vendor blog.
- Note: no search-provider MCP tools configured and built-in WebSearch returned HTTP 402; broad ecosystem survey unavailable.

---
*Research completed: 2026-11-27*
*Ready for roadmap: yes*
