import { useMemo, useRef, useState } from 'react';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { compareBaskets, safeBasket } from '../lib/basket';
import { districtCatalog } from '../lib/catalog';
import { priceData } from '../lib/price-data';
import { titleCaseLabel } from '../lib/display';
import { aggregateWeekIngredients } from '../lib/ingredients';
import { shopsForArea } from '../lib/shops';
import type { ShoppingPreferences } from '../lib/storage';
import type { WeekPlan } from '../lib/types';
import AreaPicker from './AreaPicker';
import StoreChooser from './StoreChooser';

const money = (n: number) => `RM ${n.toFixed(2)}`;

export default function ShoppingScreen({ plan, shopping, onChange }: {
  plan: WeekPlan; shopping: ShoppingPreferences; onChange: (prefs: ShoppingPreferences) => void;
}) {
  const { area, selectedCodes } = shopping;
  const shops = useMemo(() => area ? shopsForArea(area) : [], [area]);
  const selected = useMemo(() => shops.filter(s => selectedCodes.includes(s.premiseCode)), [shops, selectedCodes]);
  const ingredients = useMemo(() => aggregateWeekIngredients(plan), [plan]);
  const comparison = useMemo(() => compareBaskets(plan, selected), [plan, selected]);
  const unknownIngredients = useMemo(
    () => new Set([...comparison.unknown].map(name => name.trim().toLowerCase())),
    [comparison.unknown],
  );
  const { singles, split, splitTotal, cheapest, savings, missing } = comparison;
  const [showEstimates, setEstimates] = useState(false);
  const estimates = useMemo(() => {
    if (!area || !showEstimates || !missing.length || !selectedCodes.length) return [];
    const catalog = districtCatalog(priceData, area.state, area.district);
    return safeBasket(plan, catalog, selectedCodes, shops).stores.flatMap(s => s.lines)
      .filter(line => line.estimated && missing.includes(line.ingredient));
  }, [area, showEstimates, missing, selectedCodes, plan, shops]);
  const result = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState('');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(result.current!.innerText);
      setStatus('Shopping list copied.');
    } catch { setStatus('Copy unavailable. Select the list and copy it manually.'); }
  };
  return <section className="shopping-list" aria-label="Shopping list">
    <h1>Shopping list</h1>
    <div className="shopping-preferences">
      <AreaPicker value={area} onSelect={next => {
        if (next.key !== area?.key || next.kind !== area.kind) onChange({ area: next, selectedCodes: [] });
      }}/>
      {area && <><p>Grocery area: {area.label}</p>
        <StoreChooser area={area} selectedCodes={selected.map(shop => shop.premiseCode)} onChange={codes => onChange({ area, selectedCodes: codes })}/></>}
    </div>
    <div ref={result}>
      <h2>Ingredients for this week</h2>
      <p className="weekly-needs-note">Weekly totals</p>
      <ul className="weekly-needs">{ingredients.map((ingredient, index) => <li key={`${ingredient.name}:${ingredient.unit}:${index}`}>
        <div className="ingredient-row">
          <strong>{ingredient.name}</strong>
          <span className="ingredient-quantity">{ingredient.quantity} {ingredient.unit}</span>
        </div>
        {ingredient.unitConflict
          ? <span className="ingredient-warning">
            Units not reconciled: also {ingredient.incompatibleUnits.join(', ')}
          </span>
          : unknownIngredients.has(ingredient.name.toLowerCase()) && (
            <span className="ingredient-note">Purchase quantity unknown</span>
          )}
      </li>)}</ul>
      {!ingredients.length ? <p>No ingredients in this saved week. Generate a new week to build a grocery list.</p> :
        !singles.length ? <p>{area ? 'Select shops above to compare prices.' : 'Choose a grocery area to price these ingredients.'}</p> :
        <>
          <div className="basket-comparison">
            <section><h2>One trip · single-store baskets</h2>
              {singles.map(({ shop, missing: gaps, subtotal }) => <Card key={shop.premiseCode}>
                <CardTitle>{titleCaseLabel(shop.premise)}</CardTitle>
                <p>{shop.address} · {shop.asOf}</p>
                {cheapest && !gaps.length && subtotal === cheapest.subtotal && <strong>Cheapest complete basket</strong>}
                <p>{gaps.length ? 'Priced items only' : 'Total'}: {money(subtotal)}</p>
                {!!gaps.length && <p>Missing: {gaps.join(', ')}</p>}
              </Card>)}
            </section>
            <section><h2>Split basket · cheapest per ingredient</h2>
              {split.map(({ shop, lines, subtotal }) => <Card key={shop.premiseCode}>
                <CardTitle>{titleCaseLabel(shop.premise)}</CardTitle>
                <p>{shop.address} · {shop.asOf}</p>
                <ul>{lines.map(line => <li key={`${line.ingredient}:${line.itemCode}:${line.unit}`}>
                  <strong>{line.ingredient}</strong>: {line.qty} × {line.item} ({line.unit}) at {money(line.unitPrice)} = {money(line.lineTotal)}
                </li>)}</ul>
                <p>Subtotal: {money(subtotal)}</p>
              </Card>)}
              <p>{missing.length ? 'Priced items only' : 'Split total'}: {money(splitTotal)}</p>
              {!!missing.length && <p>Unpriced: {missing.join(', ')}</p>}
            </section>
          </div>
          {cheapest && savings !== null ? <Card className="p-4"><strong>{savings > 0
            ? `Save ${money(savings)} by splitting across ${split.length} stores vs. one trip to ${titleCaseLabel(cheapest.shop.premise)}.`
            : `No savings from splitting. One trip to ${titleCaseLabel(cheapest.shop.premise)} costs the same.`}</strong></Card>
            : <p>No selected store prices every ingredient. A full one-trip savings comparison is unavailable.</p>}
          {!!missing.length && <details open={showEstimates} onToggle={e => setEstimates(e.currentTarget.open)}>
            <summary>Area estimates (excluded from comparison)</summary>
            {estimates.length ? estimates.map(l => <p key={`${l.ingredient}:${l.itemCode}:${l.unit}`}>{l.ingredient}: {l.qty} × {l.unit} — {money(l.lineTotal)} estimated</p>)
              : <p>No additional area estimate available.</p>}
          </details>}
        </>}
      <footer>PriceCatcher · {priceData.meta.license}
        <ul className="source-urls">{priceData.meta.sourceUrls.map(url => <li key={url}><a href={url}>{url}</a></li>)}</ul>
      </footer>
    </div>
    <div className="list-actions"><Button onClick={copy}>Copy list</Button><Button variant="outline" onClick={() => window.print()}>Print list</Button></div>
    <p className="copy-status" role="status">{status}</p>
  </section>;
}
