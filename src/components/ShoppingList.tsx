import { useState } from 'react';
import { titleCaseLabel } from '../lib/display';
import { priceData } from '../lib/price-data';
import type { Basket, EstimateSource } from '../lib/types';

function money(value: number): string {
  return `RM ${value.toFixed(2)}`;
}

const BASKET_ERROR =
  "We couldn't price your basket. Check your grocery area and selected shops in Settings, then try again.";

const NO_AREA = {
  heading: 'Choose a grocery area first',
  body: 'Your shopping list needs a grocery area before prices can be found. Set one in Settings, then come back here.',
};
const NO_SHOPS_FOUND = {
  heading: 'No shops found in this area',
  body: 'No shops are included for this area in the offline snapshot. Try a nearby town or district in Settings, then tick the shops you visit.',
};
const NO_SHOPS_SELECTED = {
  heading: 'No shops selected',
  body: "Tick the shops you actually visit in Settings. We'll price your basket only from those shops, and no total is shown until at least one is selected.",
};
const PLAN_EMPTY = {
  heading: 'Your meal plan is empty',
  body: 'Generate a weekly meal plan first. There are no ingredients to price yet.',
};
const ESTIMATE_NOTE = 'Includes estimated prices — see the labels on each line.';

/** Estimate meaning is carried by text first, never by the row tint alone. */
function estimateLabel(source: EstimateSource | null | undefined): string {
  if (source === 'selected') return 'estimated — average from your selected shops';
  if (source === 'area') return 'estimated — average from shops in this area';
  // IN-01: an unknown or missing source must never assert a false area claim.
  return 'estimated — average price';
}

/** Fallback for older baskets that predate the additive optional totals. */
function sumLines(basket: Basket, estimated: boolean): number {
  const total = basket.stores.reduce((sum, store) =>
    sum + store.lines.reduce((lineSum, line) =>
      lineSum + (!!line.estimated === estimated ? line.lineTotal : 0), 0), 0);
  return Math.round((total + Number.EPSILON) * 100) / 100;
}

/** Plain text for the clipboard button: no markup, and the same casing as the screen. */
function asText(basket: Basket): string {
  const dates = [...new Set(basket.stores.map(store => store.asOf))].sort().reverse();
  const rows: string[] = [
    'Halal Meal Planner — weekly shopping list',
    basket.sourceNote,
    dates.length > 0 ? `Prices as of ${dates.join(', ')}` : 'Price date unavailable',
  ];
  for (const store of basket.stores) {
    rows.push('',
      `${titleCaseLabel(store.premise)} (${store.premiseType})`,
      titleCaseLabel(store.address),
    );
    rows.push(`Price date: ${store.asOf}`);
    for (const line of store.lines) {
      const row =
        `${line.qty} x ${titleCaseLabel(line.item)} (${line.unit}) — ${money(line.unitPrice)} each = ${money(line.lineTotal)}`;
      rows.push(line.estimated ? `${row} — ${estimateLabel(line.estimateSource)}` : row);
    }
    rows.push(`Subtotal: ${money(store.subtotal)}`);
    if (store.lines.some(line => line.estimated)) rows.push(ESTIMATE_NOTE);
  }
  const estimated = basket.estimatedTotal ?? sumLines(basket, true);
  rows.push('', `Confirmed: ${money(basket.confirmedTotal ?? sumLines(basket, false))}`);
  if (estimated > 0) {
    rows.push(
      `Estimated: ${money(estimated)}`,
      'Estimated prices are included in the grand total.',
    );
  }
  rows.push(`Grand total: ${money(basket.grandTotal)}`);
  if (basket.unpriced.length > 0) {
    rows.push(`Not priced from your shops: ${basket.unpriced.join(', ')}`);
  }
  rows.push(`Price data: ${priceData.meta.license}`);
  return rows.join('\n');
}

export interface ShoppingListProps {
  basket: Basket | null;
  hasArea?: boolean;
  areaShopCount?: number;
  selectedCount?: number;
  planEmpty?: boolean;
}

/**
 * Ordered, non-crashing states first (defensive error, no area, no shops in
 * area, no shops selected, empty plan), then one read-only card per ticked
 * store and a single summary after them. No total is ever shown in an empty
 * state and no exception text is ever rendered.
 */
