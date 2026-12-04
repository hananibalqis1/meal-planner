---
status: diagnosed
trigger: "[G-03-14] user wants ALL shops in the searched area with prices, without the 2-per-district cap. Chosen direction: 'All shop names + prices for searched area only' — bundle a full premise index but keep prices compact and resolve per searched area."
created: 2026-11-30T00:00:00Z
updated: 2026-11-30T18:00:00Z
audit_acknowledged:
  milestone: v1.0
  at: 2026-12-03
  status: diagnosed
---

## Current Focus

bug_class: Bohrbug (deterministic build-time data cap + deterministic serialization-size trade-off; no timing/concurrency)
known_pattern_candidate: none (no knowledge-base.md and no MemPalace available; closest prior session is `shop-coverage-clarity.md`, which diagnosed the cap but explicitly deferred its removal to v2/DATA-03 — now overridden by the user)
status: ROOT CAUSE CONFIRMED — return diagnosis only (goal: find_root_cause_only); no source files modified
hypothesis: The 2-shop ceiling is not a UI or runtime-filter defect. It is baked into the committed snapshot by `PREMISES_PER_DISTRICT = 2` in `scripts/refresh-data.mjs:57,246-251`, and the area index is derived only from the 325 kept premises (`areaPremises` at 268-273 fed to `deriveAreaIndex` at 299). Because prices are serialized as one full `PriceRecord` object per (premise,item) (~5.2 KB/premise), bundling all ~2,137 priced premises in the current encoding costs ~10.6-16 MB and breaks the 2 MiB gate; that size wall is the real reason full coverage was never emitted. The chosen direction is viable only by changing the price serialization to a compact columnar form, not by merely bumping the cap.
test: Read pipeline/index scripts, generated artifacts, domain libs, UI, vite config, SDD ledger; measure byte sizes and extrapolate compact encodings from the committed snapshot with node.
expecting: Confirm data was never emitted (not dropped at runtime); quantify ~1.6 MB compact-prices + ~0.37 MB full area index fits the 2 MiB gate; identify pipeline/lib/UI files and offline preservation.
next_action: Return ROOT CAUSE FOUND with evidence, files involved and a concrete minimal architecture with measured size numbers.

reasoning_checkpoint:
  hypothesis: "Removing the 2-shop cap requires re-serializing prices, because the current per-record object encoding makes full premise coverage (~2,137 premises) exceed the 2 MiB offline gate; the cap in refresh-data.mjs and the index derived only from capped premises are where the limit is enforced."
  confirming_evidence:
    - "refresh-data.mjs:57 PREMISES_PER_DISTRICT=2; :246-251 ranked.slice(0,2) with droppedPremises counter; :268-273 areaPremises only from chosen shops; :299 deriveAreaIndex(areaPremises)."
    - "Measured snapshot: prices.json=1,698,695 B, areas.json=55,864 B, combined=1,754,559 B vs 2,097,152 B gate (342,593 B headroom); 325 premises, 19,855 item rows, 165 districts, premises/district histogram {1:5,2:160}."
    - "Measured: full-object encoding ~5,227 B/premise; extrapolated to 2,137 premises ~10.65 MB (prior UAT records full item join ~16 MB)."
    - "Measured: columnar encoding (global 132-code catalog once + per-premise [[itemIndex, priceSen]]) = 243,447 B for 325 premises (~749 B/premise, 12.3 B/price pair) -> ~1.60 MB for 2,137 premises; + 6.6 KB catalog; area index scaled ~0.37 MB; combined ~1.94 MB, inside the 2 MiB gate."
    - "shops.ts:15-38 builds a complete code->premise map over all premises in prices.json; areas.ts searches only index; StoreChooser maps full shop array with no slice. Nothing is lost at runtime."
  falsification_test: "If directly raising PREMISES_PER_DISTRICT while keeping the current JSON object shape produced a combined artifact under 2,097,152 B, the size-wall hypothesis would be wrong. Measured extrapolation (~10.65 MB) refutes that. If a columnar re-encode of all premises still exceeded the gate, the recommended fix would be wrong."
  fix_rationale: "Addresses the root cause (redundant per-record serialization that forces the cap) rather than the symptom (2 rows in the chooser): emit all priced premises and parse addresses for all of them, storing prices once per item code globally and per-premise only as compact [codeIndex, priceSen] pairs; hydrate to the existing PriceData/PremisePrice domain contract at module load so all downstream logic is unchanged."
  blind_spots: "Raw CSVs (data/pricecatcher/) are absent, so the ~2,137 priced-premise figure and the exact item counts of the 1,812 dropped premises cannot be recomputed locally. Extrapolation assumes the same 61 items/premise; dropped premises are lower-coverage (ranked by item count), so the real compact total should be smaller, not larger. The UI currently renders no price column, so 'with prices' may also need a compact per-row price summary; and a longer list needs the existing 18rem scroll container re-verified."
  candidate_causes:
    - "code: PREMISES_PER_DISTRICT=2 + slice(0,2) in scripts/refresh-data.mjs and area index derived only from capped premises (enforces the cap)"
    - "config: MAX_GENERATED_BYTES=2MiB byte gate in scripts/area-index.mjs:12 and refresh-data.mjs:359-381 (the budget that motivated the cap)"
    - "data: redundant per-(premise,item) JSON object encoding (~5.2 KB/premise) makes full coverage ~10-16 MB (structural size driver)"
    - "UI: StoreChooser.tsx shows no price column and its COVERAGE_NOTE/EMPTY_BODY hard-code the 2-shop story (presentation of the capped dataset)"
  and_gate: "yes — the failure requires >1 condition simultaneously: the cap is enforced in code, but it exists only because of the 2 MiB config gate, and removing it is only viable if the data serialization (data category) changes. Fixing any one alone either breaks the gate or leaves the 2-shop chooser."

