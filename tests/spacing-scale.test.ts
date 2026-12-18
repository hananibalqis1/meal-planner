// tests/spacing-scale.test.ts — guard the documented 8px spacing rhythm.
// jsdom does not compute the cascade, so read the stylesheet source directly,
// the same way tests/phase04-presentation.test.tsx pins visual contracts.
// @ts-expect-error - @types/node is intentionally absent; fs is available at runtime.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/styles.css', 'utf8');

/** Multiples of 4px with 10px as the UI-SPEC's locked control-padding exception. */
const ALLOWED = [4, 8, 12, 16, 20, 24, 28, 32, 48, 64, 10];

describe('spacing scale', () => {
  it('documents the scale and its exceptions at the top of the stylesheet', () => {
    expect(css).toMatch(/^\/\*[\s\S]*?8px[\s\S]*?exception[\s\S]*?\*\//);
  });

  it('defines semantic spacing tokens for the shared layout rhythm', () => {
    expect(css).toMatch(/--space-1:\s*0\.25rem/);
    expect(css).toMatch(/--space-2:\s*0\.5rem/);
    expect(css).toMatch(/--space-3:\s*0\.75rem/);
    expect(css).toMatch(/--space-4:\s*1rem/);
    expect(css).toMatch(/--space-6:\s*1\.5rem/);
    expect(css).toMatch(/--space-8:\s*2rem/);
    expect(css).toMatch(/--space-12:\s*3rem/);
    expect(css).toMatch(/--space-16:\s*4rem/);
  });

  it('keeps every margin, padding and gap on the 4px scale', () => {
    const declarations = [
      ...css.matchAll(/\b(margin-top|margin-right|margin-bottom|margin-left|padding-top|padding-right|padding-bottom|padding-left|margin|padding|gap|row-gap|column-gap)\s*:\s*([^;]+);/g),
    ];
    expect(declarations.length).toBeGreaterThan(10);

    for (const [, property, value] of declarations) {
      for (const token of value.trim().split(/\s+/)) {
        const match = token.match(/^(-?\d*\.?\d+)(rem|px)$/);
        if (!match) continue; // 0, auto, %, inherit, calc(...)
        const px = Math.round(Number(match[1]) * (match[2] === 'rem' ? 16 : 1));
        if (px === 0) continue;
        expect(ALLOWED, `${property}: ${token}`).toContain(px);
      }
    }
  });
});
