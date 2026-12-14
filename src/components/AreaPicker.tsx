import { useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { searchAreas } from '../lib/areas';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { titleCaseLabel } from '../lib/display';
import type { AreaSearchResult, SelectedArea } from '../lib/types';

export interface AreaPickerProps {
  value: SelectedArea | null;
  onSelect: (area: SelectedArea) => void;
  /** True while the user has a non-empty query; lets hosts hide stale results. */
  onSearchChange?: (searching: boolean) => void;
}

const EMPTY_HEADING = 'No areas found';
const EMPTY_BODY = 'Try a 5-digit postcode such as 01000, or type a town or district name.';
const ERROR_COPY =
  "We couldn't read that search. Try a 5-digit postcode (for example 01000) or a shorter town name.";
const PLACEHOLDER_COPY = 'Search by postcode or town, e.g. 01000 or Batu Pahat';
const DISTRICT_FALLBACK_LABEL = 'District area — includes shops without a reliable postcode';

function badge(kind: AreaSearchResult['kind']): string {
  if (kind === 'postcode') return 'Postcode';
  if (kind === 'town') return 'Town';
  return 'District area';
}

/** Literal search cannot throw; keep the documented copy off the DOM if it ever does. */
function safeSearch(query: string): { results: AreaSearchResult[]; error: boolean } {
  try {
    return { results: searchAreas(query), error: false };
  } catch {
    return { results: [], error: true };
  }
}

/**
 * Labelled area search over the bundled index. Every row emits a selection
 * upward and nothing here saves, persists or regenerates (D-03).
 */
export function AreaPicker({ value, onSelect, onSearchChange }: AreaPickerProps) {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const { results, error } = safeSearch(query);
  const searching = query.trim().length > 0;
  const activeResultId = active >= 0 && results[active]
    ? `area-result-${results[active].kind}-${results[active].key.replace(/[^a-zA-Z0-9_-]/g, '-')}`
    : undefined;

  const updateQuery = (next: string): void => {
    setQuery(next);
    onSearchChange?.(next.trim().length > 0);
  };

  const choose = (result: AreaSearchResult): void => {
    onSelect({
      kind: result.kind,
      key: result.key,
      label: result.label,
      state: result.state,
      district: result.district,
    });
    updateQuery('');
    setActive(-1);
    inputRef.current?.focus();
  };

  const onRowKeyDown = (
    event: KeyboardEvent<HTMLDivElement>,
    result: AreaSearchResult,
  ): void => {
    if (event.key === 'Enter') {
      event.preventDefault();
      choose(result);
    }
  };

  /**
   * Enter while typing is not a selection: keep the keystroke local so the host
   * form's implicit submit cannot navigate away and drop the user's context.
   */
  const onSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === 'Escape') {
      updateQuery('');
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      if (active >= 0 && results[active]) choose(results[active]);
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setActive(current => {
        if (!results.length) return -1;
        const step = event.key === 'ArrowDown' ? 1 : -1;
        return (current + step + results.length) % results.length;
      });
    }
  };

  return (
    <div className="area-picker card">
      <div className="field">
        <Label htmlFor="area-search">Search your grocery area</Label>
        <p className="help-text">Choose a postcode, town, or district area. You can change it later.</p>
        <Input
          id="area-search"
          ref={inputRef}
          className="area-picker__input"
          aria-label="Search area by postcode or town"
          role="combobox"
          aria-controls="area-search-results"
          aria-expanded={searching && results.length > 0}
          aria-activedescendant={activeResultId}
          value={query}
          onChange={event => updateQuery(event.target.value)}
          onKeyDown={onSearchKeyDown}
          placeholder={PLACEHOLDER_COPY}
        />
      </div>

      {error ? (
        <p className="area-picker__empty" role="alert">{ERROR_COPY}</p>
      ) : searching && results.length === 0 ? (
        <div className="area-picker__empty">
          <h3>{EMPTY_HEADING}</h3>
          <p>{EMPTY_BODY}</p>
        </div>
      ) : searching ? (
        <>
          <p className="area-picker__count" role="status">
            {results.length === 1 ? '1 area found' : `${results.length} areas found`}
          </p>
           <div id="area-search-results" className="area-picker__list" role="listbox" aria-label="Area search results">
             {results.map((result, index) => {
               const selected =
                 value !== null && value.kind === result.kind && value.key === result.key;
               const resultId = `area-result-${result.kind}-${result.key.replace(/[^a-zA-Z0-9_-]/g, '-')}`;
               return (
                 <div
                   key={`${result.kind}|${result.key}`}
                   id={resultId}
                   className={`area-picker__row ${active === index ? 'area-picker__row--active' : ''}`}
                   role="option"
                   aria-selected={selected}
                  tabIndex={0}
                  onClick={() => choose(result)}
                  onKeyDown={event => onRowKeyDown(event, result)}
                >
                  <span className="area-picker__label">{titleCaseLabel(result.label)}</span>
                  <span className="area-picker__meta">{result.state} · {result.district}</span>
                  {result.kind === 'district' && (
                    <span className="area-picker__fallback">{DISTRICT_FALLBACK_LABEL}</span>
                  )}
                  <span className="area-picker__badge">{badge(result.kind)}</span>
                </div>
              );
            })}
          </div>
        </>
      ) : null}
    </div>
  );
}

export default AreaPicker;
