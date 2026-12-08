import { ITEM_ALIASES } from '../data/item-aliases';
import { nutrition } from '../data/nutrition';
import { aggregateWeekIngredients } from './ingredients';
import { purchaseGrams } from './nutrition';
import { packGrams } from './packs';
import type {
  AggregatedIngredient,
} from './ingredients';
import type {
  Basket, BasketLine, DistrictCatalog, EstimateSource, PremisePrice, StoreBasket, WeekPlan,
} from './types';

interface Offer {
  code: number;
  item: string;
  unit: string;
  price: number;
  grams: number;
}

interface Choice {
  lines: BasketLine[];
  total: number;
}

interface Assignment {
  storeIndex: number;
  choice: Choice;
}

interface Candidate {
  total: number;
  assignments: Map<string, Assignment>;
}

const EPSILON = 1e-9;

/** Minimum spend to cover a requirement; the last pack may exceed it. */
function lowestSpend(name: string, offers: Offer[], need: number): Choice | null {
  if (!offers.length || need <= 0) return null;
  const prices = offers.map(o => Math.round(100 * o.price));
  // Work in integral sen rather than integral grams: listed pack weights may
  // be fractional. For each spend, track the maximum attainable weight.
  const free = offers.find((_, i) => prices[i] === 0);
  if (free) return choiceFrom(name, Array(Math.ceil(need / free.grams)).fill(free), 0);
  const limit = Math.min(...offers.map((o, i) => Math.ceil(need / o.grams) * prices[i]));
  const weight = new Float64Array(limit + 1).fill(-Infinity);
  weight[0] = 0;
  const picks = new Int32Array(limit + 1);
  for (let spend = 1; spend <= limit; spend++) {
    for (let i = 0; i < offers.length; i++) {
      if (prices[i] > spend) continue;
      const grams = offers[i].grams + weight[spend - prices[i]];
      if (grams > weight[spend]) {
        weight[spend] = grams;
        picks[spend] = i;
      }
    }
    if (weight[spend] + EPSILON >= need) {
      const packs: Offer[] = [];
      for (let n = spend; n > 0; n -= prices[picks[n]]) packs.push(offers[picks[n]]);
      return choiceFrom(name, packs, spend / 100);
    }
  }
  return null;
}

export interface BasketComparison {
  needs: Map<string, number>;
  unknown: Set<string>;
  unmapped: string[];
  singles: {
    shop: PremisePrice;
    lines: BasketLine[];
    missing: string[];
    subtotal: number;
  }[];
  split: { shop: PremisePrice; lines: BasketLine[]; subtotal: number }[];
  missing: string[];
  splitTotal: number;
  cheapest: {
    shop: PremisePrice;
    lines: BasketLine[];
    missing: string[];
    subtotal: number;
  } | null;
  savings: number | null;
}

const aggregateGrams = (ingredient: AggregatedIngredient): number | null => {
  if (ingredient.unitConflict) return null;
  if (ingredient.unit === 'g') return ingredient.quantity;
  if (ingredient.unit === 'kg') return ingredient.quantity * 1000;
  return null;
};

function compareAggregatedBaskets(
  ingredients: readonly AggregatedIngredient[],
  selected: PremisePrice[],
): BasketComparison {
  const needs = new Map<string, number>();
  const unknown = new Set<string>();
  const unmapped = new Set<string>();
  for (const ingredient of ingredients) {
    const name = ingredient.name.trim().toLowerCase();
    const grams = aggregateGrams(ingredient);
    if (grams === null || !Object.hasOwn(nutrition, name)) {
      unknown.add(name);
      unmapped.add(name);
      continue;
    }
    needs.set(name, (needs.get(name) ?? 0) + purchaseGrams(name, grams));
  }
  const offers = collectOffers(selected, needs);
  const singles = selected.map(shop => ({
    shop, lines: [] as BasketLine[], missing: [] as string[], subtotal: 0,
  }));
  const split = selected.map(shop => ({ shop, lines: [] as BasketLine[], subtotal: 0 }));
  const missing: string[] = [...unknown];
  for (const store of singles) store.missing.push(...unknown);
  for (const [name, grams] of needs) {
    let best: Assignment | null = null;
    for (const [i, store] of singles.entries()) {
      const choice = unknown.has(name) ? null : lowestSpend(name, offers[i].get(name) ?? [], grams);
      if (!choice) { store.missing.push(name); continue; }
      store.lines.push(...choice.lines);
      store.subtotal = round2(store.subtotal + choice.total);
      if (!best ||
          choice.total < best.choice.total - EPSILON ||
          (Math.abs(choice.total - best.choice.total) <= EPSILON &&
            store.shop.premiseCode < singles[best.storeIndex].shop.premiseCode)) {
        best = { storeIndex: i, choice };
      }
    }
    if (best) {
      const store = split[best.storeIndex];
      store.lines.push(...best.choice.lines);
      store.subtotal = round2(store.subtotal + best.choice.total);
    } else {
      missing.push(name);
      unmapped.add(name);
    }
  }
  const cheapest = singles.filter(s => needs.size && !s.missing.length)
    .sort((a, b) => a.subtotal - b.subtotal || a.shop.premiseCode - b.shop.premiseCode)[0] ?? null;
  const splitTotal = round2(split.reduce((n, s) => n + s.subtotal, 0));
  return { needs, unknown, unmapped: [...unmapped].sort(), singles,
    split: split.filter(s => s.lines.length), missing, splitTotal, cheapest,
    savings: cheapest && !missing.length ? round2(cheapest.subtotal - splitTotal) : null };
}

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/** Schema-compatible empty basket: never a misleading total and never a thrown error. */
function emptyBasket(sourceNote: string): Basket {
  return {
    stores: [],
    grandTotal: 0,
    unpriced: [],
    confirmedTotal: 0,
    estimatedTotal: 0,
    sourceNote,
  };
}

