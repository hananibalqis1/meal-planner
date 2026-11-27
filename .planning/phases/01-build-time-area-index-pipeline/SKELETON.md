# Walking Skeleton — Meal Planner (Area Index Pipeline)

**Phase:** 1
**Generated:** 2026-11-27

## Capability Proven End-to-End

One real bundled shop address (`LOT 37087, TMN DAIMAN JAYA, 81900 KOTA TINGGI`, Johor) travels from a
build-time CSV row through a pure parser into a committed `areas.json` postcode/town/district entry and
is proved by a runnable test — with no address parsing in the browser and no network call.

## Architectural Decisions

| Decision | Choice | Rationale |
|---|---|---|
| Derivation tier | Build-time Node ESM scripts (`scripts/*.mjs`), never client code | Locked by DATA-01 and AGENTS.md constraints: offline-first, no runtime parsing, no new deps |
| Source of truth | Committed `src/data/generated/prices.json` (325 premises, 16 states, 165 districts); raw CSVs stay local-only | Raw `data/pricecatcher/*.csv` are never committed; the snapshot is the offline derivation input |
| Artifact | `src/data/generated/areas.json`, committed, minified, sorted keys, fixed `schemaVersion`, no wall-clock field | Deterministic rebuilds keep previously chosen area keys stable across refreshes (D-07) |
| Postcode type | 5-character string everywhere; numeric queries normalized with `padStart(5, '0')` (D-04) | `Number('01000') === 1000`; leading-zero postcodes must round-trip |
| Area key contract | postcode = `ddddd`; town = `normalizedTown|state|district` (D-07/D-08); district fallback = `state|district` | Same-named towns stay distinct; Phase 2 and saved selections depend on these exact keys |
| Shop linkage | `premiseCode` back-references only, never copied address strings | Keeps combined generated data within the ~2 MiB budget and avoids drift from `prices.json` |
| Size gate | Combined `prices.json` + `areas.json` ≤ 2 × 1024 × 1024 bytes; failure throws and exits non-zero | "Fails loudly rather than shipping an oversized snapshot" (ROADMAP success criterion 4) |
| Dependency stance | Node built-ins + already-installed Vitest/`node:test` only | No new runtime dependencies; package legitimacy gate not applicable |
| Runtime consumer | Phase 2 imports the artifact into `src/lib/areas.ts`; existing `vite-plugin-pwa` precaches it | No service-worker config change, no runtime parse, no fetch |

## Stack Touched in Phase 1

- [x] Project scaffold — existing Node 24 ESM + Vite + Vitest; no new packages
- [x] Routing — none by design; this phase has no UI route (build-time contract only)
- [x] Data — one real read (committed snapshot / fixture CSVs) and one real write (`areas.json`)
- [x] UI — none by design; the typed contract in `src/lib/types.ts` is the handoff to Phase 2's picker
- [x] Deployment — documented local run: `node scripts/refresh-data.mjs --from-snapshot src/data/generated/prices.json`; `npm run build` still produces the static PWA bundle

## Out of Scope (Deferred to Later Slices)

- Runtime postcode/town search UI, ranking and ReDoS-safe query handling — Phase 2
- Shop list, multi-select and selected count — Phase 3
- Selected-store basket pricing and empty states — Phase 4
- Full offline/no-network, attribution and size invariant gate — Phase 5 (Phase 1 only adds the build-time byte gate)
- Changing `PREMISES_PER_DISTRICT = 2`, adding packages, or calling any network/geocoder API

## Subsequent Slice Plan

Each later phase adds one vertical slice on top of this skeleton without altering its architectural decisions:

- Phase 2: user types a postcode or town and sees ranked, offline area results with district fallback
- Phase 3: user sees and multi-selects the real shops in the chosen area
- Phase 4: basket is priced only from selected stores with per-store subtotals and honest empty states
- Phase 5: offline, reachability, attribution and byte invariants gate the release
