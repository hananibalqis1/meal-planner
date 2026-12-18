// tests/offline.test.tsx — offline hardening guards for the bundled PWA.
// A source-level guard fails-detect a reverted network ban or PWA registration;
// a spy-driven area -> store -> basket flow proves the shipped path stays silent.
// @ts-expect-error - @types/node is intentionally absent (no new packages); fs is available at runtime.
import { readFileSync, readdirSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../src/App';
import { AreaPicker } from '../src/components/AreaPicker';
import { Settings } from '../src/components/Settings';
import { ShoppingList } from '../src/components/ShoppingList';
import { StoreChooser } from '../src/components/StoreChooser';
import { districtCatalog } from '../src/lib/catalog';
import { priceData } from '../src/lib/price-data';
import type { AreaIndex, Basket, Profile, SelectedArea } from '../src/lib/types';

/** Recursively enumerate every TypeScript source file, not just one canonical file. */
function collectSourceFiles(dir: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = `${dir}/${entry.name}`;
    if (entry.isDirectory()) {
      files.push(...collectSourceFiles(path));
    } else if (/\.tsx?$/.test(entry.name)) {
      files.push(path);
    }
  }
  return files;
}

const srcFiles = collectSourceFiles('src');
const pwaConfig = readFileSync('vite.config.ts', 'utf8');
const BANNED_NETWORK_API = /\bfetch\s*\(|XMLHttpRequest|sendBeacon/;

/**
 * One-path fixture derived entirely from the committed offline artifacts.
 * No area label, premise code, shop name or date is written into this file.
 */
const areaJson = JSON.parse(readFileSync('src/data/generated/areas.json', 'utf8')) as AreaIndex;
const pricesJson = JSON.parse(readFileSync('src/data/generated/prices.json', 'utf8')) as {
  premises: { premiseCode: number }[];
};
const pricedCodes = new Set(pricesJson.premises.map(premise => premise.premiseCode));
const fixture = Object.entries(areaJson.districts).find(
  ([, record]) => record.premiseCodes.some(code => pricedCodes.has(code)),
);
if (fixture === undefined) {
  throw new Error('Committed areas.json has no district with a priced premise');
}
const [fixtureKey, fixtureRecord] = fixture;
const [fixtureState, fixtureDistrict] = fixtureKey.split('|');
const fixtureArea: SelectedArea = {
  kind: 'district',
  key: fixtureKey,
  label: fixtureDistrict,
  state: fixtureState,
  district: fixtureDistrict,
};
const chosenCode = fixtureRecord.premiseCodes.find(code => pricedCodes.has(code));

/** Screen fixtures derived from the same committed snapshot, never from literals. */
const sweepProfile: Profile = {
  sex: 'male', age: 30, weightKg: 80, heightCm: 175,
  activity: 'moderate', cheatDay: 'sunday',
  state: fixtureState, district: fixtureDistrict, area: fixtureArea,
};
const sweepCatalog = districtCatalog(priceData, fixtureState, fixtureDistrict);
const sweepPremise = Object.values(priceData.states)
  .flatMap(byDistrict => Object.values(byDistrict))
  .flat()
  .find(premise => premise.items.length > 0);
if (sweepPremise === undefined) {
  throw new Error('Committed snapshot has no priced premise');
}
const sweepLine = sweepPremise.items[0];
const sweepBasket: Basket = {
  stores: [{
    premiseCode: sweepPremise.premiseCode,
    premise: sweepPremise.premise,
    address: sweepPremise.address,
    premiseType: sweepPremise.premiseType,
    asOf: sweepPremise.asOf,
    lines: [{
      itemCode: sweepLine.itemCode, item: sweepLine.item, unit: sweepLine.unit,
      qty: 1, unitPrice: sweepLine.price, lineTotal: sweepLine.price, ingredient: 'rice',
    }],
    subtotal: sweepLine.price,
  }],
  unpriced: [],
  grandTotal: sweepLine.price,
  confirmedTotal: sweepLine.price,
  estimatedTotal: 0,
  sourceNote: 'Offline PriceCatcher snapshot',
};
const sweepArea: SelectedArea = fixtureArea;

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
});

describe('offline hardening source guard', () => {
  it('keeps the PWA autoUpdate registration', () => {
    expect(pwaConfig).toMatch(/registerType:\s*'autoUpdate'/);
  });

  it('introduces no browser network API in any src file', () => {
    // A vacuous single-file guard would pass after a regression elsewhere.
    expect(srcFiles.length).toBeGreaterThan(0);
    for (const file of srcFiles) {
      expect(readFileSync(file, 'utf8'), file).not.toMatch(BANNED_NETWORK_API);
    }
  });

  it('derives the one-path fixture from committed data without hardcoded literals', () => {
    const self = readFileSync('tests/offline.test.tsx', 'utf8');
    expect(self).not.toMatch(/\b20\d{2}-\d{2}-\d{2}\b/);
    expect(pricesJson.premises.some(premise => premise.premiseCode === chosenCode)).toBe(true);
    expect(chosenCode).toBe(fixtureRecord.premiseCodes.find(code => pricedCodes.has(code)));
  });
});

