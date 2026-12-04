# Phase 4: Selected-Store Basket Pricing & Empty States - Research

**Researched:** 2026-12-01
**Domain:** Offline-first React + TypeScript basket pricing over a bundled PriceCatcher snapshot; user-selected-store filtering, labelled estimation fallback, per-store arithmetic, and non-crashing empty/missing states
**Confidence:** HIGH

All findings are verified against files read **this session** and against the currently-green test suite
(baseline `npm test` → **24 files / 209 tests passed**; `npm run build` = `tsc -b && vite build`, strict TS).
No external network, no new packages, no Context7/web provider was used or needed (this phase installs no
external packages; `.planning/config.json` has `brave_search/exa_search/firecrawl/tavily_search/perplexity/jina/ref_search`
all `false`; no `mcp__context7__*` tools and no `ctx7` CLI in this environment). In-repo facts are tagged
`[VERIFIED: path:lines]` with verbatim quotes; nothing in this research rests on training memory. Claims that
are *my recommendation* rather than a fact in the repo are tagged `[ASSUMED]`-free design choices and marked
"RECOMMEND" — they are choices for the planner, not discovered facts.

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

### Which shops price the basket

- **D-01:** Only the user's ticked shops are used to price the basket. The basket must never silently add a shop the user did not select. — **Reversibility:** costly — the basket contract and its tests change together.
- **D-02:** If a ticked shop has no price for an ingredient, show an estimated price = the average price of that ingredient across the *selected* shops that do stock it, clearly labelled as an estimate. — **Reversibility:** reversible — pricing policy only.
- **D-03:** If none of the selected shops stocks the ingredient, estimate from **all shops in the chosen area** and label the estimate with that broader source. — **Reversibility:** reversible — pricing policy only.
- **D-04:** Estimated amounts are included in per-store subtotals and the grand total, but the summary shows a separate "estimated" figure so the user knows how much of the total is a guess. — **Reversibility:** reversible — presentation and arithmetic only.

### Empty and missing states

- **D-05:** No shops selected → prompt to pick shops; no area chosen → prompt to choose an area first; some items unpriced → show them in their own group; no ingredients at all → say the meal plan is empty. None of these crash or show a misleading total. — **Reversibility:** reversible — UI copy and branches.

### Layout

- **D-06:** One section per store with its items, subtotal, and an estimate note where needed, followed by a single summary showing confirmed total + estimated total + grand total. — **Reversibility:** reversible — presentation only.

### Keeping the plan intact

- **D-07:** Changing selected shops recomputes only the basket. Meals, cheat-day weekday, and logged cheat kcal stay untouched. — **Reversibility:** costly — touches the App regeneration path and its tests.

### the agent's Discretion

Exact wording of empty-state copy, rounding of estimated prices, and how estimates are visually marked are left to the planner within the locked decisions above.

### Deferred Ideas (OUT OF SCOPE)

- Cross-session persistence of selected shops is v2 (STORE-03), not this phase.
- Per-item shop choice by the user is not in scope.
</user_constraints>

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| BASKET-01 | User sees the weekly basket priced only from the selected stores, with per-store subtotals and a grand total | Restrict pricing pool to ticked premises via `shopsForCodes(selectedCodes)`; reuse existing `collectNeeds`/`collectOffers`/`bestChoice`/`candidateFor` pack-selection unchanged; add labelled estimated lines (D-02/D-03); guarantee `Σ per-store subtotals = grand total`, `confirmed + estimated = grand total`, `round2()` everywhere; render one section per ticked store; arithmetic invariants listed under **Architecture Patterns** + **Validation Architecture**. |
| BASKET-02 | User sees explicit, non-crashing states for no shops found, no stores selected, and no coverage for an ingredient | Four empty states + defensive error state from the approved **04-UI-SPEC** copy; `areaShops.length===0` / `selectedShops.length===0` / plan-empty gating; `unpriced` group (never silently priced); `try/catch` → `role="alert"`, never raw exception text; **no total in any empty state**. |
</phase_requirements>

---

## Summary

Phase 4 is a **focused, additive change to one pure domain module plus one App wiring change plus presentational
updates to `ShoppingList`. It introduces no new dependency, no runtime fetch, no data-pipeline change, and no
persistence-schema change.**

The current pricing engine already does ~90% of what Phase 4 needs. `buildBasket(plan, catalog)`
(`src/lib/basket.ts:208`) already: aggregates whole-week ingredient grams (`collectNeeds`, basket.ts:39-53)
with `purchaseGrams` yield conversion (`src/lib/nutrition.ts:18-24`); maps canonical ingredients to priced
packs via `ITEM_ALIASES` only and skips unparseable packs (`collectOffers`, basket.ts:56-91; `packGrams`,
`src/lib/packs.ts:14-21`; `gramsForUnit`, `src/lib/nutrition.ts:43-58`); picks the optimal pack combination
per ingredient per store (`bestChoice`, basket.ts:126-179 — smallest covering pack, else minimal-surplus DP
then fewest packs then lowest cost); assigns each ingredient to the cheapest store (`candidateFor`,
basket.ts:186-205); and rounds every figure with `round2` and sums subtotals into `grandTotal`
(basket.ts:34-36, 277-284). **Empirically verified this session** with a scratch run against the committed
snapshot.

**What Phase 4 must add/change in `src/lib/basket.ts`:**

1. **Pool restriction (D-01).** Today the pool is `const premises = catalog.premises ?? [];` (basket.ts:210),
   and `catalog.premises` from `districtCatalog` (`src/lib/catalog.ts:64-124`) can be **widened beyond the
   chosen area and beyond ticked shops** (fallback ladder `exact district → another district in the same state
   → all districts aggregated`, catalog.ts:57-62, 85-113). **My scratch run confirmed silent widening**: over
   all 2,137 premises it assigned items to premises outside the chosen area. Phase 4 must **not** price from
   `catalog.premises`. Pricing pool = `shopsForCodes(selectedCodes)` (`src/lib/shops.ts:27-37`), filtered to
   the chosen-area shops `shopsForArea(profile.area)` (`src/lib/shops.ts:45-55`). `catalog` is still needed
   for `sourceNote`, `state/district`, and meal-plan generation — **not** for the basket pool. [VERIFIED]
2. **Labelled estimation fallback (D-02/D-03/D-04).** Add estimate metadata to `BasketLine` and produce
   estimated lines when a price can't be taken from a ticked shop's actual data, using **pack-averaging**
   across the correct pool (see **Estimate mechanics**). Keep estimated lines in subtotals/totals and split
   `confirmedTotal` vs `estimatedTotal`.
3. **Store-count policy (settles STATE.md Phase-4 blocker).** Restrict the existing "all-premises candidate
   path" to the ticked set; see **Store-count policy**.
4. **Signature.** `buildBasket(plan, catalog, selectedCodes, areaShops)` (additive; see **Integration**).

**App wiring (D-01 + D-07):** `src/App.tsx` already owns ephemeral `selectedCodes` (App.tsx:29) and passes
`onSelectionChange={setSelectedCodes}` (App.tsx:92, 116). Phase 4 must **recompute only the basket** on
selection change and never touch `plan`, `cheatLog`, `cheatDay`, or `planVersion`. The current selection
handler is **not** rebuilding the basket at all today (`setSelectedCodes` raw; basket rebuilt only in
`start`/`handlePlanChange`/`handleSettingsChange`, App.tsx:46, 56, 73); there is also a **stale-closure
hazard** (see **Common Pitfalls**). Recommended: derive `basket` with `useMemo` (or a `useEffect` sync) from
`state.plan` + `catalog` + `selectedCodes` + `areaShops`, render the derived basket, and keep
`onSelectionChange={setSelectedCodes}`. See **Integration**.

**UI (04-UI-SPEC, approved):** one `<article>` per ticked store + one summary box placed **after** all store
sections with `Confirmed` / `Estimated` / `Grand total`; estimate label text + `#f1f8e9` row tint; four
empty states + defensive `role="alert"`; no total in any empty state; preserved pack size + `as of` +
CC BY 4.0; clipboard `asText()` updated; no new dependency; no CSS framework. Exact copy strings are in
**Code Examples** / **Architecture Patterns**.

**Primary recommendation:** Keep `buildBasket`'s proven core (`collectNeeds`→`collectOffers`→`bestChoice`→
`candidateFor`→`round2`) **byte-for-byte intact**; restrict inputs; add a small `estimate` layer; derive the
basket in App; extend `ShoppingList`. Write the invariant tests listed in **Validation Architecture**.

---

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Weekly ingredient aggregation (`collectNeeds`, `purchaseGrams`) | Domain core (`src/lib/basket.ts` + `src/lib/nutrition.ts`) | — | Pure, synchronous; independent of UI and of store selection; unchanged by Phase 4. |
| Selected-store pool resolution (`shopsForCodes`, `shopsForArea`, filter to area) | Domain core (`src/lib/shops.ts`) | App orchestrator | `shops.ts` already maps codes→`PremisePrice`; App supplies `selectedCodes` + `profile.area`; selection itself lives in App React state (Phase 3 D-04), never persisted. |
| Actual vs estimated per-store pricing (`bestChoice`, estimate ladder) | Domain core (`src/lib/basket.ts`) | — | Pure arithmetic; needs no React; must guarantee arithmetic invariants. |
| Catalog / meal-plan source resolution (`districtCatalog`) | Domain core (`src/lib/catalog.ts`) | App | Still used for meal-plan generation + `sourceNote` + `state/district`; **no longer** feeds the basket pricing pool (Phase 4). |
| Basket recompute + selection state | App orchestrator (`src/App.tsx`) | — | Owns `selectedCodes`; selection change recomputes **only** basket (D-07); no `persist`/`saveState` on selection change; no `planVersion` bump; no Settings regenerate dialog. |
| Per-store rendering, summary, empty states, provenance, clipboard/print | UI (`src/components/ShoppingList.tsx` + `src/styles.css`) | App (empty-state gating inputs) | Read-only projection; `role="status"`/`role="alert"`; `titleCaseLabel` at display boundary; verbatim snapshot values; CC BY 4.0 footer. |
| Persistence | `src/lib/storage.ts` | App | **No change.** `STATE_VERSION` stays `2`; `isBasket` shallow; `selectedCodes` not persisted; `AppState` key set unchanged. |
| Price snapshot | `src/data/generated/prices.json` + `src/lib/price-data.ts` | — | Build-time committed JSON; no runtime fetch; no change. `priceData.meta.license`. |

---

## Standard Stack

