---
last_mapped_commit: cd927f88b6b9d84ccad3a0b25da91be6ddd28bec
last_mapped_at: 2026-11-27
---
# Technology Stack

**Analysis Date:** 2026-11-27

## Languages

**Primary:**
- TypeScript 7.0.2 (`package.json` devDependencies, installed version confirmed in `node_modules/typescript/package.json`) — all application code under `src/` (`src/main.tsx`, `src/App.tsx`, `src/components/*.tsx`, `src/lib/*.ts`, `src/data/*.ts`). Strict mode is on (`tsconfig.json`).
- JavaScript (ESM, `.mjs`) — build-time tooling and test harness: `scripts/refresh-data.mjs`, `scripts/csv.mjs`, `tests/pipeline.test.mjs`. `"type": "module"` in `package.json` makes all `.js`/`.mjs` files ESM.

**Secondary:**
- HTML — `index.html` (single `#root` mount point, loads `/src/main.tsx` as a module).
- CSS — `src/styles.css` (plain CSS, no preprocessor or CSS framework).
- JSON — `src/data/generated/prices.json` (committed build-time data snapshot, ~1.7 MB), `package.json`, `package-lock.json`, `tsconfig.json`.

## Runtime

**Environment:**
- Node.js 24+ required per `README.md` ("Requires Node 24+ and npm"); active environment is Node v24.22.3 / npm 11.19.1.
- Browser runtime: any modern browser with ES2022, `localStorage`, Service Workers and PWA install support. There is no server-side runtime in production — the app is a static bundle.
- No `.nvmrc` or `.node-version` file present; the version floor is documented only in `README.md`.

**Package Manager:**
- npm (lockfileVersion 3 at `package-lock.json`; committed).
- Install command documented in `README.md`: `npm ci` (or `npm install` on a fresh checkout).

## Frameworks

**Core:**
- React 19.3.1 (`package.json` dependencies) — UI library. Entry via `createRoot` + `StrictMode` in `src/main.tsx`. Components live in `src/components/` (`Dashboard.tsx`, `Onboarding.tsx`, `Settings.tsx`, `ShoppingList.tsx`, `WeekPlan.tsx`, `Dialog.tsx`).
- React DOM 19.3.1 (`package.json` dependencies) — browser rendering (`react-dom/client` in `src/main.tsx`).

**Testing:**
- Vitest 5.1.2 (`package.json` devDependencies) — runner for unit and component tests. Configured in `vite.config.ts` (`test.environment: 'jsdom'`, `setupFiles: ['tests/setup.ts']`); globals typed via `types: ["vitest/globals", ...]` in `tsconfig.json`.
- @testing-library/react 16.3.3, @testing-library/user-event 14.6.13, @testing-library/jest-dom 8.0.0 (`package.json` devDependencies) — component rendering, interaction and DOM assertions. `@testing-library/jest-dom/vitest` imported in `tests/setup.ts`.
- jsdom 31.0.1 (`package.json` devDependencies) — DOM environment for tests.
- node:test / node:assert — used by `tests/pipeline.test.mjs`; that file aliases `test` to Vitest's `it` when `process.env.VITEST` is set so the same test file works under both harnesses.

**Build/Dev:**
- Vite 8.3.8 (`package.json` devDependencies) — dev server and production bundler. Config in `vite.config.ts`; `defineConfig` is imported from `vitest/config` so test and build config share one file.
- @vitejs/plugin-react 6.3.0 (`package.json` devDependencies) — React JSX transform / Fast Refresh, registered in `vite.config.ts`.
- vite-plugin-pwa 2.0.0 (`package.json` devDependencies) — generates `dist/manifest.webmanifest` and `dist/sw.js` with `registerType: 'autoUpdate'`. Manifest values (name, icons, theme) are defined inline in `vite.config.ts`.
- TypeScript compiler via `tsc -b` — `npm run build` type-checks before Vite builds. Compiler options in `tsconfig.json`: `target: ES2022`, `module: ESNext`, `moduleResolution: bundler`, `jsx: react-jsx`, `strict: true`, `noEmit: true`, `skipLibCheck: true`, incremental build info at `node_modules/.tmp/tsconfig.tsbuildinfo`.

## Key Dependencies

**Critical:**
- react 19.3.1 / react-dom 19.3.1 — the only two runtime dependencies in `package.json`; the entire UI depends on them.
- vite 8.3.8 — powers `npm run dev`, `npm run build` and `npm run preview`.
- vite-plugin-pwa 2.0.0 — responsible for the offline/installable behavior described in `README.md` ("Offline / PWA notes"); changing its config changes caching and update semantics.
- typescript 7.0.2 — `strict` type checking gates every build.

**Infrastructure:**
- vitest 5.1.2 + jsdom 31.0.1 + @testing-library/* — the complete test stack; there is no separate assertion library beyond Vitest's built-in `expect` and jest-dom matchers.
- Node built-ins only for the data pipeline: `node:fs`, `node:path` in `scripts/refresh-data.mjs`; `node:child_process`, `node:assert/strict`, `node:test` in `tests/pipeline.test.mjs`. `scripts/csv.mjs` is a hand-written, dependency-free CSV parser.
- No backend framework, ORM, HTTP client, state-management library or CSS framework is present.

## Configuration

**Environment:**
- No `.env`, `.env.*` or other environment-config files exist; the app needs no secrets or runtime env vars. `README.md` documents that there is "no backend, no account and no runtime price API".
- Key user-facing configuration is persisted at runtime in `localStorage` under key `meal-planner` (version 1) by `src/lib/storage.ts`, not via environment variables.
- Data-refresh configuration is CLI-flag based in `scripts/refresh-data.mjs`: `--input-dir` (default `data/pricecatcher`), `--output` (default `src/data/generated/prices.json`), `--window-days` (default `30`), plus `--help`. Example invocation in `README.md`.

**Build:**
- `package.json` scripts: `dev` = `vite`, `build` = `tsc -b && vite build`, `preview` = `vite preview`, `test` = `vitest run`, `refresh-data` = `node scripts/refresh-data.mjs`.
- `tsconfig.json`, `vite.config.ts`, `index.html`. No ESLint, Prettier, Biome or other lint/format config detected. No CI/CD or deployment config detected.
- `src/vite-env.d.ts` provides Vite client typings. `.gitignore` excludes `node_modules/`, `dist/` and `.superpowers/`; the generated price snapshot is deliberately committed.

## Platform Requirements

**Development:**
- Node 24+, npm (`README.md`); Node v24.22.3 / npm 11.19.1 in the current environment.
- No database, service credentials, API keys or network access needed for normal development/tests — `src/data/generated/prices.json` is committed. Refreshing price data requires manually downloading three ~40 MB bulk CSVs (see `README.md`, `scripts/refresh-data.mjs`); the script never downloads them itself.

**Production:**
- Static hosting for the contents of `dist/`: `index.html`, `manifest.webmanifest`, icons (`favicon.svg`, `icon-192.png`, `icon-512.png`), generated `sw.js` and bundled JS/CSS. No server, backend, database or runtime API is required; any static file host works.
- HTTPS is needed for Service Worker / PWA install in real browsers (standard browser constraint; not enforced by repo config).

---

*Stack analysis: 2026-11-27*
