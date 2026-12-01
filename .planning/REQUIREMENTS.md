# Requirements: Meal Planner

**Defined:** 2026-11-27
**Core Value:** A Malaysian adult can turn body stats into a safe weekly calorie budget, seven days of halal meals, and a priced, store-grouped grocery list at shops they actually visit.

## v1 Requirements

### Area Search

- [x] **AREA-01**: User can search for a grocery area by postcode or town name using a build-time index, offline, without a backend or geocoder
- [x] **AREA-02**: The parser validates 5-digit address tokens against state/positional evidence, rejects lot/PTD identifiers, and preserves leading zeros (e.g. `01000`)
- [x] **AREA-03**: User can still reach shops with no reliable postcode/town through a labeled district-level fallback result

### Store Selection

- [x] **STORE-01**: User can see the shops available in the chosen area, with premise name and address, before committing
- [x] **STORE-02**: User can multi-select stores in that area, with select-all/none and a visible selected count

### Basket & Provenance

- [x] **BASKET-01**: User sees the weekly basket priced only from the selected stores, with per-store subtotals and a grand total
- [x] **BASKET-02**: User sees explicit, non-crashing states for no shops found, no stores selected, and no coverage for an ingredient

### Data & Offline

- [x] **DATA-01**: The area index is derived at build time from shop addresses, bundled as a compact artifact, and precached for offline use
- [x] **DATA-02**: Automated invariant tests prove every bundled shop and every district remains reachable and that no runtime network request is introduced

## v2 Requirements

### Area Search

- **AREA-04**: Coverage-honest labels showing match level and shop count at selection time
- **AREA-05**: Typo-tolerant search if validated as a real user need

### Store Selection

- **STORE-03**: Selected store set persists across sessions via versioned local state with migration
- **STORE-04**: Favourite/default store set and filtering or sorting by chain

### Basket & Provenance

- **BASKET-03**: "Cheapest among your selected stores" comparison
- **BASKET-04**: Unit-price (RM per 100 g/ml) comparison

### Data

- **DATA-03**: More shops per area rebalanced within the ~2 MB snapshot budget

## Out of Scope

| Feature | Reason |
|---------|--------|
| Interactive map / GPS / current-location picker | Source data has no coordinates; would need external geocoding and break offline-first |
| Live or runtime price fetching | Build-time snapshot is a locked decision; no backend |
| Price every shop and sort nationwide by cheapest | A store 200 km away is not shoppable; misleading and conflicts with user-selected stores |
| Unlimited shop list / exhaustive coverage | Conflicts with the ~2 MB offline budget and causes choice overload |
| Treating any 5-digit token as a postcode | Some tokens are lot/PTD numbers; wrong area mapping destroys trust |
| Accounts, family sharing, cross-device sync, multi-week history | Requires a backend; explicitly out of scope |
| Delivery, payments, loyalty cards, barcode scanning | Services outside the offline snapshot's capability |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| AREA-01 | Phase 2 | Complete |
| AREA-02 | Phase 1 | Complete |
| AREA-03 | Phase 2 | Complete |
| STORE-01 | Phase 3 | Complete |
| STORE-02 | Phase 3 | Complete |
| BASKET-01 | Phase 4 | Complete |
| BASKET-02 | Phase 4 | Complete |
| DATA-01 | Phase 1 | Complete |
| DATA-02 | Phase 5 | Complete |

**Coverage:**
- v1 requirements: 9 total
- Mapped to phases: 9
- Unmapped: 0 ✓

---
*Requirements defined: 2026-11-27*
*Last updated: 2026-11-27 after roadmap creation*