## Symptoms

expected: User can choose from all priced shops available in the searched area, with prices, while the app still works offline and the bundle stays reasonable.
actual: User explicitly asked to remove the 2-shop cap: "Lets not limit to 2 shop, allow user to choose all shop available within the search area". Prior data: 3,932 source premises, ~2,137 with prices, 325 kept by PREMISES_PER_DISTRICT=2; full item join ~16MB vs 2MiB gate.
errors: None reported
reproduction: UAT gap G-03-14, Test 12
started: Discovered during final UAT round

## Eliminated

- hypothesis: "The chooser applies a UI display limit / pagination that hides shops beyond 2."
  evidence: `StoreChooser.tsx:75-100` maps the full `shops` array with no `.slice`. `RESULT_LIMIT = 8` in `src/lib/areas.ts:13` caps search result ROWS, not shops, and keeps a district-row backstop (145-150). The 2-shop ceiling is upstream in the build pipeline. (Also recorded in `shop-coverage-clarity.md`.)
  timestamp: 2026-11-30T18:00:00Z
- hypothesis: "The three-table join or runtime resolution drops valid shops."
  evidence: `shops.ts:15-21` builds a complete premiseCode->PremisePrice map over every premise in prices.json; `shopsForCodes` (28-38) skips only unknown/duplicate codes; `shopsForArea` (46-55) resolves the area record's codes verbatim. All 325 premises in prices.json are reachable from areas.json (`meta.counts.premises:325`). The extra shops were never emitted by the pipeline.
  timestamp: 2026-11-30T18:00:00Z
- hypothesis: "Filter price data to only basket-used (ITEM_ALIASES) item codes to keep prices compact."
  evidence: Measured — 19,794 of 19,855 records (99.7%) already use one of the 131 alias codes present in the snapshot (only 61 non-alias records). Filtering saves just 4,059 bytes (1,698,695 -> 1,694,636). Price size is driven by premise count x item count, not by irrelevant items. Compactness must come from encoding, not allowlisting.
  timestamp: 2026-11-30T18:00:00Z
- hypothesis: "Simply raise PREMISES_PER_DISTRICT to cover all shops and keep the current JSON shape."
  evidence: Measured ~5,227 B/premise in current encoding; 2,137 premises x that = ~10.65 MB (recorded full join ~16 MB) vs 2,097,152 B gate. Both write paths (`refresh-data.mjs:359-361` from-snapshot and `:378-381` full build) throw when combined exceeds maxBytes, so the build would fail.
  timestamp: 2026-11-30T18:00:00Z

## Evidence

- timestamp: 2026-11-30T18:00:00Z
  checked: Known-pattern / KB check at Phase 0
  found: No `.planning/debug/knowledge-base.md` and no MemPalace tool available. Closest prior session `shop-coverage-clarity.md` (status: diagnosed) records the same funnel (3,932 source -> ~2,137 with prices -> 325 kept), proves the cap is a ruled-on v1 policy (01-RESEARCH.md:394-397, REQUIREMENTS.md:48/57, research/ARCHITECTURE.md:307-309/350-356) and explicitly defers expansion to v2/DATA-03. G-03-14 is the user overriding that ruling.
  implication: Treat the cap policy as superseded by explicit user intent; the remaining constraint is the 2 MiB gate, not scope.
