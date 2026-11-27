# Architecture Research: Area Index & Store Selection

**Domain:** Offline-first React PWA over a build-time-generated static price snapshot
**Researched:** 2026-11-27
**Confidence:** MEDIUM

> **Scope note:** This document does **not** re-map the existing system — it builds on
> `.planning/PROJECT.md` and `.planning/codebase/ARCHITECTURE.md`. It defines the component
> boundaries, data-flow direction, and build order for the *next* increment (searchable grocery
> area index + user-selected store pricing). Structural claims about the current app were
> verified against `src/lib/types.ts`, `src/lib/catalog.ts`, `src/lib/basket.ts`, and
> `scripts/refresh-data.mjs`.

## Executive Recommendation

Do not restructure the app. Extend the existing functional-core / imperative-shell design by
adding **one build-time derived index** and **one new pure domain module**, then make the
**catalog the single funnel** through which area + store selection reach the basket. Keep
`buildBasket(plan, catalog)`'s signature unchanged. Persist selected stores by the snapshot's
existing stable `premiseCode`, not by array position or shop name.

The size budget is not solved by pruning item rows — that lever is already pulled (the pipeline
emits only recipe-relevant items; the full catalogue would be ~16 MB). The remaining lever is
**shop coverage**, so expansion must be targeted and guarded by a build-time byte assertion.

## Standard Architecture

### System Overview

```text
BUILD TIME — one way, runs only via npm run refresh-data (Node, never bundled)
┌──────────────────────────────────────────────────────────────────────────────┐
│ data/pricecatcher/*.csv                                                      │
│   lookup_item.csv · lookup_premise.csv · pricecatcher_YYYY-MM.csv            │
└──────────────────────────────────┬───────────────────────────────────────────┘
                                   │ parse + filter + median + address parse
                                   ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│ scripts/refresh-data.mjs  (+ new pure helpers: address-parse.mjs,            │
│ area-index.mjs)                                                              │
│   • recipe-item filter (already present)  • PREMISES_PER_DISTRICT cap         │
│   • postcode validation / town extraction • stable area keys                 │
│   • SIZE GATE: assert prices.json + areas.json <= ~2 MB                       │
└──────────────────────────────────┬───────────────────────────────────────────┘
                                   │ writes (committed)
                                   ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│ src/data/generated/   prices.json (existing)  +  areas.json (NEW, compact)  │
└──────────────────────────────────┬───────────────────────────────────────────┘
                                   │ read-only import, bundled once
                                   ▼
RUNTIME — one way, top-down, all pure and synchronous
┌──────────────────────────────────────────────────────────────────────────────┐
│ src/lib/areas.ts  →  src/lib/catalog.ts  →  src/lib/basket.ts                │
│ (search/resolve)     (filter+fallback)      (price selected stores)           │
└──────────────────────────────────┬───────────────────────────────────────────┘
                                   │ results down
                                   ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│ src/App.tsx (sole orchestrator) → src/components/* (controlled, presentational)│
└──────────────────────────────────┬───────────────────────────────────────────┘
                                   │ callbacks up ONLY
                                   ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│ AppState v2 → src/lib/storage.ts (the only localStorage boundary)            │
│               persist selected area + selected premiseCodes, prune stale IDs │
└──────────────────────────────────────────────────────────────────────────────┘
```

**Direction rule:** data and results flow *down* (data → lib → App → UI); user intent flows
*up* through callbacks only (UI → App → AppState → re-run the pure pipeline top-down). No
layer imports upward; no component imports raw snapshot JSON.

### Component Responsibilities

