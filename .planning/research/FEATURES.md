# Feature Research

**Domain:** Location-aware grocery area/store picker for an offline-first Malaysian meal-planner PWA
**Researched:** 2026-11-27
**Confidence:** MEDIUM

> Scope note: this research covers the **next increment only** — choosing a grocery area and the shops to price from. The existing meal-planning/budget/basket features are already validated in `PROJECT.md` and are not re-researched here. Locked decisions honoured throughout: (1) searchable area = validated postcode + town parsed from shop addresses with district fallback, (2) user selects which shops price the basket, (3) no map/GPS picker, (4) build-time snapshot, no runtime price fetching.

## Feature Landscape

### Table Stakes (Users Expect These)

Features users assume exist. Missing these = the picker feels broken.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Search area by postcode or town name, not only state/district dropdown | PriceCatcher offers location-based price search; people think in postcode/town ("Pandan", "Batu Pahat"), not administrative units. Locked decision. | MEDIUM | Build a build-time index from free-text `address`. Validate 5-digit tokens and reject lot/PTD identifiers; index town/locality tokens case-insensitively. Search must be instant and fully offline. |
| District fallback when no reliable postcode/town match exists | Only ~145 of 325 shops have a 5-digit number and some are lot IDs; a postcode-only picker would strand most shops. Locked decision. | LOW-MED | Resolve to district, but **label the result explicitly** ("District-level match") so users are not misled about precision. Every shop must remain reachable. |
| See the shops available in the chosen area before committing | PriceCatcher lists prices per premise; users expect to recognise the shop name before trusting it. | LOW-MED | Show premise name, full address, and (where parsed) postcode/town. Cap and paginate; do not dump an unbounded list. |
| Multi-select store picker with clear per-store labels | AnyList's mature "Stores & Filters" lets users create stores, assign items, filter by one or many stores, and show/hide store names. PriceCatcher users explicitly asked for an outlet filter. GroceryChop shipped "choose which stores to check". Locked decision. | MEDIUM | Checkboxes/toggles, select-all/none, visible count of selected shops, and names shown on every basket line. Store identity comes from the snapshot — no user-created store database in this increment. |
| Basket priced only from selected stores, with correct per-store subtotals and grand total | This is the Core Value: prices that match the chosen area and the shops actually visited. Pricing every shop produces an unreachable "cheapest" store. | MEDIUM-HIGH | Existing `basket.ts` already groups by store; extend it to filter by selected IDs before totalling. Recompute deterministically whenever selection changes. |
| Provenance on every price: source, pack size, and `as of` date | PriceCatcher's own disclaimer says prices are a guide only and may change without notice. The existing app already shows an `as of` date — keep it. | LOW | Keep CC BY 4.0 attribution visible in UI. Never present snapshot prices as live or guaranteed. |
| The entire area→store→basket flow works offline | Offline mode appears as a baseline capability across every major grocery-list app in 2026 comparisons; for this app it is a hard constraint. | MEDIUM | No geocoding, no price API, no network lookup at selection time. Area index and shop data must be in the bundled snapshot/service-worker cache. |
| Area + store selection persists across sessions | AnyList persists store definitions; users do not want to re-pick their shops each week. Existing `storage.ts` is versioned local state. | LOW | Store as versioned local state with a migration path; degrade gracefully if a saved shop ID disappears after a data refresh. |
| Explicit empty and no-selection states | With thin area coverage and a user-controlled store set, "no shops found" and "no stores selected" are normal states, not errors. | LOW | Explain what happened, offer district fallback or a different search term, and state clearly when the basket has no prices because nothing is selected. |

### Differentiators (Competitive Advantage)

