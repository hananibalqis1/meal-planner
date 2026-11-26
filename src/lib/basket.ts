import { ITEM_ALIASES } from '../data/item-aliases';
import { gramsForUnit, purchaseGrams } from './nutrition';
import type {
  Basket, BasketLine, DistrictCatalog, PremisePrice, StoreBasket, WeekPlan,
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

const MIXED_DISCOUNT = 0.95; // a second store must save at least 5%
const EPSILON = 1e-9;

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Edible grams in one pack. Plain weights are parsed directly (including the
 * snapshot's '+- 500g' spelling); piece/volume units need a curated override.
 * Returns null for anything else so the caller can report it, never guess.
 */
function packGrams(name: string, unit: string): number | null {
  const weight = /^\s*(?:\+-\s*|±\s*)?(\d+(?:\.\d+)?)\s*(kg|g)\s*$/i.exec(unit);
  if (weight) {
    const grams = Number(weight[1]) * (weight[2].toLowerCase() === 'kg' ? 1000 : 1);
    return grams > 0 ? grams : null;
  }
  return gramsForUnit(name, unit);
}

/** Ingredient grams summed over the whole week, converted to purchase grams. */
function collectNeeds(plan: WeekPlan): Map<string, number> {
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
    return offers;
  });
}

function makeLines(name: string, picks: Offer[]): BasketLine[] {
  const grouped = new Map<number, { offer: Offer; qty: number }>();
  for (const offer of picks) {
    const entry = grouped.get(offer.code);
    if (entry) entry.qty += 1;
    else grouped.set(offer.code, { offer, qty: 1 });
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

/** Build the shopping basket: coverage first, then one-trip store comparison. */
export function buildBasket(plan: WeekPlan, catalog: DistrictCatalog): Basket {
  const needs = collectNeeds(plan);
  const premises = catalog.premises ?? [];
  const offersByStore = collectOffers(premises, needs);

  const choices = new Map<string, (Choice | null)[]>();
  const unpricedSet = new Set<string>();
  for (const [name, grams] of needs) {
    const perStore = premises.map((_, index) =>
      bestChoice(name, offersByStore[index].get(name) ?? [], grams));
    choices.set(name, perStore);
    if (perStore.every(choice => choice === null)) unpricedSet.add(name);
  }
  // Coverage is a hard gate for ingredients the district can price; genuinely
  // unpriceable ones are reported but must not suppress the rest of the basket.
  const priceable = new Map(
    [...needs].filter(([name]) => !unpricedSet.has(name)),
  );

  let bestSingle: Candidate | null = null;
  for (let i = 0; i < premises.length; i++) {
    const candidate = candidateFor([i], priceable, choices);
    if (candidate && (!bestSingle || candidate.total < bestSingle.total - EPSILON)) {
      bestSingle = candidate;
    }
  }

  let bestPair: Candidate | null = null;
  for (let i = 0; i < premises.length; i++) {
    for (let j = i + 1; j < premises.length; j++) {
      const candidate = candidateFor([i, j], priceable, choices);
      if (candidate && (!bestPair || candidate.total < bestPair.total - EPSILON)) {
        bestPair = candidate;
      }
    }
  }

  let chosen: Candidate | null = null;
  if (bestPair && (!bestSingle || bestPair.total <= bestSingle.total * MIXED_DISCOUNT + EPSILON)) {
    chosen = bestPair;
  } else if (bestSingle) {
    chosen = bestSingle;
  } else {
    // No full-coverage one- or two-store option: still never drop a priceable
    // ingredient, even if that means visiting every stocking premise.
    chosen = candidateFor(premises.map((_, index) => index), priceable, choices);
  }

  const storesByIndex = new Map<number, StoreBasket>();
  if (chosen) {
    for (const assignment of chosen.assignments.values()) {
      let store = storesByIndex.get(assignment.storeIndex);
      if (!store) {
        const premise = premises[assignment.storeIndex];
        store = {
          premiseCode: premise.premiseCode,
          premise: premise.premise,
          address: premise.address,
          premiseType: premise.premiseType,
          asOf: premise.asOf,
          lines: [],
          subtotal: 0,
        };
        storesByIndex.set(assignment.storeIndex, store);
      }
      store.lines.push(...assignment.choice.lines);
    }
  }

  const stores = [...storesByIndex.values()].filter(store => store.lines.length > 0);
  for (const store of stores) {
    store.subtotal = round2(store.lines.reduce((sum, line) => sum + line.lineTotal, 0));
  }
  return {
    stores,
    grandTotal: round2(stores.reduce((sum, store) => sum + store.subtotal, 0)),
    unpriced: [...unpricedSet].sort(),
    sourceNote: catalog.note,
  };
}