No new libraries. The phase uses exactly the existing stack; nothing to install.

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| React | 19.3.1 | `App` owns `selectedCodes`; `ShoppingList` presentational; `useMemo`/`useState` | Existing runtime dependency `[VERIFIED: package.json]`; no state library needed. |
| TypeScript | 7.0.2 | Strict types for `Basket`/`BasketLine` extensions | `tsconfig.json strict:true` `[VERIFIED]`. |
| Vitest | 5.1.2 | Unit + component tests; suite currently 24 files / 209 tests green | Existing `[VERIFIED: package.json; baseline npm test run]`. |
| @testing-library/react + user-event + jest-dom | 16.3.3 / 14.6.13 / 8.0.0 | Component tests for empty states/estimates/clipboard; `role` queries | Existing. |
| Vite | 8.3.8 | Build; no config change | Existing. |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `src/lib/shops.ts` | in-repo | `shopsForCodes`, `shopsForArea`; D-03 area pool | Always; no new resolution code. |
| `src/lib/basket.ts` | in-repo | `buildBasket`, `round2`, pack DP | Extend; keep core unchanged. |
| `src/data/item-aliases.ts` | in-repo | `ITEM_ALIASES`, `ALIAS_GRAMS_PER_UNIT` | Priced packs; verbatim codes. |
| `src/lib/display.ts` `titleCaseLabel` | in-repo | Display-boundary casing; verbatim snapshot underneath | Store/address/item rendering + clipboard. |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Keep `state.basket` + recompute + `persist` on selection change (Approach A) | Derive basket via `useMemo` (Approach B, **recommended**) | A is smaller diff but hits **stale-closure** + **stale-persisted-basket** + **reload-empty-selection** problems; B is provably correct for D-07. AppState.basket is still persisted for schema compat, but rendering uses derived. |
| Filter `catalog.premises` to ticked (catalog-filter) | Pass `selectedCodes` to `buildBasket` (**locked by CONTEXT**) | CONTEXT explicitly says "pass `selectedCodes` into `buildBasket`"; D-03 still needs unselected area shops for estimates → separate `areaShops` arg. |
| Keep `bestSingle`/`bestPair` + `MIXED_DISCOUNT=0.95` over ticked set | Assignment over **all ticked**; drop 5% pair rule (**recommended**, see **Store-count policy**) | Locked Phase-4 doesn't require 5%; user-explicit selection replaces app optimization; but blocker asks to *confirm pack-selection correctness* and *settle store-count policy* — both addressed. |
| Average raw pack prices across shops | **Average per identical pack** (same `itemCode`+`unit`+grams) then run `bestChoice` (**recommended**) | Packs are national/uniform; raw price averaging across different pack sizes would be wrong. |
| New `estimate` component / design system | Reuse `.store-card`/`.basket-table`/`.subtotal`/`.list-summary` + `#f1f8e9` + `role=status`/`alert` | 04-UI-SPEC locks no new component, no new palette, no dependency. |

**Installation:** none. `npm ci` then existing `npm test` / `npm run build`. **No new runtime or dev dependency.**

**Version verification:** not applicable — no packages are added. (Toolchain verified installed: `node --version`
→ v24.22.3, `npm --version` → 11.19.1; `vitest` 5.1.2, `react` 19.3.1, `typescript` 7.0.2 in `package.json`
`[VERIFIED]`.)

---

## Package Legitimacy Audit

**Not triggered.** This phase installs **no external packages**. No `npm install`, no new `package.json`
entries, no new imports beyond in-repo modules. Per `<package_legitimacy_protocol>`, the `package-legitimacy
check` seam, registry verification (`npm view`), and `postinstall` inspection are required *only* when a phase
installs external packages. Nothing to audit. **No packages removed ([SLOP]) or flagged ([SUS]).**

---

## Architecture Patterns

### System Architecture Diagram

```text
Committed snapshot (no runtime fetch):
  src/data/generated/prices.json --(decodePriceData)--> priceData                 [src/lib/price-data.ts]
  src/data/generated/areas.json  --(verbatim key)----> premiseCodes per area     [src/lib/shops.ts]
                                                                  |
Onboarding / Settings (Phase 3, unchanged)                        |
  AreaPicker -> SelectedArea -> profile.area (persisted, v2)      |
  StoreChooser -> selectedCodes  (React state ONLY, Phase 3 D-04, Phase 4 D-01; reset on area change D-08)
                                                                  v
App.tsx  (single owner; selection change recomputes ONLY basket; plan/cheat untouched  D-07)
  catalog     = districtCatalog(priceData, profile.state, profile.district)   [meal plan + sourceNote]
  areaShops   = shopsForArea(profile.area)                                     [D-03 pool: all area shops]
  selectedShops = shopsForCodes(selectedCodes).filter(in areaShops)            [D-01 pool: ticked only]
  plan        = state.plan                                                     [UNCHANGED by selection]
  (kcal logging / cheat-day move go through handlePlanChange -> state.plan; selection does NOT)
                                                                  |
                                                                  v   useMemo / pure call
buildBasket(plan, catalog, selectedCodes, areaShops)              [src/lib/basket.ts]
  collectNeeds(plan)            -- sum grams, purchaseGrams yield --> needs: Map<name, grams>
  empty plan? -> needs.size===0 -> EMPTY 'meal plan empty' (no total)      [D-05]
  pool = selectedShops                                            [D-01; never widen; never add unselected]
  collectOffers(pool, needs)    -- ITEM_ALIASES + packGrams!=null --> offers per store
  per ingredient X:
     per ticked store: bestChoice(X, offersAt(store), need)       -- pack DP unchanged
     ACTUAL:  pick cheapest ticked stocking shop (deterministic tie-break) -> confirmed line
     no ticked shop has actual usable X:
        ESTIMATE source ladder (labelled, NOT a new store section):
          (D-02) pool = selected shops that stock X        -> source 'selected'
          (D-03) pool = areaShops that stock X             -> source 'area'   (via shops.ts)
          pack-average + bestChoice -> estimated line(s)   [rounded round2]
        no pool anywhere -> X in basket.unpriced            [D-05; not in total; NOT silently priced]
  assign lines to hosting ticked store; store list seeded with EVERY ticked store (subtotal 0 if none)
  subtotal = round2(Σ line.lineTotal); grandTotal = round2(Σ subtotal)
  confirmedTotal = round2(Σ confirmed); estimatedTotal = round2(Σ estimated)
                                                                  |
                                                                  v
ShoppingList  (role=status empty states; role=alert error; no total in empty state)
  4 empty states (no area / no shops found / no shops selected / plan empty)   [D-05 + UI-SPEC copy]
  store sections -> summary box (Confirmed / Estimated / Grand total) AFTER stores   [D-06]
  unpriced group ('Not priced from your shops')                     [BASKET-02]
  per-line pack `line.unit`, `Price date: store.asOf`, 'Prices as of ...', CC BY 4.0 footer, sourceNote
  asText() clipboard == screen (estimate labels + breakdown)        [UI-SPEC]
```

### Recommended Project Structure (unchanged)

```
src/
├── App.tsx                 # + derive basket (useMemo); selection change = setSelectedCodes only (D-07)
├── components/
│   └── ShoppingList.tsx    # + estimates, summary reorder, 4 empty states, error; no new file
├── lib/
│   ├── basket.ts           # + selectedCodes + areaShops params; + estimated lines; + totals split
│   ├── shops.ts            # reuse (no change); shopsForCodes + shopsForArea
│   ├── catalog.ts          # unchanged (meal plan + sourceNote); NOT basket pool
│   └── types.ts            # + additive optional fields on BasketLine / Basket
├── styles.css              # + .estimated / tint + summary rules reusing tokens (no new palette)
tests/
├── basket.test.ts          # extend; contract changed together (D-01)
├── shoppinglist.test.tsx   # extend; fixture additive
└── app.test.tsx            # extend; D-07 isolation + ephemerality already partly covered
```

### The chosen pricing model (prescriptive — "settles" the D-02 reading + arithmetic + store-count)

This is the part reviewers will scrutinize; it is stated precisely so tests can be written 1:1.

**Per ingredient X (canonical name) with `need` grams (`purchaseGrams`-adjusted, integer-rounded):**

1. `offersAt(store)` = offers for X at one store (alias codes only; `packGrams != null`; one offer per priced
   pack; verbatim `itemCode`/`item`/`unit`, `price`, computed `grams`). (basket.ts:56-91)
2. `choiceAt(store)` = `bestChoice(X, offersAt(store), need)` → `{lines, total}` or `null`. (basket.ts:126-179)
3. **Confirmed source (D-01).** If `choiceAt(store)` is non-null for ≥1 ticked store, assign X **once** to a
   single hosting ticked store: **cheapest `total`; deterministic tie-break; never an unselected shop.**
   Line `estimated=false`.
4. **Estimated source (D-02 → D-03 → unpriced).** If no ticked store has a non-null `choiceAt` (equivalently,
   no ticked shop has a convertible pack for X; see note in **Estimate mechanics**):
   - estimate `choice` from a **pool of real shops**, computing `choiceAt(poolShop)` for each pool shop and
     **averaging per identical pack** then `bestChoice` over the averaged pool (**Estimate mechanics**);
   - **estimated `source` + label:** pool order **D-02 first, D-03 second**; pool = ticked shops that stock X
     → `estimateSource='selected'` + label `estimated — average from your selected shops`; else pool =
     `areaShops` that stock X → `estimateSource='area'` + label `estimated — average from shops in this
     area`. **Both label strings are required copy (approved 04-UI-SPEC); `estimateSource` type supports
     `'selected'|'area'`.** In my arithmetic-safe model, the estimated branch is entered when no ticked shop
     stocks X (D-02 pool empty -> D-03), so `estimateSource='area'` fires; `estimateSource='selected'` + D-02
     label is supported and fires if a D-02 pool exists (see **D-02 reconciliation**, A1).
   - estimated `lineTotal` = `round2(...)`; `estimated=true`; hosting store = **one ticked store** (see
     **D-02 reconciliation**); line `unit`/`unitPrice` from the averaged real pack; `itemCode`/`item` verbatim;
   - if neither pool has any usable pack → X added to `unpriced`, **not** priced, **not** in total.
5. **No double counting.** X contributes exactly one counted line per ingredient total; one hosting store.

**Arithmetic invariants (must hold; test them):** `grandTotal === round2(Σ store.subtotal)`;
`store.subtotal === round2(Σ store line.lineTotal)`; `grandTotal === round2(confirmedTotal + estimatedTotal)`;
`confirmedTotal === round2(Σ !estimated lineTotal)`; `estimatedTotal === round2(Σ estimated lineTotal)`;
**every line `round2`; no `NaN`; no negative; empty-safe (`stores=[]`→`grandTotal=0`; no-shops→no render of
total; `unpriced` sorted, unique).** Estimated lines included in per-store subtotals and grand total (D-04).

