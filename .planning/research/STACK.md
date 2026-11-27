# Stack Research

**Domain:** Offline-first Malaysian grocery area picker + store chooser in a Vite/React/TypeScript PWA (no backend)
**Researched:** 2026-11-27
**Confidence:** MEDIUM overall — library versions and capabilities HIGH (npm registry + official docs), extraction heuristics MEDIUM (dataset analysis + postal reference, with documented caveats), "no library needed" recommendation HIGH given the verified data volume.

## Executive Recommendation

**Do not add a new runtime dependency for this increment.** The standard 2026 approach for this exact problem is a **deterministic, build-time, rule-based parser in plain TypeScript** plus a **small derived JSON area index** that is imported into the existing Vite bundle (and therefore precached by the existing `vite-plugin-pwa` service worker). Client-side search over a few hundred areas is a **plain normalized prefix/substring match with explicit ranking**, not a fuzzy-search library. The only new code belongs in `scripts/` (derivation), `src/lib/` (pure parsing/index/search/basket functions) and `src/components/` (picker UI). This fits the offline/no-backend/size constraints and keeps all 114 tests green by construction.

## Recommended Stack

### Core Technologies

| Technology | Version | Purpose | Why Recommended | Confidence |
|------------|---------|---------|-----------------|------------|
| Plain TypeScript parser (Node `.mjs`/`.ts` in `scripts/`) | ES2022 + `strict` (existing toolchain) | Extract postcode + town from `address`, validate against a state→postcode-prefix table, build area index at build time | Source data is tiny (325 shops), deterministic and offline. Regex + scoring is auditable, testable and needs no geocoding service, no ML model and no runtime network. A build-time step is the only place the derived data can live without a backend. | HIGH |
| Malaysian state→postcode-prefix table (hardcoded constant) | n/a | Validate 5-digit candidates; reject lot/PTD/PT/TB identifiers | Wikipedia (edited 2026-10-04) confirms 5-digit postcodes with first two digits denoting state/FT. Table is ~16 entries, costs nothing, and is the single most effective false-positive filter (see evidence below). Treat as a *soft* signal because boundaries can cross state lines. | MEDIUM |
| Derived area index JSON (`src/data/generated/areas.json`) | generated | Normalized lookup keys → area records → shop `premiseCode` refs | Bundled at build time, hashed by Vite, automatically precached by `vite-plugin-pwa` — no service-worker config change needed. Keep it a compact index of IDs/references; **do not duplicate item arrays** (the 1.7 MB `prices.json` budget). | HIGH |
| Plain TS search function (`src/lib/areas.ts`) | n/a | Normalize query (NFKD → strip marks → lowercase → collapse whitespace) and rank matches: exact postcode → postcode prefix → exact town → town prefix → town substring → district fallback | The entire searchable set is on the order of hundreds of strings. A linear scan with `String.startsWith`/`includes` is microseconds and adds 0 bytes. Ranking, not algorithm complexity, is what makes the picker feel correct. | HIGH |
| React 19 `useState` + `useMemo` (+ `useDeferredValue` only if lists grow) | 19.3.1 (existing) | Picker input, memoized result list, responsive typing | React docs confirm `useDeferredValue` keeps the input responsive while a slow result list lags, is interruptible, and is preferable to a fixed debounce for render work — but only helps if the list component is wrapped in `memo`. For ~300 rows this is optional; add it if coverage expands. | HIGH |
| Vitest + node:test (existing harness) | Vitest 5.1.2 | Unit-test parser edge cases, index invariants, search ranking, basket filtering | Pure functions are trivially testable; extend `tests/pipeline.test.mjs` to assert the generated index's shape and that every shop is reachable. | HIGH |

### Supporting Libraries