| Component | Owns | Boundary / contract | Typical implementation |
|-----------|------|---------------------|------------------------|
| **Pipeline** (`scripts/`) | CSV parsing, halal/item filtering, median pricing, address parsing, postcode validation, town extraction, area-key generation, byte budget | Node-only; **must never be imported by `src/`**; outputs committed JSON | Pure helpers in `scripts/address-parse.mjs` + `scripts/area-index.mjs`, called from existing `refresh-data.mjs:main()` |
| **Area index** (`src/lib/areas.ts` + `src/data/generated/areas.json`) | Query normalization, ranked area search, `areaKey → premiseCodes[]`, district fallback entry | Pure, synchronous; input is the generated index + a string query; output is plain data | `searchAreas(index, query, limit): AreaMatch[]`, `resolveArea(index, key): Area` |
| **Catalog** (`src/lib/catalog.ts`) | **Single funnel**: area + selected `premiseCode[]` → scoped premise list + honest provenance note; retains district fallback ladder | Extends existing `DistrictCatalog` shape; returns the same type so `basket.ts` is untouched | `areaCatalog(data, index, areaKey, selectedCodes)`; filter by `premiseCode`, then apply existing fallback ladder when empty/incomplete |
| **Basket** (`src/lib/basket.ts`) | Ingredient aggregation, pack selection, per-store totals, provenance | **Public signature unchanged**: `buildBasket(plan, catalog)`. Consumes an already-scoped premise list | Reuse the existing "all premises" candidate path (`candidateFor(premises.map(...))`) for user-selected sets; keep single/pair comparison only for legacy fallback |
| **App orchestrator** (`src/App.tsx`) | `AppState` ownership, recompute triggers, persistence | Adds area/store selection to the same recompute path already used for cheat-day/location changes | `handleAreaChange`, `handleStoreToggle` → recompute areas→catalog→basket → `persist()` |
| **Persistence** (`src/lib/storage.ts`) | Versioned load/save, `premiseCode` revalidation | Only module allowed to touch `localStorage`; bump `STATE_VERSION` 1→2 | On load, drop selected codes absent from current snapshot; keep in-memory state usable on quota/block errors |
| **UI choosers** (`src/components/AreaChooser.tsx`, `StoreChooser.tsx`) | Search input (local), option rendering, selection display | **Controlled**: receive typed options + current value via props; emit `onSelect(areaKey)` / `onToggleStore(code)` | No `prices.json` import, no filtering logic, no domain calls beyond pure helpers if needed |

## Recommended Project Structure

```text
scripts/
├── refresh-data.mjs            # existing — snapshot builder; add size gate + call helpers
├── csv.mjs                     # existing
├── address-parse.mjs           # NEW, pure, Node-only: validate 5-digit postcode vs lot/PTD, extract town
└── area-index.mjs              # NEW, pure, Node-only: premises → compact areas.json
src/
├── data/generated/
│   ├── prices.json             # existing (~1.7 MB)
│   └── areas.json              # NEW: [{ key, label, postcode?, town?, state, district, premiseCodes }]
├── lib/
│   ├── areas.ts                # NEW pure search/resolve + district fallback mapping
│   ├── catalog.ts              # EXTEND: area/store selection funnel
│   ├── basket.ts               # EXTEND minimally: all-selected pricing path
│   ├── storage.ts              # EXTEND: state v2 + prune stale premiseCodes
│   ├── types.ts                # EXTEND: Area, AreaMatch, StoreSelection, scoped catalog fields
│   └── (profile/plan/packs/nutrition unchanged)
├── components/
│   ├── AreaChooser.tsx         # NEW controlled search + select
│   ├── StoreChooser.tsx        # NEW controlled multi-select of premises in area
│   └── (existing components unchanged except Settings/Onboarding props)
└── App.tsx                     # wire the new pipeline stage
```

### Structure Rationale

- **`scripts/address-parse.mjs` / `area-index.mjs` separate from `refresh-data.mjs`:** address
  heuristics are the most likely part to change (more postcode edge cases). Keeping them as pure,
  independently testable Node modules means the parsing rules can be iterated without touching
  the snapshot writer, and they stay out of the browser bundle.
- **`areas.json` separate from `prices.json`:** the chooser needs a tiny directory
  (labels + `premiseCodes`), not item/price rows. Splitting keeps search on a small structure and
  makes the byte budget auditable per artifact. Both remain bundled static imports — the split
  is for clarity and independent validation, not lazy loading (offline-first forbids runtime fetch).
- **`src/lib/areas.ts` as a sibling of `catalog.ts`, not inside it:** search is a different
  concern from price resolution. A user can search without a basket; tests can cover ranking
  independently of fallback logic.
