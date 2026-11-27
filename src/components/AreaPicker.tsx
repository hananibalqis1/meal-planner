import { useState } from 'react';
import type { KeyboardEvent } from 'react';
import { searchAreas } from '../lib/areas';
import type { AreaSearchResult, SelectedArea } from '../lib/types';

export interface AreaPickerProps {
  value: SelectedArea | null;
  onSelect: (area: SelectedArea) => void;
}

function badge(kind: AreaSearchResult['kind']): string {
  if (kind === 'postcode') return 'Postcode';
  if (kind === 'town') return 'Town';
  return 'District area';
}

/**
 * Labelled area search over the bundled index. Every row emits a selection
 * upward and nothing here saves, persists or regenerates (D-03).
 */
export function AreaPicker({ value, onSelect }: AreaPickerProps) {
  const [query, setQuery] = useState('');
  const results = searchAreas(query);

  const choose = (result: AreaSearchResult): void => {
    onSelect({
      kind: result.kind,
      key: result.key,
      label: result.label,
      state: result.state,
      district: result.district,
    });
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

  return (
    <div className="area-picker">
      <label htmlFor="area-search">Grocery area</label>
      <input
        id="area-search"
        aria-label="Search area by postcode or town"
        value={query}
        onChange={event => setQuery(event.target.value)}
      />
      <div role="listbox" aria-label="Area search results">
        {results.map(result => {
          const selected =
            value !== null && value.kind === result.kind && value.key === result.key;
          return (
            <div
              key={`${result.kind}|${result.key}`}
              role="option"
              aria-selected={selected}
              tabIndex={0}
              onClick={() => choose(result)}
              onKeyDown={event => onRowKeyDown(event, result)}
            >
              <span>{result.label}</span>
              <span>{result.state} · {result.district}</span>
              <span>{badge(result.kind)}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default AreaPicker;