| Library | Version | Purpose | When to Use | Confidence |
|---------|---------|---------|-------------|------------|
| MiniSearch | 7.2.0 | In-memory prefix/fuzzy/full-text search with ranking, field boosting, `autoSuggest`, and `toJSON`/`MiniSearch.loadJSON` index serialization | **Conditional only.** Use if phase-specific research validates that typo tolerance or multi-token town search is required. It is zero-dependency, MIT, offline-capable, and the serialized index can be generated in `scripts/`. For the current few-hundred-area dataset, still unnecessary. | HIGH (versions/capabilities) / MEDIUM (fit) |
| Fuse.js | 7.5.0 stable (7.6.0-beta.6 is beta) | Typo-tolerant fuzzy search; zero deps; full ~8.6 kB gzip, basic ~6.8 kB gzip | **Do not use by default.** Only if the team explicitly wants typo tolerance and accepts ~7–9 kB gzip for a problem plain prefix matching already solves. If chosen, import `fuse.js/basic` and build the index once at module load. | HIGH |
| `Intl.Collator` (built-in) | ES2022 runtime | Locale-aware, accent/case-insensitive comparison of town names | Use as an alternative to hand-rolled NFKD normalization if collation edge cases appear; zero dependency. | MEDIUM |

### Development Tools

| Tool | Purpose | Notes | Confidence |
|------|---------|-------|------------|
| Existing `scripts/refresh-data.mjs` | Extend to emit `areas.json` alongside `prices.json` | Keeps one build-time data pipeline; add a separate `scripts/build-areas.mjs` if separation is cleaner. Both are Node-only, dependency-free. | HIGH |
| `npm run build` (`tsc -b && vite build`) | Type-check + bundle | New generated JSON must be `resolveJsonModule`-compatible and typed via a `src/data/generated/areas.d.ts` or `as const` cast. | HIGH |
| `vite-plugin-pwa` | 2.0.0 (already installed) | Precache generated data | Registry confirms 2.0.0 is current, requires Node ≥20.19, peers Vite ^3–^8 (matches Vite 8.3.8), uses Workbox 7.4.1. Static assets/imported modules are precached by default — no config change required for a new bundled JSON file. | HIGH |

## Installation

```bash
# Core — no new packages required.
# Everything is plain TS + existing React/Vite/Vitest dependencies.

# Conditional only (do NOT install unless a phase validates the need):
npm install minisearch@7.2.0     # typo-tolerant / multi-token full-text index with serialized index
# or:
npm install fuse.js@7.5.0        # typo-tolerant fuzzy search (use fuse.js/basic build)

# Dev dependencies: none.
```

## Evidence Behind the Extraction Design

Analysis of the committed `src/data/generated/prices.json` (325 shops, `{ meta, states[state][district][] }`):

- **147/325** addresses contain a 5-digit digit run; **126** have a 5-digit number immediately followed by an uppercase word — the canonical `POSTCODE TOWN, STATE` pattern (e.g. `83000 BATU PAHAT`, `81100 JOHOR BAHRU`, `86800 MERSING`, `68100 BATU CAVES`).
- Of those 147, taking the **first** 5-digit number matches the shop's state only **125** times; **20** are lot/PTD/PT/TB identifiers (`LOT 37087`, `PTD 13142`, `PT 10002`, `TB.14999`, `BINATANG LEASE 47166`). Some addresses contain **both** a lot number and a real postcode (`LOT 37087 ... 81900 KOTA TINGGI`), so "first match wins" is wrong.
- Some addresses are mixed case (`36000 Teluk Intan, Perak`), so matching must be case-insensitive.
- The remaining ~178 addresses have **no** postcode but still contain town/locality tokens (`PANDAN`, `BANDAR SERI IMPIAN`, `BEDONG`) — these must remain reachable via the **district fallback**, exactly as PROJECT.md already decides.

Therefore the recommended parser:

1. Normalize address: uppercase for matching, collapse whitespace, strip stray `\r`.
2. Find **all** `(?<!\d)\d{5}(?!\d)` candidates.
3. Score each candidate: **+strong** if followed by a word boundary and a town-like token before the next comma; **+strong** if its first two digits fall in the shop's state range; **−strong/ reject** if immediately preceded by `LOT`, `PT`, `PTD`, `TB`, `NO`, `LEASE` etc.
4. Pick the highest-scoring candidate; if none clears the confidence threshold, **do not assign a postcode** — index under `state|district` instead.
5. Derive the town label from the token(s) between the postcode and the next comma; strip a trailing state name. Canonical key = NFKD + strip marks + lowercase + collapse whitespace.

