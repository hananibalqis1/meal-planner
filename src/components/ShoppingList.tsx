import { useState } from 'react';
import prices from '../data/generated/prices.json';
import { titleCaseLabel } from '../lib/display';
import type { Basket, PriceData } from '../lib/types';

const data = prices as PriceData;

function money(value: number): string {
  return `RM ${value.toFixed(2)}`;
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
      rows.push(
        `${line.qty} x ${titleCaseLabel(line.item)} (${line.unit}) — ${money(line.unitPrice)} each = ${money(line.lineTotal)}`,
      );
    }
    rows.push(`Subtotal: ${money(store.subtotal)}`);
  }
  rows.push('', `Grand total: ${money(basket.grandTotal)}`);
  if (basket.unpriced.length > 0) {
    rows.push(`Not priced in this district: ${basket.unpriced.join(', ')}`);
  }
  rows.push(`Price data: ${data.meta.license}`);
  return rows.join('\n');
}

export interface ShoppingListProps {
  basket: Basket;
}

/**
 * One card per store. Item codes, pack units, prices and provenance keep their
 * snapshot values; snapshot-sourced label text is title-cased at this display
 * boundary (see titleCaseLabel) so the clipboard matches what the user sees.
 */
export function ShoppingList({ basket }: ShoppingListProps) {
  const [status, setStatus] = useState('');
  const dates = [...new Set(basket.stores.map(store => store.asOf))].sort().reverse();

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
      <div className="list-summary">
        <p className="grand-total">Grand total: {money(basket.grandTotal)}</p>
        <p className="as-of">
          Prices as of {dates.length > 0 ? dates.join(', ') : 'unknown'}
        </p>
      </div>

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

            <div className="table-scroll">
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
                    <tr key={`${line.itemCode}-${line.ingredient}`}>
                      <td>
                        {titleCaseLabel(line.item)}
                        <span className="ingredient">for {line.ingredient}</span>
                      </td>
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
          </article>
        ))}
      </div>

      {basket.unpriced.length > 0 && (
        <section className="card unpriced" aria-label="Unpriced ingredients">
          <h2>Not priced in this district</h2>
          <p>No usable pack price was found for these ingredients, so they are not in the total:</p>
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
      <footer className="attribution">Price data: {data.meta.license}</footer>
    </section>
  );
}

export default ShoppingList;