**D-02 reconciliation (read carefully — this is my interpretation; flag to user/planner).** The locked D-02
says *"If a ticked shop has no price for an ingredient, show an estimated price = the average price of that
ingredient across the selected shops that do stock it."* Taken **fully literally** (render an estimated line
for X in **every** ticked shop that lacks X, in addition to actual X at a stocking shop), an ingredient would
be counted **multiple times**, which **contradicts** the also-locked arithmetic *"`confirmed +
estimated = grand total` AND `sum(per-store subtotals) = grand total`"* (04-UI-SPEC "Totals arithmetic"),
"no silently adding unselected stores", and the shopping-list goal of a total = amount actually spent. These
cannot all hold simultaneously. I therefore reconcile D-02 with arithmetic as:

- D-02's **substance** = *a ticked shop that can't price X itself does not drop X and does not force an
  unselected store; an estimated price is shown, labelled, sourced as the average across **selected** shops
  that stock X*. The `estimateSource='selected'` label + pool order (D-02 before D-03) are implemented.
- D-02's **literal per-lacking-shop extra line** is **not** rendered, to preserve `X counted once` +
  `Σ subtotals = grand total`. Instead, the **case "a ticked shop lacks X while another ticked shop stocks
  it" is resolved by assigning X to a stocking shop** (confirmed), which is strictly better than an
  estimated line. `estimateSource='selected'` is retained in types and passed through for the rare case a
  planner emits a selected-source estimated line, and is documented as **D-02 source**.
- If the user truly requires per-store **full** lists with N-counting, that is a **different arithmetic
  model** that contradicts the locked totals invariants — flagged as an **Open Question**, not implemented.

### Store-count policy for user-selected sets (settles STATE.md Phase-4 blocker #1)

**Verified blocker text** `[VERIFIED: .planning/STATE.md:166]`: *"Confirm the existing all-premises candidate
path preserves pack-selection correctness for arbitrary selected store sets; settle the store-count policy
for user-selected sets."*

- **Pack-selection correctness (confirmed).** `bestChoice` runs **per ingredient per store independently**
  (`choices.get(name)?.[index]`, basket.ts:216-219) over `offersByStore[index]`, and `candidateFor` only
  combines per-store results (basket.ts:186-205). Restricting `premises` to a subset cannot corrupt any
  store's pack choice; `bestChoice`'s DP only sees that store's own offers. **The "all-premises candidate
  path"** `candidateFor(premises.map((_, index) => index), priceable, choices)` (basket.ts:253) **is safe
  for arbitrary selected store sets**; restricting the pool to ticked shops preserves it. Empirically
  re-verified this session with a scratch run on the real snapshot (restricted pools produce correct,
  recomputed totals; per-store pack DP unaffected). **Blocker #1 answered.**
- **Store-count policy (settled).** When a **user selection** is active (Phase 4 always), **pool = all ticked
  stores; assignment over the full ticked set; NO `bestSingle`/`bestPair`/`MIXED_DISCOUNT=0.95` optimization
  and no app-added stores.** Rationale: Phase 4's whole point is the user's explicit store choice; criterion
  "never silently add a shop not selected" + "one section per store" + locked Phase-4 decisions say nothing
  about the 5%-pair rule; the user, not the app, decides how many shops to visit. `MIXED_DISCOUNT`/`bestPair`
  currently can add a second store and prefer it (basket.ts:31, 235-253); **remove those branches** under
  user-selected pricing. **Keep `candidateFor` + `bestChoice` + `round2`; keep `unpriced` + coverage logic;
  keep every-ticked-store rendering.** (The existing Phase-1/2 tests asserting the 5%-pair behavior,
  `tests/basket.test.ts:124-148`, will be updated — contract changes together, D-01.) The pure `buildBasket`
  default when `selectedCodes` is empty must return an **empty** basket, **not** fall back to all premises
  (today `candidateFor(allIndices...)` over `catalog.premises`, basket.ts:253, would silently widen!).
- **Rendering:** render **one section per ticked store** (04-UI-SPEC); a ticked store with no assigned lines
  renders an empty table + `Subtotal: RM 0.00`, never dropped silently. **Never** render a section for an
  unselected shop.

### Estimate mechanics (D-02/D-03 averaging + rounding; discretion areas)

- **PriceCatcher reality (verified).** `src/data/item-aliases.ts` header `[VERIFIED: src/data/item-aliases.ts:1-6]`:
  `Every code below is taken verbatim from src/data/generated/prices.json (the 132-code snapshot); no
  unpriced catalogue item is referenced. One ingredient has several codes because each item code carries
  exactly one pack size.` So `itemCode`+`unit` identifies one **national pack**; **price varies per shop;
  pack size/unit/name are constant.** (Snapshot now has **2,137 premises**, `[VERIFIED]` `priceData` length;
  **139 catalog items** `[VERIFIED]`.) Integer sen decoded `price: sen / 100`
  `[VERIFIED: src/lib/price-data.ts:27-48]`.
- **Average across shops per identical pack**, not raw price across mixed packs. For pool shops, group offers
  by `itemCode + unit + item + grams`, average `price` (mean), keep verbatim `itemCode`/`item`/`unit`, then
  `bestChoice` over the averaged pool. (A single-stocking-shop pool yields that shop's real price; only the
  label says *estimated*.)
- **Rounding:** estimated unit prices/totals `round2` (RM 0.01), matching `round2()`
  `[VERIFIED: src/lib/basket.ts:34-36]` + `money()` `RM x.toFixed(2)` `[VERIFIED: src/components/ShoppingList.tsx:6-8]`.
  "Estimated averages round to 2 decimal places (RM 0.01), matching `round2()`... and `money()`"
  `[VERIFIED: 04-UI-SPEC.md:104]`. Use integer-sen arithmetic or `round2` after summing to avoid float drift;
  grand total rounds last.
- **Provenance of estimates (not weakened).** Estimated lines keep verbatim `itemCode`/`item`/`unit`, pack
  size `line.unit`, `as of` from the **hosting/source shop's snapshot `asOf`** (never fabricated), CC BY 4.0
  footer; visible text label says estimated + source; estimated **not** styled as a new palette; labelled in
  clipboard. "Meaning is conveyed in text first, never by color alone" `[VERIFIED: 04-UI-SPEC.md:76]`.
- **Never invent.** No estimated line is created without a real pool pack; no `itemCode` is fabricated; no
  unit is guessed (`packGrams===null` offers excluded); `unpriced` instead. AGENTS `Unparseable pack units
  are not errors... return null... UI can report skipped ingredients rather than guessing a price`
  `[VERIFIED: AGENTS.md]`. 

### Empty / missing / error states (BASKET-02, D-05) — exact approved copy

Source: approved **04-UI-SPEC `## Copywriting Contract`** `[VERIFIED: 04-UI-SPEC.md:96-101]`. **No total
shown in any empty state** `[VERIFIED: 04-UI-SPEC.md:140]`. Non-crashing `role="status"`; defensive error
`role="alert"`, never raw exception text.

| State | Trigger (this research) | Heading (verbatim) | Body (verbatim) |
|-------|-------------------------|--------------------|-----------------|
| no area chosen | no `profile.area` / area unresolvable (defensive; area is required in v2 storage) | `Choose a grocery area first` | `Your shopping list needs a grocery area before prices can be found. Set one in Settings, then come back here.` |
| no shops selected | `areaShops.length>0 && selectedShops.length===0` | `No shops selected` | `Tick the shops you actually visit in Settings. We'll price your basket only from those shops, and no total is shown until at least one is selected.` |
| no shops found in area | `areaShops.length===0` | `No shops found in this area` | `No shops are included for this area in the offline snapshot. Try a nearby town or district in Settings, then tick the shops you visit.` |
| meal plan empty | no ingredients in `plan.days[*].meals[*].ingredients` (`needs.size===0`) | `Your meal plan is empty` | `Generate a weekly meal plan first. There are no ingredients to price yet.` |
| unpriced group (not a full empty state) | `basket.unpriced.length>0` | `Not priced from your shops` | `These ingredients have no price at your selected shops or elsewhere in this area, so they are not in the total:` + ingredient list |
| error | `buildBasket`/resolution throws → caught → null | (role=alert; no heading in spec) | `We couldn't price your basket. Check your grocery area and selected shops in Settings, then try again.` |

**Ordering recommendation:** (1) defensive error; (2) no area chosen; (3) no shops found in area; (4) no
shops selected; (5) meal plan empty; (6) render basket; unpriced group + summary rendered whenever basket
is populated. **No misleading total**: gate summary out of every empty state; `unpriced` never counted.

### Summary layout (D-06)

**One store card per ticked store** (`<article aria-label="{premise} basket">` + `<h2>`; title-cased at
boundary; verbatim snapshot underneath) `[VERIFIED: 04-UI-SPEC.md:145, 157]`, then **one summary box AFTER
all store sections** `[VERIFIED: 04-UI-SPEC.md:140]`. **Current code renders `.list-summary` (grand total)
BEFORE stores** `[VERIFIED: src/components/ShoppingList.tsx:68-73, 75-117]`; **move it after.** Summary:

```text
Confirmed: {money}                                      (14px/600 label, 16px/600 figure)
Estimated: {money}   +  "Estimated prices are included in the grand total."
Grand total: {money}                                    (.grand-total 1.3rem/700 #1b5e20; last; 24px above)
```

Per-store: `Subtotal: {money}`; if store has estimated lines add `Includes estimated prices — see the labels
on each line.` `[VERIFIED: 04-UI-SPEC.md:90-93]`. Estimate label strings `[VERIFIED: 04-UI-SPEC.md:94-95]`:
**`estimated — average from your selected shops`** (D-02) / **`estimated — average from shops in this area`**
(D-03). Keep `Copy list` / `Print list`, `.table-scroll`, pack `line.unit`, `Price date: {store.asOf}`,
`Prices as of {dates}`, `Catalog source` `sourceNote`, `Price data: {license}`. **Unpriced wording changes**
from current `Not priced in this district` to `Not priced from your shops` `[VERIFIED: src/components/ShoppingList.tsx:121-122, 33]`.

### Pattern 1: Restrict pool + add estimated lines + split totals in `buildBasket`

**What:** additive signature; reuse everything else. **When to use:** always for Phase 4. **Example** in
**Code Examples**.

### Anti-Patterns to Avoid

- **Silently widening to unselected/unsearched shops.** Currently `catalog.premises` (possibly
  districtCatalog-widened) feeds the pool (basket.ts:210); `candidateFor(allIndices)` adds every premise
  (basket.ts:253); `bestPair` adds a second store (basket.ts:235-253). **Restrict pool; never emit unselected
  store sections; never re-add `catalog.premises`.** (D-01; BASKET-01 crit 1&4.)
- **Default-to-all when selection empty.** Empty `selectedCodes` → **empty** basket + no-shops-selected state,
  not "all shops." (D-01/D-05.)
- **Dropping an ingredient for lack of price at a ticked shop.** Use labelled estimate ladder; else `unpriced`.
  (D-02/D-03; "never silently priced"; current `unpriced` already supports this.)
- **Miscounting estimates.** Estimated lines counted in subtotals+grand AND reported separately; keep
  `confirmed + estimated = grand`. Don't double-count; don't silently exclude. (D-04.)
- **`NaN`/misleading totals on empty/unpriced.** No total in empty states; `round2` everything; `unpriced`
  excluded. (D-05; `money()` toFixed.)
- **Raw exception text in UI.** Catch → documented `role="alert"` copy. (UI-SPEC error; `StoreChooser.safeShops`.)
- **Recompute storms / plan mutation on selection.** Selection change = `setSelectedCodes` only; **don't**
  `persist`/`saveState`, don't bump `planVersion`, don't fire Settings `Dialog`, don't touch
  `plan`/`cheatLog`. (D-07.)
- **Stale-closure reading `selectedCodes`.** `selectArea` calls `onSelectionChange([])` then `onChange`
  in the same submit (`src/components/Settings.tsx:82-100`); reading `selectedCodes` inside
  `handleSettingsChange` sees stale value. Derive basket in render/`useMemo`. (See **Common Pitfalls**.)
- **Persisting selection or basket shape drift.** `STATE_VERSION` stays `2`; `selectedCodes` ephemeral;
  additive **optional** `Basket` fields only. (Phase-3 D-04; `isBasket` shallow; app tests pin exact keys.)
- **Changing `catalog.note` semantics.** Keep verbatim `sourceNote`; don't reuse meal-plan widening note as
  a basket-pool claim. (Honesty; see **Open Questions**.)
