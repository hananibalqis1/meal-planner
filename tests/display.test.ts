// tests/display.test.ts — the display-boundary formatter, proved only against
// strings taken from the committed generated snapshots; nothing writes back.
import { describe, expect, it } from 'vitest';
import areas from '../src/data/generated/areas.json';
import { addressWithoutPremise, titleCaseLabel } from '../src/lib/display';
import { priceData } from '../src/lib/price-data';
import type { AreaIndex } from '../src/lib/types';

const data = priceData;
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
    && /[0-9]/.test(address) && /\r| {2,}/.test(address))!;
const commaAddress = premises
  .map(premise => premise.address)
  .find(address => /,\s*[A-Za-z0-9]/.test(address))!;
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

  it('space after each comma', () => {
    const formatted = titleCaseLabel(commaAddress);
    expect(commaAddress, 'fixture is a real committed address with a no-space comma')
      .toMatch(/,[A-Za-z0-9]/);
    expect(formatted, 'every comma is followed by one space, never a bare character')
      .not.toMatch(/,(?! )| {2,}/);
    expect(formatted.split(',').length, 'the number of comma characters is unchanged')
      .toBe(commaAddress.split(',').length);
    expect(formatted.match(/[0-9]+/g), 'digit runs survive unchanged')
      .toEqual(commaAddress.match(/[0-9]+/g));
    const otherSeparators = (value: string): string =>
      value.replace(/[A-Za-z0-9]/g, '').replace(/,\s*/g, ',');
    expect(otherSeparators(formatted), 'hyphens and other separators survive unchanged')
      .toBe(otherSeparators(commaAddress));
    const punctuatedFormatted = titleCaseLabel(punctuatedAddress);
    expect(punctuatedFormatted, 'a non-comma separator such as \\r still survives')
      .toContain(punctuatedAddress.match(/\r| {2,}/)![0]);
    const hyphenatedRuns = (value: string): string[] | null =>
      value.match(/[A-Za-z0-9]+-[A-Za-z0-9]+/g)?.map(run => run.toLowerCase()) ?? null;
    expect(hyphenatedRuns(punctuatedFormatted), 'hyphenated runs survive title casing')
      .toEqual(hyphenatedRuns(punctuatedAddress));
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
    const lowercaseCommaAddress = commaAddress.toLowerCase();
    for (const value of [capsPremise.premise, punctuatedAddress, hyphenatedItem.item,
      lowercaseCommaAddress, titleCaseLabel(lowercaseCommaAddress)]) {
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
    const lowercaseAddress = commaAddress.toLowerCase();
    expect(lowercaseAddress, 'address fixture is lowercase-only with a bare comma')
      .toMatch(/,[A-Za-z0-9]/);
    expect(titleCaseLabel(lowercaseAddress), 'comma is spaced despite the uppercase guard')
      .toBe(lowercaseAddress.replace(/,\s*/g, ', '));
    expect(titleCaseLabel(lowercaseAddress), 'no uppercase letter is introduced')
      .not.toMatch(/[A-Z]/);
  });
});

describe('addressWithoutPremise', () => {
  it('removes an exact repeated premise name at the start of the address', () => {
    expect(addressWithoutPremise(
      'PASAR AWAM BATU PAHAT',
      'PASAR AWAM BATU PAHAT,JALAN IBRAHIM,83000 BATU PAHAT,JOHOR.',
    )).toBe('JALAN IBRAHIM,83000 BATU PAHAT,JOHOR.');
  });

  it('matches case- and punctuation-insensitively', () => {
    expect(addressWithoutPremise(
      'Pasar Mini Kim Seng',
      'PASAR MINI KIM SENG, NO 166 JALAN SEKOLAH, 84600 PAGOH',
    )).toBe('NO 166 JALAN SEKOLAH, 84600 PAGOH');
  });

  it('returns empty when the whole address is just the premise name', () => {
    expect(addressWithoutPremise('PASAR AWAM PERLING', 'Pasar Awam Perling')).toBe('');
  });

  it('keeps a non-matching legal/company name prefix exactly as-is', () => {
    const address = "LOTUS'S STORES (MALAYSIA) SDN. BHD. LOT 37820, MUKIM KAJANG";
    expect(addressWithoutPremise('MYDIN USJ', address)).toBe(address);
  });

  it('keeps an address with no comma and a different start unchanged', () => {
    const address = 'NO. 1B JALAN PERSIARAN FLORA UTAMA';
    expect(addressWithoutPremise('PASARAYA HYPERMARKET AEON BIG', address)).toBe(address);
  });

  it('strips a real snapshot premise whose address repeats it', () => {
    const dup = premises.find(premise =>
      premise.address.split(',')[0].trim().toUpperCase() === premise.premise.toUpperCase());
    expect(dup, 'fixture is a real premise whose address starts with its name').toBeDefined();
    const stripped = addressWithoutPremise(dup!.premise, dup!.address);
    expect(stripped.toUpperCase().startsWith(dup!.premise.toUpperCase())).toBe(false);
    expect(stripped.length).toBeLessThan(dup!.address.length);
  });
});