export function compareBaskets(plan: WeekPlan, selected: PremisePrice[]): BasketComparison {
  return compareAggregatedBaskets(aggregateWeekIngredients(plan), selected);
}

/** Ingredient grams summed over the whole week for the persisted basket flow. */
function recipeAmounts(plan: WeekPlan): Map<string, number> {
  const needs = new Map<string, number>();
  for (const day of plan.days) {
    for (const meal of day.meals) {
      for (const ingredient of meal.ingredients) {
        needs.set(
          ingredient.name,
          (needs.get(ingredient.name) ?? 0) + ingredient.grams,
        );
      }
    }
  }
  return needs;
}

export function collectNeeds(plan: WeekPlan): Map<string, number> {
  const needs = recipeAmounts(plan);
  for (const [name, grams] of needs) needs.set(name, purchaseGrams(name, grams));
  return needs;
}

/** Usable packs per ingredient per premise, using only ITEM_ALIASES codes. */
function collectOffers(premises: PremisePrice[], needs: Map<string, number>): Map<string, Offer[]>[] {
  const namesByCode = new Map<number, string[]>();
  for (const name of needs.keys()) {
    for (const code of ITEM_ALIASES[name] ?? []) {
      const names = namesByCode.get(code) ?? [];
      names.push(name);
      namesByCode.set(code, names);
    }
  }

  const gramsCache = new Map<string, number | null>();
  return premises.map(premise => {
    const offers = new Map<string, Offer[]>();
    for (const record of premise.items) {
      for (const name of namesByCode.get(record.itemCode) ?? []) {
        const cacheKey = `${name}\u0000${record.unit}`;
        let grams = gramsCache.get(cacheKey);
        if (grams === undefined) {
          grams = packGrams(name, record.unit);
          gramsCache.set(cacheKey, grams);
        }
        if (grams === null) continue;
        const list = offers.get(name) ?? [];
        list.push({
          code: record.itemCode,
          item: record.item,
          unit: record.unit,
          price: record.price,
          grams,
        });
        offers.set(name, list);
      }
    }
    for (const list of offers.values()) {
      list.sort((a, b) => a.price - b.price || a.grams - b.grams || a.code - b.code);
    }
    return offers;
  });
}

function makeLines(name: string, picks: Offer[]): BasketLine[] {
  const grouped = new Map<string, { offer: Offer; qty: number }>();
  for (const offer of picks) {
    const key = `${offer.code}:${offer.unit}:${offer.price}`;
    const entry = grouped.get(key);
    if (entry) entry.qty += 1;
    else grouped.set(key, { offer, qty: 1 });
  }
  return [...grouped.values()]
    .sort((a, b) => b.offer.grams - a.offer.grams || a.offer.code - b.offer.code)
    .map(({ offer, qty }) => ({
      itemCode: offer.code,
      item: offer.item,
      unit: offer.unit,
      qty,
      unitPrice: offer.price,
      lineTotal: round2(qty * offer.price),
      ingredient: name,
    }));
}

function choiceFrom(name: string, picks: Offer[], cost: number): Choice {
  return { lines: makeLines(name, picks), total: round2(cost) };
}

function cheaper(a: Offer, b: Offer): boolean {
  return a.price < b.price || (a.price === b.price && a.code < b.code);
}

/**
 * Smallest single pack covering the need; otherwise the combination with the
 * least surplus, then the fewest packs, then the lowest cost. Within a pack
 * size the cheapest item code wins.
 */