**State → postcode prefix reference** (first two digits; from Wikipedia, edited 2026-10-04):

| State / FT | Prefixes | Note |
|------------|----------|------|
| Perlis | 01–02 | |
| Kedah | 05–09 | |
| Pulau Pinang | 10–14 | |
| Kelantan | 15–18 | |
| Terengganu | 20–24 | |
| Pahang | 25–28, 39, 49, 69 | Cameron Highlands / Fraser's Hill / Genting exceptions |
| Perak | 30–36 | |
| Selangor | 40–48, 63–68 | 68xxx also used by KL areas |
| W.P. Kuala Lumpur | 50–60, 68100 | Some KL postcodes cover Selangor addresses |
| W.P. Putrajaya | 62 | 62300–62988 |
| Negeri Sembilan | 70–73 | |
| Melaka | 75–78 | |
| Johor | 79–86 | |
| W.P. Labuan | 87 | |
| Sabah | 88–91 | |
| Sarawak | 93–99 | |

**Caveat (MEDIUM confidence):** postcode areas can cross state borders, and 68xxx is shared. A prefix mismatch is a strong *hint*, not proof — override it when another candidate matches the state or is directly adjacent to a known town token. Record parse confidence in the index so the UI can label derived areas honestly.

## Alternatives Considered

| Recommended | Alternative | When to Use Alternative | Confidence |
|-------------|-------------|-------------------------|------------|
| Build-time plain-TS rule parser | Runtime geocoding / postcode API (e.g. Pos Malaysia lookup) | Never in this increment — network dependency breaks offline-first; dataset has no coordinates | HIGH |
| Build-time state-prefix validation table | Download/install a full Malaysian postcode gazetteer dataset | If a future increment needs authoritative postcode→town mapping beyond the 325 bundled shops; costs bytes and a new source/licence | MEDIUM |
| Plain ranked prefix/substring search | MiniSearch 7.2.0 | If typo tolerance / multi-token full-text ranking is validated as a real user need | HIGH |
| Plain ranked prefix/substring search | Fuse.js 7.5.0 basic build | Only if typo tolerance is wanted with minimal setup; accept ~6.8 kB gzip | HIGH |
| District fallback for unparsed areas | Drop shops with no postcode | Never — PROJECT.md requires all areas remain reachable | HIGH |
| `localStorage` via existing `storage.ts` (bump schema version) | IndexedDB / Dexie | Only if selected shop lists grow beyond a few KB or need structured queries | MEDIUM |

## What NOT to Use

| Avoid | Why | Use Instead | Confidence |
|-------|-----|-------------|------------|
| Google Maps / Leaflet / Mapbox / geolocation APIs | Out of scope; no coordinates in source, requires network, breaks offline-first | Postcode/town text picker | HIGH |
| Runtime `fetch` of postcode or price data | Explicit earlier decision; no backend, no runtime network | Build-time snapshot + derived index imported into bundle | HIGH |
| Generic NLP/ML address parsers, `libpostal`-style bindings | Massive native dependency, wrong data shape, no offline browser story for 325 rows | Regex + scoring rules (~100 lines) | HIGH |
| Taking the **first** 5-digit number as the postcode | 20/147 are lot/PTD numbers; some addresses contain both a lot number and a real postcode | Score all candidates; require state-prefix and town adjacency | HIGH (verified in local data) |
| Requiring an uppercase match | Addresses include mixed case (`36000 Teluk Intan`) | Canonicalize case before matching | HIGH |
| Fuse.js / MiniSearch as the default | ~7–9 kB (Fuse) or extra index complexity for a few hundred strings; no measurable UX gain | Plain normalized search; reconsider only if typo tolerance is validated | MEDIUM |
| Debounce libraries / `setTimeout` debouncing for search | React docs prefer interruptible `useDeferredValue` for render work; plain search is fast enough | `useMemo` + optional `useDeferredValue` with a `memo()` result list | HIGH |
| New state-management / CSS / HTTP libraries | Existing app has none and doesn't need them for a picker | Existing `src/lib/` + `src/components/` + plain CSS | HIGH |
| Duplicating item arrays into the area index | Snapshot already ~1.7 MB of a ~2 MB budget | Store `premiseCode` references into `prices.json` | HIGH |

