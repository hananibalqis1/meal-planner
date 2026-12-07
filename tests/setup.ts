import '@testing-library/jest-dom/vitest';

// Radix primitives measure their portals; jsdom does not provide this observer.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as typeof ResizeObserver;