- timestamp: 2026-11-30T18:00:00Z
  checked: `scripts/refresh-data.mjs` (read complete) and `scripts/area-index.mjs` (read complete)
  found: `RECIPE_ITEM_PATTERNS` allowlist (34-53) narrows ~16 MB full catalogue; `PREMISES_PER_DISTRICT = 2` (57); ranking by entry count then premiseCode and `ranked.slice(0, PREMISES_PER_DISTRICT)` (246-251) with `stats.droppedPremises`; only chosen shops pushed to `areaPremises` (268-273); `deriveAreaIndex(areaPremises, LICENSE)` (299). `deriveAreaIndex` parses address for every premise passed (37-56); `MAX_GENERATED_BYTES = 2*1024*1024` (area-index.mjs:12); write paths enforce the gate (refresh-data.mjs:359-361, 378-381). `--from-snapshot` regenerates areas.json from `flattenPremises(priceData)`.
  implication: The cap is a single build-time constant plus a slice; removing full coverage requires (1) emitting all priced premises, (2) deriving the index from all of them, and (3) solving the byte gate.
- timestamp: 2026-11-30T18:00:00Z
  checked: Generated data measured with node
  found: prices.json = 1,698,695 B (1.620 MiB); areas.json = 55,864 B (0.053 MiB); combined = 1,754,559 B (1.673 MiB) vs 2,097,152 B gate => 342,593 B (~334 KiB) headroom. 16 states, 165 districts, 325 premises, 19,855 item rows, min 11 / max 92 / avg 61.1 items per premise; avg address 61.2 chars, avg name 25.1 chars; premises/district histogram {1:5, 2:160}. areas.json: 107 postcodes, 250 towns, 165 districts.
  implication: The 2 MiB budget is the binding constraint; any global cap increase under the current encoding breaks it with only ~334 KiB spare.
- timestamp: 2026-11-30T18:00:00Z
  checked: Columnar re-encoding of the committed snapshot measured with node
  found: Global item catalog of 132 codes with name+unit = 6,611 B (stored once). Per-premise `{c,n,a,t,d,p:[[itemIndex, priceSen],...]}` = 243,447 B for 325 premises (~749 B/premise, 12.3 B per price pair) vs 5,227 B/premise in the current object shape (~7x smaller). Extrapolated to ~2,137 premises at equal item count: ~1,600,758 B prices (~1.53 MiB) + 6,611 B catalog. Premise metadata alone (name/address/location, no prices) = 50,044 B for 325 (~154 B/premise) -> ~321 KiB for 2,137. Scaled area index ~0.37 MB. Combined all-premises estimate ~1.94 MB, inside the 2 MiB gate with ~150 KB margin.
  implication: The chosen direction ("full premise index, prices compact, resolve per searched area") is feasible without raising the gate, provided prices are serialized columnarly. Dropped premises are lower-coverage, so the real figure should be below this conservative extrapolation.
- timestamp: 2026-11-30T18:00:00Z
  checked: Price consumption path — `src/lib/basket.ts`, `src/lib/catalog.ts`, `src/data/item-aliases.ts`
  found: `collectOffers` (basket.ts:56-91) reads `premise.items` as `PriceRecord[]` and maps itemCode through ITEM_ALIASES (131 codes). `districtCatalog(data, state, district)` (catalog.ts:64-124) consumes `PriceData.states` and calls `slotCoverage`/`priceableIngredients`; `slotCoverage` is checked for complete meal coverage before selecting a district. All of this depends only on the decoded domain shape, not on the JSON encoding.
  implication: A pure decode step at module load can translate compact JSON back into `PriceData`/`PremisePrice[]`, leaving basket, catalog and coverage logic untouched. Must keep decoded `PriceData` available to `districtCatalog` callers.
- timestamp: 2026-11-30T18:00:00Z
  checked: All JSON import sites and UI via grep
  found: prices.json statically imported by `src/App.tsx:8`, `src/components/Onboarding.tsx:3`, `src/components/Settings.tsx:6`, `src/components/ShoppingList.tsx:2`, `src/lib/areas.ts:4`, `src/lib/shops.ts:4`; areas.json by `src/lib/areas.ts:3` and `src/lib/shops.ts:3`. `StoreChooser.tsx:11-20` hard-codes the 2-shop story in `COVERAGE_NOTE` and `EMPTY_BODY`, shows name+address only (95-96), no price column, and relies on the existing `.area-picker__list` 18rem scroll container.
  implication: Change surface is bounded: pipeline scripts + two generated artifacts + one new decode module + type additions + ShopChooser copy (and possibly a compact price line) + tests. Keeping static imports preserves offline behavior (data is inside the precached JS chunk).