## Stack Patterns by Variant

**If a postcode is confidently parsed:**
- Create an area keyed by the postcode (e.g. `83000`) with label `"83000 BATU PAHAT"`, and attach all shop `premiseCode`s sharing that postcode. This naturally groups multiple shops in one area.

**If no postcode passes validation:**
- Create/reuse an area keyed by normalized `state|district` with label from the district (e.g. `"BEDONG, KEDAH"`), store `postcode: null` and `derived: "district-fallback"`. All shops in that district are attached. This preserves 100% reachability.

**If town names collide across districts:**
- Key by postcode first; for fallback areas include state and district in both key and display label. Never key an area by bare town name.

**If search results exceed ~100 rows** (e.g. coverage is expanded beyond the current top-2 shops/district):
- Keep the pure search in `src/lib/`, wrap the result list in `memo`, and pass a `useDeferredValue` query to it; show a stale-state indicator (`query !== deferredQuery`). Do not introduce a library before measuring.

**If typo tolerance is validated as required:**
- Prefer MiniSearch 7.2.0 with a build-time `JSON.stringify(miniSearch)` index and `MiniSearch.loadJSON(json, { fields, ... })` at startup; use `prefix: true` with a small `fuzzy` value and field boosting. Fuse.js 7.5.0 `basic` build is the simpler fallback.

## Version Compatibility

| Package | Compatible With | Notes |
|---------|-----------------|-------|
| vite-plugin-pwa 2.0.0 | Vite ^3–^8, Node ≥20.19, Workbox 7.4.1 | Project has Vite 8.3.8 and Node 24 — compatible. Current npm `latest`, verified via registry. |
| React 19.3.1 | `useState`, `useMemo`, `useDeferredValue`, `memo` | All hooks used here are stable in React 19; `useDeferredValue` docs verified on react.dev. |
| TypeScript 7.0.2 | `resolveJsonModule`, `strict`, ES2022 | Generated JSON imports need a typed declaration; no new compiler flags beyond what the project already uses. |
| MiniSearch 7.2.0 | ES2018+ browsers, Node | Zero dependencies, MIT; `loadJSON` must receive the same options used to build the index. |
| Fuse.js 7.5.0 | Node ≥10, ESM/CJS | Apache-2.0, zero dependencies. 7.6.0-beta.6 is a beta; do not pin to it. |
| Node 24 / npm 11 | Existing scripts | Pipeline remains Node-only; no new native modules. |

## Sources

- `https://en.wikipedia.org/wiki/Postal_codes_in_Malaysia` — 5-digit format, first-two-digit state ranges, cross-border caveat (page last edited 2026-10-04). MEDIUM.
- Local analysis of `src/data/generated/prices.json` (325 shops) — counts of 5-digit runs, lot-number false positives, postcode-adjacent town pattern, state-prefix match rate. HIGH (primary data).
- `https://registry.npmjs.org/fuse.js/latest` — Fuse.js 7.5.0 stable, zero deps, Apache-2.0, ESM/CJS exports. HIGH.
- `https://fusejs.io/` — official feature list, ~8.6 kB full / ~6.8 kB gzip basic builds, React guide, 7.6 beta notice. HIGH.
- `https://registry.npmjs.org/minisearch/latest` + `https://github.com/lucaong/minisearch` README — MiniSearch 7.2.0, zero deps, MIT, offline full-text features. HIGH.
- `https://lucaong.github.io/minisearch/classes/MiniSearch.MiniSearch.html` — `toJSON`, `loadJSON`, `loadJSONAsync`, `prefix`, `fuzzy`, `boost`, `autoSuggest` API. HIGH.
- `https://react.dev/reference/react/useDeferredValue` — deferred rendering, interruptibility, `memo` requirement, debounce comparison. HIGH.
- `https://vite-pwa-org.netlify.app/guide/` + `https://registry.npmjs.org/vite-plugin-pwa/latest` — manifest/SW generation, precache defaults, v2.0.0 compatibility. HIGH.

---
*Stack research for: offline-first Malaysian grocery area picker (meal-planner)*
*Researched: 2026-11-27*