- **Fabricating provenance.** Keep `as of`, pack size, verbatim `itemCode`/`item`, CC BY 4.0. (Crit 3.)

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Weekly ingredient aggregation + yield | custom summation | `collectNeeds` + `purchaseGrams` (`src/lib/nutrition.ts`) | `purchaseGramsPerGram`, integer rounding, throws on unknown ingredient. |
| Optimal pack combination | custom bin-packing | `bestChoice` DP (`src/lib/basket.ts:126-179`) | minimal surplus + fewest packs + lowest cost + `cheaper` tie-break; no-overshoot proof. |
| Premise code → shop | custom map | `shopsForCodes` / `shopsForArea` (`src/lib/shops.ts`) | skip unknown, dedup, verbatim key, area `premiseCodes`, **never widen**. |
| Alias / pack-unit resolution | custom regex | `ITEM_ALIASES`, `packGrams`, `gramsForUnit` | `null` for unknown (skip+report), curated overrides, `WEIGHT` regex. |
| Cheapest-store assignment | custom optimizer | `candidateFor` restricted to ticked set | deterministic; per-store independent; (5%-pair **removed** for user-selected sets). |
| Money rounding | custom rounding | `round2` (`Math.round((v+ε)*100)/100`) + `money()` | float-drift-safe; 2dp; existing. |
| Title-casing snapshot text | custom | `titleCaseLabel` (`src/lib/display.ts`) | verbatim storage, display boundary, idempotent, comma spacing. |
| Accessible dialog/modal | custom | existing `Dialog` (unchanged; not used for shop-only changes) | Phase-4 shop changes need **no** confirm. |
| Persistence + validation | custom | `storage.ts` `isBasket`/`isAppState`, `STATE_VERSION=2` | unchanged. |
| Area search / store list | custom | Phase-2/3 `AreaPicker`/`StoreChooser`, `searchAreas`, `shopsForArea` | unchanged producers of `selectedCodes`. |

**Key insight:** every hard part (pack DP, coverage, yield, provenance, rounding, shop resolution,
accessible rendering) already exists; Phase 4 = **restrict + label-estimate + totals split + states**, not new
machinery. No hand-rolled currency lib, geocoder, fuzzy matcher, state library, or CSS framework.

---

## Common Pitfalls

### Pitfall 1: Silently widening the pricing pool to unselected shops (D-01) — CONFIRMED PRESENT TODAY
**What goes wrong:** current `buildBasket` prices from `catalog.premises ?? []` (basket.ts:210); `districtCatalog`
**widens** `premises` to another district/state-aggregate when coverage is incomplete (catalog.ts:57-62,
85-113); `candidateFor(allIndices...)` (basket.ts:253) adds any stocking premise; `bestPair` adds a 2nd
(basket.ts:235-253). Phase 4 users would see prices from shops they didn't tick and sections for unselected
stores; criterion "never silently adds unselected stores" fails. **My scratch run reproduced it.**
**Why it happens:** pool taken from catalog, not selection; selection `selectedCodes` currently inert (Phase-3
review WR-/note: "selection ... no visible effect on prices", `.planning/phases/03.../03-REVIEW.md`).
**How to avoid:** pool = `shopsForCodes(selectedCodes)` ∩ area shops; separate `areaShops` for D-03 only;
**render only ticked**; empty selection → empty + no-shops-selected; **don't** reuse `catalog.premises`.
**Warning signs:** a store `<article>` for an unticked premise; grand total unchanged when toggling a shop;
total lower than any single selected store with no estimate label; `unpriced` shrinking as unselected shops
add coverage. **Test:** toggling selection recomputes; unselected never rendered; `stores ⊆ selectedShops`.

### Pitfall 2: Stale-closure reading `selectedCodes` in `handleSettingsChange` (D-07) — CONFIRMED HAZARD
**What goes wrong:** `Settings.selectArea` calls `onSelectionChange([])` (Settings.tsx:86) **and** then
`onChange(pending)`→`handleSettingsChange` (Settings.tsx:102-105); batched React means a `selectedCodes`
read inside `handleSettingsChange` can be the **previous** value; recomputing basket there with stale codes
prices from old shops; also selection-only changes currently **don't rebuild basket at all** (raw
`setSelectedCodes`, App.tsx:116). **Why:** `useState` closures capture render-time values; two callbacks in
one submit. **How to avoid:** **derive `basket` via `useMemo`** from `state.plan`+`catalog`+`selectedCodes`+
`areaShops` (Approach B); `handleSettingsChange` need not build basket; or use functional `setState`; don't
read `selectedCodes` synchronously after `onSelectionChange`. **Warning signs:** basket reflects previous
selection after saving settings; area change prices from old-area shops transiently. **Test:** change area →
old-area codes cleared → no old-area sections; selection change → recompute without `persist`.

### Pitfall 3: Recomputing/using a **stale persisted** basket, or persisting selection (D-07; Phase-3 D-04)
**What goes wrong:** `state.basket` persisted (`AppState.basket`, storage.ts:12; `saveState`) renders a
total from a **previous** selection; on reload `selectedCodes` resets to `[]` (Phase-3 D-04; App.tsx:29) but
persisted `state.basket` still shows old totals; or a naive `persist` on selection writes to localStorage,
violating "no localStorage write" + Phase-3 ephemerality tests (`tests/app.test.tsx` `App shop-selection
ephemerality`, line 174-259; `STATE_VERSION stays 2`, exact key set line 218-228). **How to avoid:** render
**derived** basket; gate totals on current `selectedShops`; **don't `saveState` on selection change**; no
`STATE_VERSION` bump; no `selectedCodes` in `AppState`; `isBasket` stays shallow + additive optional fields.
**Warning signs:** `setItem` called on shop toggle; reload shows stale total with "0 selected"; persisted
key-set test fails. **Note:** `logCheat` calls `onChange` on **every keystroke** (WeekPlan.tsx:91-92) →
`handlePlanChange` rebuilds basket today; under derivation, recompute is pure + equal-output; plan `days`
unchanged on kcal log (WeekPlan.tsx:79-90) so basket stable; cheat-day **move** regenerates plan
(WeekPlan.tsx:96-114) → basket recomputes from new `state.plan`, correctly, while `selectedCodes` unchanged.

### Pitfall 4: Estimation correctness — averaging wrong things, miscounting, inventing packs (D-02/D-03/D-04)
**What goes wrong:** averaging **raw pack price** across shops with different pack sizes; mixing unparseable
`packGrams===null` offers; estimated price not rounded; double-counting an ingredient at a lacking shop AND
a stocking shop; estimated lines **excluded** from subtotals/totals or `estimatedTotal` wrong; `NaN`;
estimated source not **labelled**; `estimateSource` unset. **Why:** packs national but prices per shop;
`bestChoice` needs `grams>0`; rounding drift; D-02-vs-arithmetic tension (see **D-02 reconciliation**).
**How to avoid:** pack-average per identical `itemCode+unit+grams`; exclude `null` offers; `round2`;
**X counted once**; `confirmed + estimated = grand`; `Σ subtotals = grand`; visible label + `estimateSource`;
never create estimated line without a real pool pack. **Warning signs:** `confirmed+estimated ≠ grandTotal`;
`Σ subtotals ≠ grandTotal`; ingredient counted twice; unlabelled estimated price; `unit`/`itemCode` invented.
**Test:** synthetic premises with partial coverage assert exact confirmed/estimated split + labels + source.

### Pitfall 5: Non-crashing empty/missing states (D-05; BASKET-02) — and no misleading total
**What goes wrong:** `purchaseGrams` **throws** `No nutrition entry for ingredient` (nutrition.ts:19-21);
`buildBasket` propagates; `ShoppingList` has no try/catch; no-area/no-shops/no-selection/plan-empty render
empty or `Grand total: RM 0.00` misleadingly; current test `still shows a grand total when no store could be
priced` (shoppinglist.test.tsx:183-188) conflicts with "no total in empty state"; `role` missing; raw
exception shown. **Why:** domain throws on unknown ingredient; emptiness ≠ unpriced; ordering not defined.
**How to avoid:** **catch** around resolution+`buildBasket` → `role="alert"` documented copy; **four ordered
empty states** `role="status"`; gate totals; **unpriced group** for no-coverage ingredients (never priced);
`stores=[]` safe; `unpriced` not in total. **Warning signs:** crash; `Grand total RM 0.00` in empty state;
misleading total; missing `role`. **Test:** each empty state renders copy + no total + no throw.

### Pitfall 6: Provenance regressions (success criterion 3)
**What goes wrong:** dropping pack size `line.unit`, `as of`, `Prices as of`, `Price date`, CC BY 4.0 footer,
`sourceNote`, verbatim `itemCode`/`item`, title-casing persisted values, or not including estimate labels in
clipboard. **Why:** reworking `asText()` + markup. **How to avoid:** preserve `ShoppingList` provenance +
`priceData.meta.license` `[VERIFIED: prices.json meta.license: "CC BY 4.0 — data.gov.my PriceCatcher
(Jabatan Perangkaan Malaysia)"]`; estimated lines keep real `unit`/`asOf`; label in text + clipboard; update
`asText`. **Warning signs:** `CC BY 4.0` grep fails; missing pack/date; clipboard ≠ screen. **Note** current
`asText` uses `Not priced in this district` → update to `Not priced from your shops`; keep `Grand total`, add
Confirmed/Estimated.