- **Catalog as the funnel:** every downstream consumer already reads `catalog.premises`. Making
  selection scope that list once avoids duplicating filters in the basket, UI, and storage.
- **No new folders beyond these:** the app is small and its layering is working; extra
  abstraction (reducer library, context, state machine) would add ceremony without removing
  rework.

## Architectural Patterns

### Pattern 1: Build-time derived index, runtime linear scan

**What:** Parse shop addresses once at build time into normalized area records with stable keys
and `premiseCodes`. At runtime, match a query with a deterministic linear scan over normalized
tokens — no search library, no runtime index construction.

**When to use:** A few hundred to a few thousand flat records, offline-first, tight byte budget,
and queries are postcode/town prefixes rather than full-text document search.

**Trade-offs:** Zero added dependencies and zero added snapshot bytes beyond the compact index;
deterministic and trivially testable. Costs O(n) per keystroke, which is negligible at this
scale. A library such as MiniSearch (in-memory, zero-dep, prefix/fuzzy/field boosting) or Fuse.js
(~6.8–8.6 kB gzip depending on build) becomes worthwhile only if typo tolerance or ranked
relevance is a product requirement — and even then it must be isolated in `areas.ts`, never in a
component.

**Example:**
```typescript
// scripts/area-index.mjs (build-time, pure)
export function toAreaRecord(premise) {
  const postcode = validPostcode(premise.address); // 5 digits, not lot/PTD id
  const town = postcode ? undefined : extractTown(premise.address);
  const key = postcode ? `${premise.state}|${premise.district}|PC:${postcode}`
                       : `${premise.state}|${premise.district}|TN:${slug(town ?? premise.district)}`;
  return { key, label: postcode ?? town ?? premise.district,
           postcode, town, state: premise.state, district: premise.district,
           premiseCodes: [premise.premiseCode] };
}

// src/lib/areas.ts (runtime, pure) — ranking is explicit and deterministic
export function searchAreas(index, query, limit = 8) {
  const q = normalize(query); // lowercase, collapse whitespace, strip punctuation
  return index.records
    .map(area => ({ area, score: scoreArea(area, q) })) // exact postcode > prefix > town > district
    .filter(m => m.score > 0)
    .sort((a, b) => b.score - a.score || a.area.key.localeCompare(b.area.key))
    .slice(0, limit);
}
```

### Pattern 2: Selection as a catalog filter, not a basket rewrite

**What:** The user's chosen area and stores produce a *scoped premise list*. The catalog returns
that list in the existing `DistrictCatalog` shape (plus a provenance note). The basket keeps its
signature and simply operates on the scoped list.

**When to use:** Whenever new selection criteria affect pricing — it keeps the pricing algorithm
ignorant of *why* its input was chosen.

**Trade-offs:** Minimal rework and preserved determinism. The one real change needed in
`basket.ts` is to price from **all** selected stores: today it compares only the best single store
and best pair. Its existing "all premises" candidate path (used when no single/pair covers a full
week) can be reused as the explicit-selection path instead of adding new optimization code.

**Example:**
```typescript
// src/lib/catalog.ts — new funnel, same return type
export function areaCatalog(data, areaIndex, areaKey, selectedCodes) {
  const area = resolveArea(areaIndex, areaKey);              // includes district fallback
  const available = collectPremises(data, area);            // state/district -> PremisePrice[]
  const scoped = selectedCodes.length
    ? available.filter(p => selectedCodes.includes(p.premiseCode))
    : available;
  const base = districtCatalog(data, area.state, area.district); // existing ladder
  return {
    ...base,
    premises: scoped.length ? scoped : base.premises,        // never silently empty
    note: scoped.length
      ? `Prices from selected stores in ${area.label}.`
      : `No selected store had prices; ${base.note}`,       // honest provenance
    availableIngredients: priceableIngredients(scoped.length ? scoped : base.premises),
  };
}

// src/App.tsx — basket call is unchanged
const catalog = areaCatalog(PRICES, AREA_INDEX, state.selection.areaKey, state.selection.premiseCodes);
const basket = buildBasket(plan, catalog);  // signature untouched
```

### Pattern 3: Versioned selection with revalidation on load

