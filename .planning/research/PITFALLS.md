# Pitfalls Research

**Domain:** Offline-first PWA — deriving grocery areas (postcode/town) from messy Malaysian shop addresses and pricing a basket from a user-selected subset of shops in a bundled PriceCatcher snapshot
**Researched:** 2026-11-27
**Confidence:** MEDIUM — project-specific facts are HIGH (from `PROJECT.md` / `CONCERNS.md`); general Malaysian addressing facts are LOW (seam classifies `webfetch` as LOW, and the two Wikipedia articles carry "single source"/"original research" flags). Treat the LOW items as hypotheses to verify against the actual snapshot during the first implementation phase, not as authoritative.

**Proposed phase vocabulary** (map to the roadmap's real numbering):
- **P1 — Snapshot & area-index pipeline** (build-time parsing, validation, indexing)
- **P2 — Area picker** (search, town/postcode entry, district fallback UX)
- **P3 — Store chooser & persisted selection** (selection state, migration, empty states)
- **P4 — Selected-store basket pricing** (provenance, per-store totals, store-count policy)
- **P5 — Coverage / size / attribution / freshness hardening** (cross-cutting; may fold into P1 and P4)

---

## Critical Pitfalls

### Pitfall 1: Treating every 5-digit number in an address as a postcode

**What goes wrong:**
A `/\b\d{5}\b/` scan over `address` turns lot numbers, PTD/land identifiers, and other 5-digit tokens into "postcodes." The project already knows the trap is live: only **145 of 325** addresses contain a 5-digit number, and **some of those are lot/PTD numbers**, not postcodes. The result is a search index full of phantom areas, shops grouped under nonexistent postcodes, and users searching a "postcode" that resolves to nothing.

**Why it happens:**
Malaysian addresses freely mix numeric identifiers (lot, PTD, unit, phone fragments) with the actual 5-digit postcode; there is no labelled `postcode` column in the source (`PROJECT.md:39`). Developers reach for the cheapest regex and assume 5 digits is a sufficient signal.

**How to avoid:**
- Validate every candidate against the shop's **state-scoped set of valid postcode prefixes** derived from the snapshot, with an explicit, documented exception list for cross-border post offices (see Pitfall 3).
- Use positional/label evidence: prefer a 5-digit token near the end of the address, adjacent to a town token, or preceded by `POSKOD` / `KOD POS`; demote a bare `LOT 12345` to "unparsed."
- Require corroboration before indexing a postcode as an area; otherwise fall back to town, then district.
- Add a fixture-based unit test with real messy addresses (lot numbers, PTD numbers, phone numbers) asserting the parser rejects them, and an invariant asserting the number of distinct postcode-areas is plausible (not 145).

**Warning signs:**
- The postcode index contains codes that fail a state-prefix sanity check.
- Many areas contain exactly one shop with an odd-looking code.
- Searching an arbitrary 5-digit string returns shops.

**Phase to address:** P1 (Snapshot & area-index pipeline).

---

### Pitfall 2: Numeric coercion destroys leading zeros

**What goes wrong:**
Malaysian postcodes legitimately start with `0` — Perlis `01xxx`, Kedah `05xxx`, plus `10xxx`, `15xxx`, `20xxx`, `25xxx`, `30xxx`, etc. (`Postal codes in Malaysia`). `parseInt("01000")` → `1000`; storing postcodes as numbers breaks display, string matching, deduplication, and search. A user typing `1000` and a shop indexed as `01000` become two different areas, or the same area shown with a missing digit.

**Why it happens:**
Convenient `Number()`/`parseInt()` in parsing or form handling; JSON numbers; tests written with numeric literals.

**How to avoid:**
- Keep postcodes as **strings everywhere** (snapshot, index, state, URL/query, display).
- Normalize user input by trimming whitespace and `padStart(5, '0')` **only after** confirming it is a 1–5 digit numeric string; never call `Number()` on a postcode.
- Add a test that `01000` round-trips unchanged through parse → index → search → render.

**Warning signs:**
- Any postcode rendered with fewer than 5 characters.
- Both `1000` and `01000` present in the index.
- Test fixtures use unquoted numeric postcodes.

**Phase to address:** P1 (pipeline) and P2 (search input normalization).

---

### Pitfall 3: Inferring state from the postcode prefix (or vice versa)

**What goes wrong:**
The first two postcode digits *usually* map to a state, but boundaries cross state lines: KL-range codes (`50000`–`60000`) are used by areas actually in Selangor (e.g. Pandan Indah, Cheras, Bukit Lanjan, Taman Melawati), Selangor uses two disjoint ranges (`40xxx`–`48300` and `63xxx`–`68100`), and Pahang's codes are scattered (`25xxx`, `390xx`, `49000`, `69000`). Overwriting or filtering the shop's `state` from a parsed postcode mislabels shops and produces contradictory filters. (`Postal codes in Malaysia`, LOW confidence but consistent with the address article.)

**Why it happens:**
Developers find the "first two digits = state" rule and apply it as a bijection, ignoring the documented cross-border exceptions.

**How to avoid:**
- Treat the existing `state` and `district` fields as **authoritative**. A postcode is an *area key scoped to that state*, never a source of truth for state.
- When validating, use a per-state **set** of allowed prefixes (not a single contiguous range) plus a maintained cross-border exception list.
- Never let a parsed postcode change a shop's state/district; assert in a test that state filtering and postcode-area membership stay consistent.

**Warning signs:**
- A shop's parsed postcode implies a different state than its `state` field.
- State dropdown results contradict postcode search results.
- A state appears to have no valid postcode ranges.

**Phase to address:** P1 (validation logic) and P2 (filter consistency).

---

### Pitfall 4: Treating a town string as a unique, authoritative place name

**What goes wrong:**
In Malaysian addressing the "town/city" token is the name of the **post office handling the mail, not the municipality** — and the same locality is written several ways. The address article gives Pandan Indah (Selangor) written as "Kuala Lumpur", Chemor written as "Ipoh", and Simpang Pulai written as "Kampung Kepayang" / "Ipoh" / "Kinta". (`Addresses in Malaysia`, LOW confidence / flagged original research — verify against snapshot.) Indexed naively, `PANDAN` or `BATU PAHAT` (both named in `PROJECT.md:39`) collide across districts/states, so users land on shops in the wrong area and distinct areas merge.

**Why it happens:**
Assuming "town name" is a stable, globally unique identifier; indexing a bare normalized string as the area key.

**How to avoid:**
- Key towns as a **tuple** `(normalizedTown, state, district)`, never a bare string.
- Always render state/district context beside a town in search results and the chooser.
- Normalize case/whitespace/punctuation and strip common Malay locality prefixes (`Taman`, `Bandar`, `Kampung`, `Bukit`) for *matching*, but preserve the raw address token for display provenance.
- Treat town as a secondary hint; keep state/district as the scope boundary.

**Warning signs:**
- One town key maps to shops in more than one state.
- Search results show a town name with no state/district qualifier.
- Two clearly different districts collapse into one area entry.

**Phase to address:** P1 (index keys) and P2 (result disambiguation).

---

### Pitfall 5: Building an area index that leaves most shops unreachable

**What goes wrong:**
Because only ~145/325 addresses have a 5-digit candidate (some invalid), an index built solely from parsed postcodes/towns drops the majority of shops. This directly violates the active requirement: *"Areas without a reliably parsed postcode remain reachable, falling back to their district."* Users in a thin area see no shops, or a state with shops appears to have none.

**Why it happens:**
Postcode-first thinking; treating the fallback as an error branch instead of a first-class area level.

**How to avoid:**
- Model area as a hierarchy: **postcode → town → district**, and assign **every one of the 325 shops** to at least its district (which always exists).
- Make district fallback a visible, selectable area in the picker (labelled "District: X"), not a silent surprise.
- Add an invariant test: `every shop is reachable by at least one area entry`, and `area set covers all 16 states / 165 districts`.

**Warning signs:**
- Count of distinct areas is far below the number of shops or districts.
- A state with shops returns "no areas found" for postcode/town search.
- Coverage tests only assert districts, never area reachability.

**Phase to address:** P1 (index) and P2 (fallback presentation).

---

### Pitfall 6: Doing parsing at render/runtime instead of build time, breaking purity and offline determinism

**What goes wrong:**
Ad-hoc parsing/derivation inside React components or from `src/lib/` at runtime, or any new `fetch()`/geocoding call, undermines the pure-domain architecture (`src/lib/` over static `src/data/`), the offline-first guarantee, and the deterministic tests. The project explicitly rules out maps/GPS and runtime geocoding (`PROJECT.md:32-33`).

**Why it happens:**
It is fastest to parse in the component that needs the data; developers underestimate the value of a single build-time artifact.

**How to avoid:**
- Parse and index in `scripts/refresh-data.mjs` and emit an area-index artifact into `src/data/generated/`; keep `src/lib/` functions pure and deterministic.
- Unit-test the parser with committed fixtures of messy real addresses.
- Assert identical rebuild output for identical input (no `Date.now()`, random IDs, or network in the pipeline).

**Warning signs:**
- Parsing regexes inside `.tsx` files.
- Rebuilding yields a different index from unchanged inputs.
- Tests become order-dependent or need network mocks.

**Phase to address:** P1 (pipeline); enforced in P2/P3 by consuming only the generated index.

---

### Pitfall 7: Selected stores do not actually constrain the basket, or lose provenance

**What goes wrong:**
The requirement is *"basket is priced only from the user-selected stores, with correct per-store totals and provenance."* Common failures: the existing cross-district/state catalog fallback (`src/lib/catalog.ts`) keeps supplying prices underneath the new selection; per-store subtotals include unselected shops; the `as of` date and CC BY attribution survive but the specific store/price record used on each line does not. The codebase already has a related defect — the aggregate fallback can exceed the two-store rule (`CONCERNS.md:102-107`).

**Why it happens:**
Selection is added as a UI filter on top of an existing catalog that was designed to *widen* coverage, rather than becoming the source of truth for `collectOffers()`.

**How to avoid:**
- Make `selectedStoreIds` the authoritative input to offer collection; gate or remove the cross-district fallback when a selection exists.
- Carry a `premise`/store id on every priced line and compute subtotals strictly from lines grouped by that id.
- Add tests: union of stores in the basket == selected stores; per-store subtotals sum to the grand total; total changes when selection changes.

**Warning signs:**
- Shopping list shows a shop the user never selected.
- Changing the selection leaves the total unchanged.
- `as of` date is shown but line-level provenance is absent.

**Phase to address:** P4 (basket pricing), with the store-policy decision surfaced in P3.

---

### Pitfall 8: Empty-selection and zero-coverage states crash, go stale, or silently widen the store set

**What goes wrong:**
User deselects every store, or the only shop in the chosen area lacks a needed ingredient. Naive code throws, leaves a stale priced list on screen, or silently falls back to all shops in the state — contradicting "price only from selected stores" and the two-store policy.

**Why it happens:**
The existing basket already has a "no full coverage → use every stocking premise" fallback (`CONCERNS.md:102-107`); reusing it for the new selection path makes the silent widening invisible.

**How to avoid:**
- Define explicit semantics: **empty selection → "no stores selected" prompt with a CTA**, never a stale basket.
- Insufficient coverage → show uncovered ingredients plainly and offer district/state fallback as an **explicit, labelled user choice**, with its store count disclosed.
- Decide and document a firm store-count policy; if two stores remain the rule, report gaps instead of adding stores (`CONCERNS.md:208-211`).

**Warning signs:**
- Basket is unchanged after deselecting all stores.
- Store count grows after choosing a smaller area.
- Blank screen or uncaught error on a single-shop area.

**Phase to address:** P3 (chooser empty states) and P4 (basket fallback policy).

---

### Pitfall 9: Adding selection state without migration, and breaking the cheat-log invariant

**What goes wrong:**
`STATE_VERSION` is a hard gate with **no migration** — bumping it silently wipes every user's saved plan and cheat log (`CONCERNS.md:183-187,249-251`). Adding `selectedArea`/`selectedStoreIds` invites that bump. Separately, any new path that regenerates the plan must preserve `cheatLogKcal` from the stored log, or it reintroduces the known "cheat log appears empty after reload" bug (`CONCERNS.md:81-86`).

**Why it happens:**
New fields are added to the versioned state without extending validation or writing a migration; plan regeneration is assumed to be harmless.

**How to avoid:**
- Extend `isAppState()` with structural + cross-field checks for the new selection fields; write a **migration branch** that defaults missing fields instead of wiping state.
- In every regeneration path, set `plan.cheatLogKcal = state.cheatLog[profile.cheatDay] ?? 0` and recompute weekly status.
- Add regression tests that **reload the app after** an area/store/settings save and assert both selection and cheat log persist.

**Warning signs:**
- A `STATE_VERSION` bump in the diff.
- Changing area or store resets the cheat log.
- Saved states in the wild lack the new fields.

**Phase to address:** P3 (state/storage), verified in every later phase.

---

### Pitfall 10: Snapshot size and coverage trade-off miscalculated

**What goes wrong:**
The committed snapshot is **1.7 MB** against a **~2 MB** budget, already capped at two premises per district (325 shops); the bundled JS chunk is 1.9 MB (`CONCERNS.md:157-161,203-206`). Expanding shops per area to make the chooser useful, or duplicating full address strings into a new index, crosses the cap and worsens PWA install size.

**Why it happens:**
Coverage pressure ("not enough shops per area") meets a hard offline budget; derived data is stored redundantly instead of by reference.

**How to avoid:**
- Store the area index as compact **references** (`areaId → [premiseId, ...]`), not duplicated address text.
- Add a pipeline/test assertion that `prices.json` stays under 2 MB and report the built chunk size in CI.
- Prefer keeping tokenized/normalized strings; measure before increasing premises-per-district.

**Warning signs:**
- `prices.json` approaches 2 MB.
- Build chunk-size warning escalates.
- Index JSON duplicates long address strings.

**Phase to address:** P5 (hardening), designed in P1.

---

### Pitfall 11: CC BY 4.0 attribution lost during regeneration or on new screens

**What goes wrong:**
Source data is **CC BY 4.0** and attribution must remain visible in UI and README (`PROJECT.md:39,47`). A new area/store chooser that renders shop data without the attribution string, or a regenerated snapshot missing `meta.license`, breaches the licence.

**Why it happens:**
Attribution lives in two existing components (`ShoppingList.tsx`, `Settings.tsx`) and is easy to forget in a new screen or a rewritten pipeline step.

**How to avoid:**
- Keep the attribution constant in `scripts/refresh-data.mjs` (`CONCERNS.md:143-147`) and render it on every data-bearing screen, including the chooser.
- Add a test asserting the attribution string exists in the snapshot `meta` and in each new component.

**Warning signs:**
- A chooser screen shows no attribution.
- A regenerated snapshot lacks `meta.license`.
- README provenance section drifts.

**Phase to address:** P5 (and every phase that adds data UI or regenerates data).

---

## Technical Debt Patterns

| Shortcut | Immediate Benefit | Long-term Cost | Prevention / When Acceptable | Phase |
|----------|-------------------|----------------|------------------------------|-------|
| Regex `\d{5}` as postcode | Fast to ship | Lot/PTD numbers become fake areas | State-scoped validation + fixtures; never acceptable | P1 |
| Bare town string as area key | Simple index | Cross-state collisions, wrong-area results | Tuple key `(town, state, district)`; never acceptable | P1 |
| Storing postcodes as numbers | Easy arithmetic | Leading zeros lost, broken matching | String everywhere + `padStart`; never acceptable | P1/P2 |
| Parsing in React components | No pipeline change | Breaks purity/determinism, duplicates logic | Build-time artifact in snapshot; acceptable only as a throwaway spike | P1 |
| Reusing cross-district fallback for selection | Reuses code | Silent store-count widening, wrong totals | Selection is sole source for `collectOffers()`; never acceptable | P4 |
| `STATE_VERSION` bump without migration | Clean slate | Wipes user plans + cheat log | Migration branch + defaults; never acceptable | P3 |
| Duplicating address strings into index | Easy lookups | Bloats snapshot past 2 MB | Reference by premise id; acceptable only if measured under budget | P1/P5 |

## Integration Gotchas

| Integration | Common Mistake | Correct Approach | Phase |
|-------------|----------------|------------------|-------|
| data.gov.my PriceCatcher CSVs | Assuming runtime fetch or live prices | Build-time snapshot only; manual refresh (`CONCERNS.md:19-23`) | P1/P5 |
| Existing `src/lib/catalog.ts` state/district catalog | Layering store selection on top of the widening fallback | Replace widening with selection-gated offer collection | P4 |
| `src/lib/storage.ts` versioned localStorage | Adding fields without validation/migration | Extend `isAppState()` + migration branch | P3 |
| `vite-plugin-pwa` precache (`registerType: 'autoUpdate'`) | Shipping a new snapshot without rebuilding/reinstalling test | Rebuild after data changes; manual offline install check (`CONCERNS.md:253-255`) | P5 |
| CC BY 4.0 attribution | Dropping it in a new chooser or regenerated snapshot | Constant in pipeline + render on every data screen | P5 |
| Deterministic planner (`src/lib/plan.ts`) | Regenerating plan and blanking `cheatLogKcal` | Thread stored log through every regeneration path | P3/P4 |

## Performance Traps

| Trap | Symptoms | Prevention | When It Breaks | Phase |
|------|----------|------------|----------------|-------|
| Parsing/searching all 19,855 records per keystroke | Laggy area search; input feels sticky | Prebuilt index; memoize `districtCatalog()` with `useMemo`; debounce persistence (`CONCERNS.md:151-155`) | With any realistic typing speed on low-end devices | P2 |
| Pair search over premises if shops/area grows | Basket rebuild spikes | Keep hard store-count policy; cap premises/area | When > ~2 premises/area are indexed | P4/P5 |
| Duplicated address strings in index | Snapshot and JS chunk grow | Reference by id, tokenize once | At ~2 MB snapshot / ~1.9 MB chunk already | P1/P5 |
| Rebuilding catalog on every render | Cheat-kcal input recomputes basket | Skip basket rebuild when only non-price state changes | Already observed (`CONCERNS.md:152`) | P2/P4 |

## Security Mistakes

| Mistake | Risk | Prevention | Phase |
|---------|------|------------|-------|
| Compiling user search text into `new RegExp()` unescaped | ReDoS / crash from input like `(` or `a+` | Escape metacharacters or use literal `includes`/normalized token match; cap input length | P2 |
| Using unvalidated `selectedStoreIds` from storage in basket lookup | Crash or pricing from arbitrary ids | Validate ids against the snapshot in `isAppState()`; ignore unknown ids with a warning | P3 |
| Reaching for online geocoding for area lookup | Breaks offline-first and leaks user's typed location | No runtime network; derive from bundled snapshot only (`PROJECT.md:32-33`) | P1/P2 |
| Rendering raw address text via dangerous HTML | XSS from source data | Keep React escaping; no `dangerouslySetInnerHTML` | P2 |

## UX Pitfalls

| Pitfall | User Impact | Better Approach | Phase |
|---------|-------------|-----------------|-------|
| Search accepts only exact 5-digit postcodes | ~180 shops unreachable | Postcode → town → district hierarchy with visible fallback | P2 |
| Results lack state/district context | User picks wrong-area shops | Always show `town, district, state` on every result | P2 |
| Silent fallback changes store count/prices | Trust in "my prices" collapses | Explicit, labelled fallback with store count disclosed | P3/P4 |
| No clear-selection / no "no stores" state | Stale basket or dead end | Empty-selection prompt + uncovered-ingredient message | P3 |
| Stale prices shown as current | Misleading budget | Surface `as of` date prominently; add freshness warning (`CONCERNS.md:218-221`) | P5 |
| Attribution missing on chooser | Licence breach | Render CC BY 4.0 attribution on every data screen | P5 |

## "Looks Done But Isn't" Checklist

- [ ] **Area index:** every one of the 325 shops is reachable via a postcode, town, or district area — verify with an invariant test.
- [ ] **Postcodes:** `01000`-style leading zeros survive parse → index → search → render; lot/PTD numbers are rejected.
- [ ] **Towns:** no town key maps to shops in more than one state; results always show district/state.
- [ ] **Fallback:** district fallback is a first-class, selectable area, not an error path.
- [ ] **Store selection:** basket's store set equals the selected set; empty selection shows a prompt, not a stale list.
- [ ] **Totals:** per-store subtotals sum to the grand total; changing selection changes the total.
- [ ] **Provenance:** each priced line carries its store id and the `as of` date is visible.
- [ ] **State:** selection persists across reload *and* the cheat log survives plan regeneration.
- [ ] **Budget:** regenerated `prices.json` stays under ~2 MB; no duplicated address strings.
- [ ] **Attribution:** CC BY 4.0 string present in snapshot `meta`, README, and every data-bearing screen.
- [ ] **Quality:** full suite (currently 114 tests) stays green; new parser/fallback/selection tests added.

## Recovery Strategies

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| Bad postcode parsed from lot/PTD number | LOW | Demote to town, then district; keep raw address for display; add fixture to parser tests |
| Leading zeros lost | LOW | Re-derive from raw string with `padStart`, migrate index, add regression test |
| Town collision across states | MEDIUM | Re-key index as tuple, re-render results with context, add collision test |
| Selection yields no coverage | LOW | Offer labelled district/state fallback; show uncovered ingredients; never widen silently |
| Snapshot exceeds 2 MB | MEDIUM | Replace duplicated strings with premise-id references, tighten allowlist, or split into cached asset (`CONCERNS.md:206`) |
| State wipe on version bump | HIGH | Add migration branch; restore selection defaults; preserve plan + cheat log |
| Stale snapshot shipped | MEDIUM | Refresh with `npm run refresh-data`, rebuild, add CI age warning (`CONCERNS.md:23`) |

## Pitfall-to-Phase Mapping

| Pitfall | Prevention Phase | Verification |
|---------|------------------|--------------|
| 1. Lot/PTD numbers mistaken for postcodes | P1 | Fixture tests reject known lot/PTD addresses; plausible postcode-area count |
| 2. Leading zeros lost | P1, P2 | `01000` round-trip test through all layers |
| 3. State inferred from postcode prefix | P1, P2 | State filter and postcode-area membership stay consistent; exception list documented |
| 4. Town string treated as unique | P1, P2 | Tuple-key test; no cross-state town collisions in index |
| 5. Most shops unreachable | P1, P2 | Invariant: all 325 shops reachable; all 165 districts covered |
| 6. Runtime/render parsing | P1 | Pipeline deterministic; no parsing regex in components; no runtime fetch |
| 7. Selection doesn't constrain basket / provenance lost | P4 | Basket store set == selected set; per-line store id; subtotals sum |
| 8. Empty/zero-coverage states | P3, P4 | Empty-selection prompt; explicit labelled fallback; no crash on single-shop area |
| 9. State migration / cheat-log invariant | P3 | Reload-after-save test asserts selection + cheat log survive |
| 10. Snapshot size / coverage trade-off | P1, P5 | `< 2 MB` assertion; built chunk size reported |
| 11. CC BY attribution lost | P5 (all data UI) | Attribution string in snapshot meta, README, every data screen |
| Integration: PWA/precache stale after data change | P5 | Manual offline install check after rebuild |
| Performance: per-keystroke recompute | P2, P4 | Debounced persistence; memoized catalog; search uses prebuilt index |

## Sources

- `PROJECT.md` — HIGH confidence. Authoritative local facts: 145/325 addresses with a 5-digit number, some lot/PTD; town tokens `BATU PAHAT` / `PANDAN`; `state`/`district`/`premise`/`address` only, no coords/postcode column; 1.7 MB snapshot; CC BY 4.0; no map/GPS/runtime fetch; active requirements and key decisions.
- `CONCERNS.md` — HIGH confidence. Authoritative local audit: two-store aggregate fallback bug, snapshot staleness, `STATE_VERSION` hard gate with no migration, cheat-log reload bug, 1.9 MB bundle, per-keystroke recompute, attribution constant in pipeline, PWA offline check manual.
- [Postal codes in Malaysia](https://en.wikipedia.org/wiki/Postal_codes_in_Malaysia) — LOW confidence per `classify-confidence` seam (`webfetch` → LOW); last edited 2026-10-04. Used only as a hypothesis generator for: 5-digit codes, leading-zero prefixes (`01xxx`, `05xxx`, `10xxx`…), cross-border postcode areas, KL codes used by Selangor localities, disjoint/scattered per-state ranges, reserved `xx500`/`xx502` codes. Verify against snapshot before relying on it.
- [Addresses in Malaysia](https://en.wikipedia.org/wiki/Addresses_in_Malaysia) — LOW confidence (seam; article itself flagged "single source" and "may contain original research"). Used only as a hypothesis for: town token = post-office locality not municipality, multiple acceptable town names for one place, Pandan Indah written as Kuala Lumpur, Chemor vs Ipoh. Verify against snapshot before relying on it.
- Research note: no search-provider MCP tools or `exa`/`brave`/`tavily`/`firecrawl`/`perplexity`/`jina` flags are configured for this project, and the built-in WebSearch returned HTTP 402 during this run. External grounding is therefore limited to the two Wikipedia articles above; all project-specific claims are grounded in the local authoritative documents.

---
*Pitfalls research for: address-derived grocery area picker and store chooser in an offline meal-planner PWA*
*Researched: 2026-11-27*
