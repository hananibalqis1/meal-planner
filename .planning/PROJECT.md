# Meal Planner

## What This Is

An offline-first Progressive Web App for Malaysian adults that turns body stats into a safe weekly calorie budget, seven days of halal meals, and a priced, store-grouped grocery list. It computes a daily target and weekly budget with one relaxed cheat day, generates six days of four halal meals, lets the user search their exact grocery area by postcode or town, pick the shops they actually visit, and prices the basket from only those shops using a bundled, attributed snapshot of data.gov.my PriceCatcher data. v1.0 (MVP) shipped on 2026-12-03.

## Core Value

A Malaysian adult can turn body stats into a safe weekly calorie budget, seven days of halal meals, and a priced, store-grouped grocery list at shops they actually visit.

## Requirements

### Validated

All items below are shipped and validated; the v1.0 requirements (AREA-01/02/03, STORE-01/02, BASKET-01/02, DATA-01/02) were all satisfied in v1.0 (2026-12-03).

- ✓ User can search for a grocery area by postcode or town name offline, with state/district context — Phase 2 (`src/lib/areas.ts`)
- ✓ Every bundled shop remains reachable through a labeled district-level fallback — Phase 2 (`src/lib/areas.ts`, `tests/areas.test.ts`)
- ✓ User can enter body stats and activity level and receive BMR, TDEE, BMI, a 7-day budget with a TDEE cheat day, and a safety-floor warning — existing (`src/lib/profile.ts`)
- ✓ User receives a deterministic six-day, four-meal halal plan with rotating protein sources and a movable cheat day — existing (`src/lib/plan.ts`, `src/data/recipes.ts`)
- ✓ User sees a store-grouped shopping list with real PriceCatcher item names, pack sizes, prices, per-store subtotals and an `as of` date — existing (`src/lib/basket.ts`, `src/components/ShoppingList.tsx`)
- ✓ User can choose a grocery area by postcode/town with a labeled district fallback, and the choice persists in a version-2 profile — Phase 2 (`src/lib/areas.ts`, `src/components/AreaPicker.tsx`, `src/lib/storage.ts`)
- ✓ App works offline as an installable PWA with versioned local state — existing (`vite.config.ts`, `src/lib/storage.ts`)
- ✓ Build-time pipeline produces a compact, attributed snapshot from the three data.gov.my CSVs — existing (`scripts/refresh-data.mjs`)
- ✓ The snapshot contains all 2,137 priced premises for full-area shop choice within the enforced 2 MiB combined gate — Phase 03 (`scripts/refresh-data.mjs`, `src/data/generated/`)
- ✓ User can see the shops available in the chosen area and select which ones to shop at — Phase 4 (`src/components/Onboarding.tsx`, `src/App.tsx`)
- ✓ The basket is priced only from the user-selected stores, with correct per-store totals and provenance — Phase 4 (`src/lib/basket.ts`, `src/components/ShoppingList.tsx`)
- ✓ Offline reachability, CC BY 4.0 attribution and the 2 MiB byte ceilings are proven by invariant tests, and the installed PWA completes the area → store → basket flow offline — Phase 5 (`tests/areas.test.ts`, `tests/coverage.test.ts`, `tests/offline.test.tsx`, `tests/build-gate.test.ts`, `05-UAT.md`)

### Active

