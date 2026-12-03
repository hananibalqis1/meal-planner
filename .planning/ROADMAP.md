# Roadmap: Meal Planner

## Overview

This increment turns an already-built, offline-first meal planner into one that prices groceries from the shops a user actually chooses. The work follows a single dependency chain: derive a trustworthy area index at build time → let users search it by postcode/town with district fallback → show the shops in that area and let users multi-select → price the basket only from that selection with honest empty states → verify the whole chain under offline, size, reachability and attribution invariants. Each phase hands a stable contract to the next, so later phases never rewrite earlier ones.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

- [x] **Phase 1: Build-Time Area Index Pipeline** - Derive validated postcode/town/district area records from shop addresses into a compact, offline-ready bundled artifact. (completed 2026-11-27)
- [x] **Phase 2: Area Search & Picker UI** - Users find their grocery area by postcode or town name, offline, with a labeled district fallback for everything else. (completed 2026-11-27)
- [x] **Phase 3: Area Shop List & Store Chooser** - Users see the real shops in their chosen area and multi-select the ones to price from. (completed 2026-11-30)
- [x] **Phase 4: Selected-Store Basket Pricing & Empty States** - The basket is priced only from selected stores with per-store subtotals, provenance, and non-crashing empty states. (completed 2026-12-03)
- [x] **Phase 5: Coverage, Size, Attribution & Offline Hardening** - A cross-cutting verification gate proving reachability, offline operation, budget and attribution before the increment ships. (completed 2026-12-03)

## Phase Details

### Phase 1: Build-Time Area Index Pipeline
**Goal**: Area choices are backed by a trustworthy, offline-ready index derived from all shop addresses, with valid postcodes, town names and district fallbacks — no runtime parsing and no network.
**Mode:** mvp
**Depends on**: Nothing (first phase; extends the existing validated build-time snapshot pipeline)
**Requirements**: AREA-02, DATA-01
**Success Criteria** (what must be TRUE):
  1. A user can type a validated 5-digit postcode — including leading-zero ones such as `01000` — and land on the correct area.
  2. Lot/PTD identifiers never surface as selectable postcodes in search results.
  3. Every shop in the snapshot remains reachable from at least its district, so no area silently vanishes from search.
  4. The area index is bundled and available while offline, and the data refresh fails loudly rather than shipping an oversized snapshot.
  5. Area labels and keys stay stable across rebuilds, so a previously chosen area still resolves the same way after a data refresh.
**Plans**: 3/3 plans complete

Plans:
**Wave 1**
- [x] 01-01-PLAN.md — End-to-end tracer: one fixture address → parsed record → generated index entry

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 01-02-PLAN.md — Full locked parser rules plus deterministic, byte-gated artifact

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 01-03-PLAN.md — Committed areas.json and data-wide reachability invariants

### Phase 2: Area Search & Picker UI
**Goal**: Users can find the grocery area they actually shop in by typing a postcode or town name, offline, with every shop reachable even when its address lacks a reliable postcode.
**Mode:** mvp
**Depends on**: Phase 1
**Requirements**: AREA-01, AREA-03
**Success Criteria** (what must be TRUE):
  1. User can type a postcode or town name and see matching areas ranked best-first, with state and district context distinguishing same-named towns.
  2. User can enter a leading-zero postcode such as `01000` and still reach the right area.
  3. User can reach shops from addresses with no reliable postcode/town via a clearly labeled district-level fallback result.
  4. Search returns results with the network disconnected, with no backend or geocoder involved.
  5. Typing unusual characters or partial input never crashes search or exposes a raw error.
**Plans**: 3/3 plans complete

Plans:
**Wave 1**
- [x] 02-01-PLAN.md — Tracer: one postcode query through picker, versioned persistence and the existing save flow

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 02-02-PLAN.md — Ranked offline search, 165-district reachability and picker states

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 02-03-PLAN.md — Settings host, area-only confirmation gate and reload coverage

**UI hint**: yes

### Phase 3: Area Shop List & Store Chooser
**Goal**: After choosing an area, users can see its real shops and pick exactly which ones will price their basket.
**Mode:** mvp
**Depends on**: Phase 2
**Requirements**: STORE-01, STORE-02
**Success Criteria** (what must be TRUE):
  1. User can see every shop in the chosen area with its premise name and address before committing a selection.
  2. User can multi-select stores from that list and sees a live count of how many are selected.
  3. User can select all shops or clear the selection in one action.
  4. The shop list is scoped to the chosen area with state/district context, not a nationwide catalog.
**Plans**: 17/17 plans complete
**UI hint**: yes

Plans:
- [x] 03-12-PLAN.md
- [x] 03-13-PLAN.md
- [x] 03-14-PLAN.md
- [x] 03-15-PLAN.md
- [x] 03-16-PLAN.md
- [x] 03-17-PLAN.md
- [x] 03-07-PLAN.md
- [x] 03-08-PLAN.md
- [x] 03-09-PLAN.md
- [x] 03-10-PLAN.md
- [x] 03-11-PLAN.md
- [x] 03-04-PLAN.md
- [x] 03-05-PLAN.md
- [x] 03-06-PLAN.md