**What:** Persist the selected area key and `premiseCode[]` inside the existing versioned
`AppState`. On load, discard codes that no longer exist in the bundled snapshot; on storage
failure, keep the in-memory state and surface a warning.

**When to use:** Any offline app whose persisted references point into data that can be replaced
by a rebuild.

**Trade-offs:** A small migration step now prevents silently broken baskets after every data
refresh. Avoids array indices (unstable when coverage changes) and shop names (not unique).

**Example:**
```typescript
// src/lib/storage.ts — bump STATE_VERSION to 2
function migrate(raw: PersistedV2, snapshot: PriceData): PersistedV2 {
  const known = new Set<number>(/* all premiseCodes in snapshot */);
  return {
    ...raw,
    selection: {
      areaKey: raw.selection?.areaKey ?? null,
      premiseCodes: (raw.selection?.premiseCodes ?? []).filter(code => known.has(code)),
    },
  };
}
```

## Data Flow

### Request Flow

```text
[User types postcode/town]
  → AreaChooser (local query state)
  → searchAreas(AREA_INDEX, query)                [pure]
  → AreaMatch[] → onSelect(areaKey)
  → App.handleAreaChange → AppState.selection.areaKey
  → areaCatalog(data, index, areaKey, selectedCodes) [pure, fallback]
  → buildBasket(plan, catalog)                    [pure, unchanged signature]
  → persist() → storage.saveState
  → App re-renders ShoppingList / choosers from the single state object

[User toggles a store checkbox]
  → StoreChooser.onToggleStore(premiseCode)
  → App.handleStoreToggle → AppState.selection.premiseCodes
  → areaCatalog → buildBasket → persist → re-render   (same path as above)
```

### State Management

```text
AppState v2 (one persisted object, key 'meal-planner')
  ├── profile / budget / plan / cheatLog   (existing)
  └── selection                             (NEW)
        ├── areaKey: string | null           (stable, from pipeline)
        └── premiseCodes: number[]           (stable PriceCatcher premiseCode)
                 │
                 ▼ (revalidated on load against current snapshot)
UI callbacks ──► App ──► pure lib pipeline ──► results ──► UI props
```

No global store, reducer library, or context is introduced. Local `useState` remains only for
the search textbox and transient chooser UI state.

### Key Data Flows

1. **Area search → catalog → basket (primary new flow):** documented above; strictly top-down,
   with the catalog as the only place that decides which premises reach the basket.
2. **Unparseable-address fallback:** an area with no reliable postcode is represented by a
   district-level area record (`TN:<district>` or explicit `kind: 'district'`). Searching its town
   still resolves to that record; `areaCatalog` reuses the existing district fallback ladder, so
   the "areas without a reliably parsed postcode remain reachable" requirement is satisfied
   without a separate code path.
3. **No stores selected:** scoped list is empty → fall back to the catalog's premises and say so
   in `note`. Never show an empty shopping list as if it were correct.
4. **Snapshot refresh / offline update:** the SW auto-updates and ships new JSON; `loadState`
   prunes vanished `premiseCode`s; if all are gone, selection resets to the area's district
   fallback rather than crashing. No runtime network call at any point.
5. **Settings change:** area/store selection is preserved unless the user changes state (then
   reset selection, since `areaKey` is state-scoped). This mirrors the existing cheat-day/location
   recompute trigger.

## Scaling Considerations

User count is not a scaling axis here — the app is a static bundle with no backend, so 100 users
and 1M users run identical code. The real axes are **bundled data volume** and **selection size**.

| Scale (data volume) | Architecture adjustment |
|---------------------|--------------------------|
| Current: 325 shops, ~1.7 MB | Linear scan + compact `areas.json`; no search library; 2-shop cap retained |
| Expanded: ~800–1,500 shops, under ~2 MB | Targeted coverage by area demand; keep recipe-item filter; add CI byte assertion; still linear scan |
| Beyond ~2 MB | Do **not** lazily fetch (breaks offline-first). Options: coarser area grouping, shorter JSON keys, or accept a larger install size as an explicit decision — require a measure-first review |

### Scaling Priorities

