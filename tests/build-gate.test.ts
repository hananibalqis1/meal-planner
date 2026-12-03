// tests/build-gate.test.ts — installed-bundle budget and service-worker freshness gate.
// npm run build must run first so dist/ is the current build; this file never edits
// the ceiling, the snapshot, the PWA config or any generated artifact.
// @ts-expect-error - @types/node is intentionally absent (no new packages); fs is available at runtime.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
// @ts-expect-error - @types/node is intentionally absent; child_process is available at runtime.
import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';

/** Locked 2 MiB offline ceiling (2 * 1024 * 1024); never raised to make a gate pass. */
const MAX_BYTES = 2097152;
const DIST = 'dist';
// @ts-expect-error - @types/node deliberately absent; process is available at runtime.
const nodeExe: string = process.execPath;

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

  it('keeps the snapshot byte gate at the unchanged 2 MiB ceiling and fails loudly below it', () => {
    const output = '/tmp/opencode/meal-planner-phase5/prices.json';
    const cli = ['scripts/refresh-data.mjs',
      '--from-snapshot', 'src/data/generated/prices.json',
      '--output', output, '--max-bytes', '2097152'];
    const success = execFileSync(nodeExe, cli, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    expect(success).toContain('combined generated data');
    expect(success).toContain('2.00 MB ceiling');
    expect(() => execFileSync(nodeExe, [...cli.slice(0, -1), '1'], { stdio: 'pipe' }))
      .toThrow(/exceeds/);
    expect(existsSync('src/data/generated/prices.json'), 'committed snapshot is untouched').toBe(true);
  });

  it('keeps autoUpdate and the Workbox lifecycle calls', () => {
    const sw = readFileSync(`${DIST}/sw.js`, 'utf8');
    expect(sw).toContain('skipWaiting()');
    expect(sw).toContain('clientsClaim()');
    expect(readFileSync('vite.config.ts', 'utf8')).toMatch(/registerType:\s*'autoUpdate'/);
  });
});
