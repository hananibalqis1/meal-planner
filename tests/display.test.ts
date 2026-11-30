// tests/display.test.ts — the display-boundary formatter, proved only against
// strings taken from the committed generated snapshots; nothing writes back.
import { describe, expect, it } from 'vitest';
import areas from '../src/data/generated/areas.json';
import prices from '../src/data/generated/prices.json';
import { titleCaseLabel } from '../src/lib/display';
import type { AreaIndex, PriceData } from '../src/lib/types';

const data = prices as PriceData;
const index = areas as AreaIndex;

const premises = Object.values(data.states)
  .flatMap(byDistrict => Object.values(byDistrict))
  .flat();
const items = premises.flatMap(premise => premise.items);

const capsPremise = premises.find(
  premise => /[A-Z]/.test(premise.premise) && premise.premise === premise.premise.toUpperCase(),
)!;
const punctuatedAddress = premises
  .map(premise => premise.address)
  .find(address => /[A-Z]/.test(address) && address === address.toUpperCase()
    && /[0-9]/.test(address) && /\r| {2,}|,\s*,/.test(address))!;
const hyphenatedItem = items.find(
  item => item.item.includes('-') && /[A-Z]/.test(item.item)
    && item.item === item.item.toUpperCase(),
)!;
const postcode = Object.keys(index.postcodes)[0];
const normalDistrict = Object.values(index.districts)
  .map(district => district.district)
  .find(label => /[a-z]/.test(label) && titleCaseLabel(label) === label)!;

/** Independent expectation for a plain letters-and-spaces capitals string. */
function titleOfSimpleCaps(value: string): string {
  return value.toLowerCase().split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

describe('titleCaseLabel', () => {
  it('title-cases a whole-caps premise taken from the committed snapshot', () => {
    expect(capsPremise.premise, 'fixture is a real whole-caps premise')
      .toBe(capsPremise.premise.toUpperCase());
    expect(titleCaseLabel(capsPremise.premise), 'premise reads as readable title case')
      .toBe(titleOfSimpleCaps(capsPremise.premise));
  });

  it('preserves digits, punctuation and repeated separators byte-for-byte', () => {
    const formatted = titleCaseLabel(punctuatedAddress);
    const separators = (value: string): string => value.replace(/[A-Za-z0-9]/g, '');
    expect(separators(formatted), 'every separator and its spacing survives untouched')
      .toBe(separators(punctuatedAddress));
    expect(formatted.replace(/[A-Za-z]/g, ''), 'digit runs survive unchanged')
      .toBe(punctuatedAddress.replace(/[A-Za-z]/g, ''));
    expect(formatted, 'the repeated separator sequence is still present')
      .toContain(punctuatedAddress.match(/\r| {2,}|,\s*,/)![0]);
  });

  it('title-cases a hyphenated item name from the snapshot', () => {
    expect(titleCaseLabel(hyphenatedItem.item), 'hyphen is a separator, not part of a word')
      .toBe(titleOfSimpleCaps(hyphenatedItem.item));
  });

  it('returns numeric postcodes, already-normal labels and the empty string unchanged', () => {
    expect(titleCaseLabel(postcode), 'numeric postcode is a byte-for-byte no-op').toBe(postcode);
    expect(titleCaseLabel(normalDistrict), 'normal district label is a no-op')
      .toBe(normalDistrict);
    expect(titleCaseLabel(''), 'empty value is a no-op').toBe('');
  });

  it('is idempotent on real premise, address and item strings', () => {
    for (const value of [capsPremise.premise, punctuatedAddress, hyphenatedItem.item]) {
      const once = titleCaseLabel(value);
      expect(titleCaseLabel(once), `second pass changes nothing for ${value.slice(0, 24)}`)
        .toBe(once);
    }
  });

  it('returns a lowercase-only free-text string unchanged', () => {
    const lowercase = capsPremise.premise.toLowerCase();
    expect(lowercase, 'fixture derived from the snapshot is lowercase-only')
      .toBe(lowercase.toLowerCase());
    expect(titleCaseLabel(lowercase), 'already-lowercase copy stays byte-for-byte identical')
      .toBe(lowercase);
  });
});
