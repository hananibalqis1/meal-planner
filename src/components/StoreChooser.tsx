import { titleCaseLabel } from '../lib/display';
import { Button } from './ui/button';
import { shopsForArea } from '../lib/shops';
import type { PremisePrice, SelectedArea } from '../lib/types';

export interface StoreChooserProps {
  area: SelectedArea | null;
  selectedCodes: number[];
  onChange: (codes: number[]) => void;
  /** Heading level for "Shops in your area"; h3 when nested under a step heading. */
  headingLevel?: 'h2' | 'h3';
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
export function StoreChooser({ area, selectedCodes, onChange, headingLevel = 'h2' }: StoreChooserProps) {
  const Heading = headingLevel;
  const { shops, error } = safeShops(area);
  const count = selectedCodes.length;
  const allSelected = shops.length > 0
    && shops.every(shop => selectedCodes.includes(shop.premiseCode));
  const bulkLabel = allSelected ? 'Clear all selection' : 'Select all shops';

  const toggle = (code: number): void => {
    onChange(
      selectedCodes.includes(code)
        ? selectedCodes.filter(selected => selected !== code)
        : [...selectedCodes, code],
    );
  };

  return (
    <section className="card store-chooser">
      <Heading>{HEADING}</Heading>
      <p className="store-chooser__count">
        <span role="status">{count} selected</span>
        <span className="store-chooser__count-detail">
          {count === 0 ? 'No shops selected' : count === 1 ? '1 shop selected' : `${count} shops selected`}
        </span>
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
                <label
                  key={id}
                  htmlFor={id}
                  className={
                    checked
                      ? 'area-picker__row store-chooser__row store-chooser__row--selected'
                      : 'area-picker__row store-chooser__row'
                  }
                >
                  <input
                    type="checkbox"
                    id={id}
                    className="store-chooser__checkbox"
                    aria-label={`Select ${titleCaseLabel(shop.premise)} — ${titleCaseLabel(shop.address)}`}
                    checked={checked}
                    onChange={() => toggle(shop.premiseCode)}
                  />
                  <span className="store-chooser__text">
                    <span className="store-chooser__name">{titleCaseLabel(shop.premise)}</span>
                    <span className="store-chooser__address">{titleCaseLabel(shop.address)}</span>
                  </span>
                </label>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}

export default StoreChooser;
