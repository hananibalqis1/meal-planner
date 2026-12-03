// tests/build-gate.test.ts — installed-bundle budget and service-worker freshness gate.
// npm run build must run first so dist/ is the current build; this file never edits
// the ceiling, the snapshot, the PWA config or any generated artifact.
// @ts-expect-error - @types/node is intentionally absent (no new packages); fs is available at runtime.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/** Locked 2 MiB offline ceiling (2 * 1024 * 1024); never raised to make a gate pass. */
const MAX_BYTES = 2097152;
const DIST = 'dist';

/** Sum every generated file under dist/ with statSync, so bytes not characters count. */
function allDistFiles(dir: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = `${dir}/${entry.name}`;
    if (entry.isDirectory()) {
      files.push(...allDistFiles(path));
    } else {
      files.push(path);
    }
  }
  return files;
}

describe('build artifact gate', () => {
  it('keeps the installed dist bundle within the exact 2097152-byte ceiling', () => {
    expect(existsSync(DIST), 'npm run build must run before this gate').toBe(true);
    const files = allDistFiles(DIST);
    expect(files.length, 'dist/ must contain generated files').toBeGreaterThan(0);
    const total = files.reduce((sum, file) => sum + statSync(file).size, 0);
    expect(total, `${total} bytes exceeds ${MAX_BYTES}`).toBeLessThanOrEqual(MAX_BYTES);
  });

  it('references the current non-CSS index chunk from the service worker', () => {
    const chunk = readdirSync(`${DIST}/assets`).find(
      (name: string) => /^index-.*\.js$/.test(name) && !name.includes('css'),
    );
    expect(chunk, 'a non-CSS index-*.js chunk exists').toBeDefined();
    const sw = readFileSync(`${DIST}/sw.js`, 'utf8');
    expect(sw, `sw.js must reference the current chunk ${chunk}`).toContain(chunk as string);
  });

  it('compiles the freshness and attribution literals into the installed JS chunk', () => {
    const chunk = readdirSync(`${DIST}/assets`).find(
      (name: string) => /^index-.*\.js$/.test(name) && !name.includes('css'),
    );
    expect(chunk, 'a non-CSS index-*.js chunk exists').toBeDefined();
    const js = readFileSync(`${DIST}/assets/${chunk}`, 'utf8');
    expect(js).toContain('Prices as of');
    expect(js).toMatch(/CC BY 4\.0/);
  });

  it('keeps autoUpdate and the Workbox lifecycle calls', () => {
    const sw = readFileSync(`${DIST}/sw.js`, 'utf8');
    expect(sw).toContain('skipWaiting()');
    expect(sw).toContain('clientsClaim()');
    expect(readFileSync('vite.config.ts', 'utf8')).toMatch(/registerType:\s*'autoUpdate'/);
  });
});
