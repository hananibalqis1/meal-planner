// tests/contrast.test.ts — computed WCAG AA guard for both pressed-state rules.
// jsdom does not compute the stylesheet cascade, so read the source and compute
// each pressed foreground/background ratio directly from the declared hex tokens.
// @ts-expect-error - @types/node is intentionally absent (no new packages); fs is available at runtime.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/styles.css', 'utf8');
const MIN_RATIO = 4.5;

const PRESSED_SELECTORS = [
  ".store-chooser__actions button[aria-pressed='true']",
  ".cheat-buckets button[aria-pressed='true']",
] as const;

/** Linearize one 8-bit channel of a #rrggbb token per WCAG 2.x. */
function channel(hexPair: string): number {
  const scaled = Number.parseInt(hexPair, 16) / 255;
  return scaled <= 0.03928 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4;
}

/** Relative luminance of a #rrggbb token per WCAG 2.x. */
function luminance(hex: string): number {
  const red = channel(hex.slice(1, 3));
  const green = channel(hex.slice(3, 5));
  const blue = channel(hex.slice(5, 7));
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/** Contrast ratio between two #rrggbb tokens, always >= 1. */
function contrastRatio(foreground: string, background: string): number {
  const lighter = Math.max(luminance(foreground), luminance(background));
  const darker = Math.min(luminance(foreground), luminance(background));
  return (lighter + 0.05) / (darker + 0.05);
}

/** Read a single hex declaration from a selector block; absence or duplication fails. */
function declaration(
  source: string,
  selector: string,
  property: 'background' | 'color',
): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const blocks = [...source.matchAll(new RegExp(`${escaped}\\s*\\{([^}]*)\\}`, 'g'))];
  expect(blocks, `${selector} exists exactly once`).toHaveLength(1);
  const matches = [
    ...blocks[0][1].matchAll(
      new RegExp(`(?:^|;)\\s*${property}\\s*:\\s*(#[0-9a-fA-F]{6})\\s*(?:;|$)`, 'g'),
    ),
  ];
  expect(matches, `${selector} declares ${property} exactly once`).toHaveLength(1);
  return matches[0][1];
}

describe('focus indicator contrast', () => {
  it('keeps every focus outline token at or above 3:1 on white and on the selected-row tint', () => {
    const tokens = [...new Set(
      [...css.matchAll(/outline:\s*3px solid (#[0-9a-fA-F]{6})/g)].map(m => m[1].toLowerCase()),
    )];
    expect(tokens, 'a focus outline token exists').not.toHaveLength(0);
    for (const token of tokens) {
      expect(contrastRatio(token, '#ffffff'), `${token} on white`).toBeGreaterThanOrEqual(3);
      expect(contrastRatio(token, '#f1f8e9'), `${token} on selected tint`).toBeGreaterThanOrEqual(3);
    }
  });
});

describe('semantic visual tokens', () => {
  it('defines the shared surface, text, action, warning, error, and focus tokens', () => {
    expect(css).toMatch(/--color-surface:\s*#[0-9a-fA-F]{6}/);
    expect(css).toMatch(/--color-text:\s*#[0-9a-fA-F]{6}/);
    expect(css).toMatch(/--color-text-muted:\s*#[0-9a-fA-F]{6}/);
    expect(css).toMatch(/--color-primary:\s*#[0-9a-fA-F]{6}/);
    expect(css).toMatch(/--color-warning:\s*#[0-9a-fA-F]{6}/);
    expect(css).toMatch(/--color-error:\s*#[0-9a-fA-F]{6}/);
    expect(css).toMatch(/--color-focus:\s*#[0-9a-fA-F]{6}/);
  });
});

describe('pressed-state WCAG contrast', () => {
  for (const selector of PRESSED_SELECTORS) {
    it(`keeps ${selector} at or above WCAG AA ${MIN_RATIO}:1`, () => {
      const background = declaration(css, selector, 'background');
      const foreground = declaration(css, selector, 'color');
      const ratio = contrastRatio(foreground, background);
      expect(ratio, `${foreground} on ${background}`).toBeGreaterThanOrEqual(MIN_RATIO);
    });
  }
});
