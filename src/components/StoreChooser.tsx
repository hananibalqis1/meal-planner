import { titleCaseLabel } from '../lib/display';
import { Button } from './ui/button';
import { Checkbox } from './ui/checkbox';
import { priceData } from '../lib/price-data';
import { shopsForArea } from '../lib/shops';
import type { PremisePrice, SelectedArea } from '../lib/types';

export interface StoreChooserProps {
  area: SelectedArea | null;
  selectedCodes: number[];
  onChange: (codes: number[]) => void;
}

const HEADING = 'Shops in your area';
const EMPTY_HEADING = 'No shops found in this area';
const SELECTION_HINT =
  'These are unselected options — tick the shops you actually visit to include them in your price comparison.';
const EMPTY_BODY =
  'No shops are included for this area in the offline snapshot. Try a nearby town '
  + 'or district, then tick the shops you actually visit.';
const ERROR_COPY = "We couldn't load shops for this area. Choose another area and try again.";

/** Resolution is synchronous over bundled JSON; keep documented copy off raw errors. */
function safeShops(area: SelectedArea | null): { shops: PremisePrice[]; error: boolean } {
  if (area === null) return { shops: [], error: false };
  try {
    return { shops: shopsForArea(area), error: false };
  } catch {
    return { shops: [], error: true };
  }
}

/** Inline multi-select over the chosen area's shops. Nothing here persists (D-04). */
export function StoreChooser({ area, selectedCodes, onChange }: StoreChooserProps) {
  const { shops, error } = safeShops(area);
  const count = selectedCodes.length;
  const allSelected = shops.length > 0
    && shops.every(shop => selectedCodes.includes(shop.premiseCode));
  const bulkLabel = allSelected ? 'Clear all selection' : 'Select all shops';
  const latestDate = [...priceData.meta.sourceDates].sort().reverse()[0] ?? 'unknown';

  const toggle = (code: number): void => {
    onChange(
      selectedCodes.includes(code)
        ? selectedCodes.filter(selected => selected !== code)
        : [...selectedCodes, code],
    );
  };

  return (
    <section className="card store-chooser">
      <h2>{HEADING}</h2>
      <p className="store-chooser__count" role="status">
        {count === 0 ? '0 selected' : count === 1 ? '1 selected' : `${count} selected`}
      </p>
      {error ? (
        <p className="store-chooser__empty" role="alert">{ERROR_COPY}</p>
      ) : shops.length === 0 ? (
        <div className="store-chooser__empty">
          <h3>{EMPTY_HEADING}</h3>
          <p>{EMPTY_BODY}</p>
        </div>
      ) : (
        <>
          <p className="store-chooser__hint">{SELECTION_HINT}</p>
          <div className="store-chooser__actions">
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-pressed={allSelected}
              onClick={() => onChange(allSelected ? [] : shops.map(shop => shop.premiseCode))}
            >
              {bulkLabel}
            </Button>
          </div>
          <div className="area-picker__list store-chooser__list">
            {shops.map(shop => {
              const id = `store-${shop.premiseCode}`;
              const checked = selectedCodes.includes(shop.premiseCode);
              return (
                <div
                  key={id}
                  className={
                    checked
                      ? 'area-picker__row store-chooser__row store-chooser__row--selected'
                      : 'area-picker__row store-chooser__row'
                  }
                >
                  <Checkbox
                    id={id}
                    aria-label={`Select ${titleCaseLabel(shop.premise)} — ${titleCaseLabel(shop.address)}`}
                    checked={checked}
                    onCheckedChange={() => toggle(shop.premiseCode)}
                  />
                  <label htmlFor={id}>
                    <span className="store-chooser__name">{titleCaseLabel(shop.premise)}</span>
                    <span className="store-chooser__address">{titleCaseLabel(shop.address)}</span>
                  </label>
                </div>
              );
            })}
          </div>
        </>
      )}
      <p className="as-of">Prices as of {latestDate}</p>
      <footer className="attribution">Price data: {priceData.meta.license}</footer>
    </section>
  );
}

export default StoreChooser;
