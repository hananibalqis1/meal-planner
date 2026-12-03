// tests/offline.test.tsx — offline hardening guards for the bundled PWA.
// A source-level guard fails-detect a reverted network ban or PWA registration;
// a spy-driven area -> store -> basket flow proves the shipped path stays silent.
// @ts-expect-error - @types/node is intentionally absent (no new packages); fs is available at runtime.
import { readFileSync, readdirSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../src/App';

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
});

describe('offline hardening zero-network flow', () => {
  it('drives area -> store -> basket with zero network calls', async () => {
    const user = userEvent.setup();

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
      await user.type(screen.getByLabelText(/search area by postcode or town/i), 'Batu Pahat');
      await user.click(screen.getByRole('option', {
        name: /Batu Pahat.*Johor.*District area/,
      }));
      await user.click(screen.getByRole('button', { name: 'Start my plan' }));

      // Reveal the inline shop chooser in Settings and tick one real shop.
      await user.type(screen.getByLabelText(/search area by postcode or town/i), 'Batu Pahat');
      await user.click(screen.getByRole('option', {
        name: /Batu Pahat.*Johor.*District area/,
      }));
      await user.click(screen.getAllByRole('checkbox')[0]);

      const basket = within(screen.getByRole('region', { name: 'Shopping list' }));
      expect(basket.getAllByRole('article').length, 'a priced basket rendered').toBeGreaterThan(0);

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
});