(None — v1.0 is complete. The next milestone's requirements will be defined by `/gsd-new-milestone`.)

### Out of Scope

- Interactive map or GPS/current-location picker — the source dataset has no coordinates and would require an external geocoding service, breaking offline-first
- Live or runtime price fetching — build-time snapshot was an explicit earlier decision; no backend
- More than one grocery trip per week, delivery, payments, accounts, cross-device sync
- New capabilities beyond area/store selection (e.g. loyalty cards, multi-week history) — not part of this increment

## Context

The bundled snapshot (`src/data/generated/prices.json`) holds all 2,137 priced premises across 16 states and 165 districts in a columnar encoding — one global item catalog plus compact [item index, price in sen] pairs per premise — so full-area shop choice fits the offline budget. The committed `prices.json` + `areas.json` pair measures 1,569,506 bytes against the enforced 2,097,152-byte combined ceiling. Of those premises, 798 are reachable by a validated 5-digit postcode and 1,339 through the town/district fallback; some 5-digit address tokens are lot/PTD identifiers rather than postcodes. Shop addresses do contain town/locality names (e.g. `BATU PAHAT`, `PANDAN`) that can also be indexed. The data model has `state`, `district` and `address` only — no city column, no coordinates, no postcode column. Architecture is a pure domain layer (`src/lib/`) over static data (`src/data/`), orchestrated by `src/App.tsx`, with UI in `src/components/`. Source data is CC BY 4.0 and attribution must remain visible.

v1.0 shipped after 5 phases / 36 plans, verified by 264 automated tests across 27 files plus a passing strict TypeScript/Vite build and four human browser checks. The installed PWA completes area → store → basket fully offline with zero runtime network calls; CC BY 4.0 attribution and `as of` freshness appear on every data-bearing screen. Known non-blocking debt accepted at close is listed in `.planning/v1.0-MILESTONE-AUDIT.md` and `.planning/MILESTONES.md`.

## Constraints

- **Offline-first**: no runtime network calls; all area/store data must be bundled or derived at build time
- **Data shape**: only `state`, `district`, `premise` and free-text `address` are available from PriceCatcher
- **Size**: the combined `prices.json` + `areas.json` artifact is held under an enforced 2,097,152-byte (2 MiB) gate; full-area coverage fits via columnar encoding, and no separately fetched price asset may be introduced to bypass the gate
- **Halal**: all recipes and priced items remain halal-filtered
- **Attribution**: CC BY 4.0 data.gov.my attribution must stay in UI and README
- **Quality**: 264 automated tests currently pass (27 files); changes must keep the suite green and the strict build passing

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Searchable area = validated postcode + town name from addresses, with district fallback | Covers all shops despite only 145 addresses containing a 5-digit number, some of which are lot numbers | ✓ Good — shipped v1.0, all 165 districts reachable |
| User selects which shops in the area to price from | Matches the user's intent to see prices at stores they actually visit | ✓ Good — shipped v1.0, ephemeral selection scoped to basket |
| No map or GPS picker | Dataset has no coordinates; would need external geocoding and break offline-first | ✓ Good |
| Keep build-time snapshot approach | Prior decision; live prices are a non-goal | ✓ Good — zero runtime network proven in v1.0 |
| Area picker persisted in a version-2 profile | Replaces state/district dropdowns; requires a v1→v2 migration | ✓ Good |
| Full-area coverage supersedes the prior two-shop cap | Explicit user override: choose every priced shop in the searched area; columnar encoding fits all 2,137 premises under the unchanged 2 MiB combined gate | ✓ Good |
| Selected shop codes stay in React state only | v1 intentionally avoids persisting selection; area change clears stale selection (D-04/D-08) | ✓ Good |
| Byte gate stays at 2,097,152 bytes | Offline snapshot must stay installable; no bypass asset or runtime fetch introduced | ✓ Good — dist measured 1,842,847 bytes |
| v1.0 closed with explicit verification override | Phases 1–4 fingerprints stale after later edits, but reports stayed `passed` and the suite was green | ✓ Good — user authorized override closeout |

## Current State

**v1.0 MVP — shipped 2026-12-03.** Five phases, 36 plans, 264 passing tests, strict build green. All nine v1 requirements validated; offline area → store → basket flow confirmed by automated invariants and four human browser checks. Historical detail lives in `.planning/milestones/v1.0-ROADMAP.md` and `.planning/milestones/v1.0-REQUIREMENTS.md`; summary and accepted tech debt in `.planning/MILESTONES.md`.

## Next Milestone Goals

Not yet defined. Start `/gsd-new-milestone` to gather requirements, research and roadmap for the next increment (e.g. persisting the selected store set, beyond v1 scope).

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd-complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-12-03 after v1.0 milestone*