function bestChoice(name: string, offers: Offer[], need: number): Choice | null {
  if (offers.length === 0 || need <= 0) return null;

  const covering = offers.filter(offer => offer.grams >= need);
  if (covering.length > 0) {
    const best = covering.reduce((current, offer) =>
      offer.grams < current.grams ||
      (offer.grams === current.grams && cheaper(offer, current)) ? offer : current);
    return choiceFrom(name, [best], best.price);
  }

  const cheapestBySize = new Map<number, Offer>();
  for (const offer of offers) {
    const current = cheapestBySize.get(offer.grams);
    if (!current || cheaper(offer, current)) cheapestBySize.set(offer.grams, offer);
  }
  const sizes = [...cheapestBySize.values()]
    .sort((a, b) => a.grams - b.grams || a.code - b.code);
  const maxGrams = sizes[sizes.length - 1].grams;
  // An optimal combination never overshoots by a whole pack: dropping that
  // pack would keep the need covered with less surplus.
  const cap = need + maxGrams;

  interface State { packs: number; cost: number; picks: Offer[] }
  const dp: (State | null)[] = Array.from({ length: cap + 1 }, () => null);
  dp[0] = { packs: 0, cost: 0, picks: [] };
  for (let total = 0; total <= cap; total++) {
    const current = dp[total];
    if (!current) continue;
    for (const offer of sizes) {
      const next = total + offer.grams;
      if (next > cap) continue;
      const candidate: State = {
        packs: current.packs + 1,
        cost: round2(current.cost + offer.price),
        picks: [...current.picks, offer],
      };
      const existing = dp[next];
      if (!existing || candidate.packs < existing.packs ||
          (candidate.packs === existing.packs && candidate.cost < existing.cost)) {
        dp[next] = candidate;
      }
    }
  }

  let bestTotal = -1;
  for (let total = need; total <= cap; total++) {
    if (!dp[total]) continue;
    if (bestTotal < 0 || total < bestTotal) bestTotal = total;
  }
  if (bestTotal < 0) return null;
  const best = dp[bestTotal]!;
  return choiceFrom(name, best.picks, best.cost);
}

/**
 * Greedy full-coverage candidate over the given premises: every ingredient is
 * assigned to the store with the cheaper usable pack. A missing ingredient
 * invalidates the whole candidate.
 */
function candidateFor(
  indices: number[],
  needs: Map<string, number>,
  choices: Map<string, (Choice | null)[]>,
): Candidate | null {
  const assignments = new Map<string, Assignment>();
  let total = 0;
  for (const name of needs.keys()) {
    let best: Assignment | null = null;
    for (const index of indices) {
      const choice = choices.get(name)?.[index] ?? null;
      if (!choice) continue;
      if (!best || choice.total < best.choice.total - EPSILON) best = { storeIndex: index, choice };
    }
    if (!best) return null;
    assignments.set(name, best);
    total += best.choice.total;
  }
  return { total: round2(total), assignments };
}

/**
 * Estimate averages are taken per identical real pack (itemCode + unit + item
 * + grams), never across mixed pack sizes. Prices come only from pool shops;
 * no pack, item code, unit or date is ever invented.
 */
function averagedOffers(name: string, pool: PremisePrice[], need: number): Offer[] {
  const offersByShop = collectOffers(pool, new Map([[name, need]]));
  const groups = new Map<string, { offer: Offer; total: number; count: number }>();
  for (const offers of offersByShop) {
    for (const offer of offers.get(name) ?? []) {
      const key = `${offer.code}\u0000${offer.unit}\u0000${offer.item}\u0000${offer.grams}`;
      const group = groups.get(key);
      if (group) {
        group.total += offer.price;
        group.count += 1;
      } else {
        groups.set(key, { offer, total: offer.price, count: 1 });
      }
    }
  }
  return [...groups.values()].map(({ offer, total, count }) => ({
    ...offer,
    price: round2(total / count),
  }));
}

function hasUsablePack(shop: PremisePrice, name: string, grams: number): boolean {
  const offers = collectOffers([shop], new Map([[name, grams]]));
  return (offers[0].get(name) ?? []).length > 0;
}

/**
 * Price the weekly basket from the ticked shops only (D-01). `catalog` supplies
 * provenance (sourceNote) and location, never the pricing pool. The pool is the
 * selected premise codes resolved against `areaShops` in selection order, with
 * unknown and stale (non-area) codes skipped and duplicates collapsed. Every
 * ticked shop is rendered, even with no assigned lines (D-06, RM 0.00).
 */
