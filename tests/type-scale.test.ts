// @ts-expect-error - Node types are intentionally absent from the browser tsconfig.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const cwd = (globalThis as unknown as { process: { cwd(): string } }).process.cwd();
const styles = readFileSync(`${cwd}/src/styles.css`, 'utf8');

describe('typography scale', () => {
  it('defines the compact shared type scale', () => {
    expect(styles).toContain('--font-size-display: 1.75rem');
    expect(styles).toContain('--font-size-heading: 1.5rem');
    expect(styles).toContain('--font-size-title: 1.25rem');
    expect(styles).toContain('--font-size-body: 1rem');
    expect(styles).toContain('--font-size-small: 0.875rem');
    expect(styles).toContain('--font-size-label: 0.75rem');
    expect(styles).toContain('--font-weight-regular: 400');
    expect(styles).toContain('--font-weight-emphasis: 600');
    expect(styles).toContain('--font-weight-heading: 700');
    expect(styles).not.toMatch(/font-weight: (500|650|800)/);
  });

  it('keeps font weights to regular, emphasis, and heading levels', () => {
    expect(styles).toContain('--font-weight-regular: 400');
    expect(styles).toContain('--font-weight-emphasis: 600');
    expect(styles).toContain('--font-weight-heading: 700');
    expect(styles).not.toMatch(/font-weight: (500|650|800)/);
  });
});