**Wave 1**
- [x] 03-01-PLAN.md — Tracer: chosen area to premise-code shop list to checkbox selection to App state

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 03-02-PLAN.md — Full chooser state/interaction contract and approved-token styling
- [x] 03-03-PLAN.md — Settings host, draft area-change reset and ephemerality guards

**Scope note**: Persisting the selected store set across sessions is tracked separately as v2 (STORE-03) and is not part of this phase's v1 criteria.

### Phase 4: Selected-Store Basket Pricing & Empty States
**Goal**: The weekly basket is priced only from the stores the user selected, with per-store and total figures that add up, preserved provenance, and graceful handling of missing coverage.
**Mode:** mvp
**Depends on**: Phase 3
**Requirements**: BASKET-01, BASKET-02
**Success Criteria** (what must be TRUE):
  1. User sees per-store subtotals that sum exactly to the grand total, using only prices from the selected stores.
  2. Changing the selected stores changes the basket's prices and totals to match the new selection.
  3. Every priced line still shows pack size, `as of` date and CC BY 4.0 source provenance.
  4. On the shopping-list screen, user sees a clear, non-crashing message when no shops are found, no stores are selected, or an ingredient has no coverage — and the basket never silently adds unselected stores.
  5. Regenerating the basket after a selection change keeps the user's meal plan and cheat day intact while recomputing totals.
**Plans**: 9/9 plans complete (4 original in 3 waves + 5 gap closures)
**UI hint**: yes

Plans:

Wave 1
- [x] 04-01-PLAN.md — Tracer: one ticked shop → priced line → store subtotal → grand total; pool restriction and arithmetic invariants

Wave 2 *(blocked on Wave 1 completion)*
- [x] 04-02-PLAN.md — Reachable selected-source estimate, area fallback, exact estimate labels in DOM and clipboard
- [x] 04-03-PLAN.md — D-07 isolation: shop-only changes persist nothing; regeneration preserves meals, cheat day and logged kcal

Wave 3 *(blocked on Wave 2 completion)*
- [x] 04-04-PLAN.md — Ordered empty/unpriced/error states, provenance, typography and long-text wrapping backstop

Wave 4 *(gap closure; follows the recorded UAT ruling)*
- [x] 04-05-PLAN.md — G-04-6 amend-area-only: area-gated Start my plan with a role=status prompt and "Choose your area" disabled copy
- [x] 04-06-PLAN.md — G-04-7 amend-hide-zero-estimate: summary estimate figure and note gated on estimated > 0 in screen and clipboard
- [x] 04-07-PLAN.md — G-04-8 amend-sticky-first-column: pinned basket Item column with 44rem min-width and scoped estimated tint
- [x] 04-08-PLAN.md — G-04-9 thead-scoped nowrap: narrow 10rem wrapping pinned Item rowheader with fail-detectable source/DOM guards
- [x] 04-09-PLAN.md — G-04-10 amend-short-estimated-label: short text-first 'estimated' label on screen and clipboard, exact AM-04-05 amendment

### Phase 5: Coverage, Size, Attribution & Offline Hardening
**Goal**: The increment ships with a trustworthy offline experience — every shop reachable, attribution visible, snapshot within budget — proven by invariant tests before release.
**Mode:** mvp
**Depends on**: Phase 4 (cross-cutting gate over Phases 1–4)
**Requirements**: DATA-02
**Success Criteria** (what must be TRUE):
  1. User can install the PWA, disconnect the network, and complete the full area → store → basket flow with no failed requests.
  2. Browser devtools show no runtime network request from the area/store flow — no geocoder, no price fetch.
  3. Automated invariant tests confirm every bundled shop and all 165 districts remain reachable.
  4. CC BY 4.0 attribution and the `as of` freshness date remain visible on every data-bearing screen, including both choosers.
  5. The snapshot and installed bundle stay under the ~2 MB offline budget via a build-time byte gate, and the 114-test suite stays green.
**Plans**: 4/4 plans complete

Plans:
**Wave 0** *(test scaffolding — guard fixtures before production change)*
- [x] 05-01-PLAN.md — Zero-network + source guards, dist/SW build gate, and RED chooser attribution cases

**Wave 1** *(blocked on Wave 0 completion)*
- [x] 05-02-PLAN.md — Tracer: one area → one store → one priced basket, fully offline with attribution

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 05-03-PLAN.md — Full reachability/attribution/size guards and the four-screen zero-network sweep

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 05-04-PLAN.md — Consolidated release gate plus end-of-phase human backstop handoff
**UI hint**: yes

## Progress

**Execution Order:** Phases execute in numeric order: 1 → 2 → 3 → 4 → 5

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Build-Time Area Index Pipeline | 3/3 | Complete    | 2026-11-27 |
| 2. Area Search & Picker UI | 3/3 | Complete    | 2026-11-27 |
| 3. Area Shop List & Store Chooser | 17/17 | Complete    | 2026-11-30 |
| 4. Selected-Store Basket Pricing & Empty States | 9/9 | Complete    | 2026-12-03 |
| 5. Coverage, Size, Attribution & Offline Hardening | 4/4 | Complete    | 2026-12-03 |
