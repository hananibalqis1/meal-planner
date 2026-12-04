# Phase 4: Selected-Store Basket Pricing & Empty States - Pattern Map

**Mapped:** 2026-12-01
**Files analyzed:** 8
**Analogs found:** 8 / 8

Phase 4 is a **focused, additive change to one pure domain module (`src/lib/basket.ts`) + one additive
type change (`src/lib/types.ts`) + one App wiring change (`src/App.tsx`) + presentational changes to
`src/components/ShoppingList.tsx` + plain-CSS additions (`src/styles.css`)**, with the three relevant
test files extended. **No new source file, no new component, no new dependency, no runtime fetch, no
storage-schema change.** Every "new/modified file" already exists, so for each row the **closest
analog is the file itself** (exact match); supporting cross-file analogs that supply the *patterns to
copy* are listed per file and in **Shared Patterns**. (Source: 04-RESEARCH.md "Recommended Project
Structure" + "Wave 0 Gaps"; CONTEXT.md code context.)

Project context honored: offline-first React 19 + TypeScript 7 strict; pure synchronous domain in
`src/lib/`; presentational components in `src/components/`; all CSS in `src/styles.css` (no framework,
no new palette); `import type` separate; relative imports only (no aliases); two-space, single-quote
TS, semicolons, trailing commas, `===`, JSX double quotes, ≤100 cols, explicit return types;
camelCase verb-first, PascalCase components, `*Props`, UPPER_SNAKE consts, `is*` guards; `role="status"`
/ `role="alert"`; never `dangerouslySetInnerHTML`; no auth (fully offline, no accounts). Only two
runtime deps (react, react-dom). (AGENTS.md; `.planning/codebase/CONVENTIONS.md`.)

**Tracked-source gate (#3645):** every analog path named below was verified git-TRACKED via
`git ls-files -- <path>` (non-empty). No gitignored install/runtime mirror (e.g. `.gsd/...`) is named.
No `.claude/skills/` or `.agents/skills/` project skills exist (AGENTS.md `GSD:skills` confirms); no
skill rules to load.

---

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `src/lib/basket.ts` | service (pure domain core; research "Domain core") | transform | `src/lib/basket.ts` (self); supports `src/lib/shops.ts`, `src/lib/packs.ts`, `src/lib/nutrition.ts` | exact (self) |
| `src/lib/types.ts` | model | n/a (type-only; no runtime data) | `src/lib/types.ts` (self) | exact (self) |
| `src/App.tsx` | controller (app orchestrator; owns `AppState`, ephemeral `selectedCodes`, no `Router`) | event-driven (user events → `setState` → derived render; synchronous, no async) | `src/App.tsx` (self); pattern `useMemo` + `shopsForArea`/`shopsForCodes` from `src/lib/shops.ts`; empty-state pattern `src/components/StoreChooser.tsx` `safeShops`; `role="alert"` `src/components/Onboarding.tsx` | exact (self) |
| `src/components/ShoppingList.tsx` | component (presentational, read-only projection of `Basket`) | transform (`Basket`→DOM; also emits clipboard/print side effects + local status) | `src/components/ShoppingList.tsx` (self); empty-state `src/components/StoreChooser.tsx`; `role="status"` `src/components/WeekPlan.tsx` + `StoreChooser`; `role="alert"` `src/components/Onboarding.tsx` + `Settings` + `StoreChooser`; `titleCaseLabel` `src/lib/display.ts` | exact (self) |
| `src/styles.css` | config (plain CSS, no preprocessor/framework) | n/a | `src/styles.css` (self); reuses `.list-summary`/`.grand-total`/`.subtotal`/`.basket-table`/`.table-scroll`/`.unpriced`/`.store-card` + `#f1f8e9`/`#1b5e20`/`#436b47`/`#ff8f00`; no new token | exact (self) |
| `tests/basket.test.ts` | test (unit; pure, no DOM) | transform | `tests/basket.test.ts` (self); `tests/shops.test.ts` analog; `src/data/item-aliases.ts` real codes | exact (self) |
| `tests/shoppinglist.test.tsx` | test (component; jsdom + testing-library + user-event + jest-dom) | event-driven | `tests/shoppinglist.test.tsx` (self); `tests/storechooser.test.tsx` empty-state/`role` style; `tests/app.test.tsx` clipboard `Object.defineProperty(navigator,'clipboard',...)` | exact (self) |
| `tests/app.test.tsx` | test (component; full `<App/>`, real `localStorage`, simulated reload) | event-driven | `tests/app.test.tsx` (self); Phase-3 `App shop-selection ephemerality` block (already pins `STATE_VERSION=2`, exact key set, no `setItem` on selection, no `selectedCodes` persisted, reload clears selection) | exact (self) |

**Not modified — reused as analogs / unchanged (research-verified; do not touch):**
`src/lib/shops.ts` (`shopsForCodes`, `shopsForArea`, `premiseByCode`; skip-unknown + dedup; never
widen; `STATE_VERSION`/schema untouched); `src/lib/catalog.ts` (`districtCatalog`; still meal-plan +
`sourceNote`; **no longer** feeds basket pool); `src/lib/storage.ts` (`STATE_VERSION=2`,
`STORAGE_KEY='meal-planner'`, `AppState`, `isBasket` **unchanged shallow**, `saveState` cause-chaining,
`loadState` silent `null`, `migrateLegacy`); `src/lib/display.ts` (`titleCaseLabel`); `src/lib/packs.ts`
(`packGrams`→`null`, `priceableIngredients`); `src/lib/nutrition.ts` (`purchaseGrams` throws
`No nutrition entry for ingredient`, `purchaseGramsPerGram`, `gramsForUnit`, `gramsPerUnit`);
`src/lib/price-data.ts` (`priceData`, integer-sen decode, `priceData.meta.license`, `meta.sourceUrls`);
`src/data/item-aliases.ts` (`ITEM_ALIASES`, `ALIAS_GRAMS_PER_UNIT`); `src/components/StoreChooser.tsx`;
`src/components/Settings.tsx` (`selectArea` calls `onSelectionChange([])`, Phase-3 D-08); `src/components/Onboarding.tsx`;
`src/components/WeekPlan.tsx`; `src/components/Dialog.tsx`. **`tests/storage.test.ts` needs no change**
(additive optional `Basket`/`BasketLine` fields; `isBasket` unchanged; research Wave-0 confirms it stays green).
No auth anywhere.

---

## Pattern Assignments

### `src/lib/basket.ts` (service, transform)

**Analog:** `src/lib/basket.ts` (self; extend additively). Supporting: `src/lib/shops.ts`, `src/lib/packs.ts`, `src/lib/nutrition.ts`.

**Imports pattern** (lines 1-6; `import type` separate; relative; no aliases):
```ts
import { ITEM_ALIASES } from '../data/item-aliases';
import { purchaseGrams } from './nutrition';
import { packGrams } from './packs';
import type {
  Basket, BasketLine, DistrictCatalog, PremisePrice, StoreBasket, WeekPlan,
} from './types';
```
Phase-4 adds `shopsForCodes` from `'./shops'` (`import { shopsForCodes } from './shops';`) and `EstimateSource`
type import; `PremisePrice`/`DistrictCatalog` retained; `areaShops` arrives as an argument (no need to
import `shopsForArea` here — App resolves it; `buildBasket` reuses `shopsForCodes(selectedCodes)` and
filters to `areaShops`). Keep `MIXED_DISCOUNT` removal in mind (see **D-01 / store-count policy** below).

**Internal interfaces** (lines 8-29; module-private, non-exported; keep):
```ts
interface Offer { code: number; item: string; unit: string; price: number; grams: number; }
interface Choice { lines: BasketLine[]; total: number; }
interface Assignment { storeIndex: number; choice: Choice; }
interface Candidate { total: number; assignments: Map<string, Assignment>; }
```

**Money + epsilon** (lines 31-36; `EPSILON=1e-9` keep; `MIXED_DISCOUNT=0.95` **remove** for user-selected pricing; `round2` keep byte-for-byte; `Number.EPSILON`, `Math.round((v+eps)*100)/100`, always `round2` every figure; no `NaN`; no negative):
```ts
const MIXED_DISCOUNT = 0.95; // a second store must save at least 5%   <-- Phase 4 REMOVES under user-selected pricing
const EPSILON = 1e-9;
function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}
```

**Core aggregation `collectNeeds`** (lines 38-53; keep byte-for-byte; sums whole-week grams then `purchaseGrams`; **throws** `No nutrition entry for ingredient` → caller must `try/catch`; `needs.size===0` ⇒ meal-plan-empty):
```ts
/** Ingredient grams summed over the whole week, converted to purchase grams. */
function collectNeeds(plan: WeekPlan): Map<string, number> {
  const needs = new Map<string, number>();
  for (const day of plan.days) {
    for (const meal of day.meals) {
      for (const ingredient of meal.ingredients) {
        needs.set(ingredient.name, (needs.get(ingredient.name) ?? 0) + ingredient.grams);
      }
    }
  }
  for (const [name, grams] of needs) needs.set(name, purchaseGrams(name, grams));
  return needs;
}
```

**Offer collection `collectOffers`** (lines 55-91; keep byte-for-byte; `ITEM_ALIASES` **only**; `namesByCode` reverse map; `packGrams===null` → `continue` (skip, never guess); `gramsCache`; `Offer{code,item,unit,price,grams}` verbatim `itemCode`/`item`/`unit`; called with the **restricted pool**, not `catalog.premises`):
```ts
/** Usable packs per ingredient per premise, using only ITEM_ALIASES codes. */
function collectOffers(premises: PremisePrice[], needs: Map<string, number>): Map<string, Offer[]>[] { /* ... */ }
// key excerpt: if (grams === null) continue;  // unparseable pack units are not errors
```

**Line construction `makeLines` + `choiceFrom` + `cheaper`** (lines 93-119; keep byte-for-byte; group by `offer.code`, `qty` count; sort `grams` desc then `code` asc; `unitPrice` verbatim; `lineTotal=round2(qty*price)`; `cheaper` = `price<` then `code<`):
```ts
function cheaper(a: Offer, b: Offer): boolean {
  return a.price < b.price || (a.price === b.price && a.code < b.code);
}
// makeLines(...) -> { itemCode, item, unit, qty, unitPrice, lineTotal, ingredient }   // + Phase-4 estimated fields
```

**Optimal pack DP `bestChoice`** (lines 121-179; **keep byte-for-byte; do NOT touch**; research verified pack-selection correctness for arbitrary selected subsets — `bestChoice` runs per ingredient per store independently over `offersByStore[index]`; restricting `premises` to a subset cannot corrupt any store's pack choice; "all-premises candidate path" is safe for arbitrary selected store sets — **store-count blocker #1 answered**):
```ts
/**
 * Smallest single pack covering the need; otherwise the combination with the
 * least surplus, then the fewest packs, then the lowest cost. Within a pack
 * size the cheapest item code wins.
 */
function bestChoice(name: string, offers: Offer[], need: number): Choice | null { /* ... */ }
// smallest covering pack; else DP over cheapestBySize, cap=need+maxGrams; tie: fewest packs -> lowest cost; null iff offers empty or need<=0
```
Verified rule (research): `bestChoice returns null iff offers is empty (or need<=0); a convertible pack => choice.` So "ticked shop stocks X" (`offersAt(store).length>0`) ≡ `choiceAt!==null` for `need>0`.

**Cheapest-store assignment `candidateFor`** (lines 181-205; keep; **restrict `indices` to ticked set**; deterministic; `EPSILON`; first-lowest-index tie; keep coverage):
```ts
/**
 * Greedy full-coverage candidate over the given premises: every ingredient is
 * assigned to the store with the cheaper usable pack. A missing ingredient
 * invalidates the whole candidate.
 */
function candidateFor(indices, needs, choices): Candidate | null {
  // for each name: best = min choice.total over indices; `choice.total < best.choice.total - EPSILON`; no best -> return null
}
```
**Coverage** (lines 221-222 comment + `priceable` 223-225; keep concept; Phase-4 moves `unpriced` computation **after** the D-02→D-03 estimate ladder — research Pitfall 7):
```ts
// Coverage is a hard gate for ingredients the district can price; genuinely
// unpriced ones are reported but must not suppress the rest of the basket.
```
Under Phase-4, an ingredient is `unpriced` **only if** no ticked shop AND no area shop has a usable pack; ingredient stocked only by an **unticked** area shop becomes an **area-estimated** line, NOT `unpriced`.

**`buildBasket` current contract (lines 207-287; rework pool + assignment; keep `round2` totals + provenance + `unpriced` sorted-unique + `sourceNote`):**
```ts
/** Build the shopping basket: coverage first, then one-trip store comparison. */
export function buildBasket(plan: WeekPlan, catalog: DistrictCatalog): Basket {
  const needs = collectNeeds(plan);
  const premises = catalog.premises ?? [];                 // line 210  <-- Phase 4 RESTRICTS (D-01)
  const offersByStore = collectOffers(premises, needs);
  // ... choices per store; unpricedSet if perStore.every(choice===null)   // lines 213-220
  // bestSingle ... (227-233)  bestPair ... (235-243)  MIXED_DISCOUNT ... (245-254)  <-- REMOVE
  // chosen = candidateFor(premises.map((_, index) => index), priceable, choices);  // line 253 <-- ticked only
  // store assembly (256-275); filter(lines>0) (277); totals round2 (278-286)
}
// returns: { stores, grandTotal, unpriced, sourceNote }   // + confirmedTotal, estimatedTotal
// store:  { premiseCode, premise, address, premiseType, asOf, lines, subtotal }
// line:   { itemCode, item, unit, qty, unitPrice, lineTotal, ingredient }   // + estimated?, estimateSource?
```

**Phase-4 `buildBasket` shape (ADDITIVE; research-locked; KEEP `collectNeeds`→`collectOffers`→`bestChoice`→`candidateFor`→`round2` core byte-for-byte):**
```ts
export function buildBasket(
  plan: WeekPlan,
  catalog: DistrictCatalog,        // sourceNote + state/district; NOT the pricing pool
  selectedCodes: number[],         // D-01 ticked premise codes (Phase-3 `selectedCodes`)
  areaShops: PremisePrice[],       // D-03 pool: shopsForArea(profile.area); from src/lib/shops.ts
): Basket { /* ... */ }
```
- **Pool restriction (D-01, anti-pattern "silently widening"):** `premises` is **never** `catalog.premises ?? []`. Pool =
  `shopsForCodes(selectedCodes)` filtered to `areaShops` (`∩`; skip unknown; dedup; Phase-3 D-08 clears stale
  old-area codes; filter stale codes out). **Never** `districtCatalog` widening (`exact district → another
  district in same state → all districts aggregated`, `src/lib/catalog.ts:57-124`) feeds the pool. **Never**
  emit a section for an unselected shop. `catalog` still supplies `sourceNote` (`catalog.note`, verbatim) +
  `state`/`district`.
- **Empty selection (D-01 + research):** `selectedCodes` empty / no `selectedShops` ⇒ **empty** basket
  (`stores=[]`, `grandTotal=0`, `unpriced=[]`, `confirmedTotal=0`, `estimatedTotal=0`, `sourceNote`),
  **NOT** fall back to all premises. (Current line 253 `candidateFor(allIndices...)` would silently widen — remove.)
- **Meal plan empty (D-05):** `needs.size===0` ⇒ no counted lines; report empty (no total); pure-safe.
- **Store-count policy (research settles STATE Phase-4 blocker #1, A2):** assignment over **all ticked**;
  **drop `bestSingle`/`bestPair`/`MIXED_DISCOUNT` (0.95)**; **no app-added stores**. Keep `candidateFor` +
  `bestChoice` + `round2` + `unpriced`/coverage + render-all-ticked. (The current Phase-1/2 test
  `tests/basket.test.ts:124-148` asserting the 5%-pair is **updated**; contract changes together, D-01.
  Note AGENTS.md lists `MIXED_DISCOUNT=0.95` as existing; Phase-4 research says remove under user-selected
  pricing — flag for planner. `BASKET-03` "cheapest among selected" remains v2.)
- **Render-all-ticked (A6 + 04-UI-SPEC):** **seed store list with EVERY ticked store** (`selectedShops`);
  a ticked store with no assigned lines renders empty table + `Subtotal: RM 0.00`, never dropped silently;
  **remove `filter(store => store.lines.length > 0)`** (current line 277); **never** render an unselected store.
- **Per ingredient X (canonical name), `need` = `purchaseGrams`-adjusted integer grams** — research's
  arithmetic-safe model (X counted **once**, one hosting ticked store):
  1. `offersAt(store)` = alias-only, `packGrams!=null` offers (verbatim `itemCode`/`item`/`unit`, `price`, `grams`).
  2. `choiceAt(store)=bestChoice(X, offersAt(store), need)`.
  3. **Confirmed (D-01):** if `choiceAt!==null` for ≥1 ticked store ⇒ assign X **once** to single hosting ticked
     store: **cheapest `total`, deterministic tie-break, never unselected**; line `estimated=false`.
  4. **Estimated (D-02→D-03→unpriced), labelled, NOT a new store section; hosting = one ticked store (deterministic, A3):**
     - **(D-02) `estimateSource='selected'`** label `estimated — average from your selected shops`: pool = ticked
       shops that stock X. **(D-03) `estimateSource='area'`** label `estimated — average from shops in this area`:
       pool = `areaShops` that stock X. **Pool order D-02 first, D-03 second.** In the research arithmetic-safe
       assignment model the estimated branch fires when no ticked shop stocks X ⇒ D-02 pool empty ⇒ D-03 `'area'`
       fires; `'selected'` type + label retained (research **D-02 reconciliation A1**: literal "extra estimated line
       at every ticked shop lacking X + N-counting" is **not** rendered because it contradicts locked
       `Σ subtotals=grand`, `confirmed+estimated=grand`, no-silent-stores; both label strings remain required copy).
     - **Pack-averaging (A4, "Estimate mechanics", never invent):** for pool shops compute `choiceAt(poolShop)`;
       group offers by `itemCode + unit + item + grams`; **average `price` (mean) per identical pack**; keep verbatim
       `itemCode`/`item`/`unit`; then `bestChoice` over the averaged pool; estimated `lineTotal=round2(...)`;
       `estimated=true`, `estimateSource`; `line.unit`/`unitPrice` from the averaged **real** pack; `asOf` from
       source-pool / hosting shop snapshot, **never fabricated**; **`packGrams===null` excluded**; **no estimated
       line without a real pool pack**; **no `itemCode` fabricated**; integer-sen data upstream; `round2`; avoid
       float drift; grand total rounds last. (Average per identical pack, NOT raw price across mixed pack sizes;
       NOT averaging per-shop `choice.total`.)
     - pool empty anywhere ⇒ X → `unpriced`, **not priced**, **not in total**, **not silently priced**.
- **Arithmetic invariants (must hold; test 1:1):** `grandTotal === round2(Σ store.subtotal)`;
  `store.subtotal === round2(Σ store line.lineTotal)`; `grandTotal === round2(confirmedTotal + estimatedTotal)`;
  `confirmedTotal === round2(Σ !estimated lineTotal)`; `estimatedTotal === round2(Σ estimated lineTotal)`;
  **every line `round2`; no `NaN`; no negative; empty-safe (`stores=[]`→`grandTotal=0`; no-shops→no total;
  `unpriced` sorted, unique); estimated lines included in per-store subtotals + grand total (D-04) AND reported
  separately; X counted once; no double counting.** Estimated `stores` seeded ticked ⇒ `Σ` holds.

**Totals tail (lines 277-286 current; keep `round2`; add split; keep `unpriced` sorted + `sourceNote=catalog.note`, verbatim):**
```ts
// subtotal = round2(Σ line.lineTotal); grandTotal = round2(Σ store.subtotal);
// confirmedTotal = round2(Σ !estimated); estimatedTotal = round2(Σ estimated);
// unpriced: [...unpricedSet].sort(); sourceNote: catalog.note;  // + no change to persisted shape
```

**Error handling / validation:** `purchaseGrams` **throws** `No nutrition entry for ingredient: ...`
(`src/lib/nutrition.ts`); `buildBasket` propagates; **caller (`App.tsx`) `try/catch` → `null` → `role="alert"`
documented copy, never raw exception text** (research Pitfall 5; `src/components/StoreChooser.tsx` `safeShops`
pattern; `cause instanceof Error ? cause.message : String(cause)` elsewhere, but UI shows only documented copy
for basket errors). `packGrams`/`gramsForUnit` return `null` → skip + report `unpriced`, **not** an error.
`shopsForCodes` skips unknown codes; empty → no widen. No `eval`, no `dangerouslySetInnerHTML`, no `RegExp`
from data; verbatim keys; `Number.isFinite` money. (Unchanged domain rule; AGENTS.md "unparseable pack units
are not errors → `null` → skip+report; `unpriced` instead of guessing".)

**Testing** (`tests/basket.test.ts`, lines 1-286 current; extend; **contract changes together, D-01**):
- Keep `describe('buildBasket', ...)`, `it`, `expect`; `import { describe, it, expect } from 'vitest'`; header
  comment; `import type` separate. Keep fixtures `budget`, `DAYS`, `ing`, `planWith`, `item`, `premise`,
  `catalogOf`, real snapshot codes `RICE_SMALL`(904)/`RICE_BIG`(1583)/`OATS`(1964)/`CHICKEN`(1,1109...)/`1109`/`1110`/`103`/`1151`/`2068`, `as const`.
- **Update every `buildBasket(plan, catalog)` 2-arg call → 4-arg `buildBasket(plan, catalog, selectedCodes, areaShops)`**
  (lines 97,117,145-147,156,168,176,187,197,205,211,224,232,240,254,280; research Wave-0). `catalogOf` additive.
- **Update 5%-pair test** `uses a second store only when it is at least 5% cheaper` (lines 124-148) → store-count
  policy (all ticked; no `bestPair`/`MIXED_DISCOUNT`; a second ticked store no longer auto-adds; every ticked rendered).
- Keep pack-selection tests (smallest covering; full-coverage-before-cost; skip unknown unit→`unpriced`; yield
  `purchaseGrams`; grams-summed-across-days; min-surplus+fewer; `gramsForUnit`; coconut-milk volume; `tofu`
  `unpriced`+never invents) **and run them on restricted pools** (research `-t pack`; blocker #1).
- `sums store subtotals into the grand total` (161-171) + **`confirmed+estimated=grand`, `Σ subtotals=grand`,
  `round2`, no `NaN`, no negative, empty→0, `unpriced` sorted/unique** invariants.
- **Update `records exact line fields...`** (lines 251-276): `toEqual` exact line object — additive
  `estimated`/`estimateSource` keys must be accounted for (confirmed line `estimated=false`, `estimateSource=null`
  or omitted per implementation); store metadata + `sourceNote` verbatim + `asOf`.
- **New Phase-4 tests** (research Wave-0, BASKET-01/02): selected-subset pool; **no silent widening** (incl.
  `districtCatalog`-widened `catalog.premises` NOT feeding pool; empty selection NOT default-all; unselected
  never rendered; `stores ⊆ selectedShops`); **estimate ladder** no-ticked-stocking→selected-average (D-02)→
  area-average (D-03); `estimateSource`; pack-averaging per identical pack; `round2`; `packGrams===null` excluded;
  never invent pack; **X counted once**; estimated in subtotals+grand AND `estimatedTotal`; every ticked rendered
  incl. `RM 0.00`; deterministic hosting; **`needs.size===0` plan-empty**; **defensive `purchaseGrams` throw
  propagates** (for App to catch).

---

### `src/lib/types.ts` (model, n/a)

**Analog:** `src/lib/types.ts` (self). **Style:** `export interface` PascalCase; inline JSDoc field docs; closed
string unions; `import type`; no runtime code; **additive OPTIONAL only** (no `isBasket` break; no `STATE_VERSION`
change; no persisted-shape change).

**Current (lines 127-134, 189-224; keep):**
```ts
export interface PremisePrice {
  premiseCode: number; premise: string; address: string; premiseType: string; asOf: string; items: PriceRecord[];
}
export interface DistrictCatalog {
  state: string; district: string; sourceState: string; sourceDistrict: string;
  premises: PremisePrice[]; availableIngredients: Set<string>; note: string;
}
export interface BasketLine {
  itemCode: number; item: string; unit: string; qty: number; unitPrice: number; lineTotal: number; ingredient: string;
}                                                              // lines 199-207
export interface StoreBasket {
  premiseCode: number; premise: string; address: string; premiseType: string; asOf: string;
  lines: BasketLine[]; subtotal: number;
}                                                              // lines 209-217  (UNCHANGED)
export interface Basket {
  stores: StoreBasket[]; grandTotal: number; unpriced: string[]; sourceNote: string;
}                                                              // lines 219-224
```

**Phase-4 additive (research-locked, ADDITIVE + OPTIONAL; no break to existing fixtures / `isBasket`):**
```ts
export type EstimateSource = 'selected' | 'area';              // D-02 'selected' / D-03 'area'  (NEW)
export interface BasketLine {
  /* ...existing... */
  estimated?: boolean;                 // default false  (NEW, optional)  D-04
  estimateSource?: EstimateSource | null;   // (NEW, optional) D-02/D-03
}
export interface Basket {
  /* ...existing... */
  confirmedTotal?: number;             // (NEW, optional) round2 Σ !estimated      D-04
  estimatedTotal?: number;             // (NEW, optional) round2 Σ estimated       D-04
}
// StoreBasket UNCHANGED. verbatim snapshot underneath; title-case only at display boundary.
```
**Error handling/validation:** none (type-only). **Testing:** existing `tests/storage.test.ts` `isBasket`
(only `stores`/`unpriced`/`grandTotal`/`sourceNote`, `src/lib/storage.ts:94-101`) + `tests/basket.test.ts`
fixtures stay valid; `STATE_VERSION=2`. **No new file.**

---

### `src/App.tsx` (controller, event-driven)

**Analog:** `src/App.tsx` (self). Patterns to copy: `useState`, `useMemo` derivation, `try/catch`→`null`,
`persist`, `cause instanceof Error ? cause.message : String(cause)`, `shopsForArea`/`shopsForCodes`
(`src/lib/shops.ts`), `districtCatalog` (`src/lib/catalog.ts`), empty-state `safeShops` (`src/components/StoreChooser.tsx`),
`role="alert"` (`Onboarding`/`Settings`/`App.saveError`).

**Imports pattern** (lines 1-15; `import type` separate; currently `import { useState } from 'react'` line 1 →
**add `useMemo`**; add `shopsForArea`, `shopsForCodes` from `'./lib/shops'`; keep `buildBasket`, `districtCatalog`,
`priceData`, `calculateBudget`, `loadState`/`saveState`, `generateWeekPlan`, `RECIPES`, type-only `AppState`,
`Profile`, `WeekPlan`, `Weekday`):
```ts
import { useState } from 'react';        // -> import { useState, useMemo } from 'react';
import { buildBasket } from './lib/basket';
import { districtCatalog } from './lib/catalog';
// + import { shopsForArea, shopsForCodes } from './lib/shops';
```

**Ephemeral selection** (line 28-29; Phase-3 D-04 keep; `selectedCodes` React state only; `EMPTY_CHEAT_LOG` line 17-20; `EMPTY_CHEAT_LOG` reset pattern):
```ts
// Ephemeral store selection: React state only, never part of the saved AppState (D-04).
const [selectedCodes, setSelectedCodes] = useState<number[]>([]);
```

**Persistence `persist`** (lines 31-40; keep; `setState` + `saveState` try/catch→`setSaveError`; `role="alert"` line 100;
no change; **selection change does NOT call `persist`**; no `saveState`/`setItem`; `STATE_VERSION=2`; no new key):
```ts
const persist = (next: AppState): void => {
  setState(next);
  try { saveState(next); setSaveError(null); }
  catch (cause) { setSaveError(cause instanceof Error ? cause.message : String(cause)); }
};
// {saveError !== null && <p className="storage-error" role="alert">{saveError}</p>}
```

**Core pattern — DERIVE basket; selection change recomputes ONLY basket (D-07; research Approach B; no stale closure, Pitfalls 1/2/3):**
```tsx
const catalog = districtCatalog(priceData, state.profile.state, state.profile.district);   // line 97 (+ `?? profile` variants in handlers)
const areaShops = shopsForArea(state.profile.area);                                        // NEW: D-03 pool (no change to shops.ts)
const selectedShops = shopsForCodes(selectedCodes)                                         // NEW: D-01 pool
  .filter(shop => areaShops.some(a => a.premiseCode === shop.premiseCode));                // ∩ area; skip stale old-area codes
const planHasIngredients = /* plan.days[*].meals[*].ingredients non-empty */;              // NEW: planEmpty gate

const basket = useMemo<Basket | null>(() => {                                              // derived; NOT `state.basket`; NOT stale
  try { return buildBasket(state.plan, catalog, selectedCodes, areaShops); }               // D-01 + D-07; recompute ONLY basket
  catch { return null; }                                                                   // -> role="alert" error state; never raw text
}, [state.plan, catalog, selectedCodes, areaShops]);
```
- **`onSelectionChange={setSelectedCodes}`** ONLY (Settings line 116, Onboarding line 92, Settings `onSelectionChange`
  + `setSelectedCodes` `[...selectedCodes, code]`/`filter`, `onSelectionChange([])` on `selectArea`,
  `src/components/StoreChooser.tsx`, Phase-3 D-04/D-08). **No `persist`, no `saveState`, no `planVersion` bump, no
  Settings `Dialog`, no `handleSettingsChange` call, no reading `selectedCodes` synchronously after
  `onSelectionChange`** (stale-closure hazard, Pitfall 2: `Settings.selectArea` calls `onSelectionChange([])`
  then `onChange`, `src/components/Settings.tsx:82-105`; derive in render/`useMemo`).
- **Selection change recomputes ONLY basket (D-07, crit 5):** `plan`, `cheatDay`, `cheatLog`, `planVersion`,
  persisted `AppState`, storage **untouched**. No Settings `Dialog` for shop-only changes; no `localStorage`.
  Current selection handler is raw `setSelectedCodes` (line 116) — under derivation no extra work needed.
- **No plan mutation on selection:** `handlePlanChange` (lines 53-66) and `handleSettingsChange` (lines 68-85)
  behavior for `plan`/`cheatLog`/`cheatDay`/`planVersion`/`regenerates` **unchanged**. `handlePlanChange` still
  recomputes cheat-day + persists; under derivation it need not manually rebuild rendered basket; it persists
  `basket` for schema compatibility only. **Do NOT** read `selectedCodes` inside `handleSettingsChange` to price
  (stale); derive. Cheat-kcal logging calls `onChange` every keystroke (`WeekPlan.tsx`) → derived recompute is
  pure + equal-output; `plan.days` unchanged on kcal log; cheat-day **move** regenerates `plan` → recompute from
  new `state.plan`, `selectedCodes` unchanged. (Research Pitfall 3.)
- **Persisted `basket` (schema compat, research):** keep persisting a `basket` key in `AppState`
  (`isBasket` shallow; rendering uses derived; no `STATE_VERSION` change; no new persisted key; no selection key;
  no `selectedCodes` in `AppState`; on reload `selectedCodes=[]` → no-shops-selected; persisted basket harmless).
  Currently `buildBasket(plan, catalog)` at `start` line 46, `handlePlanChange` line 56, `handleSettingsChange`
  line 73; `render` uses `state.basket` line 110 (**line 110 changes to derived `basket`**). Persisted basket is
  never silently rendered as a stale total. Update those `buildBasket` calls to the **4-arg** form.
- **Pass empty-state gating props to `ShoppingList`** (research; currently `<ShoppingList basket={state.basket} />`
  line 110): `basket={basket}` (`Basket | null`), `hasArea`, `areaShopCount={areaShops.length}`,
  `selectedCount={selectedShops.length}`, `planEmpty={...}`. `profile.area` required in v2 (`isSelectedArea`,
  `src/lib/storage.ts:52-59`) but defensive `hasArea`; `shopsForArea` resolves `premiseCodes` verbatim; unknown
  codes skipped; `areaShops.length===0` → no-shops-found; ordering per `ShoppingList`. (Existing Phase-3
  ephemerality tests in `tests/app.test.tsx` stay green.)
- **`catalog` still passed** to `WeekPlanView`, `Settings`, `districtCatalog` for meal-plan + `sourceNote`; NOT pool.
- **No new persisted field, no `STATE_VERSION` change, no new component, no `Context`, no state library.**

**Error handling:** `persist` `cause instanceof Error ? cause.message : String(cause)` (line 38; `role="alert"`
`saveError`; `ShoppingList` own `role="alert"` basket-error separate). `try/catch` around `buildBasket`→`null`.
`start` `calculateBudget`/`generateWeekPlan` throwing... `start` currently not wrapped; Phase-4 research only
requires basket-resolution `try/catch`. Keep existing `Onboarding`/`Settings` `setError(...instanceof Error...)`.
**No raw exception text in the basket `role="alert`.**

**Validation:** `loadState` `isAppState`/`isBasket` silent-`null` reset; `isSelectedArea`; `shopsForCodes`
skip-unknown + dedup + ∩`areaShops`; `STATE_VERSION=2`. No `eval`; no `dangerouslySetInnerHTML`; React escapes.

**Testing** (`tests/app.test.tsx`, lines 1-260; extend; full `<App/>`, `userEvent`, `localStorage` cleared,
simulated `unmount`+re-`render` reload; `savedState()`; `weekRegion`; `wednesdayCheatRow`; `DEFAULT_AREA`
`Johor|Batu Pahat`; `shopsForArea(DEFAULT_AREA)`, `firstShopCheckboxName`, `enterDefaultArea`, `aria-pressed`,
`titleCaseLabel`, `STORAGE_KEY`, `AppState`, `SelectedArea`, `Weekday`):
- **D-07 isolation** (`npx vitest run tests/app.test.tsx -t selection`; research Wave-0): selection change →
  recompute only basket; **no `setItem`** (`vi.spyOn(Storage.prototype,'setItem')`); no `persist`; no
  `planVersion`; `plan`, `cheatDay`, `cheatLog`, `profile`, `budget` unchanged; **no Settings `Dialog`**
  (`queryByRole('dialog')`); selection not persisted; `STATE_VERSION=2`; exact key set
  `['basket','budget','cheatLog','plan','profile','version']`; profile keys; no `selectedCodes`/`shops` key;
  `JSON.stringify` no `selectedCodes`. Keep Phase-3 `App shop-selection ephemerality` tests (lines 174-259):
  no storage on select; `1 selected`; `0 selected`; reload clears checked.
- **Basket recomputes on selection; plan intact** (rendered grand total changes; sections `stores ⊆ selectedShops`;
  unselected never rendered; no total in empty/no-shops-selected state).
- **Regeneration keeps meal + cheat + logged kcal intact while recomputing totals** (`-t regenerat`; D-07 crit 5;
  `regenerates` cheat/area/state/district reset vs kept `cheatLog`; `EMPTY_CHEAT_LOG`; `planVersion` remount key
  unchanged for shop-only changes). **Area change clears stale selection** (`onSelectionChange([])`, D-08; no
  old-area sections; no stale-closure transient). **`STATE_VERSION` stays 2** (line 218); no new persisted key.
- **Default-area app flow** (`Start my plan`, cheat-day move + reload + body-stat save, quota-exceeded
  `role="alert"`, postcode/area persistence) keep green.

---

### `src/components/ShoppingList.tsx` (component, transform)

**Analog:** `src/components/ShoppingList.tsx` (self). Supporting: `src/components/StoreChooser.tsx` (empty states,
`role`), `src/components/Onboarding.tsx` + `src/components/Settings.tsx` + `src/components/WeekPlan.tsx`
(`role="alert"`/`role="status"`), `src/lib/display.ts`, `src/lib/price-data.ts`. No new component file.

**Imports pattern** (lines 1-4; keep + note `Basket` type; `priceData` for license; `titleCaseLabel`; `useState`;
`EstimateSource` not needed if rendered from line fields; **`basket` type `Basket | null`**; no new dependency):
```tsx
import { useState } from 'react';
import { titleCaseLabel } from '../lib/display';
import { priceData } from '../lib/price-data';
import type { Basket } from '../lib/types';
```
**Money** (lines 6-8; keep verbatim; `RM ${value.toFixed(2)}`; `round2` upstream; no `NaN`; **no total in empty state**):
```ts
function money(value: number): string { return `RM ${value.toFixed(2)}`; }
```
**Props** (lines 39-41; `ShoppingListProps`; additive optional gating + null basket; existing `basket`-only tests stay valid):
```ts
export interface ShoppingListProps {
  basket: Basket | null;             // null => defensive error state (role="alert"); was Basket
  hasArea?: boolean;                 // no area chosen
  areaShopCount?: number;            // no shops found in area (0)
  selectedCount?: number;            // no shops selected (0)
  planEmpty?: boolean;               // meal plan empty
}
```
**CLIPBOARD `asText`** (lines 10-37 current; keep structure + titleCaseLabel + `priceData.meta.license` + provenance;
**update** per 04-UI-SPEC): per-line append estimate label when `line.estimated`
(`estimated — average from your selected shops` / `estimated — average from shops in this area` per
`line.estimateSource`); per-store `Includes estimated prices — see the labels on each line.`; summary
**`Confirmed: …` + `Estimated: …` + `Estimated prices are included in the grand total.` + `Grand total: …`**
(plus keep `Prices as of …`/`Price date unavailable`, `Catalog source`/`sourceNote`, `Price date`, `Subtotal`,
`Print list`/`Copy list` not relevant); **`Not priced from your shops`** (reword current `Not priced in this
district` line 33); **no raw exception**; plain string; no markup injection. `clipboard == screen`:
```ts
// CURRENT line 33: rows.push(`Not priced in this district: ${basket.unpriced.join(', ')}`);  // -> 'Not priced from your shops'
// CURRENT line 31: rows.push('', `Grand total: ${money(basket.grandTotal)}`);                // -> add Confirmed/Estimated breakdown
```
**`copyList`** (lines 52-63; keep fail-soft; `navigator.clipboard?.writeText`; `setStatus('Shopping list copied
to clipboard.')`; `Could not copy — please select and copy the list manually.`; `Clipboard unavailable — please
select and copy the list manually.`; `role="status"` line 138 `copy-status`; `window.print()` `Print list`; no network).
**Render structure** (lines 65-141 current; REWORK ORDER per D-06 + 04-UI-SPEC + research):
```tsx
<section className="shopping-list" aria-label="Shopping list">
  <h1>Shopping list</h1>
  {/* 1) defensive error; 2) no area; 3) no shops found; 4) no shops selected; 5) meal plan empty; 6) basket */}
  {/* ORDERED EMPTY STATES — role="status", no total, no crash, no raw exception (D-05 + UI-SPEC verbatim) */}
  {/* currently .list-summary (grand total) is BEFORE stores lines 68-73 -> MOVE AFTER stores */}
  <div className="store-list">
    {basket.stores.map(store => (
      <article key={store.premiseCode} className="card store-card" aria-label={`${titleCaseLabel(store.premise)} basket`}>
        <h2>{titleCaseLabel(store.premise)}</h2>
        <p className="store-meta">{store.premiseType}</p>
        <p className="store-address">{titleCaseLabel(store.address)}</p>
        <p className="price-date">Price date: {store.asOf}</p>
        <div className="table-scroll"><table className="basket-table">{/* thead Item/Pack/Qty/Unit price/Line total */}
          {/* line row: key `${line.itemCode}-${line.ingredient}`; titleCaseLabel(line.item); `for {line.ingredient}` `.ingredient`;
              line.unit; line.qty; money(unitPrice); money(lineTotal);
              + estimated row class; + inline `.estimate-label`; */}
        </table></div>
        <p className="subtotal">Subtotal: {money(store.subtotal)}</p>
        {/* + `Includes estimated prices — see the labels on each line.` when store has estimated lines */}
      </article>
    ))}
  </div>
  {/* every ticked store rendered incl. subtotal RM 0.00; never unselected; one `<article>` per store */}

  {/* SUMMARY AFTER ALL STORES (D-06; research moves it; `.list-summary` + `.grand-total` last; 24px above grand total): */}
  {/*   <p>Confirmed: {money}</p> <p>Estimated: {money}</p> `Estimated prices are included in the grand total.`
        <p className="grand-total">Grand total: {money}</p>   <p className="as-of">Prices as of …</p> */}

  {/* UNPRICED group (NOT an empty state; not in total): `Not priced from your shops` + body + ingredient list; `role` per spec */}
  {/* PROVENANCE `.card.provenance` `aria-label="Catalog source"` `<h2>Catalog source</h2>` `.source-note` `basket.sourceNote`; keep */}
  {/* `.list-actions` `Copy list` / `Print list`; `role="status"`; `<footer className="attribution">Price data: {priceData.meta.license}</footer>` CC BY 4.0; keep */}
</section>
```
**Keep verbatim provenance** (04-UI-SPEC + research Pitfall 6): pack size `line.unit`; `Price date: {store.asOf}`;
`Prices as of {dates}`/`Price date unavailable`; `Catalog source`/`sourceNote`; `Price data: {license}`;
**CC BY 4.0 — data.gov.my PriceCatcher (Jabatan Perangkaan Malaysia)** (`priceData.meta.license`); verbatim
`itemCode`/`item`/`unit`; `titleCaseLabel` display-only; `Prices as of`/`as of` never fabricate; `asOf` on
estimated lines from source pool (never fabricated). Currently `.attribution` `Price data:` line 139; `Price data`
line 35. `role="status"`/`role="alert"`; `aria-label="{premise} basket"`; `<h2>`; `.table-scroll`; no
`dangerouslySetInnerHTML`; React escapes; `print`/`copy` retained.

**Ordered empty / missing / error states (BASKET-02, D-05 + UI-SPEC verbatim; `role="status"`; NO total in any
empty state; no crash; no raw exception; no silent add).** Ordering research: (1) defensive error; (2) no area;
(3) no shops found in area; (4) no shops selected; (5) meal plan empty; (6) render basket; `unpriced` + summary
rendered whenever populated; `Grand total` only when populated. Exact copy (verbatim; "Copywriting Contract"):
| State | Heading | Body |
| no area chosen | `Choose a grocery area first` | `Your shopping list needs a grocery area before prices can be found. Set one in Settings, then come back here.` |
| no shops found in area (`areaShopCount===0`) | `No shops found in this area` | `No shops are included for this area in the offline snapshot. Try a nearby town or district in Settings, then tick the shops you visit.` (reuses Phase-3 `StoreChooser` `EMPTY_HEADING`, its own `EMPTY_BODY` differs slightly — `…Try a nearby town or district, then tick…`; **use 04-UI-SPEC string for ShoppingList**) |
| no shops selected (`areaShopCount>0 && selectedCount===0`) | `No shops selected` | `Tick the shops you actually visit in Settings. We'll price your basket only from those shops, and no total is shown until at least one is selected.` |
| meal plan empty | `Your meal plan is empty` | `Generate a weekly meal plan first. There are no ingredients to price yet.` |
| unpriced group (not a full empty state) | `Not priced from your shops` | `These ingredients have no price at your selected shops or elsewhere in this area, so they are not in the total:` + ingredient list |
| defensive error (`role="alert"`; basket `null`; no heading in spec) | — | `We couldn't price your basket. Check your grocery area and selected shops in Settings, then try again.` (never raw exception text; mirrors `StoreChooser` `safeShops`→`role="alert"` + `cause instanceof Error…`; never crash) |

**Current `unpriced`** (lines 119-127) reword `Not priced in this district`→`Not priced from your shops`, body→
spec string, `aria-label="Unpriced ingredients"` keep; `className="card unpriced"`. The current test
`still shows a grand total when no store could be priced` (`tests/shoppinglist.test.tsx:183-188`) and
`reports unpriced...` are **revised** (no total in empty state; new copy; research Pitfall 5 + Wave-0).

**Estimate rendering (D-02/D-03/D-04 + 04-UI-SPEC "Estimate visual treatment", text-first, never color alone):**
estimated line `estimated=true` + `estimateSource`; append inline italic muted label
`estimated — average from your selected shops` (D-02 `'selected'`) / `estimated — average from shops in this
area` (D-03 `'area'`); `#f1f8e9` row tint; per-store `Includes estimated prices — see the labels on each line.`;
summary `Confirmed`/`Estimated` + `Estimated prices are included in the grand total.`; estimated in subtotals +
grand total; `round2`/`money` 2dp (RM 0.01); estimated NOT styled as a new palette; **label included in clipboard**;
keep verbatim `itemCode`/`item`/`unit`, `asOf`, CC BY 4.0. **Estimated amounts round to 2dp.**

**Error handling:** `basket===null`→`role="alert"` documented copy only; `role="status"` empty states; clipboard
fail-soft `role="status"`; never render raw exception; no total in empty state. **Validation:** rendering only;
`titleCaseLabel`; verbatim underneath; no `NaN` (money `toFixed(2)`; `round2` upstream); empty `stores` safe.
**No new props breaking existing tests** (additive optional). **No `useMemo` needed inside** (App derives).

**Testing** (`tests/shoppinglist.test.tsx`, lines 1-189; extend; additive fixture fields; `afterEach(cleanup +
vi.restoreAllMocks())`; `labelPattern`; `getByRole('article',{name})`; `within`; `getByRole('status')`;
clipboard `Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText}})`; `vi.spyOn(window,
'print')`; `queryAllByText`; `toHaveTextContent`; `toBeChecked` etc.):
- Keep provenance/copy/print/comma-spacing/`titleCaseLabel` tests + `CC BY 4.0` + `asText` parity; **add** estimated
  lines (label text + `#f1f8e9` class + per-store note + `Confirmed`/`Estimated`/`Grand total` + note + summary
  **after** stores + no total in empty + **label in clipboard** + breakdown in clipboard); per-store
  `Subtotal RM 0.00` for empty ticked store; `<article>`/`<h2>`; one section per ticked; no unselected; reword
  `Not priced from your shops`.
- **Four empty states** verbatim copy + `role="status"` + no total + no throw (`-t "no shops found"`,
  `-t "no shops selected"`, `-t "area"`, `-t "plan empty"`, `-t unpriced`, `-t error`, `-t estimated`, `-t summary`;
  research Wave-0). **Revise `still shows a grand total...`** → no total in empty state. `role="alert"` error
  test (no raw exception). Fixture `Basket` additive optional `estimated`/`estimateSource`/`confirmedTotal`/
  `estimatedTotal`.

---

### `src/styles.css` (config, n/a)

**Analog:** `src/styles.css` (self). **Style:** plain CSS, no preprocessor/framework; hardcoded hex; existing
tokens; spacing multiples of 4 (xs4/sm8/md16/lg24/xl32/2xl48/3xl64; retained 12px grid; 8px control pad; 16px
`.basket-table`; 44px touch; `18rem` list cap); body `#e8f5e9`, surfaces `#ffffff` + border `#c8e6c9`, accent
`#1b5e20`, destructive `#b71c1c`, focus `#ff8f00` 3px + 2px offset, muted `#436b47`, **no new palette; no new
token; no legacy warning `#fff8e1`/`#ef6c00` for estimates**; `:root` system-ui; `*` `box-sizing`. Print rules
`@media print` (`.store-card`, `.list-actions`,`.copy-status`,`#root>*`…) unchanged.

**Reuse (no new component; research + UI-SPEC):** `.card`, `.store-list`, `.store-card`, `.store-card h2`,
`.source-note`/`.store-meta`/`.store-address`/`.price-date`, `.table-scroll`, `.basket-table`, `.subtotal`,
`.list-summary`, `.grand-total`, `.as-of`, `.copy-status`, `.attribution`, `.list-actions`, `.unpriced`,
`.ingredient`, `.provenance`. Existing `#f1f8e9` usage (e.g. `.basket-table th`, `aria-pressed`, …).

**Current relevant rules (lines verified):**
```css
.list-summary { display:flex; flex-wrap:wrap; justify-content:space-between; gap:.5rem 1rem; align-items:baseline; }  /* 368-374; currently BEFORE stores -> keep class; place after */
.grand-total { font-size:1.3rem; font-weight:700; margin:.5rem 0; }                                                  /* 376-380; #1b5e20 inherited; LAST; 24px above -> margin-top:24px on grand-total/summary */
.as-of, .copy-status, .attribution { font-size:.9rem; margin:.5rem 0; }                                               /* 382-387 */
.store-card h2 { margin-top:0; }                                                                                      /* 389-391 */
.table-scroll { overflow-x:auto; margin:.75rem 0; }                                                                   /* 393-396 */
.basket-table { width:100%; border-collapse:collapse; font-size:.95rem; }                                             /* 398-430; th/td border #c8e6c9; th bg #f1f8e9; td nth-child(n+3) nowrap */
.subtotal { font-weight:700; text-align:right; margin:.5rem 0 0; }                                                    /* 475-479 */
.list-actions { display:flex; flex-wrap:wrap; gap:.5rem; margin:1rem 0; }                                             /* 481-486 */
.unpriced { border-left:4px solid #ef6c00; background:#fff8e1; padding:.75rem 1rem; border-radius:6px; }              /* 303-311; +.unpriced ul/li 338-347; UNCHANGED; NOT estimate styling */
.ingredient { display:block; font-size:.8rem; color:#436b47; }                                                        /* 469-473; muted; model for estimate label */
```
**Phase-4 additions (prescriptive; no new palette; reuse tokens; print-friendly):**
```css
/* estimated row tint + text-first italic muted label (14px/400 ~.9rem; #436b47; no accent for estimates) */
.basket-table tr.estimated { background:#f1f8e9; }            /* or `.estimated` on <tr>; `#f1f8e9` existing shade */
.estimate-label { font-size:.9rem; font-weight:400; font-style:italic; color:#436b47; display:block; }  /* 14px/400 italic muted; NEW class reusing token */
/* per-store estimate note `.estimate-note`, summary `.summary-*` reuse `.list-summary`; `.grand-total` last; 24px above; */
/* confirmed/estimated `.list-summary` `<p>`s 14px/600 label + 16px/600 figure; `.grand-total` 1.3rem/700 #1b5e20; no other 700 added; */
```
Typography caps: body 16px/400, label 14px/600, heading 20px/600, display 26px/600; only inherited `.grand-total`
700 + `.subtotal` existing; store name 16px/600; address/`asOf`/estimate notes 14px/400; summary 14px/600 + 16px/600.
**Summary move** is a DOM reorder in `ShoppingList`; CSS `.list-summary` retained; **24px above grand total; last**;
gap between summary and store list 24px. No `overflow-wrap:anywhere` regression (long premise/address/item wrap);
`.table-scroll` `overflow-x:auto`. **No new dependency; no CSS framework; `@media print` keep.** (`tests/contrast.test.ts`
exists — keep contrast; `#1b5e20` on `#f1f8e9` 7.25:1; estimate `#436b47` muted; `#b71c1c` alert only.)

**Error handling/validation:** none. **Testing:** `tests/contrast.test.ts` + `tests/coverage.test.ts` +
`tests/smoke.test.ts` keep green; no new test required but full suite `npm test`. **No new file.**

---

### `tests/basket.test.ts` (test, transform) → see `src/lib/basket.ts` **Testing**
### `tests/shoppinglist.test.tsx` (test, event-driven) → see `src/components/ShoppingList.tsx` **Testing**
### `tests/app.test.tsx` (test, event-driven) → see `src/App.tsx` **Testing**

**Shared test conventions across all three** (verified in current files + research baseline 24 files / 209 tests
green; `npm test`=`vitest run`; `npm run build`=`tsc -b && vite build` strict; `npx vitest run tests/basket.test.ts
tests/shoppinglist.test.tsx tests/app.test.tsx` quick; full `npm test` + `npm run build` phase gate; **no new test
file strictly required**, extend existing; `tests/setup.ts` `@testing-library/jest-dom/vitest`; `vitest/globals`;
jsdom): explicit `import { describe, it, expect, vi, afterEach } from 'vitest'`; header comment; `import type`
separate; derive fixtures from committed snapshot; `as const`; `toBeCloseTo(…,2)`/`toEqual`/`toMatchObject`/
`toContain`/`not.toContain`; real alias codes; `role` queries; `getByText`/`getByRole`/`queryByRole`/
`queryAllByText`; `userEvent.setup()`. Baseline must stay green; contract changes together (D-01). 

---

## Shared Patterns

### Domain core: pure, synchronous, no React/DOM (`src/lib/`)
**Source:** `src/lib/basket.ts`, `src/lib/shops.ts`, `src/lib/catalog.ts`, `src/lib/types.ts`, `src/lib/packs.ts`,
`src/lib/nutrition.ts`, `src/lib/display.ts`.
**Apply to:** `basket.ts`, `types.ts`, reused `shops.ts`. No new dependency; no runtime fetch; no async; no
side effects; explicit return types; `??`/`?.`/`!`; `as` only for known casts; no `eval`; verbatim keys; throw
`new Error(...)` for domain validation; `null`-skip for unparseable. Static JSON imports only (`prices.json`,
`areas.json` committed; integer-sen decoded in `price-data.ts`; no data-pipeline change; snapshot ~2MB; no new
generated data).

### Selected-store pool + never widen (D-01; BASKET-01 crit 1&4; research Pitfall 1 + anti-patterns)
**Source:** `src/lib/shops.ts` (`shopsForCodes` 27-37 skip-unknown + dedup + "empty input … never widen to a
nationwide catalog"; `shopsForArea` 45-55 verbatim `areas.json` key; no nationwide widening; Phase-3 D-01/D-03/
D-04/D-08; `src/components/StoreChooser.tsx`; `src/components/Settings.tsx` `selectArea`→`onSelectionChange([])`).
**Apply to:** `basket.ts`, `App.tsx`. Pool = `shopsForCodes(selectedCodes) ∩ areaShops`. `catalog.premises`
(widened by `districtCatalog`, `src/lib/catalog.ts:57-124`) NOT used for basket. Empty selection → empty basket,
not default-all. No app-added stores; no unselected section; **drop `bestSingle`/`bestPair`/`MIXED_DISCOUNT`**
under user-selected pricing. Catalog retained for meal-plan + `sourceNote`. `unpriced` computed after the
D-02→D-03 ladder (Pitfall 7): unticked-but-area-stocking ⇒ area-estimated, not unpriced; `unpriced` only when
nothing in selected ∪ area stocks it. `stores ⊆ selectedShops`; seed every ticked; `RM 0.00` empty ticked.

### Estimate ladder + arithmetic (D-02/D-03/D-04; BASKET-01; research "chosen pricing model" + "Estimate mechanics")
**Source:** `src/lib/basket.ts` `bestChoice`/`candidateFor`/`round2`; `src/data/item-aliases.ts`; `src/lib/packs.ts`.
**Apply to:** `basket.ts`. Confirmed = cheapest ticked `choiceAt`, once, `estimated=false`. Estimated =
`estimateSource` `'selected'`(D-02)/`'area'`(D-03); order D-02→D-03; **pack-average per identical `itemCode+unit+
grams`, mean `price`, verbatim fields, `bestChoice` over averaged pool; `packGrams!=null`; `round2`; no invent;
no new store section; one ticked host (deterministic); X once.** `estimated`/`estimateSource` additive optional;
`confirmedTotal`/`estimatedTotal`. Invariants `Σsubtotals=grand`, `confirmed+estimated=grand`, `round2`, no
`NaN`, no negative, empty-safe, `unpriced` sorted-unique, estimated in subtotals+grand AND split. Labels
(verbatim): `estimated — average from your selected shops`, `estimated — average from shops in this area`.
Copy `Confirmed`/`Estimated`/`Grand total`, `Estimated prices are included in the grand total.`, per-store
`Includes estimated prices — see the labels on each line.`. **D-02 reconciliation (research A1):** literal
per-lacking-shop extra line not rendered (contradicts locked `Σ` invariants); collapses to confirmed
assignment to a stocking shop; `'selected'` type+label retained; flagged open question for user/planner.

### Recompute isolation (D-07; BASKET-01 crit 5; research Pitfalls 1/2/3 + Approach B)
**Source:** `src/App.tsx` (`useState`, `useMemo`, `setSelectedCodes`, `handlePlanChange`, `handleSettingsChange`,
`persist`, `planVersion`, `EMPTY_CHEAT_LOG`, `regenerates`; `src/components/Settings.tsx` `selectArea`; `WeekPlan.tsx`).
**Apply to:** `App.tsx`. Selection change = `setSelectedCodes` ONLY; recompute ONLY basket; `plan`, `cheatDay`,
`cheatLog`, `planVersion`, `AppState`, storage untouched; no `persist`/`saveState`/`setItem`; no Settings
`Dialog`; no `planVersion` bump; no localStorage; **derive `basket` in render/`useMemo`; never read `selectedCodes`
synchronously after `onSelectionChange`**; no `handleSettingsChange` basket rebuild; render derived; persisted
`basket` schema-compat only; no stale persisted total; no `selectedCodes` persisted; `STATE_VERSION=2`.
Area change clears selection + filters stale codes to current `areaShops`. No change to `handlePlanChange`
plan/cheat behavior. `handlePlanChange` keeps remount `key={cheatDay-planVersion}`. (`WeekPlan` per-keystroke
`onChange` recompute is pure/equal-output.)

### Persistence schema stays put (Pitfall 8; Phase-3 locks)
**Source:** `src/lib/storage.ts` (`STATE_VERSION=2`, `STORAGE_KEY`, `AppState`, `isBasket` shallow
`stores`/`unpriced`/`grandTotal`/`sourceNote`, `saveState`, `loadState`, `migrateLegacy`, `isAppState`,
`isSelectedArea`, `Number.isFinite`, cause-chaining, silent `null`). **Apply to:** `basket.ts`, `types.ts`, `App.tsx`.
**No version bump; no new persisted key; no `selectedCodes`; no required `Basket`/`BasketLine` field; no
`isBasket` change; additive OPTIONAL only; `STATE_VERSION` test pins 2; `isBasket` fixtures stay valid.**
Selection ephemeral; no `localStorage`; no `SelectedArea` new field; no `area` schema change.

### Empty / missing / error states (D-05; BASKET-02; research Pitfall 5 + UI-SPEC ordering; no misleading total)
**Source:** `src/components/ShoppingList.tsx`; `src/components/StoreChooser.tsx` (`safeShops`, `EMPTY_HEADING`,
`EMPTY_BODY`, `ERROR_COPY`, `role="alert"`, `role="status"`); `src/components/Onboarding.tsx`;
`src/components/Settings.tsx`; `src/components/WeekPlan.tsx`. **Apply to:** `ShoppingList.tsx`, `App.tsx`.
`role="status"` empty/unpriced/copy; `role="alert"` defensive error + storage error. **Ordering:** (1) error;
(2) no area; (3) no shops found; (4) no shops selected; (5) meal plan empty; (6) render; `unpriced` + summary
when populated. **No total in any empty state; `Grand total` only when populated; no silent add; no crash; no
raw exception; no `Grand total: RM 0.00` misleading.** `purchaseGrams` throw → caught → `role="alert"`.
**`unpriced`** group `Not priced from your shops`, not in total, not silently priced; sorted unique. **Verbatim
copy** (04-UI-SPEC §Copywriting Contract, research "Required copy strings"): strings listed under
`ShoppingList`. **no `dialog` for shop-only changes.** `role` on `<p>`; `<h2>`/`<h3>` structure kept.
`money`/`round2` → never `NaN`; empty `stores` safe.

### Title-casing at display boundary; verbatim snapshot
**Source:** `src/lib/display.ts` `titleCaseLabel` (comma→`, `, lowercase + first-char-upper, idempotent,
no-op w/o uppercase); used in `ShoppingList`, `StoreChooser`, `Settings`, `WeekPlan`, clipboard. **Apply to:**
`ShoppingList`, `App`. Snapshot `premise`/`address`/`item`/`unit`/`itemCode`/`asOf` verbatim underneath; `asOf`
never fabricated; pack `line.unit` verbatim; **estimate keeps verbatim real `itemCode`/`item`/`unit` + `asOf`;
no invented unit/code; no new palette.** No mutation of source data; no `dangerouslySetInnerHTML`; React escapes;
clipboard plain text == screen.

### Provenance preserved (BASKET-01 crit 3; research Pitfall 6 + AGENTS attribution)
**Source:** `src/components/ShoppingList.tsx`; `src/lib/catalog.ts` (`note`, `NO_DATA_NOTE`, `Prices from …`);
`src/lib/price-data.ts` (`meta.license`, `meta.sourceUrls`, `meta.generatedAt`, `meta.sourceDates`);
`src/data/generated/prices.json`. **Apply to:** `ShoppingList`, `basket`. Keep `Print list`/`Copy list`;
`.table-scroll`; pack `line.unit`; `Price date: {asOf}`; `Prices as of {dates}`/`Price date unavailable`;
`Catalog source`; `sourceNote=catalog.note` verbatim (don't claim basket-pool from `catalog.note`, honesty);
`Price data: {license}`; **CC BY 4.0 — data.gov.my PriceCatcher (Jabatan Perangkaan Malaysia)** in UI + README
(not dropped); `asOf` `2026-11-25`-style; `Price date unavailable`/`unknown` handled; estimate provenance not
weakened; **asText includes new estimate labels + breakdown.** README attribution unchanged.

### Rounding + money
**Source:** `src/lib/basket.ts` `round2` (`Math.round((v+Number.EPSILON)*100)/100`, `EPSILON=1e-9`);
`src/components/ShoppingList.tsx` `money` (`RM …toFixed(2)`); integer-sen `src/lib/price-data.ts`.
**Apply to:** `basket`, `ShoppingList`. `round2` **everywhere** incl. estimated; `lineTotal=round2(qty*price)`;
`subtotal=round2(Σ)`; `grandTotal=round2(Σsubtotal)`; `confirmed/estimated round2`; grand rounds last; no `NaN`;
no negative; 2dp RM 0.01; estimated averages 2dp; integer-sen upstream; avoid float drift. (UI-SPEC + research.)

### Pack selection + coverage (unchanged proven core; BASKET-01; blocker #1 settled)
**Source:** `src/lib/basket.ts` `collectNeeds`/`collectOffers`/`bestChoice`/`candidateFor`; `src/lib/packs.ts`
`packGrams`→`null`; `src/data/item-aliases.ts` `ITEM_ALIASES`/`ALIAS_GRAMS_PER_UNIT`; `src/lib/nutrition.ts`
`purchaseGrams`/`gramsForUnit`. **Apply to:** `basket`. `ITEM_ALIASES`-only; `packGrams===null` skip+`unpriced`;
`purchaseGrams` yield (`purchaseGramsPerGram`); smallest-covering→min-surplus→fewer→cheapest→`cheaper`; per-store
independent; `candidateFor` restricted to ticked; `unpriced` after ladder; **no silent add.** `purchaseGrams`
throws → caught upstream. Unparseable units NOT errors. Verified restricted pools correct; `tofu` unpriced
example; rice `purchaseGramsPerGram=0.4`; `ITEM_ALIASES.rice` multi-code single-pack-size. 

### Error handling conventions
**Source:** `src/lib/nutrition.ts` (`throw new Error('No nutrition entry for ingredient: …')`); `src/lib/packs.ts`
(`null`); `src/lib/storage.ts` (`throw new Error('Could not save…',{cause})`, `QuotaExceededError`/22,
silent `null`, `cause` chaining); `src/App.tsx` `persist` + `saveError`; `src/components/Onboarding.tsx`;
`src/components/Settings.tsx`; `src/components/StoreChooser.tsx` `safeShops`; `src/components/ShoppingList.tsx`
`copyList`. **Apply to:** all. Domain validation `new Error(field…)`; missing lookup throws; `purchaseGrams`
→ caught at App; **unparseable pack → `null`→skip+report, not error**; `shopsForCodes` skip-unknown; **UI
normalizes `cause instanceof Error ? cause.message : String(cause)`**; expected `catch {}`+comment; **fail-soft**
clipboard + storage; basket error → documented `role="alert"`, **never raw exception text**; no
`dangerouslySetInnerHTML`; `role="status"`/`role="alert"`; `loadState` silent reset. `round2`/`Number.isFinite`.

### No auth / no persistence change (offline; Phase-4)
**Source:** AGENTS.md; `src/lib/storage.ts`. No accounts; single `localStorage['meal-planner']` v2 via
`saveState` only; `loadState`; `STORAGE_KEY`; `STATE_VERSION=2`; `isAppState`; selection ephemeral; `persist`
not called on selection; no new key; no `eval`; no `dangerouslySetInnerHTML`; no network; no new dependency.
**No `Context`/`Router`/`Redux`/`React Query`; no state library; no server; no CRUD/route/middleware; no
streaming/pub-sub; no file-I/O in app code** (build-time pipeline `scripts/refresh-data.mjs` unchanged; not in scope).

### Styling conventions
**Source:** `src/styles.css`. No preprocessor/framework; plain CSS; existing tokens; no new palette; `#f1f8e9`
estimate tint; italic `.estimate-label` `#436b47` `.9rem`; `#1b5e20`; `#ff8f00`; `#436b47`; `#b71c1c`; `#c8e6c9`;
`.card`; `.store-list`; `.store-card`; `.list-summary`; `.grand-total`; `.subtotal`; `.unpriced`; `.table-scroll`;
`.basket-table`; `.as-of`; `.attribution`; `.source-note`; `.list-actions`; `.ingredient`; `.provenance`;
`.table-scroll` `overflow-x:auto`; `overflow-wrap:anywhere`; spacing scale; `@media print`. (`tests/contrast.test.ts`.)

### Naming / style conventions (AGENTS + `.planning/codebase/CONVENTIONS.md`)
**Source:** AGENTS.md. PascalCase `.tsx`; camelCase `.ts`; `import type`; relative; verb-first; `handle*`/`on*`;
`is*`; UPPER_SNAKE; `*Props`; `as const`; two-space single-quote semicolons trailing `===` JSX-double-quotes
≤100; explicit return types; `??`/`?.`/`!`; no lint; `role`. Keep `buildBasket`, `collectNeeds`, `collectOffers`,
`bestChoice`, `candidateFor`, `round2`, `EPSILON`, `money`, `asText`, `titleCaseLabel`, `shopsForCodes`,
`shopsForArea`, `STORAGE_KEY`, `STATE_VERSION`, `EMPTY_CHEAT_LOG`, `ShoppingListProps`, `persist`, `setSelectedCodes`.
**`MIXED_DISCOUNT` removed** under Phase-4 user-selected pricing (research; AGENTS lists it existing — flag).

---

## No Analog Found

**None.** This phase creates **no new source file** and **no new test file**; every file in **File
Classification** already exists (research "no new component file / no new dependency / no new files strictly
required / no new runtime dependency; `STATE_VERSION` stays 2"). The closest analog for each modified file is
the file itself (**exact**); cross-cutting concerns are sourced from real tracked analogs above (not
research pseudo-code; research's skeletons are explicitly marked "NEW recommendations; locked contract names
retained" and defer to real codebase analogs).

The only genuinely **new** symbols are additive and have **no pre-existing identical analog** (closest listed):
| New symbol | Kind | Closest analog | Reason |
|------------|------|----------------|--------|
| `EstimateSource = 'selected' \| 'area'` | type | `WeekPlanStatus`/`AreaKind` closed string unions (`src/lib/types.ts`) | no estimate type exists; additive closed union |
| `BasketLine.estimated?`, `BasketLine.estimateSource?`, `Basket.confirmedTotal?`, `Basket.estimatedTotal?` | optional fields | existing `BasketLine`/`Basket` + `isBasket` shallow (`src/lib/types.ts`, `src/lib/storage.ts`) | no analog; additive optional, no break |
| `buildBasket(plan, catalog, selectedCodes, areaShops)` 4-arg | signature | current `buildBasket(plan, catalog)` (`src/lib/basket.ts:208`) | no 4-arg variant; additive; reuse `shopsForCodes`/`shopsForArea` |
| pack-averaging estimate layer | logic | `bestChoice` + `collectOffers` (`src/lib/basket.ts`); `round2` | no estimate layer exists; reuse real packs; no invent |
| `.estimated` / `.estimate-label` CSS | class | `.ingredient` muted `#436b47` + `#f1f8e9` usage (`src/styles.css`) | no estimate class; reuse token; no new palette |
| `.list-summary` reorder after stores | DOM order | `.list-summary`/`.grand-total` currently before stores (`src/components/ShoppingList.tsx:68-75`) | no reorder analog; CSS class retained |
| ordered empty states + `role="status"`/`role="alert"` in `ShoppingList` | rendering | `src/components/StoreChooser.tsx` `safeShops`/`EMPTY_*`; `Onboarding`/`Settings` `role="alert"`; `WeekPlan` `role="status"` | no basket empty-state analog; reuse patterns + verbatim UI-SPEC copy |
| `useMemo`-derived `basket` | React | current `useState` + recompute-in-handlers (`src/App.tsx`) | no derived-basket analog; recommended Approach B; no state lib |

---

## Metadata

**Analog search scope:** `src/` (`src/lib`, `src/components`, `src/data`, `src/App.tsx`, `src/styles.css`),
`tests/`, `.planning/` (CONTEXT/RESEARCH/UI-SPEC + Phase-3 carried-forward), `AGENTS.md`,
`.planning/codebase/{STRUCTURE,CONVENTIONS}.md`. Pure synchronous domain + hand-authored React; no
controllers/routes/middleware/CRUD/streaming/pub-sub; nothing to widen search (stopped at strong matches).
**Files scanned:** full reads of `src/lib/basket.ts` (287), `src/lib/types.ts` (224), `src/App.tsx` (120),
`src/components/ShoppingList.tsx` (144), `src/lib/shops.ts` (55), `src/lib/display.ts` (26),
`src/components/StoreChooser.tsx` (105), `src/lib/storage.ts` (179), `src/lib/packs.ts` (53),
`src/lib/nutrition.ts`, `src/lib/catalog.ts` (124; key parts), `src/styles.css` (relevant sections),
`tests/basket.test.ts` (286), `tests/shoppinglist.test.tsx` (189), `tests/app.test.tsx` (260); research-verified
list in 04-RESEARCH.md. No >2,000-line analog required grep-targeted reads.
**Tracked-source gate (#3645):** all named analogs `git ls-files`-verified tracked; no gitignored mirrors;
no nested submodules. **Pattern extraction date:** 2026-12-01. **Baseline:** `npm test` 24 files / 209 tests
green; `npm run build` `tsc -b && vite build` strict (research-verified; not re-run here — read-only mapping).
**Project skills:** none (`.claude/skills`/`.agents/skills` absent; AGENTS `GSD:skills` "No project skills found";
`gsd-pattern-mapper` `skill: deny`; no `agent-skills-bootstrap` skill present).
**Locked inputs honored:** CONTEXT.md D-01..D-07; approved 04-UI-SPEC; Phase-3 D-01/D-03/D-04/D-08 + 03-UI-SPEC;
`round2`; no new dependency; no runtime fetch; no `dangerouslySetInnerHTML`; CC BY 4.0; `STATE_VERSION=2`;
`isBasket`; `role="status"`/`role="alert"`; `titleCaseLabel`; verbatim provenance; `MIXED_DISCOUNT` removal
flagged; research **D-02 reconciliation (A1)** + **store-count policy (A2)** + A3–A7 + Open Questions surfaced
for planner, not silently resolved.