1. **First bottleneck: snapshot bytes.** Already mitigated by the recipe-item filter (full
   catalogue ≈ 16 MB). Expanding `PREMISES_PER_DISTRICT` globally is the fastest way to blow the
   budget; prefer expanding only areas the chooser actually surfaces.
2. **Second bottleneck: `basket.ts` subset search.** With many selected stores, naive subset
   enumeration grows combinatorially. The existing candidate strategy (best single / best pair /
   all-premises fallback) is bounded; keep it rather than enumerating all subsets.
3. **Not a bottleneck:** search latency at this data size. Do not add a search library or worker
   for performance reasons.

## Anti-Patterns

### Anti-Pattern 1: UI importing raw snapshot JSON to build chooser lists

**What people do:** `AreaChooser`/`StoreChooser` import `prices.json`, cast to `PriceData`, and
derive state/district/area lists inline (the existing app already has this problem in
`Onboarding`, `Settings`, `ShoppingList`, and `App`).
**Why it's wrong:** couples UI to the snapshot shape, repeats casts, and duplicates filtering
logic that must stay consistent with the catalog.
**Do this instead:** expose typed lists from `areas.ts` / a single typed data module and pass them
down as props. Fix the new components first; refactor the old ones opportunistically.

### Anti-Pattern 2: Persisting array indices or shop names as selection

**What people do:** save `selectedStoreIndexes: number[]` or `premise` strings.
**Why it's wrong:** a refreshed snapshot reorders/filters shops, so saved selections silently
point at different stores or vanish.
**Do this instead:** persist `premiseCode` — already present and stable in `PremisePrice` — and
revalidate on load.

### Anti-Pattern 3: Treating an unparsed address as "no area"

**What people do:** drop premises whose address has no reliable 5-digit postcode from the index.
**Why it's wrong:** only 145/325 addresses contain a 5-digit number and some are lot/PTD ids;
dropping them would make most shops unreachable, violating a stated requirement.
**Do this instead:** emit a district-level area record for every such premise, with honest
provenance in the catalog note.

### Anti-Pattern 4: Runtime rebuilding of the index on every keystroke

**What people do:** parse all addresses in the browser inside the search handler.
**Why it's wrong:** repeated work and duplicated parsing rules between pipeline and UI.
**Do this instead:** precompute `areas.json` at build time; normalize the *query* only.

### Anti-Pattern 5: Expanding coverage without a byte gate

**What people do:** raise `PREMISES_PER_DISTRICT` from 2 to N and hope the bundle stays small.
**Why it's wrong:** item rows are already narrowed; the next MB comes entirely from more shops,
and there is no runtime signal until install size regresses.
**Do this instead:** assert total generated bytes against the ~2 MB cap inside
`refresh-data.mjs` and in CI; grow coverage incrementally against that gate.

### Anti-Pattern 6: Re-litigating item-row pruning

**What people do:** propose filtering the snapshot to "only items the basket uses" as a new size
win.
**Why it's wrong:** already implemented (`RECIPE_ITEM_PATTERNS`, ~16 MB → ~1.7 MB). Spending
phase effort here yields nothing.
**Do this instead:** treat it as an existing constraint and focus on shop coverage and index
compactness.

### Anti-Pattern 7: Two sources of truth for selection

**What people do:** keep selected stores in component-local state and mirror them into
`AppState` via effects.
**Why it's wrong:** the codebase already has a `planVersion` remount workaround for a similar
mirror; duplicating it for selection compounds the problem.
**Do this instead:** single persisted selection in `AppState`; choosers are fully controlled.

## Build Order & Phase Implications

The dependency chain is **data shape → index → catalog → basket → persistence → UI**. Build in
that order; each step has a stable contract the next can rely on, so later phases do not rewrite
earlier ones.

