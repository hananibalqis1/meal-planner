import { useMemo, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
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
import type { BasketLine, WeekPlan } from '../lib/types';
import AreaPicker from './AreaPicker';
import StoreChooser from './StoreChooser';

const money = (n: number) => `RM ${n.toFixed(2)}`;
const sentenceCaseLabel = (value: string): string => {
  const normalized = value.trim().toLowerCase();
  return normalized ? normalized[0].toUpperCase() + normalized.slice(1) : normalized;
};
const displayUnit = (value: string): string => value.trim().toLowerCase();

function BasketItemRows({ lines }: { lines: BasketLine[] }) {
  return <ul className="basket-item-list">
    {lines.map(line => {
      const ingredient = sentenceCaseLabel(line.ingredient);
      const product = sentenceCaseLabel(line.item);
      return <li className="basket-item-row" key={`${line.ingredient}:${line.itemCode}:${line.unit}`}>
        <span className="basket-item-name">
          {ingredient}
          {ingredient.toLowerCase() !== product.toLowerCase() &&
            <small className="basket-item-product">{product}</small>}
        </span>
        <span className="basket-item-quantity">{line.qty} × {displayUnit(line.unit)}</span>
        <span className="basket-item-price">{money(line.lineTotal)}</span>
      </li>;
    })}
  </ul>;
}

export default function ShoppingScreen({ plan, shopping, onChange }: {
  plan: WeekPlan; shopping: ShoppingPreferences; onChange: (prefs: ShoppingPreferences) => void;
}) {
  const { area, selectedCodes } = shopping;
  const shops = useMemo(() => area ? shopsForArea(area) : [], [area]);
  const selected = useMemo(() => shops.filter(s => selectedCodes.includes(s.premiseCode)), [shops, selectedCodes]);
  const priceDates = useMemo(
    () => [...new Set(selected.map(shop => shop.asOf))].sort().reverse(),
    [selected],
  );
  const chosenAreaLabel = area
    ? [...new Set([area.label, area.state, area.district])].join(' · ')
    : '';
  const ingredients = useMemo(() => aggregateWeekIngredients(plan), [plan]);
  const comparison = useMemo(() => compareBaskets(plan, selected), [plan, selected]);
  const unknownIngredients = useMemo(
    () => new Set([...comparison.unknown].map(name => name.trim().toLowerCase())),
    [comparison.unknown],
  );
  const { singles, split, splitTotal, cheapest, savings, missing } = comparison;
  const [activeTab, setActiveTab] = useState<'one-trip' | 'split-basket'>('one-trip');
  const [showEstimates, setEstimates] = useState(false);
  const estimates = useMemo(() => {
    if (!area || !showEstimates || !missing.length || !selectedCodes.length) return [];
    const catalog = districtCatalog(priceData, area.state, area.district);
    return safeBasket(plan, catalog, selectedCodes, shops).stores.flatMap(s => s.lines)
      .filter(line => line.estimated && missing.includes(line.ingredient));
  }, [area, showEstimates, missing, selectedCodes, plan, shops]);
  const copySections = useRef<Array<HTMLElement | null>>([]);
  const [searching, setSearching] = useState(false);
  const [status, setStatus] = useState('');
  const copy = async () => {
    try {
      const text = copySections.current
        .filter((section): section is HTMLElement => section !== null)
        .map(section => section.innerText)
        .filter(Boolean)
        .join('\n');
      await navigator.clipboard.writeText(text);
      setStatus('Shopping list copied.');
  } catch { setStatus('Copy unavailable. Select the list and copy it manually.'); }
  };
  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>): void => {
    const tabs = [...(event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]') ?? [])];
    const current = tabs.indexOf(event.currentTarget);
    let next = -1;
    if (event.key === 'ArrowRight') next = (current + 1) % tabs.length;
    if (event.key === 'ArrowLeft') next = (current - 1 + tabs.length) % tabs.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = tabs.length - 1;
    if (next < 0) return;
    event.preventDefault();
    const nextTab = tabs[next];
    nextTab.focus();
    setActiveTab(nextTab.id === 'split-basket-tab' ? 'split-basket' : 'one-trip');
  };
  return <section className="shopping-list" aria-label="Shopping list">
    <h1>Shopping list</h1>
    <section
      className="shopping-step"
      aria-labelledby="shopping-step-ingredients"
      ref={el => { copySections.current[0] = el; }}
    >
      <h2 id="shopping-step-ingredients" className="shopping-step__title">
        <span aria-hidden="true">1 · </span>Ingredients for this week
      </h2>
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
      {!ingredients.length && <p>No ingredients in this saved week. Generate a new week to build a grocery list.</p>}
    </section>
    <div className="shopping-preferences shopping-step" aria-labelledby="shopping-step-area">
      <h2 id="shopping-step-area" className="shopping-step__title">
        <span aria-hidden="true">2 · </span>Choose area &amp; shops
      </h2>
      <AreaPicker value={area} onSearchChange={setSearching} onSelect={next => {
        if (next.key !== area?.key || next.kind !== area.kind) onChange({ area: next, selectedCodes: [] });
      }}/>
      {area && !searching && <>
        <p className="chosen-area">Grocery area: {chosenAreaLabel}</p>
        <StoreChooser area={area} headingLevel="h3" selectedCodes={selected.map(shop => shop.premiseCode)} onChange={codes => onChange({ area, selectedCodes: codes })}/>
      </>}
    </div>
    <section
      className="shopping-step"
      aria-labelledby="shopping-step-prices"
      ref={el => { copySections.current[1] = el; }}
    >
      <h2 id="shopping-step-prices" className="shopping-step__title">
        <span aria-hidden="true">3 · </span>Prices at your shops
      </h2>
      {!ingredients.length ? null :
        !singles.length ? <p>{area ? 'Choose shops in step 2 to compare prices.' : 'Choose a grocery area in step 2 to price these ingredients.'}</p> :
        <>
          <div className="basket-tabs">
            <div className="basket-tab-list" role="tablist" aria-label="Basket comparison">
              <button
                id="one-trip-tab"
                className={`basket-tab ${activeTab === 'one-trip' ? 'basket-tab--active' : ''}`}
                role="tab"
                aria-selected={activeTab === 'one-trip'}
                aria-controls="one-trip-panel"
                tabIndex={activeTab === 'one-trip' ? 0 : -1}
                onClick={() => setActiveTab('one-trip')}
                onKeyDown={handleTabKeyDown}
              >
                One trip
              </button>
              <button
                id="split-basket-tab"
                className={`basket-tab ${activeTab === 'split-basket' ? 'basket-tab--active' : ''}`}
                role="tab"
                aria-selected={activeTab === 'split-basket'}
                aria-controls="split-basket-panel"
                tabIndex={activeTab === 'split-basket' ? 0 : -1}
                onClick={() => setActiveTab('split-basket')}
                onKeyDown={handleTabKeyDown}
              >
                Split basket
              </button>
            </div>
            {activeTab === 'one-trip' ? <section
              id="one-trip-panel"
              className="basket-panel"
              role="tabpanel"
              aria-labelledby="one-trip-tab"
            >
              <h3>One trip · single-store baskets</h3>
              <div className="basket-comparison">
                {singles.map(({ shop, lines, missing: gaps, subtotal }) => <Card
                  className="basket-store"
                  key={shop.premiseCode}
                >
                  <CardHeader className="basket-store-header">
                    <CardTitle as="h4">{sentenceCaseLabel(shop.premise)}</CardTitle>
                    <p className="basket-store-meta">{titleCaseLabel(shop.address)}</p>
                  </CardHeader>
                  <CardContent>
                    <BasketItemRows lines={lines}/>
                    <div className="basket-subtotal">
                      <span>Subtotal</span>
                      <span className="basket-subtotal-value">{money(subtotal)}</span>
                    </div>
                  {cheapest?.shop.premiseCode === shop.premiseCode && !gaps.length &&
                    <span className="basket-store-badge">Cheapest complete basket</span>}
                  {!!gaps.length && <p className="basket-store-note">
                    Missing or unmapped: {gaps.map(sentenceCaseLabel).join(', ')}
                  </p>}
                  </CardContent>
                </Card>)}
              </div>
              {!!missing.length && <p className="basket-unmapped">
                Unmapped or unavailable in the selected stores: {comparison.unmapped.map(sentenceCaseLabel).join(', ')}
              </p>}
            </section> : <section
              id="split-basket-panel"
              className="basket-panel"
              role="tabpanel"
              aria-labelledby="split-basket-tab"
            >
              <h3>Split basket · cheapest per ingredient</h3>
              <div className="basket-comparison">
                {split.map(({ shop, lines, subtotal }) => <Card
                  className="basket-store"
                  key={shop.premiseCode}
                >
                  <CardHeader className="basket-store-header">
                    <CardTitle as="h4">{sentenceCaseLabel(shop.premise)}</CardTitle>
                    <p className="basket-store-meta">{titleCaseLabel(shop.address)}</p>
                  </CardHeader>
                  <CardContent>
                    <BasketItemRows lines={lines}/>
                    <div className="basket-subtotal">
                      <span>Subtotal</span>
                      <span className="basket-subtotal-value">{money(subtotal)}</span>
                    </div>
                  </CardContent>
                </Card>)}
              </div>
              <div className="basket-panel-total">
                <span>{missing.length ? 'Priced items only' : 'Split total'}</span>
                <span>{money(splitTotal)}</span>
              </div>
              {!!missing.length && <p className="basket-unmapped">
                Unmapped or unavailable: {comparison.unmapped.map(sentenceCaseLabel).join(', ')}
              </p>}
            </section>}
          </div>
          {cheapest && savings !== null ? <Card className="basket-tradeoff"><CardContent><p>{savings > 0
            ? `Save ${money(savings)} by splitting across ${split.length} stores vs. one trip to ${sentenceCaseLabel(cheapest.shop.premise)}.`
            : `No savings from splitting. One trip to ${sentenceCaseLabel(cheapest.shop.premise)} costs the same.`}</p></CardContent></Card>
            : <p className="basket-tradeoff basket-tradeoff--plain">No selected store prices every ingredient. A full one-trip savings comparison is unavailable.</p>}
          {!!missing.length && <details open={showEstimates} onToggle={e => setEstimates(e.currentTarget.open)}>
            <summary>Area estimates (excluded from comparison)</summary>
            {estimates.length ? estimates.map(l => <p key={`${l.ingredient}:${l.itemCode}:${l.unit}`}>
              {sentenceCaseLabel(l.ingredient)}: {l.qty} × {displayUnit(l.unit)} — {money(l.lineTotal)} estimated
            </p>)
              : <p>No additional area estimate available.</p>}
          </details>}
        </>}
      <footer>
        <p className="price-provenance">
          <span>PriceCatcher · </span>
          <span>{priceDates.length ? `Prices as of ${priceDates.join(', ')}` : 'Price date unavailable'}</span>
          <span> · {priceData.meta.license}</span>
        </p>
        <ul className="source-urls">{priceData.meta.sourceUrls.map(url => <li key={url}><a href={url}>{url}</a></li>)}</ul>
      </footer>
    </section>
    <div className="list-actions"><Button onClick={copy}>Copy list</Button><Button variant="outline" onClick={() => window.print()}>Print list</Button></div>
    <p className="copy-status" role="status">{status}</p>
  </section>;
}