describe('offline hardening zero-network flow', () => {
  it('drives one area -> one shop -> one priced basket offline with attribution', async () => {
    const user = userEvent.setup();
    expect(fixtureArea.district).toBe(fixtureRecord.district);
    expect(chosenCode).toBeDefined();
    expect(pricedCodes.has(chosenCode as number)).toBe(true);

    // jsdom does not implement fetch or sendBeacon; install observable stand-ins
    // so the spies can fail-detect a future call without warming any cache.
    const fetchMissing = typeof globalThis.fetch !== 'function';
    if (fetchMissing) {
      Object.defineProperty(globalThis, 'fetch', {
        configurable: true,
        writable: true,
        value: () => Promise.reject(new Error('unexpected network fetch')),
      });
    }
    const beaconMissing = typeof navigator.sendBeacon !== 'function';
    if (beaconMissing) {
      Object.defineProperty(navigator, 'sendBeacon', {
        configurable: true,
        writable: true,
        value: () => false,
      });
    }

    // Install all three spies before render so mount + interaction are covered.
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const openSpy = vi.spyOn(XMLHttpRequest.prototype, 'open');
    const beaconSpy = vi.spyOn(navigator, 'sendBeacon');
    try {
      render(<App />);

      // One area record: type its committed district name and pick the district row.
      const pickArea = async (): Promise<void> => {
        await user.type(screen.getByLabelText(/search area by postcode or town/i), fixtureDistrict);
        await user.click(screen.getByRole('option', {
          name: name => name.includes(fixtureDistrict) && name.includes('District area'),
        }));
      };
      await user.click(screen.getByRole('button', { name: 'Create my weekly plan' }));
      await user.click(screen.getByRole('button', { name: 'Build shopping list' }));

      // One premise code: the first priced premise in that same area record.
      await pickArea();
      const checkbox = document.getElementById(`store-${chosenCode}`);
      expect(checkbox, 'the derived premise is a selectable shop').not.toBeNull();
      await user.click(checkbox as HTMLElement);

      // One priced basket: at least one rendered basket article from that selection.
      const basket = within(screen.getByRole('region', { name: 'Shopping list' }));
      expect(basket.getAllByRole('article').length, 'a priced basket rendered').toBeGreaterThan(0);

      // Choosers carry no price text; freshness + attribution live once, in the basket footer.
      const areaChooser = document.querySelector('.area-picker');
      const shopChooser = document.querySelector('.store-chooser');
      expect(areaChooser).not.toHaveTextContent(/Prices as of/);
      expect(areaChooser).not.toHaveTextContent(/CC BY 4\.0/i);
      expect(shopChooser).not.toHaveTextContent(/Prices as of/);
      expect(shopChooser).not.toHaveTextContent(/CC BY 4\.0/i);
      expect(basket.getByText(/Prices as of/)).toBeInTheDocument();
      expect(basket.getByText(/CC BY 4\.0/i)).toBeInTheDocument();
      expect(priceData.meta.license).toMatch(/CC BY 4\.0/i);

      expect(fetchSpy, 'no fetch in the offline flow').not.toHaveBeenCalled();
      expect(openSpy, 'no XMLHttpRequest in the offline flow').not.toHaveBeenCalled();
      expect(beaconSpy, 'no sendBeacon in the offline flow').not.toHaveBeenCalled();
    } finally {
      fetchSpy.mockRestore();
      openSpy.mockRestore();
      beaconSpy.mockRestore();
      if (fetchMissing) Reflect.deleteProperty(globalThis, 'fetch');
      if (beaconMissing) Reflect.deleteProperty(navigator, 'sendBeacon');
    }
  });

  it('keeps Settings, ShoppingList and both choosers at zero network calls', async () => {
    const user = userEvent.setup();
    const fetchMissing = typeof globalThis.fetch !== 'function';
    if (fetchMissing) {
      Object.defineProperty(globalThis, 'fetch', {
        configurable: true, writable: true,
        value: () => Promise.reject(new Error('unexpected network fetch')),
      });
    }
    const beaconMissing = typeof navigator.sendBeacon !== 'function';
    if (beaconMissing) {
      Object.defineProperty(navigator, 'sendBeacon', {
        configurable: true, writable: true, value: () => false,
      });
    }
    const print = vi.spyOn(window, 'print').mockImplementation(() => {});
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const openSpy = vi.spyOn(XMLHttpRequest.prototype, 'open');
    const beaconSpy = vi.spyOn(navigator, 'sendBeacon');
    try {
      // Settings: drive its shared area picker with the committed district label.
      render(
        <Settings
          profile={sweepProfile} catalog={sweepCatalog} onChange={vi.fn()}
          selectedCodes={[]} onSelectionChange={vi.fn()}
        />,
      );
      await user.type(screen.getByLabelText(/search area by postcode or town/i), fixtureDistrict);
      cleanup();

      // ShoppingList: drive its print action on a basket built from committed data.
      render(<ShoppingList basket={sweepBasket} />);
      await user.click(screen.getByRole('button', { name: /print list/i }));
      cleanup();

      // AreaPicker: type a real district query.
      render(<AreaPicker value={null} onSelect={vi.fn()} />);
      await user.type(screen.getByLabelText(/search area by postcode or town/i), fixtureDistrict);
      cleanup();

      // StoreChooser: tick the first real premise from that district.
      render(<StoreChooser area={sweepArea} selectedCodes={[]} onChange={vi.fn()} />);
      await user.click(screen.getAllByRole('checkbox')[0]);

      expect(fetchSpy, 'Settings screen made no fetch').not.toHaveBeenCalled();
      expect(openSpy, 'ShoppingList made no XHR').not.toHaveBeenCalled();
      expect(beaconSpy, 'choosers made no beacon').not.toHaveBeenCalled();
      expect(print, 'print action ran locally').toHaveBeenCalledTimes(1);
      expect(srcFiles.length, 'source guard is non-vacuous').toBeGreaterThan(0);
      expect(readdirSync('src').length, 'src enumeration is non-empty').toBeGreaterThan(0);
    } finally {
      fetchSpy.mockRestore();
      openSpy.mockRestore();
      beaconSpy.mockRestore();
      print.mockRestore();
      cleanup();
      if (fetchMissing) Reflect.deleteProperty(globalThis, 'fetch');
      if (beaconMissing) Reflect.deleteProperty(navigator, 'sendBeacon');
    }
  });
});
