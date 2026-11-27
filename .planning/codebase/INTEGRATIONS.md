---
last_mapped_commit: cd927f88b6b9d84ccad3a0b25da91be6ddd28bec
last_mapped_at: 2026-11-27
---
# External Integrations

**Analysis Date:** 2026-11-27

## APIs & External Services

**Data.gov.my PriceCatcher (build-time only — NOT a runtime API):**
- Source: [data.gov.my PriceCatcher](https://data.gov.my/data-catalogue/pricecatcher), published by Jabatan Perangkaan Malaysia (Department of Statistics Malaysia), licensed CC BY 4.0.
- Three bulk CSV URLs recorded in `scripts/refresh-data.mjs` (`SOURCE_BASE_URL` at line 14) and repeated in `README.md`:
  - `https://storage.data.gov.my/pricecatcher/lookup_item.csv`
  - `https://storage.data.gov.my/pricecatcher/lookup_premise.csv`
  - `https://storage.data.gov.my/pricecatcher/pricecatcher_YYYY-MM.csv` (one monthly file; ~40 MB).
- Pipeline: `npm run refresh-data` → `scripts/refresh-data.mjs`. The script does **not** fetch anything over the network; it reads pre-downloaded CSVs from `--input-dir` using `node:fs` / `node:path` and a hand-written parser in `scripts/csv.mjs`. CLI options are defined in `parseArgs()` in `scripts/refresh-data.mjs`.
- Output: compact state → district → premise JSON written to `src/data/generated/prices.json` (default output path in `scripts/refresh-data.mjs`; ~1.7 MB, committed). `meta.sourceUrls`, `meta.sourceDates`, `meta.generatedAt` and `meta.license` are emitted by the pipeline (see `src/data/generated/prices.json` header and `README.md`).
- Consumers of the snapshot: `src/App.tsx`, `src/components/Onboarding.tsx`, `src/components/Settings.tsx`, `src/components/ShoppingList.tsx` all `import prices from '../data/generated/prices.json'` (or `./data/generated/prices.json` in `src/App.tsx`). Tests import the same snapshot (e.g. `tests/catalog.test.ts`, `tests/plan.test.ts`, `tests/settings.test.tsx`).
- Provenance is surfaced in the UI: `src/components/Settings.tsx` renders `data.meta.license` and `data.meta.sourceUrls`; `src/components/ShoppingList.tsx` shows the license in a footer and the catalog source note from `src/lib/catalog.ts`.
- License string is defined as `LICENSE` in `scripts/refresh-data.mjs` and displayed verbatim: "CC BY 4.0 — data.gov.my PriceCatcher (Jabatan Perangkaan Malaysia)".
- Test coverage of the pipeline: `tests/pipeline.test.mjs` runs the script against fixtures in `scripts/fixtures/pricecatcher/` via `node:child_process` and asserts filtering, median price, `asOf`, source URLs and license.

**Runtime network services:**
- None. No `fetch`, `XMLHttpRequest` or HTTP client call exists in `src/`. The only `https://` URL in application/build source is the PriceCatcher base URL constant in `scripts/refresh-data.mjs` (and the URLs rendered as links in `src/components/Settings.tsx`).
- No analytics, telemetry, advertising or error-reporting SDK is imported anywhere.

**Browser platform APIs used at runtime:**
- `localStorage` — persistence, `src/lib/storage.ts` (`saveState`, `loadState`).
- Clipboard API — `navigator.clipboard.writeText` in `src/components/ShoppingList.tsx` (copy-to-clipboard button, with manual-copy fallback).
- Print API — `window.print()` in `src/components/ShoppingList.tsx`.
- Service Worker / PWA APIs — registered/configured via `vite-plugin-pwa` in `vite.config.ts` (`registerType: 'autoUpdate'`); the generated `sw.js` caches the shell and bundled price snapshot so the app works offline, per `README.md`.
- Focus/DOM APIs — `document.activeElement`, `document.addEventListener` in `src/components/Dialog.tsx`; standard React `createRoot` in `src/main.tsx`.

## Data Storage

**Databases:**
- None. There is no SQL/NoSQL database, ORM, DB client or connection string in the project.

**Local/bundled data:**
- `src/data/generated/prices.json` — committed build-time snapshot (state → district → premise → items with price and `asOf`), loaded as a static JSON import in `src/App.tsx` and components; no runtime download.
- `localStorage` key `meal-planner`, value version `1` (`STORAGE_KEY`, `STATE_VERSION` in `src/lib/storage.ts`). `AppState` stores `profile`, `budget`, `plan`, `basket` and `cheatLog`. `saveState` wraps quota/blocked errors with actionable messages; `loadState` discards missing, corrupt, incompatible or structurally invalid payloads via the `isAppState` guard chain in `src/lib/storage.ts`. `src/App.tsx` calls `loadState()` on first render and `saveState` through its `persist` function.

**File Storage:**
- Local filesystem only, and only at build time: `scripts/refresh-data.mjs` reads CSVs from `--input-dir` and writes `src/data/generated/prices.json`; `scripts/csv.mjs` parses them. Raw CSVs are not committed (fixtures for tests live in `scripts/fixtures/pricecatcher/`).

**Caching:**
- Service-worker cache via `vite-plugin-pwa` in `vite.config.ts` (`registerType: 'autoUpdate'`, `includeAssets: ['favicon.svg']`); no explicit `workbox.runtimeCaching` rules are configured. `README.md` states the shell and bundled price snapshot are cached for offline use. No Redis/Memcached/external cache exists.

## Authentication & Identity

**Auth Provider:**
- None. `README.md` explicitly states "there is no backend, no account and no runtime price API". No OAuth, session, token or identity SDK appears in `package.json` or `src/`. User "profile" data is a local-only body-stats/location form (`src/components/Onboarding.tsx`, `src/components/Settings.tsx`) persisted in `localStorage` by `src/lib/storage.ts`.

## Monitoring & Observability

**Error Tracking:**
- None (no Sentry, Rollbar or similar). Runtime errors are surfaced to the user in-component (e.g. `saveError` in `src/App.tsx`, `error` state in `src/components/Settings.tsx`).

**Logs:**
- Build-time `console.log` build report and `console.error` on failure in `scripts/refresh-data.mjs` (usage text, source/dropped-row counts, top-10 shops, bytes written). No logging framework and no browser-side logging calls in `src/`.

## CI/CD & Deployment

**Hosting:**
- Not configured in-repo. `README.md` documents `npm run preview` for serving the built PWA and manual install/offline checks; production output is the static `dist/` directory (`index.html`, `manifest.webmanifest`, icons, `sw.js`). No hosting config (e.g. Netlify/Vercel/GitHub Pages) is present.

**CI Pipeline:**
- None detected — no `.yml`/`.yaml` workflow files, no CI config. Verification relies on local commands from `README.md`: `npm test` (`vitest run`) and `npm run build` (`tsc -b && vite build`).

## Environment Configuration

**Required env vars:**
- None. No `.env` files exist and no `import.meta.env` / `process.env` reads appear in `src/` (the only `process.env` reference is `process.env.VITEST` in `tests/pipeline.test.mjs`, a test-harness switch). Price data refresh is configured with CLI flags in `scripts/refresh-data.mjs`.

**Secrets location:**
- None — no secrets, credentials or API keys are used by this project.

## Webhooks & Callbacks

**Incoming:**
- None. The app exposes no HTTP endpoints or server.

**Outgoing:**
- None at runtime. The only outbound data access is the manual, build-time CSV preparation documented in `README.md` and `scripts/refresh-data.mjs`; the script itself reads local files only. Source URLs are rendered as clickable links in `src/components/Settings.tsx`.

---

*Integration audit: 2026-11-27*