Not required to match competitors, but valuable and aligned with the Core Value.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Fully offline postcode/town index derived from address text — no geocoding service, no coordinates | Competitors that offer "near me" or directions depend on coordinates or a network geocoder; reverse address lookup needs a network request. This app can resolve an area in airplane mode. | HIGH | Parse at build time in `refresh-data.mjs`; ship a compact `{postcode|town|district -> shop IDs}` index. Guard against lot/PTD numbers being treated as postcodes. **This is the core technical differentiator of the increment.** |
| Coverage-honest result labels ("3 shops in this area", "district-level match", "prices as of DATE") | PriceCatcher hides coverage behind slow whole-country queries; users cannot tell whether a price is local or a distant fallback. Honest labels build the trust the Core Value demands. | MEDIUM | Show match level (postcode / town / district) and shop count at the moment of selection, not hidden in a settings screen. |
| More usable shops per area within the ~2 MB budget | Current snapshot keeps only the top two shops per district (325 shops). A chooser needs enough shops per area to be worth using. | MEDIUM-HIGH | Rebalance the build-time filter: allocate slots per postcode/town area rather than only per district, deduplicate chains, and measure the JSON size in CI. |
| Explainable, deterministic pricing — exact premise, pack size and unit basis for every line | Grocery price apps are often accused of showing only sale/flyer items or opaque comparisons. Deterministic per-store maths is auditable and testable. | MEDIUM | Keep pure domain functions; add tests for selection filtering, subtotals, and fallback behaviour instead of adding UI cleverness. |
| No account, no permission prompt, no sync | PriceCatcher declares no data collected but is network-dependent; mainstream list apps push accounts/sharing. This app needs neither. | LOW-MED | Preserve the zero-setup story; do not add login or location permission simply to mimic competitors. |

### Anti-Features (Commonly Requested, Often Problematic)

Deliberately **not** built in this increment.

| Feature | Why Requested | Why Problematic | Alternative |
|---------|---------------|-----------------|-------------|
| Interactive map / GPS / "current location" picker | PriceCatcher advertises directions to a chosen premise; "shops near me" feels natural. Locked out. | Source data has no coordinates; a map needs an external geocoder, breaking offline-first and adding permission friction. PWA background geolocation generally requires the app to be open. | Type-ahead postcode/town search with district fallback, as locked. |
| Live or runtime price fetching | Users want guaranteed current prices. | Requires a backend, violates the build-time snapshot decision, and PriceCatcher's own reviews complain of unusable load times from querying all stores. KPDN itself says prices are a guide only. | Dated build-time snapshot with a visible `as of` date and provenance. |
| Price every shop in the dataset, then sort by cheapest | Maximum savings promise; PriceCatcher's grocery list does exactly this. | A user cannot shop at a store 200 km away; a nationwide "cheapest" is misleading and slow (a real PriceCatcher review asks for an outlet filter to query one store). | Price only the shops the user selected; surface totals for those shops. |
| Unlimited shop list / exhaustive coverage | "More shops = more choice." | Conflicts with the ~2 MB offline budget and causes choice overload in a picker. | Cap shops per area by data quality/coverage; fall back to district where thin. |
| Treating any 5-digit address token as a postcode | Improves apparent coverage. | Some tokens are lot/PTD identifiers; a wrong postcode maps the user to the wrong area and destroys trust in the whole list. | Validate against known postcode ranges/town agreement; fall back to district and label the match level. |
| Accounts, family sharing, cross-device sync, multi-week history | Standard in AnyList/OurGroceries/Listonic/Bring!. | Needs a backend; explicitly out of scope for this increment. | Single, local, versioned selection that survives app restarts. |
| Delivery, payments, loyalty cards, barcode/receipt scanning | Common in grocery apps (Samsung Food, Groceries Tracker, Out of Milk). | Out of scope; adds services and data the offline snapshot cannot support. | Static, halal-filtered, shop-grouped priced list. |

## Feature Dependencies

```
[Postcode/town area search]
    └──requires──> [Build-time address parsing in refresh-data.mjs]
                       └──requires──> [5-digit validation + town/locality tokens]
                       └──requires──> [District fallback index]
    └──requires──> [Bundled area->shop index in prices.json]

[Shop list for chosen area]
    └──requires──> [Resolved area (postcode | town | district)]

[Multi-select store picker]
    └──requires──> [Shop list for chosen area]
    └──requires──> [Versioned local state for persisted selection]

[Basket priced from selected stores]
    └──requires──> [Multi-select store picker]
    └──requires──> [Existing basket.ts store grouping]

[Per-store subtotals + provenance]
    └──requires──> [Basket priced from selected stores]
    └──requires──> [Snapshot as-of date + CC BY attribution]

[Coverage-honest labels] ──enhances──> [Postcode/town area search]
[More shops per area] ──enhances──> [Shop list for chosen area]
[Persisted selection] ──enhances──> [Multi-select store picker]

[Map/GPS picker] ──conflicts──> [Offline-first / no coordinates]
[Live price fetching] ──conflicts──> [Build-time snapshot]
[Unlimited shops] ──conflicts──> [~2 MB offline size budget]
```

