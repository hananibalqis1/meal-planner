import { useMemo, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { compareBaskets } from '../lib/basket';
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

export default function ShoppingScreen({ plan, shopping, onBack, onChange }: {
  plan: WeekPlan;
  shopping: ShoppingPreferences;
  onBack?: () => void;
  onChange: (prefs: ShoppingPreferences) => void;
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
  const pricedGapsOf = (gaps: string[]): string[] =>
    gaps.filter(gap => !unknownIngredients.has(gap.trim().toLowerCase()));
  // Option B: cheapest complete shops first, then incomplete shops by
  // subtotal. Incomplete subtotals exclude missing items, so they must never
  // outrank a complete basket merely by being partial.
  const sortedSingles = [...singles].sort((a, b) => {
    const aComplete = pricedGapsOf(a.missing).length === 0;
    const bComplete = pricedGapsOf(b.missing).length === 0;
    if (aComplete !== bComplete) return aComplete ? -1 : 1;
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
    setActiveTab(nextTab.id === 'cheapest-item-tab' ? 'split-basket' : 'single-basket');
  };
  return <section className="shopping-list" aria-label="Shopping list">
    <header className="page-intro shopping-list__intro">
      {onBack && <Button
        variant="ghost"
        size="sm"
        aria-label="Back to meal planner"
        onClick={onBack}
      >
        <span aria-hidden="true">←</span> Back to meal planner
      </Button>}
      <h1>Shopping list</h1>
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
          {item.name}
          {item.amount && <span className="ingredient-quantity">{item.amount}</span>}
        </div>
      </li>)}</ul>
      {!buyItems.length && <p>No ingredients in this saved week. Generate a new week to build a grocery list.</p>}
    </section>
    <section className="shopping-preferences shopping-step" aria-labelledby="shopping-step-area">
      <h2 id="shopping-step-area" className="shopping-step__title">
        <span aria-hidden="true">2 · </span>Choose your grocery area
      </h2>
      <div className="shopping-preferences__panel">
      <AreaPicker value={area} onSearchChange={setSearching} onSelect={next => {
        if (next.key !== area?.key || next.kind !== area.kind) {
          onChange({ ...shopping, area: next, selectedCodes: [] });
        }
      }}/>
      {area && !searching && <>
        <p className="chosen-area" role="status">
          Selected area: {chosenAreaLabel}
        </p>
        {!!shops.length && <h3 className="shopping-step__sub">Shops in this area</h3>}
        <StoreChooser
          area={area}
          headingLevel="h3"
          selectedCodes={selected.map(shop => shop.premiseCode)}
          onChange={codes => onChange({ ...shopping, area, selectedCodes: codes })}
        />
      </>}
      </div>
    </section>
    <section
      className="shopping-step"
      aria-labelledby="shopping-step-prices"
    >
      <h2 id="shopping-step-prices" className="shopping-step__title">
        <span aria-hidden="true">3 · </span>Prices at your shops
      </h2>
      {!ingredients.length ? null :
        !singles.length ? <p>{area ? 'Tick at least one shop in Step 2 to see prices.' : 'Choose your grocery area in Step 2.'}</p> :
        <>
          <div className="basket-tabs">
            <div className="basket-tab-list" role="tablist" aria-label="Basket comparison">
              <button
                id="single-shop-tab"
                className={`basket-tab ${activeTab === 'single-basket' ? 'basket-tab--active' : ''}`}
                role="tab"
                aria-selected={activeTab === 'single-basket'}
                aria-controls="single-shop-panel"
                tabIndex={activeTab === 'single-basket' ? 0 : -1}
                onClick={() => setActiveTab('single-basket')}
                onKeyDown={handleTabKeyDown}
              >
                Single shop
              </button>
              <button
                id="cheapest-item-tab"
                className={`basket-tab ${activeTab === 'split-basket' ? 'basket-tab--active' : ''}`}
                role="tab"
                aria-selected={activeTab === 'split-basket'}
                aria-controls="cheapest-item-panel"
                tabIndex={activeTab === 'split-basket' ? 0 : -1}
                onClick={() => setActiveTab('split-basket')}
                onKeyDown={handleTabKeyDown}
              >
                Cheapest per item
              </button>
            </div>
            {activeTab === 'single-basket' ? <section
              id="single-shop-panel"
              className="basket-panel"
              role="tabpanel"
              aria-labelledby="single-shop-tab"
            >
              <ul className="basket-summary">
                {sortedSingles.map(({ shop, missing: gaps, subtotal }) => {
                  const pricedGaps = pricedGapsOf(gaps);
                  const incomplete = pricedGaps.length > 0;
                  const isCheapest = cheapest?.shop.premiseCode === shop.premiseCode;
                  return <li
                    key={shop.premiseCode}
                    className={`basket-summary__row${isCheapest ? ' basket-summary__row--cheapest' : ''}${incomplete ? ' basket-summary__row--incomplete' : ''}`}
                  >
                    <span className="basket-summary__main">
                      <span className="basket-summary__shop">{titleCaseLabel(shop.premise)}<span className={`basket-summary__sub${incomplete ? ' basket-summary__sub--warning' : ''}`}>{incomplete
                        ? ` · Missing ${pricedGaps.length} ${pricedGaps.length === 1 ? 'item' : 'items'}`
                        : ' · All items'}</span></span>
                    </span>
                    <span className="basket-summary__total">
                      <span className="basket-summary__amount">{money(subtotal)}{incomplete ? '*' : ''}</span>
                      {isCheapest && <span className="basket-summary__tag">Cheapest complete shop</span>}
                    </span>
                  </li>;
                })}
              </ul>
              {savingsLine}
              <div className="basket-comparison">
                {sortedSingles.map(({ shop, lines, missing: gaps }) => {
                  const address = addressWithoutPremise(shop.premise, shop.address);
                  return <Card
                    className="basket-store"
                    key={shop.premiseCode}
                  >
                    <CardHeader className="basket-store-header">
                      <div className="basket-store-heading-row"><div>
                        <CardTitle as="h4">{titleCaseLabel(shop.premise)}</CardTitle>
                        {address && <p className="basket-store-meta">{titleCaseLabel(address)}</p>}
                      </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      {!!gaps.length && <p className="basket-store-missing">
                        Missing at this shop: {gaps.map(name =>
                          `${sentenceCaseLabel(name)}${unknownIngredients.has(name.trim().toLowerCase()) ? ' (quantity unknown)' : ''}`).join(', ')}
                      </p>}
                      <BasketItemRows lines={lines}/>
                    </CardContent>
                  </Card>;
                })}
              </div>
            </section> : <section
              id="cheapest-item-panel"
              className="basket-panel"
              role="tabpanel"
              aria-labelledby="cheapest-item-tab"
            >
              {savingsLine}
              <div className="basket-comparison">
                {split.map(({ shop, lines }) => {
                  const address = addressWithoutPremise(shop.premise, shop.address);
                  return <Card
                    className="basket-store"
                    key={shop.premiseCode}
                  >
                    <CardHeader className="basket-store-header">
                      <div className="basket-store-heading-row"><div>
                        <CardTitle as="h4">{`Buy at ${titleCaseLabel(shop.premise)}`}</CardTitle>
                        {address && <p className="basket-store-meta">{titleCaseLabel(address)}</p>}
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
          {!!missing.length && selected.length > 1 && <section className="basket-unpriced-group" aria-label="Items with no price at your selected shops">
            <p className="basket-unpriced">
              {PRICE_STATUS_COPY.unavailable} {comparison.unmapped.map(name =>
                `${sentenceCaseLabel(name)}${unknownIngredients.has(name.trim().toLowerCase()) ? ' (quantity unknown)' : ''}`).join(', ')}
            </p>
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
    </footer>
  </section>;
}
