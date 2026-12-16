import { useMemo, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { compareBaskets, safeBasket } from '../lib/basket';
import { districtCatalog } from '../lib/catalog';
import { priceData } from '../lib/price-data';
import { addressWithoutPremise, titleCaseLabel } from '../lib/display';
import { aggregateWeekIngredients, weeklyBuyItems } from '../lib/ingredients';
import { shopsForArea } from '../lib/shops';
import { PRICE_STATUS_COPY } from '../lib/ui-copy';
import type { ShoppingPreferences } from '../lib/storage';
import type { BasketLine, PremisePrice, WeekPlan } from '../lib/types';
import AreaPicker from './AreaPicker';
import StoreChooser from './StoreChooser';

const money = (n: number) => `RM ${n.toFixed(2)}`;
const sentenceCaseLabel = (value: string): string => {
  const normalized = value.trim().toLowerCase();
  return normalized ? normalized[0].toUpperCase() + normalized.slice(1) : normalized;
};
const displayUnit = (value: string): string => value.trim().toLowerCase();

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function humanDate(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return iso;
  return `${Number(match[3])} ${MONTHS[Number(match[2]) - 1] ?? ''} ${match[1]}`.trim();
}

function byIngredient(a: BasketLine, b: BasketLine): number {
  const ka = [a.ingredient, a.item, a.unit].map(v => v.trim().toLowerCase());
  const kb = [b.ingredient, b.item, b.unit].map(v => v.trim().toLowerCase());
  for (let i = 0; i < ka.length; i += 1) {
    if (ka[i] < kb[i]) return -1;
    if (ka[i] > kb[i]) return 1;
  }
  return 0;
}

function copyStore(store: { shop: PremisePrice; lines: BasketLine[]; subtotal: number }): string[] {
  const address = addressWithoutPremise(store.shop.premise, store.shop.address);
  return [
    `${titleCaseLabel(store.shop.premise)}${address ? ` — ${titleCaseLabel(address)}` : ''}`,
    `Price date: ${humanDate(store.shop.asOf)}`,
    ...[...store.lines].sort(byIngredient).map(line => {
      const item = titleCaseLabel(line.item);
      const ingredient = sentenceCaseLabel(line.ingredient);
      const itemLabel = item.toLowerCase() === ingredient.toLowerCase()
        ? item
        : `${item} for ${ingredient}`;
      return `- ${itemLabel} — ` +
      `${line.qty} × ${displayUnit(line.unit)} — ${money(line.unitPrice)} each — ` +
      `${money(line.lineTotal)}${line.estimated ? ' — estimated' : ''}`;
    }),
    `Subtotal: ${money(store.subtotal)}`,
  ];
}

function BasketItemRows({ lines }: { lines: BasketLine[] }) {
  const sorted = [...lines].sort(byIngredient);
  return <ul className="basket-item-list">
    {sorted.map(line => {
      const ingredient = sentenceCaseLabel(line.ingredient);
      const product = sentenceCaseLabel(line.item);
      return <li className="basket-item-row" key={`${line.ingredient}:${line.itemCode}:${line.unit}`}>
        <span className="basket-item-name">
          {ingredient}
          {ingredient.toLowerCase() !== product.toLowerCase() &&
            <small className="basket-item-product">{product}</small>}
        </span>
         <span className="basket-item-quantity">{line.qty} × {displayUnit(line.unit)}</span>
          <span className="basket-item-price">
            {money(line.lineTotal)}
            {line.estimated && <small className="basket-item-status">{PRICE_STATUS_COPY.estimated}</small>}
          </span>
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
  const buyItems = useMemo(() => weeklyBuyItems(plan), [plan]);
  const comparison = useMemo(() => compareBaskets(plan, selected), [plan, selected]);
  const unknownIngredients = useMemo(
    () => new Set([...comparison.unknown].map(name => name.trim().toLowerCase())),
    [comparison.unknown],
  );
  const { singles, split, splitTotal, cheapest, savings, missing } = comparison;
  const pricedNeedsCount = comparison.needs.size;
  const pricedGapsOf = (gaps: string[]): string[] =>
    gaps.filter(gap => !unknownIngredients.has(gap.trim().toLowerCase()));
  const pricedCountOf = (lines: BasketLine[]): number =>
    new Set(lines.map(line => line.ingredient.trim().toLowerCase())).size;
  const sortedSingles = [...singles].sort((a, b) => {
    const aGaps = pricedGapsOf(a.missing).length;
    const bGaps = pricedGapsOf(b.missing).length;
    if (aGaps !== bGaps) return aGaps - bGaps;
    if (a.subtotal !== b.subtotal) return a.subtotal - b.subtotal;
    return a.shop.premiseCode - b.shop.premiseCode;
  });
  const hasPricedResults = singles.some(store => store.lines.length > 0);
  const savingsLine = cheapest && savings !== null
    ? <p className="basket-savings">{savings > 0
        ? `You save ${money(savings)} by buying from ${split.length} shops.`
        : 'Buying from more than one shop saves nothing.'}</p>
    : <p className="basket-savings">No shop covers your full list.</p>;
  const [activeTab, setActiveTab] = useState<'single-basket' | 'split-basket'>('single-basket');
  const [showEstimates, setEstimates] = useState(false);
  const estimates = useMemo(() => {
    if (!area || !missing.length || !selectedCodes.length) return [];
    const catalog = districtCatalog(priceData, area.state, area.district);
    return safeBasket(plan, catalog, selectedCodes, shops).stores.flatMap(s => s.lines)
      .filter(line => line.estimated && missing.includes(line.ingredient));
  }, [area, missing, selectedCodes, plan, shops]);
  const [searching, setSearching] = useState(false);
  const [status, setStatus] = useState('');
  const copy = async () => {
    try {
      const stores = activeTab === 'single-basket'
        ? sortedSingles
        : split;
      const lines = [
        'Healthy Meal Planner — Grocery list',
        '',
        area ? `Area: ${chosenAreaLabel}` : 'Area: Not selected',
        '',
        'Weekly ingredients',
        ...buyItems.map(item => `- ${sentenceCaseLabel(item.name)}${item.amount ? ` — ${item.amount}` : ''}`),
        '',
        activeTab === 'single-basket' ? 'Prices by shop' : 'Split basket',
        ...stores.flatMap(copyStore),
      ];
      if (activeTab === 'single-basket' && cheapest) {
        lines.push(
          '',
          `Lowest complete-shop total: ${money(cheapest.subtotal)} at ${titleCaseLabel(cheapest.shop.premise)}`,
        );
      } else if (activeTab === 'split-basket') {
        lines.push('', `Split basket total: ${money(splitTotal)}`);
      }
      if (missing.length) {
        lines.push('', 'Items not fully priced at selected shops', ...missing.map(name => `- ${sentenceCaseLabel(name)}`));
      }
      if (estimates.length) {
        lines.push(
          '',
          'Nearby estimates (not included in totals)',
          ...estimates.map(line =>
            `- ${sentenceCaseLabel(line.ingredient)} — ${line.qty} × ${displayUnit(line.unit)} — about ${money(line.lineTotal)}`),
        );
      }
      lines.push(
        '',
        `Prices as of ${priceDates.length ? priceDates.map(humanDate).join(', ') : 'date unavailable'}`,
        `Price data: ${priceData.meta.license}`,
        ...priceData.meta.sourceUrls,
      );
      const text = lines.join('\n');
      await navigator.clipboard.writeText(text);
      setStatus('Shopping list copied.');
  } catch { setStatus('Could not copy. Select the list and copy it manually.'); }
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
    setActiveTab(nextTab.id === 'split-basket-tab' ? 'split-basket' : 'single-basket');
  };
  return <section className="shopping-list" aria-label="Shopping list">
    <header className="page-intro shopping-list__intro">
      <p className="page-intro__kicker">From plan to basket</p>
      <h1>Shopping list</h1>
      <p className="page-intro__summary">
        Choose your area and shops, then compare nearby prices.
      </p>
    </header>
    <section
      className="shopping-step"
      aria-labelledby="shopping-step-ingredients"
    >
      <h2 id="shopping-step-ingredients" className="shopping-step__title">
        <span aria-hidden="true">1 · </span>Ingredients for this week
      </h2>
      <ul className="weekly-needs">{buyItems.map(item => <li key={item.name}>
        <div className="ingredient-row">
          <strong>{item.name}</strong>
          {item.amount && <span className="ingredient-quantity">{item.amount}</span>}
        </div>
      </li>)}</ul>
      {!buyItems.length && <p>No ingredients in this saved week. Generate a new week to build a grocery list.</p>}
    </section>
    <div className="shopping-preferences shopping-step" aria-labelledby="shopping-step-area">
      <h2 id="shopping-step-area" className="shopping-step__title">
        <span aria-hidden="true">2 · </span>Choose your grocery area
      </h2>
      <p className="shopping-step__helper">Choose your area to see nearby shops and prices.</p>
      <AreaPicker value={area} onSearchChange={setSearching} onSelect={next => {
        if (next.key !== area?.key || next.kind !== area.kind) onChange({ area: next, selectedCodes: [] });
      }}/>
      {area && !searching && <>
        <p className="chosen-area" role="status">
          <strong>Selected area:</strong> {chosenAreaLabel}
        </p>
        <StoreChooser area={area} headingLevel="h3" selectedCodes={selected.map(shop => shop.premiseCode)} onChange={codes => onChange({ area, selectedCodes: codes })}/>
      </>}
    </div>
    <section
      className="shopping-step"
      aria-labelledby="shopping-step-prices"
    >
      <h2 id="shopping-step-prices" className="shopping-step__title">
        <span aria-hidden="true">3 · </span>Prices at your shops
      </h2>
      <p className="shopping-step__helper">
        Compare one shop with a split basket. Prices are from your selected shops unless marked estimated.
      </p>
      {!ingredients.length ? null :
        !singles.length ? <p>{area ? 'Tick at least one shop in Step 2 to see prices.' : 'Choose your grocery area in Step 2.'}</p> :
        <>
          <div className="basket-tabs">
            <div className="basket-tab-list" role="tablist" aria-label="Single or split basket">
              <button
                id="single-basket-tab"
                className={`basket-tab ${activeTab === 'single-basket' ? 'basket-tab--active' : ''}`}
                role="tab"
                aria-selected={activeTab === 'single-basket'}
                aria-controls="single-basket-panel"
                aria-describedby="basket-tab-helper"
                tabIndex={activeTab === 'single-basket' ? 0 : -1}
                onClick={() => setActiveTab('single-basket')}
                onKeyDown={handleTabKeyDown}
              >
                Single basket
              </button>
              <button
                id="split-basket-tab"
                className={`basket-tab ${activeTab === 'split-basket' ? 'basket-tab--active' : ''}`}
                role="tab"
                aria-selected={activeTab === 'split-basket'}
                aria-controls="split-basket-panel"
                aria-describedby="basket-tab-helper"
                tabIndex={activeTab === 'split-basket' ? 0 : -1}
                onClick={() => setActiveTab('split-basket')}
                onKeyDown={handleTabKeyDown}
              >
                Split basket
              </button>
            </div>
            <p id="basket-tab-helper" className="basket-tab-helper">
              {activeTab === 'single-basket'
                ? "Buy all items at one shop. See each shop's total."
                : "Buy each item where it's cheapest. See the total for everything."}
            </p>
            {activeTab === 'single-basket' ? <section
              id="single-basket-panel"
              className="basket-panel"
              role="tabpanel"
              aria-labelledby="single-basket-tab"
            >
              <h3>Prices at each shop</h3>
              <ul className="basket-summary">
                {sortedSingles.map(({ shop, lines, missing: gaps, subtotal }) => {
                  const pricedGaps = pricedGapsOf(gaps);
                  const incomplete = pricedGaps.length > 0;
                  const isCheapest = cheapest?.shop.premiseCode === shop.premiseCode;
                  return <li
                    key={shop.premiseCode}
                    className={`basket-summary__row${isCheapest ? ' basket-summary__row--cheapest' : ''}${incomplete ? ' basket-summary__row--incomplete' : ''}`}
                  >
                    <span className="basket-summary__main">
                      <span className="basket-summary__shop">{sentenceCaseLabel(shop.premise)}</span>
                      <span className={`basket-summary__sub${incomplete ? ' basket-summary__sub--warning' : ''}`}>
                        {incomplete
                          ? `Missing: ${pricedGaps.map(sentenceCaseLabel).join(', ')}`
                          : pricedNeedsCount > 0 ? `All ${pricedNeedsCount} items` : 'All items'}
                      </span>
                    </span>
                    <span className="basket-summary__total">
                      <span className="basket-summary__amount">{money(subtotal)}{incomplete ? '*' : ''}</span>
                      {isCheapest && <span className="basket-summary__tag">Cheapest shop with everything</span>}
                    </span>
                  </li>;
                })}
              </ul>
              {sortedSingles
                .filter(({ missing: gaps }) => pricedGapsOf(gaps).length > 0)
                .map(({ shop, lines }) => (
                  <p key={shop.premiseCode} className="basket-summary-footnote">
                    {`${sentenceCaseLabel(shop.premise)} covers ${pricedCountOf(lines)} of ${pricedNeedsCount} items only.`}
                  </p>
                ))}
              {savingsLine}
              <div className="basket-comparison">
                {sortedSingles.map(({ shop, lines, missing: gaps, subtotal }) => {
                  const pricedGaps = pricedGapsOf(gaps);
                  const address = addressWithoutPremise(shop.premise, shop.address);
                  return <Card
                    className="basket-store"
                    key={shop.premiseCode}
                  >
                    <CardHeader className="basket-store-header">
                      <div className="basket-store-heading-row"><div>
                        <CardTitle as="h4">{sentenceCaseLabel(shop.premise)}</CardTitle>
                        {address && <p className="basket-store-meta">{titleCaseLabel(address)}</p>}
                      </div>
                      <div className="basket-store-total">
                        <span className="basket-store-total-value">{money(subtotal)}</span>
                        <span className="basket-store-total-label">Total</span>
                      </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <p className={`basket-completeness${pricedGaps.length ? ' basket-completeness--warning' : ''}`}>
                        {pricedGaps.length
                          ? `Missing ${pricedGaps.length} items: ${pricedGaps.map(sentenceCaseLabel).join(', ')}`
                          : pricedNeedsCount > 0 ? `All ${pricedNeedsCount} items` : 'All items'}
                      </p>
                      <BasketItemRows lines={lines}/>
                    </CardContent>
                  </Card>;
                })}
              </div>
            </section> : <section
              id="split-basket-panel"
              className="basket-panel"
              role="tabpanel"
              aria-labelledby="split-basket-tab"
            >
              <h3>Cheapest shop for each item</h3>
              {savingsLine}
              <div className="basket-comparison">
                {split.map(({ shop, lines, subtotal }) => {
                  const address = addressWithoutPremise(shop.premise, shop.address);
                  return <Card
                    className="basket-store"
                    key={shop.premiseCode}
                  >
                    <CardHeader className="basket-store-header">
                      <div className="basket-store-heading-row"><div>
                        <CardTitle as="h4">{`Buy at ${sentenceCaseLabel(shop.premise)}`}</CardTitle>
                        {address && <p className="basket-store-meta">{titleCaseLabel(address)}</p>}
                      </div>
                      <div className="basket-store-total">
                        <span className="basket-store-total-value">{money(subtotal)}</span>
                        <span className="basket-store-total-label">Total at this shop</span>
                      </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <BasketItemRows lines={lines}/>
                    </CardContent>
                  </Card>;
                })}
              </div>
              <div className="basket-panel-total">
                <span>{missing.length ? 'Priced items only' : 'Total (split basket)'}</span>
                <span>{money(splitTotal)}</span>
              </div>
            </section>}
          </div>
         {!!missing.length && <section className="basket-unpriced-group" aria-label="Items with no price at your selected shops">
            <p className="basket-unpriced">
               {PRICE_STATUS_COPY.unavailable} {comparison.unmapped.map(name =>
                `${sentenceCaseLabel(name)}${unknownIngredients.has(name.trim().toLowerCase()) ? ' (quantity unknown)' : ''}`).join(', ')}
            </p>
            <details className="basket-estimates" open={showEstimates} onToggle={e => setEstimates(e.currentTarget.open)}>
              <summary>Nearby prices (not in totals)</summary>
              {estimates.length ? estimates.map(l => <p key={`${l.ingredient}:${l.itemCode}:${l.unit}`}>
                {sentenceCaseLabel(l.ingredient)}: {l.qty} × {displayUnit(l.unit)} — about {money(l.lineTotal)}
              </p>)
                : <p>None found nearby.</p>}
            </details>
           </section>}
          {hasPricedResults && <div className="list-actions">
            <Button onClick={copy}>Copy grocery list</Button>
            <Button variant="outline" onClick={() => window.print()}>Print grocery list</Button>
          </div>}
         </>}
     </section>
     <p className="copy-status" role="status">{status}</p>
    <footer
      className="price-reference"
    >
      <p className="price-provenance">
        <span>PriceCatcher · </span>
        <span>{priceDates.length ? `Prices as of ${priceDates.map(humanDate).join(', ')}` : 'Price date unavailable'}</span>
        <span> · {priceData.meta.license}</span>
      </p>
      <ul className="source-urls">{priceData.meta.sourceUrls.map(url => <li key={url}><a href={url}>{url}</a></li>)}</ul>
    </footer>
  </section>;
}