### Dependency Notes

- **Area search requires build-time parsing:** with no city or postcode column, the index can only be derived from `address` text during the snapshot build. This must land before any UI work.
- **District fallback is a prerequisite, not a fallback feature:** it is the only way to reach shops without a parsed number, so it belongs in the same phase as the index.
- **Store picker requires a resolved area:** the picker is meaningless until an area maps to a concrete shop list, which fixes the phase order (index → area search → shop list → picker).
- **Priced basket depends on persisted selection:** recomputation must read the same local state the picker writes, so storage changes and basket filtering ship together.
- **Size budget conflicts with "more shops":** expanding coverage and the offline budget must be resolved in the data phase, not discovered during UI work.
- **Map/GPS and live prices conflict with locked architecture:** do not let either creep into a phase "just for parity" with PriceCatcher.

## MVP Definition

### Launch With (v1 — this increment)

- [ ] Postcode/town type-ahead search over a build-time index — locked decision; primary entry point
- [ ] District fallback with explicit match-level label — keeps all shops reachable without false precision
- [ ] Shop list for the chosen area with premise name, address and parsed locality — lets users recognise their shop
- [ ] Multi-select store picker with select-all/none and selected count — locked decision
- [ ] Basket priced only from selected stores, with per-store subtotals and grand total — the Core Value
- [ ] `as of` date, pack sizes and CC BY 4.0 attribution retained on the list — trust and licensing
- [ ] Selection persisted in versioned local state — avoids re-picking every week
- [ ] Empty / no-selection / no-coverage states — normal conditions, not bugs
- [ ] Full flow verified offline via service-worker-served snapshot — non-negotiable constraint

### Add After Validation (v1.x)

- [ ] Remember a default/favourite store set — trigger: users report re-selecting the same shops
- [ ] "Cheapest among *your* selected stores" indicator — trigger: users want savings without leaving their chosen shops
- [ ] Filter/sort shops by chain or data completeness — trigger: area lists become long enough to need it
- [ ] Increase shops per area if the size budget allows — trigger: measured install size stays well under ~2 MB

### Future Consideration (v2+)

- [ ] Unit-price (RM per 100 g/ml) comparison across selected shops — needs reliable pack-size normalisation
- [ ] Multiple trips or multiple areas per week — explicitly out of scope now
- [ ] Sharing/export of the priced list — needs a decision on data ownership and offline export format

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority |
|---------|------------|---------------------|----------|
| Build-time postcode/town index + validation | HIGH | HIGH | P1 |
| District fallback + match-level label | HIGH | LOW | P1 |
| Shop list for chosen area | HIGH | LOW | P1 |
| Multi-select store picker | HIGH | MEDIUM | P1 |
| Basket priced from selected stores + per-store totals | HIGH | MEDIUM | P1 |
| As-of date + attribution | HIGH | LOW | P1 |
| Persisted selection | MEDIUM | LOW | P1 |
| Empty/no-selection states | MEDIUM | LOW | P1 |
| Offline verification of full flow | HIGH | MEDIUM | P1 |
| More shops per area within 2 MB | MEDIUM | MEDIUM-HIGH | P2 |
| Favourite/default store set | MEDIUM | LOW | P2 |
| Cheapest among selected stores | MEDIUM | MEDIUM | P2 |
| Unit-price comparison | MEDIUM | HIGH | P3 |

**Priority key:** P1 = must have for this increment · P2 = add when core is validated · P3 = future consideration.

## Competitor Feature Analysis