- timestamp: 2026-11-30T18:00:00Z
  checked: `vite.config.ts`, `.planning/codebase/CONCERNS.md:158`, SDD ledger `progress.md`
  found: VitePWA with `registerType:'autoUpdate'`; no explicit precache size tuning — bundled JSON lives inside `dist/assets/index-*.js` (~1.9 MB today, with a pre-existing >500 kB chunk advisory). SDD `progress.md:38` ruling: "top-2 shops per district stands ... required to meet the <2 MB cap"; Task 2 item-allowlist ruling likewise cites the 2 MB cap.
  implication: If columnar data stays statically imported, SW precache/update behavior is unchanged; no vite.config.ts change needed. Only if data is split into a separately fetched asset would PWA `maximumFileSizeToCacheInBytes`/chunk warnings need attention — not recommended because it breaks the no-runtime-fetch architecture.

## Resolution

root_cause: "G-03-14 is a build-time data-coverage limit, not a runtime/UI bug. `scripts/refresh-data.mjs:57` sets `PREMISES_PER_DISTRICT = 2` and `:246-251` keeps only the top-2 ranked shops per district; `:268-273,299` derives `areas.json` only from those 325 kept premises, so neither artifact ever contains the ~1,812 other priced premises. `src/lib/areas.ts` and `src/lib/shops.ts` faithfully search/resolve only that capped data and `StoreChooser.tsx:75-100` renders the full returned array (no display cap), so users can never see more than 2 shops and some postcode/town queries return nothing. The cap was a ruled-on v1 policy motivated by the 2 MiB offline gate (`scripts/area-index.mjs:12`; `refresh-data.mjs:359-361,378-381`): prices are serialized as one full object per (premise,item) at ~5,227 B/premise, so all ~2,137 priced premises would cost ~10.6 MB (recorded full join ~16 MB) and fail the build gate. The user's override exposes that the serialization format — not the join or the UI — is what makes full coverage impossible within budget."

fix: "(Diagnosis only — not applied.) Recommended minimal architecture: (1) In `scripts/refresh-data.mjs`, emit ALL priced premises (remove/raise `PREMISES_PER_DISTRICT` and the `slice`) and serialize prices columnarly: one global item catalog (`code`,`item`,`unit` for 132 codes, ~6.6 KB) plus a flat premise list where each premise holds `{premiseCode, premise, address, premiseType, asOf, prices:[[itemIndex, priceSen],...]}`. Measured ~749 B/premise -> ~1.60 MB for 2,137 premises (upper bound; extra premises are lower-coverage). (2) In `scripts/area-index.mjs`, keep `deriveAreaIndex`/`flattenPremises` unchanged but feed them all priced premises so postcodes/towns/districts reference every premise (~0.37 MB scaled index). (3) Keep `MAX_GENERATED_BYTES = 2 MiB` if verification with real CSVs confirms combined ~1.94 MB; otherwise modestly raise it (~2.5-3 MiB) or further compact (drop premiseType/asOf per row, delta-encode indices) — do not split into a separately fetched asset. (4) Add a pure decode module (`src/lib/price-data.ts`) that inflates the compact shape back into the existing `PriceData`/`PremisePrice[]` domain contract once at module load; point `App.tsx`, `Onboarding.tsx`, `Settings.tsx`, `ShoppingList.tsx`, `areas.ts` and `shops.ts` at it so `catalog.ts`, `basket.ts` and `slotCoverage` stay unchanged. (5) Update `StoreChooser.tsx` to drop the 2-shop `COVERAGE_NOTE`/`EMPTY_BODY`, optionally add a compact per-row price summary to satisfy 'with prices', and re-verify the 18rem scroll container with long lists. (6) Update tests/pipeline invariants and snapshot-derived fixtures. Offline stays intact: both JSON artifacts remain static imports inside the service-worker-precached JS chunk, with no runtime fetch or new dependency."

verification: "Not applicable (diagnose-only). Size numbers measured directly from the committed snapshot with node; full-premise extrapolation grounded in 325-premise measurements and the recorded 3,932->~2,137 funnel. Raw CSVs absent, so exact dropped-premise item counts remain unverified."
files_changed: []

specialist_hint: general