export function ShoppingList({
  basket,
  hasArea = true,
  areaShopCount,
  selectedCount,
  planEmpty = false,
}: ShoppingListProps) {
  const [status, setStatus] = useState('');

  if (basket === null) {
    return (
      <section className="shopping-list" aria-label="Shopping list">
        <h1>Shopping list</h1>
        <p className="basket-error" role="alert">{BASKET_ERROR}</p>
      </section>
    );
  }

  const shopCount = areaShopCount ?? basket.stores.length;
  const chosenCount = selectedCount ?? basket.stores.length;

  const emptyState = (heading: string, body: string) => (
    <section className="shopping-list" aria-label="Shopping list">
      <h1>Shopping list</h1>
      <section className="card empty-state" role="status">
        <h2>{heading}</h2>
        <p>{body}</p>
      </section>
    </section>
  );

  // The ordering is load-bearing: a defensive error outranks no area, which
  // outranks no shops in the area, then no selection, then an empty plan.
  if (!hasArea) return emptyState(NO_AREA.heading, NO_AREA.body);
  if (shopCount === 0) return emptyState(NO_SHOPS_FOUND.heading, NO_SHOPS_FOUND.body);
  if (chosenCount === 0) return emptyState(NO_SHOPS_SELECTED.heading, NO_SHOPS_SELECTED.body);
  if (planEmpty) return emptyState(PLAN_EMPTY.heading, PLAN_EMPTY.body);

  const dates = [...new Set(basket.stores.map(store => store.asOf))].sort().reverse();
  const confirmed = basket.confirmedTotal ?? sumLines(basket, false);
  const estimated = basket.estimatedTotal ?? sumLines(basket, true);

  const copyList = async (): Promise<void> => {
    try {
      if (!navigator.clipboard?.writeText) {
        setStatus('Clipboard unavailable — please select and copy the list manually.');
        return;
      }
      await navigator.clipboard.writeText(asText(basket));
      setStatus('Shopping list copied to clipboard.');
    } catch {
      setStatus('Could not copy — please select and copy the list manually.');
    }
  };

  return (
    <section className="shopping-list" aria-label="Shopping list">
      <h1>Shopping list</h1>

      <div className="store-list">
        {basket.stores.map(store => (
          <article
            key={store.premiseCode}
            className="card store-card"
            aria-label={`${titleCaseLabel(store.premise)} basket`}
          >
            <h2>{titleCaseLabel(store.premise)}</h2>
            <p className="store-meta">{store.premiseType}</p>
            <p className="store-address">{titleCaseLabel(store.address)}</p>
            <p className="price-date">Price date: {store.asOf}</p>

            <div className="table-scroll basket-table-scroll">
              <table className="basket-table">
                <thead>
                  <tr>
                    <th scope="col">Item</th>
                    <th scope="col">Pack</th>
                    <th scope="col">Qty</th>
                    <th scope="col">Unit price</th>
                    <th scope="col">Line total</th>
                  </tr>
                </thead>
                <tbody>
                  {store.lines.map(line => (
                    <tr
                      key={`${line.itemCode}-${line.ingredient}`}
                      className={line.estimated ? 'estimated' : undefined}
                    >
                      <th scope="row">
                        {titleCaseLabel(line.item)}
                        <span className="ingredient">for {line.ingredient}</span>
                        {line.estimated && (
                          <span className="estimate-label">{estimateLabel(line.estimateSource)}</span>
                        )}
                      </th>
                      <td>{line.unit}</td>
                      <td>{line.qty}</td>
                      <td>{money(line.unitPrice)}</td>
                      <td>{money(line.lineTotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="subtotal">Subtotal: {money(store.subtotal)}</p>
            {store.lines.some(line => line.estimated) && (
              <p className="estimate-note">{ESTIMATE_NOTE}</p>
            )}
          </article>
        ))}
      </div>

      <div className="list-summary">
        <div className="summary-figures">
          <p>
            <span className="label">Confirmed:</span> <span className="value">{money(confirmed)}</span>
          </p>
          {estimated > 0 && (
            <>
              <p>
                <span className="label">Estimated:</span> <span className="value">{money(estimated)}</span>
              </p>
              <p className="estimate-note">Estimated prices are included in the grand total.</p>
            </>
          )}
          <p className="grand-total">Grand total: {money(basket.grandTotal)}</p>
        </div>
        <p className="as-of">
          Prices as of {dates.length > 0 ? dates.join(', ') : 'unknown'}
        </p>
      </div>

      {basket.unpriced.length > 0 && (
        <section className="card unpriced" aria-label="Unpriced ingredients" role="status">
          <h2>Not priced from your shops</h2>
          <p>These ingredients have no price at your selected shops or elsewhere in this area, so they are not in the total:</p>
          <ul>
            {basket.unpriced.map(name => <li key={name}>{name}</li>)}
          </ul>
        </section>
      )}

      <section className="card provenance" aria-label="Catalog source">
        <h2>Catalog source</h2>
        <p className="source-note">{basket.sourceNote}</p>
      </section>

      <div className="list-actions">
        <button type="button" onClick={copyList}>Copy list</button>
        <button type="button" onClick={() => window.print()}>Print list</button>
      </div>
      <p className="copy-status" role="status">{status}</p>
      <footer className="attribution">Price data: {priceData.meta.license}</footer>
    </section>
  );
}

export default ShoppingList;