| Feature | AnyList | PriceCatcher (KPDN) | Mainstream list apps (OurGroceries / Listonic / Bring!) | Our Approach |
|---------|---------|---------------------|--------------------------------------------------------|--------------|
| Area selection | Manual, user-created stores; no geographic search | Location-based price search across Malaysia; directions to premise | Little or no geographic selection; aisle sorting instead | Postcode/town text search parsed from addresses, district fallback, no coordinates |
| Store selection | Create stores, assign items, filter by one/many stores | Lists prices across all premises; user review asked for outlet filter | Store aisle grouping, not shop choice | Multi-select from shops in the chosen area; selection drives pricing |
| Store identity | User-defined names | Real premise names and addresses | Generic aisles/categories | Real PriceCatcher premise names and addresses from bundled snapshot |
| Pricing | None (price tracking absent) | Best-value store for a whole list; prices are a guide only | Manual per-item estimates in some apps (OurGroceries, Listonic) | Deterministic per-store totals from selected shops only, with `as of` date |
| Offline | Yes | Needs "minimal internet access"; reviews report slow loads | Offline mode is common baseline | Fully offline: no geocoder, no price API, no network at selection time |
| Maps / GPS | Location-based reminders; no map picker | Directions to chosen premise | No | Deliberately absent — no coordinates, no permission prompt |
| Accounts/sync | Required for sync (Complete plan) | No data collected per Play listing | Household sharing is a headline feature | None; local versioned state only |

## Sources

- [AnyList Help — Stores & Filters](https://help.anylist.com/articles/anylist-feature-overview-stores-and-filters/) — official; assign items to stores, store filters (confidence MEDIUM, cross-checked)
- [AnyList Help — Assign items to a store](https://help.anylist.com/articles/assign-items-to-stores/) — official; per-item store labels and filtering (MEDIUM)
- [AnyList Help — Category sets per store filter](https://help.anylist.com/articles/category-sets/) — official; store filter reorders by category/aisle (MEDIUM)
- [AnyList Google Play listing](https://play.google.com/store/apps/details?id=com.purplecover.anylist) — "Advanced Store Features" (MEDIUM)
- [PriceCatcher official portal](https://pricecatcher.kpdn.gov.my/portal) — 316 items, categories, location-based search, per-premise prices, brochure promos, user-shared prices (MEDIUM, official)
- [PriceCatcher Google Play listing](https://play.google.com/store/apps/details?id=com.opensoft.paparanhargaandroidv2) — grocery list best-value feature, price disclaimer, 100K+ downloads, 1.06K reviews, updated 2026-10-12, user review requesting outlet filter (MEDIUM, official + user reviews)
- [GroceryChop App Store listing](https://apps.apple.com/us/app/grocerychop-compare-prices/id6776418172) — "choose which stores to check" plus colour-coded price bars (LOW–MEDIUM, vendor claim via search)
- [GroceriesTracker — 7 Best Grocery List Apps 2026](https://groceriestracker.com/blog/best-grocery-list-apps-2026) — offline mode, price awareness, autocomplete, aisle sorting as baseline expectations (LOW, comparison blog, updated 2026-09-06)
- [ListAIse — Best grocery list apps 2026](https://www.listaise.com/best-grocery-list-apps) — offline lists, aisle sorting, store-section organisation, Mealime shutdown, vendor-by-vendor feature notes (LOW–MEDIUM, comparison blog by a vendor, updated 2026-11-18)
- [Reddit r/Frugal — apps to compare grocery prices](https://www.reddit.com/r/Frugal/comments/188hqih/apps_to_compare_prices_between_grocery_stores/) — complaint that apps show only sale/flyer items, not comprehensive prices (LOW, community anecdote)
- [MDN — Offline and background operation for PWAs](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Offline_and_background_operation) and [web.dev — Offline data](https://web.dev/learn/pwa/offline-data/) — service worker, Cache API, IndexedDB patterns (MEDIUM, authoritative docs)
- [mylocation.app — how to use maps offline](https://mylocation.app/blog/offline-maps/) — reverse address lookup needs a network geocoding service (LOW–MEDIUM, vendor blog)
- [Wikipedia — Comparison shopping website](https://en.wikipedia.org/wiki/Comparison_shopping_website) — background on price-comparison data sourcing and affiliate bias (LOW, general reference)

---
*Feature research for: postcode/town area and store selection in an offline-first Malaysian meal planner*
*Researched: 2026-11-27*