export function buildBasket(
  plan: WeekPlan,
  catalog: DistrictCatalog,
  selectedCodes: number[],
  areaShops: PremisePrice[],
): Basket {
  const needs = collectNeeds(plan); // throws on an unknown ingredient; caller catches
  const sourceNote = catalog.note;
  const byCode = new Map<number, PremisePrice>();
  for (const shop of areaShops) {
    if (!byCode.has(shop.premiseCode)) byCode.set(shop.premiseCode, shop);
  }
  const pool: PremisePrice[] = [];
  const seen = new Set<number>();
  for (const code of selectedCodes) {
    if (seen.has(code)) continue;
    const shop = byCode.get(code);
    if (!shop) continue;
    seen.add(code);
    pool.push(shop);
  }

  // D-05: an empty plan or an empty ticked pool is a no-total state, never
  // default-all and never a fallback to catalog.premises.
  if (needs.size === 0 || pool.length === 0) return emptyBasket(sourceNote);

  const offersByStore = collectOffers(pool, needs);
  const choices = new Map<string, (Choice | null)[]>();
  for (const [name, grams] of needs) {
    choices.set(name, pool.map((_, index) =>
      bestChoice(name, offersByStore[index].get(name) ?? [], grams)));
  }

  // Seed every ticked shop so a shop with no assigned lines still renders a
  // Subtotal: RM 0.00 section; no unselected shop is ever added (D-01, D-06).
  const stores: StoreBasket[] = pool.map(shop => ({
    premiseCode: shop.premiseCode,
    premise: shop.premise,
    address: shop.address,
    premiseType: shop.premiseType,
    asOf: shop.asOf,
    lines: [],
    subtotal: 0,
  }));

  // Confirmed (D-01): an ingredient is confirmed only when EVERY ticked shop
  // stocks it, then assigned once to the cheapest ticked stocker. A strict
  // subset of stockers is NOT confirmed — it falls through to the D-02
  // selected-source estimate below, counted once on one ticked host. There is
  // no second-store auto-add, no 5% discount and no app-added store.
  const confirmedNames = [...needs.keys()].filter(name =>
    (choices.get(name) ?? []).every(choice => choice !== null));
  const priceable = new Map(confirmedNames.map(name => [name, needs.get(name)!]));
  const chosen = candidateFor(pool.map((_, index) => index), priceable, choices);
  if (chosen) {
    for (const assignment of chosen.assignments.values()) {
      stores[assignment.storeIndex].lines.push(...assignment.choice.lines.map(line => ({
        ...line,
        estimated: false,
        estimateSource: null,
      })));
    }
  }

  const unpriced: string[] = [];
  for (const [name, grams] of needs) {
    if (confirmedNames.includes(name)) continue;
    // D-02 first: selected/ticked shops that stock the ingredient. This pool is
    // non-empty exactly when a strict subset of ticked shops stocks it (all of
    // them would have confirmed it above), so the selected-source estimate is
    // reachable from production code instead of being a dead branch.
    const selectedPool = pool.filter((_, index) =>
      (offersByStore[index].get(name) ?? []).length > 0);
    // D-03: all shops in the chosen area that stock it (may be unticked).
    const areaPool = areaShops.filter(shop => hasUsablePack(shop, name, grams));
    const estimatePool = selectedPool.length > 0 ? selectedPool : areaPool;
    const estimateSource: EstimateSource = selectedPool.length > 0 ? 'selected' : 'area';
    // No usable pack anywhere in selected ∪ area: report, never invent a price.
    if (estimatePool.length === 0) {
      unpriced.push(name);
      continue;
    }
    const choice = bestChoice(name, averagedOffers(name, estimatePool, grams), grams);
    if (!choice) {
      unpriced.push(name);
      continue;
    }
    // A3: one deterministic hosting ticked store; never a new store section.
    // The line keeps real pack/date fields and is labelled text-first in the UI.
    stores[0].lines.push(...choice.lines.map(line => ({
      ...line,
      estimated: true,
      estimateSource,
    })));
  }

  for (const store of stores) {
    store.subtotal = round2(store.lines.reduce((sum, line) => sum + line.lineTotal, 0));
  }
  const grandTotal = round2(stores.reduce((sum, store) => sum + store.subtotal, 0));
  const confirmedTotal = round2(stores.reduce((sum, store) =>
    sum + store.lines.reduce((lineSum, line) =>
      lineSum + (line.estimated ? 0 : line.lineTotal), 0), 0));
  const estimatedTotal = round2(stores.reduce((sum, store) =>
    sum + store.lines.reduce((lineSum, line) =>
      lineSum + (line.estimated ? line.lineTotal : 0), 0), 0));

  return {
    stores,
    grandTotal,
    unpriced: [...new Set(unpriced)].sort(),
    sourceNote,
    confirmedTotal,
    estimatedTotal,
  };
}

/** Persisted-basket compatibility wrapper: a pricing failure never throws. */
export function safeBasket(
  plan: WeekPlan,
  catalog: DistrictCatalog,
  selectedCodes: number[],
  areaShops: PremisePrice[],
): Basket {
  try {
    return buildBasket(plan, catalog, selectedCodes, areaShops);
  } catch {
    return emptyBasket(catalog.note);
  }
}