### Pitfall 7: Unpriced-ingredient detection depends on **restricted** pool (D-01 × BASKET-02)
**What goes wrong:** `unpricedSet` computed over `premises` (basket.ts:215-220); restricting pool to ticked
**increases** `unpriced` (a shop not ticked can't price X), so more ingredients land in `unpriced` — **but**
they're only truly "no coverage" if **also** no area shop stocks X (D-03)! Currently `unpriced` = no price
at any **pool** shop. **Why:** with fewer ticked shops, pool shrinks. **How to avoid:** compute `unpriced`
**after** the D-02/D-03 estimate ladder; X is `unpriced` only if no ticked AND no area shop has a usable
pack. **Warning signs:** ingredient marked `Not priced from your shops` though an area shop stocks it (then
it should be an **area-estimated** line); or silently dropped. **Test:** ingredient stocked only by unticked
area shop → **area-estimated**, not `unpriced`; stocked nowhere → `unpriced`. (This is the real BASKET-02.)

### Pitfall 8: `STATE_VERSION`, `isBasket`, migration, and `AppState` key-set drift
**What goes wrong:** bumping `STATE_VERSION`, adding persisted keys, adding **required** `Basket` fields
breaking `loadState`/old localStorage, breaking `isBasket`, breaking `migrateLegacy` v1→v2, failing
`tests/app.test.tsx` exact-key-set + `tests/storage.test.ts`. **How to avoid:** **no** version bump; no new
persisted keys; additive **optional** `BasketLine.estimated?`/`estimateSource?` + `Basket.confirmedTotal?`/
`estimatedTotal?`; `isBasket` unchanged (shallow); render derived so old persisted basket harmless; reload +
`selectedCodes=[]` → no-shops-selected. **Verified** `isBasket` checks only `stores`/`unpriced`/`grandTotal`/
`sourceNote` `[VERIFIED: src/lib/storage.ts:94-101]`; `STATE_VERSION=2` `[VERIFIED: src/lib/storage.ts:4]`;
app test `STATE_VERSION stays 2` `[VERIFIED: tests/app.test.tsx:218]`.

---

## Runtime State Inventory

**Not applicable.** This phase is **not** a rename/refactor/migration and introduces **no** runtime-state
changes. Per protocol, answering explicitly:

| Category | Items Found | Action Required |
|----------|-------------|-----------------|
| Stored data | No databases/datastores; `localStorage['meal-planner']` v2 `AppState` persisted basket shape stays compatible; `selectedCodes` **not** persisted (Phase-3 D-04). No datastore keyed on any renamed string. | None. No data migration. `STATE_VERSION` stays `2`. |
| Live service config | None. No backend/services; all data bundled. | None. |
| OS-registered state | None. No tasks/units/pm2/systemd introduced. | None. |
| Secrets/env vars | None. No secrets/env keys; app needs no runtime env; no renamed key. | None. |
| Build artifacts | None introduced. `dist/` build output unaffected semantically; generated `prices.json`/`areas.json` untouched; no package rename; no `STATE_VERSION`/storage-key change. | None. |

**Nothing found in category:** explicitly stated above. No runtime migration required.

---

## Code Examples

Verified patterns; values verbatim from files read this session. Skeletons reference real exported symbols
and real strings; any literal not present in source is a **recommended new value** (marked NEW).

### Current `buildBasket` contract (verbatim, to be extended) [VERIFIED: src/lib/basket.ts:208-287]

```typescript
// Source: src/lib/basket.ts:31-36,208-287
const MIXED_DISCOUNT = 0.95; // a second store must save at least 5%
const EPSILON = 1e-9;
function round2(value: number): number { return Math.round((value + Number.EPSILON) * 100) / 100; }
export function buildBasket(plan: WeekPlan, catalog: DistrictCatalog): Basket { /* ... */ }
// returns: { stores, grandTotal, unpriced, sourceNote }
// store:  { premiseCode, premise, address, premiseType, asOf, lines, subtotal }
// line:   { itemCode, item, unit, qty, unitPrice, lineTotal, ingredient }
```

### Current pool + coverage (verbatim) [VERIFIED: src/lib/basket.ts:209-253]

```typescript
const premises = catalog.premises ?? [];                                  // <-- Phase 4 restricts
// unpricedSet: perStore.every(choice => choice === null)  -> unpriced
// priceable: needs minus unpriced
// bestSingle over [i]; bestPair over [i,j]; MIXED_DISCOUNT; fallback candidateFor(allIndices)
chosen = candidateFor(premises.map((_, index) => index), priceable, choices);  // all-premises path
// store.filter(s => s.lines.length > 0); subtotal round2; grandTotal round2 Σ; unpriced sorted
```

### Recommended Phase-4 signature + additive types (NEW recommendations; locked contract names retained)

```typescript
// src/lib/basket.ts  (additive; `round2`, `collectNeeds`, `collectOffers`, `bestChoice`, `candidateFor` unchanged)
export function buildBasket(
  plan: WeekPlan,
  catalog: DistrictCatalog,        // sourceNote + state/district; NOT the pricing pool
  selectedCodes: number[],         // D-01 ticked premise codes (Phase-3 `selectedCodes`)
  areaShops: PremisePrice[],       // D-03 pool: shopsForArea(profile.area); from src/lib/shops.ts
): Basket { /* ... */ }

// src/lib/types.ts  (ADDITIVE + OPTIONAL — no break to existing fixtures / isBasket)
export type EstimateSource = 'selected' | 'area';                 // D-02 'selected' / D-03 'area'  (NEW)
export interface BasketLine {
  itemCode: number; item: string; unit: string; qty: number;      // verbatim snapshot
  unitPrice: number; lineTotal: number; ingredient: string;       // round2; existing
  estimated?: boolean;            // default false  (NEW, optional)  D-04
  estimateSource?: EstimateSource | null;                          // (NEW, optional) D-02/D-03
}
export interface Basket {
  stores: StoreBasket[]; grandTotal: number; unpriced: string[]; sourceNote: string;   // existing
  confirmedTotal?: number;        // (NEW, optional) round2 Σ !estimated      D-04
  estimatedTotal?: number;        // (NEW, optional) round2 Σ estimated       D-04
}
// StoreBasket unchanged; per-store subtotal already round2 Σ lineTotal (D-06).
```

### App: derive basket; selection change recomputes ONLY basket (D-07) — recommended

```tsx
// src/App.tsx  (sketch; no persistence change; STATE_VERSION stays 2; no planVersion bump)
const [selectedCodes, setSelectedCodes] = useState<number[]>([]);           // existing (App.tsx:29)

const catalog = districtCatalog(priceData, state.profile.state, state.profile.district);   // existing
const areaShops = shopsForArea(state.profile.area);                          // src/lib/shops.ts:45
const selectedShops = shopsForCodes(selectedCodes)                           // src/lib/shops.ts:27
  .filter(shop => areaShops.some(a => a.premiseCode === shop.premiseCode));  // D-01 ∩ chosen area

const basket = useMemo(() => {                                              // derived; not stale
  try { return buildBasket(state.plan, catalog, selectedCodes, areaShops); }
  catch { return null; }                                                    // -> role="alert" error state
}, [state.plan, catalog, selectedCodes, areaShops]);

// onSelectionChange={setSelectedCodes}   // ONLY this; no persist/saveState; no planVersion; no Dialog (D-07)
// <ShoppingList basket={basket} areaShopCount={areaShops.length}
//               selectedCount={selectedShops.length} planEmpty={...} ... />  (gating; no total in empty state)
```

(Existing App currently builds `basket` in `start`/`handlePlanChange`/`handleSettingsChange`,
App.tsx:46,56,73, and renders `state.basket`, App.tsx:110. Keep `persist`ing a `basket` for AppState schema
compatibility; render from derived. **No change to `handlePlanChange`'s plan/cheat behavior.**)

### Estimate ladder sketch (D-02 → D-03 → unpriced); pack-averaging; round2

```typescript
// pseudocode — reuses bestChoice + round2; no new dependency
function offersAt(store, name) { /* alias-only, packGrams!=null offers */ }
function choiceAt(store, name, need) { return bestChoice(name, offersAt(store, name), need); }

// NOTE (verified): bestChoice returns null iff offers is empty (or need<=0); a convertible pack => choice.
// So "ticked shop stocks X" (offersAt.length>0) is equivalent to choiceAt!==null for need>0.
const stockingTicked = ticked.filter(s => offersAt(s, name).length > 0);
if (stockingTicked.length > 0) {
  // CONFIRMED (D-01): cheapest ticked stocking shop by choiceAt.total; deterministic tie-break; once.
} else {
  // no ticked shop stocks X. D-02 pool (selected stocking) is empty here; D-03 pool = area shops that stock X.
  // (See D-02 reconciliation A1: my arithmetic-safe model collapses D-02 into confirmed assignment.)
  const pool = areaShops.filter(s => offersAt(s, name).length > 0);            // D-03
  const source: EstimateSource = 'area';   // see note below re: 'selected'
  // group offers by `${itemCode}${unit}${item}${grams}`; average `price`; bestChoice over averaged pool
  // estimated line(s): estimated=true, estimateSource=source, round2; hosting = one ticked store; once.
  // pool empty -> unpriced.push(name)   (BASKET-02; not in total; not silently priced)
}
// `estimateSource='selected'` (D-02 label `estimated — average from your selected shops`) and
// `estimateSource='area'` (D-03 label `estimated — average from shops in this area`) are BOTH required
// strings; render whichever applies. `estimateSource` type supports both. See D-02 reconciliation.
```

### Required copy strings (verbatim from approved 04-UI-SPEC; retained existing strings marked KEEP)

```text
KEEP Grand total: {money}                 KEEP Subtotal: {money}            KEEP Copy list / Print list
NEW  Confirmed: {money}                   NEW  Estimated: {money} + "Estimated prices are included in the grand total."
NEW  Includes estimated prices — see the labels on each line.
NEW  estimated — average from your selected shops            (D-02)
NEW  estimated — average from shops in this area             (D-03)
EMPTY Choose a grocery area first | Your shopping list needs a grocery area before prices can be found. Set one in Settings, then come back here.
EMPTY No shops selected | Tick the shops you actually visit in Settings. We'll price your basket only from those shops, and no total is shown until at least one is selected.
EMPTY No shops found in this area | No shops are included for this area in the offline snapshot. Try a nearby town or district in Settings, then tick the shops you visit.
EMPTY Your meal plan is empty | Generate a weekly meal plan first. There are no ingredients to price yet.
UNPRICED Not priced from your shops | These ingredients have no price at your selected shops or elsewhere in this area, so they are not in the total:
ERROR We couldn't price your basket. Check your grocery area and selected shops in Settings, then try again.
KEEP Catalog source / Prices as of ... / Price date: ... / Price data: {license} / pack `line.unit`
```

### Provenance strings verbatim [VERIFIED]

- `priceData.meta.license` = `CC BY 4.0 — data.gov.my PriceCatcher (Jabatan Perangkaan Malaysia)`
  `[VERIFIED: src/data/generated/prices.json meta.license]`; rendered `Price data: {priceData.meta.license}`
  `[VERIFIED: src/components/ShoppingList.tsx:139]`.
- `NO_DATA_NOTE = 'No price data available for this area'` `[VERIFIED: src/lib/catalog.ts:7]`.
- `PremisePrice` fields `premiseCode, premise, address, premiseType, asOf, items`
  `[VERIFIED: src/lib/types.ts:127-134]`; `asOf` = snapshot date e.g. `2026-11-25`.
- `sourceNote` currently `catalog.note` `[VERIFIED: src/lib/basket.ts:285]`; notes like `Prices from Selangor —
  Petaling.` `[VERIFIED: src/lib/catalog.ts:88]`.
- Price snapshot `meta.sourceUrls` = data.gov.my PriceCatcher CSVs `[VERIFIED: prices.json]`; CC BY 4.0 in
  README + UI must stay `[VERIFIED: AGENTS.md Attribution]`.

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Basket priced from **all** `catalog.premises` (+ districtCatalog widening; bestSingle/bestPair/5% MIXED_DISCOUNT; app-added stores) | **User-selected-store pricing** (Phase 3 `selectedCodes` → Phase 4); pool = ticked ∩ area; no app-added stores; no 5%-pair under selection | Phase 4 (this phase) | Criterion 1/2/4; D-01; honest per-store totals from shops actually visited. |
| Cheapest-store only; **unpriced** when no pool shop has a usable pack; never fabricate | Keep `unpriced`, **add labelled estimate ladder** D-02→D-03; estimated lines counted + reported separately (`estimatedTotal`); `unpriced` only when **nothing** in selected∪area stocks it | Phase 4 | BASKET-02 + D-02/D-03/D-04; honesty preserved; estimated labelled, not silent. |
| Silent empty basket / `Grand total: RM 0.00` | **Four ordered non-crashing empty states** + defensive `role="alert"`; **no total in empty state**; unpriced group | Phase 4 | D-05; BASKET-02; no misleading totals. |
| Summary before stores; no confirmed/estimated split | **Summary after stores; Confirmed + Estimated + Grand total** | Phase 4 | D-06; UI-SPEC; arithmetic transparency. |
| Recompute basket inside `handlePlanChange`/`handleSettingsChange`; raw `setSelectedCodes` | **Derive basket** (`useMemo`); selection change recomputes only basket; no persist on selection | Phase 4 | D-07; no stale closure; no stale persisted total. |
| `buildBasket(plan, catalog)` | `buildBasket(plan, catalog, selectedCodes, areaShops)` | Phase 4 | D-01; additive; tests updated together. |

**Deprecated/outdated:**

- `MIXED_DISCOUNT = 0.95` + `bestPair` second-store optimization **under user-selected pricing** (remove;
  `[VERIFIED: src/lib/basket.ts:31, 235-253]`). The pure-domain "cheapest among all" behavior is superseded
  by explicit user selection; existing `tests/basket.test.ts:124-148` updated. (**BASKET-03 "cheapest among
  your selected stores" remains v2** `[VERIFIED: REQUIREMENTS.md]`.)
- Unpriced copy `Not priced in this district` → `Not priced from your shops`
  `[VERIFIED: src/components/ShoppingList.tsx:33,121-122]` + UI-SPEC.
- Phase-3 selection-inert note (`03-REVIEW.md`: selection has no effect on prices) — **closed by Phase 4**.

---

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | **D-02 reconciliation interpretation.** Literal D-02 (estimated line at *every* ticked shop lacking X **in addition** to actual X elsewhere) conflicts with locked arithmetic (`confirmed+estimated=grand`, `Σ subtotals=grand`, no-silent-stores, not-misleading total). I implement D-02's **substance** + **approved labels**: `estimateSource='selected'` + `estimated — average from your selected shops` (D-02) and `estimateSource='area'` + `estimated — average from shops in this area` (D-03); pool order D-02→D-03; estimated counted once + in totals (D-04). In my arithmetic-safe assignment model, D-02's literal per-lacking-shop extra line isn't rendered; the "ticked lacks X while another ticked stocks X" case collapses to confirmed assignment to a stocking shop; **`estimateSource='selected'` type + label retained**; estimated branch in my model = no ticked stocking X. **Both label strings remain required UI copy.** | Architecture Patterns → D-02 reconciliation | If reviewer insists literal per-store-full-list + N-counting, that contradicts locked `Σ` invariants → **model change** (Model Z), not a patch. **Needs user/planner confirmation.** |
| A2 | **Store-count policy.** Under user-selected pricing, drop `bestSingle`/`bestPair`/`MIXED_DISCOUNT`; assignment over **all ticked**; render all ticked. (Settles STATE Phase-4 blocker.) Locked Phase-4 doesn't mention 5%; my reading of "one section per store" + D-01. | Architecture Patterns → Store-count policy | If reviewer wants to keep 5%-pair among ticked, add branches back restricted to pool; arithmetic still holds; rendering all ticked may then show empty cards. |
| A3 | **Estimate hosting store.** Estimated line assigned to **one ticked store** (deterministic) to preserve X-once + `Σ subtotals=grand`. Which ticked store hosts an area-estimated line isn't pinned by locked text. | Estimate mechanics | Display choice only; totals unaffected; tests should pin chosen rule. |
| A4 | **Estimated price source.** Average **per identical pack** (`itemCode+unit+grams`, mean `price`) then `bestChoice`; vs averaging per-shop `choice.total`. Both defensible; recommend per-pack. | Estimate mechanics | Only affects estimated amounts; labelled; still `round2`; flagged. |
| A5 | **`sourceNote`** kept verbatim `catalog.note`; meal-plan-catalog widening note may not perfectly describe basket pool. | Don't-Hand-Roll / Anti-patterns | Cosmetic; consider separate pricing-source line. Not a correctness break. |
| A6 | **`render-all-ticked`** per UI-SPEC "one store card per ticked store"; ticked-with-no-items shows `RM 0.00`. | Architecture Patterns | If reviewer prefers hiding empty ticked stores (current `filter(lines>0)`), drop empty cards; arithmetic unaffected. |
| A7 | Empty-state **ordering** recommendation. | Empty/missing states | Ordering is presentation; no correctness impact. |

*Everything else in this document is `[VERIFIED]` against files read this session or against repo-locked
decisions (CONTEXT 04, UI-SPEC 04, CONTEXT 03, UI-SPEC 03, STATE, REQUIREMENTS, AGENTS).*

---

## Open Questions (RESOLVED)

1. **D-02 literal vs arithmetic (see A1).**
   - What we know: locked D-02 wording + locked arithmetic invariants + no-silent-stores + X-once.
   - What's unclear: whether "show an estimated price at a ticked shop lacking X" requires a **per-store
     full list** with N-counting (contradicts invariants) or is satisfied by my reconciliation.
   - Recommendation: adopt my reconciliation (defaults in **Assumptions Log A1**); if user/planner wants
     literal per-store lists, explicitly **relax** `Σ subtotals=grand`/`confirmed+estimated=grand`. Needs
     user confirmation before locking. **Marked [ASSUMED]-style; not presented as verified.**
   - RESOLVED: adopted by 04-02-PLAN.md Task 1 via review WR-01 Option A — a ticked shop lacking an
     ingredient that another ticked shop stocks emits a labelled estimateSource 'selected' with the D-02
     average, satisfying D-02 while keeping the locked arithmetic invariants (Σ subtotals = grand,
     confirmed + estimated = grand).

2. **`sourceNote` under selected-only pricing (see A5).**
   - What we know: `catalog.note` currently verbatim; `catalog` may note meal-plan widening.
   - What's unclear: add a separate pricing-source line vs reuse.
   - Recommendation: keep verbatim for minimal change; optionally add honest "priced from N selected shops".
   - RESOLVED: kept verbatim `catalog.note`; the A5 ambiguity is carried as a flagged assumption in
     04-01-PLAN.md "Flagged assumptions" (Research A5) and is not minted as a must_haves predicate.

3. **Estimated-line `asOf` (provenance).**
   - What we know: estimated price derives from real shops' snapshot `asOf`.
   - What's unclear: which `asOf` to show on an estimated line (hosting ticked shop has no own record for X).
   - Recommendation: show `as of` from source pool shop(s) / store section; never fabricate a date; keep CC BY 4.0.
   - RESOLVED: 04-02-PLAN.md must_haves truth pins that every estimated line keeps a real pack size,
     as-of date and verbatim item code/item/unit with a visible source-pool label; no date is fabricated and
     CC BY 4.0 attribution is preserved.

4. **Phase-3 stale-selection edge on area change.**
   - What we know: `selectArea` resets selection `[]` (Settings.tsx:86); `shopsForArea` verbatim key; unknown
     codes skipped (shops.ts D-03). App-level: filter selection to current `areaShops`.
   - Recommendation: filter `selectedShops` to `areaShops`; render no-old-area sections.
   - RESOLVED: 04-03-PLAN.md Task 2 pins the D-08 behaviour with the named test
     'an area change clears the stale shop selection (D-08)' — selectArea clears old-area ticked codes and
     no old-area store article is rendered.

---

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | build/test | ✓ | v24.22.3 | — |
| npm | install/scripts | ✓ | 11.19.1 | — |
| TypeScript (strict `tsc -b`) | `npm run build` | ✓ | 7.0.2 | — |
| React / ReactDOM | UI | ✓ | 19.3.1 | — |
| Vitest + jsdom + @testing-library/* | tests | ✓ | 5.1.2 / 31.0.1 / 16.3.3 | — |
| Vite | dev/build | ✓ | 8.3.8 | — |
| `src/data/generated/prices.json` (committed snapshot, 2,137 premises, CC BY 4.0) | basket pricing + D-02/D-03 estimates | ✓ | generated 2026-11-30 | no runtime fetch |
| `src/data/generated/areas.json` (committed, `premiseCodes`) | `shopsForArea` (D-03 area pool; no-shops-found) | ✓ | committed | verbatim key; skip unknown |
| Network / backend | — | ✗ (not required) | — | fully offline; no new dependency |

**Missing dependencies with no fallback:** none.
**Missing dependencies with fallback:** none. (No external services; no `mcp__context7__*`; no `ctx7` — not
needed for this codebase-only phase.)

---

## Validation Architecture

`workflow.nyquist_validation` is **true** in `.planning/config.json` `[VERIFIED]` → include this section.

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest 5.1.2 + jsdom 31.0.1 + @testing-library/react 16.3.3 (baseline **24 files / 209 tests green**; `npm test` → `vitest run`) |
| Config file | `vite.config.ts` (`test.environment:'jsdom'`, `setupFiles:['tests/setup.ts']`; `@testing-library/jest-dom/vitest` in `tests/setup.ts`); types `vitest/globals` + `@testing-library/jest-dom` |
| Quick run command | `npx vitest run tests/basket.test.ts tests/shoppinglist.test.tsx tests/app.test.tsx` |
| Full suite command | `npm test` (`vitest run`) |
| Strict build | `npm run build` (`tsc -b && vite build`) |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| BASKET-01 | Priced **only** from ticked stores; no unselected shop section; `stores ⊆ selectedShops` (D-01) | unit | `npx vitest run tests/basket.test.ts -t selected` | ❌ Wave 0 (extend `tests/basket.test.ts`) |
| BASKET-01 | **Per-store subtotals sum exactly to grand total; `round2`; no `NaN`; no negative**; empty→0 | unit | `npx vitest run tests/basket.test.ts -t sums` | existing partial (`tests/basket.test.ts:161-171`) + extend |
| BASKET-01 | **`confirmed + estimated = grandTotal`; `confirmedTotal + estimatedTotal = grandTotal`; estimated in subtotals** (D-04) | unit | `npx vitest run tests/basket.test.ts -t estimated` | ❌ Wave 0 |
| BASKET-01 | **One section per ticked store; every ticked rendered; `<article aria-label="{premise} basket">`; summary after stores; Confirmed/Estimated/Grand total** (D-06) | component | `npx vitest run tests/shoppinglist.test.tsx -t summary` | existing partial + extend `tests/shoppinglist.test.tsx` |
| BASKET-01 | Estimated lines labelled **`estimated — average from your selected shops`** (D-02) / **`estimated — average from shops in this area`** (D-03); row tint; **text-first**; **in clipboard** | component | `npx vitest run tests/shoppinglist.test.tsx -t estimated` | ❌ Wave 0 |
| BASKET-01 | Estimate ladder: no ticked stocking → selected-average (D-02) → area-average (D-03); **pack-averaging**; `round2`; `estimateSource`; never invent pack; `packGrams===null` excluded | unit | `npx vitest run tests/basket.test.ts -t estimate` | ❌ Wave 0 |
| BASKET-01 | Pack selection **unchanged & correct for arbitrary selected subsets**; minimal-surplus + fewest + cheapest + `cheaper`; `ITEM_ALIASES`-only; `purchaseGrams`; `unpriced` for no usable pack; settles blocker | unit | `npx vitest run tests/basket.test.ts -t pack` | existing `tests/basket.test.ts` pack tests + extend on restricted pools |
| BASKET-01 | **Selection change recomputes ONLY basket** (D-07): `plan`, `cheatDay`, `cheatLog`, `planVersion`, storage **untouched**; **no `saveState`/`setItem`** on toggle; **no Settings `Dialog`** for shop-only changes | component | `npx vitest run tests/app.test.tsx -t selection` | partial (`tests/app.test.tsx` `App shop-selection ephemerality`) + extend |
| BASKET-01 | **Regeneration keeps meal plan + cheat day + logged kcal intact while recomputing totals** (crit 5; D-07) | component | `npx vitest run tests/app.test.tsx -t regenerat` | extend `tests/app.test.tsx` |
| BASKET-01 | **No silent store widening** incl. `districtCatalog` widening NOT feeding basket; empty selection not default-all (D-01) | unit | `npx vitest run tests/basket.test.ts -t widen` | ❌ Wave 0 |
| BASKET-01 | **Provenance preserved**: pack `line.unit`, `as of`/`Price date`, `Prices as of`, verbatim `itemCode`/`item`, title-case boundary, `sourceNote`, **CC BY 4.0** footer, `Print list`, `Copy list`, clipboard `asText` incl. estimate labels + breakdown (crit 3) | component | `npx vitest run tests/shoppinglist.test.tsx` | existing `tests/shoppinglist.test.tsx` + extend |
| BASKET-02 | **No shops found in this area** (`areaShops.length===0`): verbatim heading+body, `role="status"`, no crash, no total | component | `npx vitest run tests/shoppinglist.test.tsx -t "no shops found"` | ❌ Wave 0 |
| BASKET-02 | **No shops selected** (`selectedShops.length===0`): verbatim heading+body; no total; no silent add | component | `npx vitest run tests/shoppinglist.test.tsx -t "no shops selected"` | ❌ Wave 0 |
| BASKET-02 | **No area chosen**: verbatim heading+body; no total | component | `npx vitest run tests/shoppinglist.test.tsx -t "area"` | ❌ Wave 0 |
| BASKET-02 | **Meal plan empty** (`needs.size===0`): verbatim heading+body; no total; no crash | component | `npx vitest run tests/shoppinglist.test.tsx -t "plan empty"` | ❌ Wave 0 |
| BASKET-02 | **Ingredient no coverage** → `unpriced` group `Not priced from your shops`; not in total; not silently priced; `role` | component | `npx vitest run tests/shoppinglist.test.tsx -t unpriced` | existing `tests/shoppinglist.test.tsx:112-116,183-188` + reword |
| BASKET-02 | **Defensive error**: resolution/`buildBasket` throw → caught → `role="alert"` verbatim copy; **no raw exception**; no crash; no total (e.g. `purchaseGrams` throw) | component | `npx vitest run tests/shoppinglist.test.tsx -t error` | ❌ Wave 0 |
| BASKET-02 | **No misleading total in any empty state**; `Grand total` only when populated | component | `npx vitest run tests/shoppinglist.test.tsx` | revise `tests/shoppinglist.test.tsx:183-188` |

### Sampling Rate
- **Per task commit:** `npx vitest run tests/basket.test.ts tests/shoppinglist.test.tsx tests/app.test.tsx` (quick, <30s)
- **Per wave merge:** `npm test` (full suite; no regressions; **keep green**; baseline 209)
- **Phase gate:** full `npm test` **+** `npm run build` (strict `tsc -b`) green before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] Extend `tests/basket.test.ts` for selected-subset pool, estimate ladder, `confirmedTotal`/`estimatedTotal`, arithmetic invariants, no-widening, pack-on-restricted-pools, store-count policy change, **and update `buildBasket(plan, catalog)` calls → 4-arg** (existing tests currently 2-arg `[VERIFIED: tests/basket.test.ts]`).
- [ ] Extend `tests/shoppinglist.test.tsx`: additive fixture fields; estimate rendering + clipboard; summary reorder; **four empty states** + error; reword unpriced; revise `still shows a grand total...` (no total in empty state); note `role="status"`.
- [ ] Extend `tests/app.test.tsx`: **D-07 isolation** (selection change → recompute only basket; no `setItem`; no `planVersion`; plan/cheat unchanged; regeneration keeps meal+cheat+log; area-change clears stale selection; no new persisted key; `STATE_VERSION` 2).
- [ ] `tests/storage.test.ts` / `tests/basket.test.ts` fixtures remain valid (additive optional fields; `isBasket` unchanged).
- [ ] No framework install; no new files strictly required (extend existing test files); `tests/setup.ts` already provides jest-dom.

*(No `security_enforcement=false`; keep suite green.)*

---

## Security Domain

`workflow.security_enforcement` is **true** (absent = enabled) `[VERIFIED: .planning/config.json]`;
`security_asvs_level: 1`. Included. (Not a rename → **no Runtime State Inventory ASVS concerns**; none omitted.)

### Applicable ASVS Categories (OWASP ASVS Level 1)

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | No accounts/auth; fully offline; no identity. |
| V3 Session Management | no | No server sessions; single `localStorage` key `meal-planner` v2; selection ephemeral, not persisted. |
| V4 Access Control | no | No access control; bundled read-only data; no multi-tenant data. |
| V5 Input Validation | **yes** | Validate/allowlist: `isAppState`/`isBasket` `[VERIFIED: src/lib/storage.ts]`; `shopsForCodes` skip unknown `[VERIFIED: src/lib/shops.ts:27-37]`; `packGrams`/`gramsForUnit` `null` skip; `purchaseGrams` throws→caught; `Number.isFinite` on money; **no `eval`, no `dangerouslySetInnerHTML`, no `RegExp` from data, React escapes text**; verbatim keys. |
| V6 Cryptography | no | No crypto, secrets, tokens, PII; offline; no new keys. |

### Known Threat Patterns for this stack (React + TS + offline static snapshot)

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| **Prompt-injection / untrusted data** in snapshot `premise`/`address`/`item`, `areas.json`, user-entered strings | Tampering | React text interpolation escapes; no `dangerouslySetInnerHTML`; no HTML-string building; `titleCaseLabel` transforms display only; verbatim value underneath; **untrusted-input boundary**: treat all read data as data, never instructions. |
| **Silent scope widening** (unselected/unsearched shop used; districtCatalog fallback feeding basket) | Tampering / Elevation | Restrict pool to ticked ∩ area; no silent add; no `catalog.premises`; labelled estimates only; no unselected section. (D-01.) |
| **Misleading/misreported totals** (unpriced silently dropped; estimate unlabelled; `NaN`; misleading `RM 0.00`; raw error) | Tampering / non-honesty | `unpriced`; labelled `estimated` + `estimateSource`; `round2`; `Number.isFinite`; no total in empty state; `role="alert"` documented copy; `confirmed+estimated=grand`. |
| **Stale persisted state** (old basket; corrupt localStorage; `STATE_VERSION` drift) | Tampering | Render derived; `isAppState`/`isBasket` guards; silent reset `null`; `migrateLegacy`; no version bump; no `selectedCodes` persisted. |
| **Prototype pollution / unsafe merge** | Tampering | No user-controlled key injection into plain objects; spreads of known shapes; `shopsForCodes` uses `Object.fromEntries` map; no `eval`. |
| **Provenance stripping** (attribution, as-of, pack) | Repudiation / non-honesty | Keep verbatim `itemCode`/`item`/`unit`, `asOf`, `Price date`, `Prices as of`, `sourceNote`, `priceData.meta.license` **CC BY 4.0**; estimated labelled; not claim live. |
| **XSS via clipboard/print** | Tampering | `asText` plain string; `navigator.clipboard.writeText`; graceful fallback status; `window.print()`; no markup injection. |
| **Supply chain** | Tampering | **No new dependency**; static snapshot; no runtime fetch; no `npx --yes`; no postinstall. |

---

## Project Constraints (from AGENTS.md)

Actionable directives (authority = locked; do not contradict). Extracted verbatim-in-spirit from
`/home/hanan/projects/meal-planner/AGENTS.md` (read this session):

**Project / constraints**
- Offline-first PWA; **no runtime network calls**; all area/store data bundled or build-time; **no backend**; no account; no runtime price API.
- **Data shape**: only `state`, `district`, `premise`, free-text `address` from PriceCatcher; no coordinates → no map/GPS; no geocoder.
- **Size**: committed snapshot ~2 MB; **no expansion**; **no new runtime dependency**; static `dist/`.
- **Halal**: all recipes + priced items halal-filtered. (Do not change.)
- **Attribution**: **CC BY 4.0 data.gov.my** attribution stays in **UI + README**.
- **Quality**: automated suite must **keep green** (`npm test`; baseline 209 here); `npm run build` strict `tsc -b && vite build`.

**Technology stack**
- TypeScript 7.0.2 strict; React 19.3.1; React DOM 19.3.1; Vitest 5.1.2; @testing-library/* ; jsdom 31.0.1; Vite 8.3.8; vite-plugin-pwa 2.0.0; Node 24+; npm.
- **Only two runtime deps**: react, react-dom; no ORM/HTTP/state-mgmt/CSS-framework. No `.env`/secrets; no ESLint/Prettier; no CI.
- Single `AppState` in `App.tsx`; **only `src/lib/storage.ts` touches `localStorage`**, key `meal-planner`, **`STATE_VERSION=2`**; no global mutable singletons.
- Pure sync domain in `src/lib/`; UI presentational in `src/components/`; curated immutable `src/data/`; **no data-layer→domain**; **no UI importing whole snapshot** (note: `ShoppingList` currently reads `priceData.meta.license` for the CC BY 4.0 footer; keep that minimal read); **no circular imports**.
- No new components/dependencies/fetches for this phase (04-UI-SPEC).

**Naming / style**
- PascalCase components `.tsx`; camelCase lib `.ts`; `import type`; verb-first; `handle*`/`on*`; `is*` guards; UPPER_SNAKE consts; `Record<K,V>`; `*Props`; `as const` literals; **two-space, single-quote TS, semicolons, trailing commas, `===`, JSX double quotes; ≤100 cols; explicit return types; `??`/`?.`/`!`**; no lint; `role="status"`/`role="alert"`.
- Domain validation throws `new Error(field...)`; missing lookup throws; **unparseable pack units NOT errors → `null` → skip+report; `unpriced` instead of guessing; never silently add unselected stores**; `saveState` throws actionable; `loadState` silent `null`; `cause` chaining; UI normalizes `cause instanceof Error`; `role="alert"`/`role="status"`.
- Persistence fail-soft; clipboard fail-soft; cheat-limit `role=status` never blocked.

**Basket domain contract (existing; extend additively)**
- `buildBasket`; `collectNeeds`; `collectOffers`; `bestChoice`; `candidateFor`; `round2`; `MIXED_DISCOUNT=0.95` (**remove under user-selected pricing per this research**); `EPSILON=1e-9`; `ITEM_ALIASES`; `ALIAS_GRAMS_PER_UNIT`; `packGrams`; `purchaseGrams`; `unpriced`; `sourceNote=catalog.note`.
- `Basket`/`BasketLine`/`StoreBasket`; `PremisePrice`; `DistrictCatalog`; `PriceData`; `PremisePrice.asOf`; `priceData.meta.license`.
- `districtCatalog` fallback ladder; `slotCoverage`; **`shopsForCodes`**; **`shopsForArea`**; `titleCaseLabel`; `money`; `asText`.
- `ShoppingList` renders store-grouped basket, provenance, copy/print; `Print list`/`Copy list`; `Not priced...`; **no `dangerouslySetInnerHTML`**.
- App `selectedCodes` React state; `onSelectionChange`; `setSelectedCodes`; `planVersion`; `handlePlanChange`; `handleSettingsChange`; **no shop-only `Dialog`**; **no `localStorage` for selection**; `handlePlanChange` recompute only basket + cheat-day handling stays; `WeekPlanView` remount key.

**Phase-3 carried-forward locks (cannot contradict)**
- `selectedCodes` ephemeral; **no `localStorage`, no `SelectedArea` field, no `STATE_VERSION` change**; reset on area change (D-04/D-08); resolve shops from area `premiseCodes` verbatim; skip missing + dedup (D-01/D-03); `shopsForArea` key verbatim; no silent nationwide widening; titleCase display boundary; `role=status`/`alert`.
- StoreChooser copy/controls retained (`Shops in your area`, `N selected`, `Select all shops`/`Clear all selection`, `aria-pressed`, `Select {premise} — {address}`, no-shops copy, etc.).

**Phase-4 locked decisions (CONTEXT 04 D-01..D-07)** + **approved 04-UI-SPEC** (copy/layout/estimate/a11y; `role=status`/`alert`; `role=alert` never raw text; `aria-label="{premise} basket"`; `<h2>`; reuse tokens; no new palette; `#f1f8e9` estimate tint; `#1b5e20`; `#ff8f00`; `.grand-total`; spacing scale; `round2`; `Confirmed`/`Estimated`/`Grand total`; estimate strings; empty strings; `CC BY 4.0`; `asText` includes new labels; no `localStorage`; no `STATE_VERSION` change; no Settings dialog for shop-only; no new component/dependency/fetch).

**GSD workflow**: artifacts under `.planning/`; keep suite green; security ASVS L1; nyquist validation on.

---

## Sources

### Primary (HIGH confidence) — read this session
- `src/lib/basket.ts` (all; esp. `MIXED_DISCOUNT`,`EPSILON`,`round2`,`collectNeeds`,`collectOffers`,`bestChoice`,`candidateFor`,`buildBasket`, pool, coverage, totals, `unpriced`, `sourceNote`) — [VERIFIED: src/lib/basket.ts:1-287]
- `src/lib/shops.ts` (`premiseByCode`,`shopsForCodes`,`shopsForArea`; skip-unknown; dedup; never widen; verbatim key; no schema change) — [VERIFIED: src/lib/shops.ts:1-55]
- `src/lib/catalog.ts` (`districtCatalog` fallback ladder; `slotCoverage`; `NO_DATA_NOTE`; `availableIngredients`; `note`; widening) — [VERIFIED: src/lib/catalog.ts:1-124]
- `src/lib/types.ts` (`Basket`,`BasketLine`,`StoreBasket`,`PremisePrice`,`SelectedArea`,`Profile`,`AreaKind`,`DistrictCatalog`,`PriceData`,`WeekPlan`) — [VERIFIED: src/lib/types.ts:1-224]
- `src/lib/storage.ts` (`STATE_VERSION=2`,`AppState`,`isBasket`,`isAppState`,`migrateLegacy`,`STORAGE_KEY`,`saveState`,`loadState`) — [VERIFIED: src/lib/storage.ts:1-179]
- `src/lib/packs.ts` (`WEIGHT`,`packGrams`,`priceableIngredients`,`gramsForUnit`) — [VERIFIED: src/lib/packs.ts:1-53]
- `src/lib/nutrition.ts` (`purchaseGrams`,`gramsForUnit`,`ingredientKcal`,`recipeKcal`; throws `No nutrition entry...`) — [VERIFIED: src/lib/nutrition.ts:1-58]
- `src/lib/price-data.ts` (`decodePriceData`,`priceData`,`price: sen/100`,`meta.license`,`sourceUrls`; 2,137 premises; 139 catalog) — [VERIFIED: src/lib/price-data.ts:1-60; prices.json]
- `src/data/item-aliases.ts` (`ITEM_ALIASES`,`ALIAS_GRAMS_PER_UNIT`; one pack size per code; verbatim codes; halal) — [VERIFIED: src/data/item-aliases.ts]
- `src/data/nutrition.ts` (`purchaseGramsPerGram`,`gramsPerUnit`,`kcalPer100g`,`yield`...) — [VERIFIED: src/data/nutrition.ts]
- `src/components/ShoppingList.tsx` (`asText`,`money`,`Print list`/`Copy list`,`Grand total`,`Not priced...`,`.list-summary` order,`article`,`Price date`,`Prices as of`,`CC BY 4.0`,`role=status`,`titleCaseLabel`,`.unpriced`,`.grand-total`) — [VERIFIED: src/components/ShoppingList.tsx:1-144]
- `src/App.tsx` (`selectedCodes`,`setSelectedCodes`,`onSelectionChange`,`start`,`handlePlanChange`,`handleSettingsChange`,`persist`,`planVersion`,`districtCatalog`,`buildBasket`,`<ShoppingList>`,`EMPTY_CHEAT_LOG`,`STATE`) — [VERIFIED: src/App.tsx:1-120]
- `src/components/Settings.tsx` (`selectArea`,`onSelectionChange([])`,`changesLocationOrCheatDay`,`Dialog`,`onSelectionChange`,`Save settings`,`Price provenance`,`catalog.note`,`meta.license`) — [VERIFIED: src/components/Settings.tsx:1-205]
- `src/components/StoreChooser.tsx` (`shopsForArea`,`safeShops`,`selectedCodes`,`onChange`,`aria-pressed`, copy, `N selected`, `role=status`) — [VERIFIED: src/components/StoreChooser.tsx:1-105]
- `src/components/WeekPlan.tsx` (`logCheat`,`confirmMove`,`onChange`, cheat-day, `generateWeekPlan`, `planVersion`, remount) — [VERIFIED: src/components/WeekPlan.tsx]
- `src/lib/display.ts` (`titleCaseLabel`, comma spacing, idempotent) — [VERIFIED: src/lib/display.ts:1-26]
- `src/styles.css` (`.store-card`,`.basket-table`,`.subtotal`,`.list-summary`,`.grand-total`,`.unpriced`,`.as-of`,`.attribution`,`.source-note`,`.table-scroll`,`.#f1f8e9`,`#1b5e20`,`#ff8f00`,`#436b47`; current `.list-summary` before stores) — [VERIFIED: src/styles.css]
- `src/data/generated/prices.json` + `src/data/generated/areas.json` (committed; `meta.license` CC BY 4.0; `meta.sourceUrls`; `premiseCodes`; integer-sen columnar `catalog`+`prices`; 2,137 premises; `schemaVersion`; no `generatedAt` in areas per Phase-1; Phase-3 compact format) — [VERIFIED]
- `src/lib/areas.ts` + `src/components/AreaPicker.tsx` (Phase-2; producers of `SelectedArea`; verbatim key; no contract change) — [VERIFIED: src/lib/areas.ts; src/components/AreaPicker.tsx]
- `AGENTS.md` (constraints; conventions; error handling; logging; attribution; `STATE_VERSION=2`; no new deps; strict; offline; halal; CC BY 4.0; no `dangerouslySetInnerHTML`; workflow) — [VERIFIED: AGENTS.md]
- `.planning/phases/04-selected-store-basket-pricing-empty-states/04-CONTEXT.md` (D-01..D-07; discretion; deferred; code-context; canonical refs; specifics) — [VERIFIED]
- `.planning/phases/04-selected-store-basket-pricing-empty-states/04-UI-SPEC.md` (approved; design system; spacing; typography; color; estimate treatment; copywriting; UI considerations; locked interaction rules; a11y; no `STATE_VERSION` change; no new component/dependency; summary reorder; `round2`; `asText`) — [VERIFIED]
- `.planning/phases/03-area-shop-list-store-chooser/03-CONTEXT.md` (D-01..D-08; ephemeral `selectedCodes`; `shopsForArea`; `premiseCodes`; no persistence; deferred STORE-03/04) — [VERIFIED]
- `.planning/phases/03-area-shop-list-store-chooser/03-UI-SPEC.md` (chooser copy/interaction; no-shops copy; role usage; a11y; no `STATE_VERSION` change; attribution unchanged) — [VERIFIED]
- `.planning/REQUIREMENTS.md` (BASKET-01/02; v1/v2; out-of-scope; traceability; CC BY 4.0; ~2MB; no runtime fetch) — [VERIFIED]
- `.planning/STATE.md` (Phase-3 locks incl. no `STATE_VERSION` change + ephemeral; **Phase-4 blocker #1** verbatim; `STATE_VERSION=2`; `PREMISES...`; 2,137; Phase-4 scope) — [VERIFIED: .planning/STATE.md:166]
- `.planning/ROADMAP.md` §Phase 4 (goal; mode mvp; depends Phase 3; BASKET-01/02; success criteria 1-5; UI hint) — [VERIFIED]
- `.planning/research/SUMMARY.md` (Phase-1 research: selection-as-catalog-filter; `buildBasket` signature untouched note — **superseded** by locked Phase-4 `selectedCodes` arg; no new dep; `shopsForCodes`; size gate; "silent store widening"/"no-selection" pitfalls) — [VERIFIED]
- `.planning/phases/03-area-shop-list-store-chooser/03-REVIEW.md` (selection-inert note; `districtCatalog`+no selection today; `safeShops`; no XSS) — [VERIFIED]
- `.planning/phases/04-selected-store-basket-pricing-empty-states/04-DISCUSSION-LOG.md` (user words; choices) — [VERIFIED]
- `tests/basket.test.ts`, `tests/shoppinglist.test.tsx`, `tests/app.test.tsx`, `tests/storage.test.ts`, `tests/shops.test.ts`, `tests/storechooser.test.tsx`, `tests/settings.test.tsx`, `tests/onboarding.test.tsx`, `tests/catalog.test.ts`, `tests/price-data.test.ts`, `tests/smoke.test.ts`, `tests/coverage.test.ts`, `tests/contrast.test.ts` (existing contracts to keep green; baseline 209) — [VERIFIED]
- `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `README.md` (stack; scripts; `STATE_VERSION`; `localStorage`; `CC BY 4.0`; no runtime fetch; PWA) — [VERIFIED]

### Secondary (MEDIUM confidence)
- Research-plan seam invoked (`gsd-tools query research-plan`); no provider available (all search flags `false`; no `mcp__context7__*`; `ctx7` absent) → **no external sources**; `classify-confidence --provider context7` returns `MEDIUM` but no fetch executed (no provider); nothing cached. Not relied upon. (Tool output inspected.)

### Tertiary (LOW confidence)
- None. No `[ASSUMED]` factual claims. Design recommendations are flagged in **Assumptions Log** (A1–A7), not presented as discovered fact.

### Empirical verification performed this session (scratch, removed)
- `npm test` baseline → **24 files / 209 tests passed**. `npm run build` readiness noted; strict `tsc` unaffected (no source edits; scratch test removed).
- Scratch Vitest on committed snapshot: `shopsForArea(Johor|Batu Pahat)` → **15 shops**; `prices.json` `Johor→Batu Pahat` → **15 premises**; `areas`↔`prices` codes match; **current `buildBasket` over all 2,137 prices.json premises assigns items to shops outside the chosen area (silent widening)**; restricted 2-shop pool recomputes totals correctly; per-store pack selection independent of pool size; **`tofu` unpriced in `Johor|Batu Pahat`** (no convertible pack anywhere); rice `purchaseGramsPerGram=0.4`, `ITEM_ALIASES.rice` multi-code single-pack-size; integer-sen decode; `meta.license` string. Scratch file deleted.

---

## Metadata

**Confidence breakdown:**
- Standard stack: **HIGH** — no new deps; existing versions verified in `package.json`; baseline suite green.
- Architecture: **HIGH** — read `basket.ts`/`shops.ts`/`catalog.ts`/`App.tsx`/`ShoppingList.tsx`/`storage.ts`/`types.ts`; **empirically reproduced silent widening**; restrict+estimate+totals-split model + D-07 derivation verified; recommendations flagged.
- Pitfalls: **HIGH** — each tied to verbatim code + locked constraint + reproduced/inspected behavior.
- Pricing-model interpretation (**A1**): **MEDIUM** — locked D-02 vs locked arithmetic tension explicitly surfaced; my reconciliation is reasoned, flagged for confirmation (not a verified fact).
- Store-count policy (**A2**): **MEDIUM** — blocker settled with reasoning; not separately user-confirmed.
- Empty-state ordering/copy: copy **HIGH** (verbatim UI-SPEC); ordering **MEDIUM**.

**Research date:** 2026-12-01
**Valid until:** ~30 days (stable stack; no fast-moving externals; snapshot pinned; re-verify against repo if `basket.ts`/`ShoppingList.tsx`/`04-UI-SPEC.md` change)