| Order | Phase topic | Why here | Exit evidence |
|-------|-------------|----------|---------------|
| 1 | **Pipeline + data contract** (address parsing, postcode validation, `areas.json`, byte gate) | Every downstream module depends on area keys and `premiseCodes`; doing UI first guarantees rework | Generated artifacts validate; byte assertion passes; every `area.premiseCodes` resolves in `prices.json` |
| 2 | **Area index domain** (`src/lib/areas.ts`) | Pure, independent of pricing; testable against fixed snapshots including lot-number and town-only cases | Ranking/fallback tests green; no React imports |
| 3 | **Catalog funnel** (area + selection → scoped premises, fallback preserved) | Establishes the single place where selection affects pricing; keeps basket signature stable | Existing 114 tests still green; provenance notes asserted |
| 4 | **Basket generalization + storage v2** (all-selected pricing, prune stale codes) | Depends on scoped catalog; persistence must exist before UI can write selection | Per-store totals and totals-from-selected-only tests; migration test with vanished codes |
| 5 | **UI + App wiring** (AreaChooser, StoreChooser, recompute triggers) | Thin components over stable APIs; no domain changes expected here | UAT: search by postcode and town, fallback area reachable, toggling stores changes totals |

**Roadmap flags:**
- Phase 1 needs deeper research/validation: postcode vs lot/PTD heuristics are data-dependent —
  spike against the actual 145 addresses before fixing rules.
- Phase 4 needs deeper research: confirm the existing all-premises candidate path preserves
  pack-selection correctness when extended to user-selected sets.
- Phases 2, 3, 5 are standard patterns with low research need.

## Integration Points

### Internal Boundaries

| Boundary | Communication | Notes |
|----------|---------------|-------|
| `scripts/` ↔ `src/data/generated/` | one-way file write at build time | Scripts never imported by browser bundle |
| `areas.ts` ↔ `areas.json` | typed read-only import | Keep generated shape in `types.ts` so UI never casts raw JSON |
| `areas.ts` → `catalog.ts` | pure function call with `areaKey` + `premiseCodes` | Catalog owns fallback; areas owns matching |
| `catalog.ts` → `basket.ts` | existing `DistrictCatalog` shape with scoped `premises` | Signature unchanged; provenance flows through `note` |
| `App.tsx` ↔ choosers | props down / callbacks up | Selection is single-sourced in `AppState` |
| `App.tsx` → `storage.ts` | `saveState` / `loadState` | Bump version to 2; revalidate on load |

### External Services

| Service | Integration pattern | Notes |
|---------|---------------------|-------|
| data.gov.my PriceCatcher CSVs | Build-time only via `npm run refresh-data` | No runtime network; CC BY 4.0 attribution stays in UI + README |
| Search libraries (Fuse.js / MiniSearch) | **Not adopted** in recommended design | Isolate in `areas.ts` only if typo tolerance becomes a requirement |

## Verification / Quality Notes

- All structural claims in this document were checked against source files, not inferred from
  the roadmap.
- No negative claim is made about library capabilities without a primary source; WebSearch was
  unavailable (HTTP 402), so ecosystem breadth was not surveyed — this is the main gap.
- Confidence tiers follow the `classify-confidence` seam: package-verified official docs →
  MEDIUM; unverified/no-package sources → LOW; local source/codebase-map facts → HIGH.

## Sources

- **HIGH (local primary):** `.planning/PROJECT.md`, `.planning/codebase/ARCHITECTURE.md`,
  `src/lib/types.ts`, `src/lib/catalog.ts`, `src/lib/basket.ts`, `scripts/refresh-data.mjs`,
  `src/data/generated/prices.json` — current-system shape, constraints, and existing behavior.
- **MEDIUM (official docs, package verified):** MiniSearch —
  https://lucaong.github.io/minisearch/ ; Fuse.js — https://fusejs.io/
  (in-memory/offline index, prefix/fuzzy search, zero deps; Fuse.js two builds ~8.6/6.8 kB gzip).
- **LOW (official primary, no package classification):** MDN `localStorage` —
  https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage (page modified 2026-10-12;
  per-origin string storage, `SecurityError`, undefined `file:` behavior).
- **LOW (official docs, package flagged SUS by legitimacy check):** Pagefind —
  https://pagefind.app/docs/ (post-build static index, chunked output; cited only as evidence
  that build-time indexing is a known pattern, not as a recommended dependency).
- **Gap:** WebSearch returned HTTP 402; no broad ecosystem/community survey was possible.

---
*Architecture research for: searchable area index + store selection in an offline React PWA*
*Researched: 2026-11-27*
