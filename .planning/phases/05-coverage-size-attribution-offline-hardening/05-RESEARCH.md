---
phase: "5"
slug: "coverage-size-attribution-offline-hardening"
researched: "2026-12-03"
domain: "Offline-first PWA verification / hardening gate (Vitest, jsdom, vite-plugin-pwa, build-time byte gate)"
confidence: HIGH
nyquist_validation: true
security_enforcement: true
---

# Phase 5: Coverage, Size, Attribution & Offline Hardening - Research

**Researched:** 2026-12-03
**Domain:** Cross-cutting verification of an offline-first React PWA — reachability invariants, zero-runtime-network, snapshot/bundle size, CC BY 4.0 attribution, service-worker precache freshness.
**Confidence:** HIGH for in-repo facts (files read and commands run this session); MEDIUM for external PWA behaviour cited from official docs; LOW/`[ASSUMED]` items are isolated in the Assumptions Log.

## Summary

Phase 5 is **not** a feature phase. It is a verification and hardening gate over the already-complete Phases 1–4 (32/32 plans complete, `[VERIFIED: .planning/STATE.md:11-16,35]`). The only v1 requirement it owns is **DATA-02**: "Automated invariant tests prove every bundled shop and every district remains reachable and that no runtime network request is introduced" (`[VERIFIED: .planning/REQUIREMENTS.md:27]`). The five ROADMAP success criteria add the offline-install flow, devtools network silence, 165-district/shop reachability, attribution on every data-bearing screen (including both choosers), and the ~2 MB budget with a green suite (`[VERIFIED: .planning/ROADMAP.md:145-150]`).

The strong finding is that **most invariants already exist**. `tests/areas.test.ts` proves the area index references exactly the snapshot's shop codes and that all 165 districts are reachable as labeled search rows (`[VERIFIED: tests/areas.test.ts:29-48,75-86]`); `tests/coverage.test.ts` proves every district yields a priced four-meal week and a non-empty basket with correct arithmetic (`[VERIFIED: tests/coverage.test.ts:22-76]`); `tests/pipeline.test.mjs` proves determinism, loud byte-gate failure, `--from-snapshot`, and the 2,097,152-byte ceiling (`[VERIFIED: tests/pipeline.test.mjs:138-177]`); `scripts/refresh-data.mjs` enforces the gate at build time (`[VERIFIED: scripts/refresh-data.mjs:63,70,85-88,380-383]`). The suite is actually **250 passing tests across 25 files** this session — not 114 (`[VERIFIED: npm test -- --reporter=dot, 2026-12-03]`). The literal "114-test suite" in AGENTS.md/ROADMAP/UI-SPEC is stale; treat it as "full suite stays green."

The real gaps are narrow and concrete: (1) neither chooser renders the freshness/attribution footer — `AreaPicker.tsx` and `StoreChooser.tsx` end their root elements without any `.as-of`/`.attribution` node (`[VERIFIED: src/components/AreaPicker.tsx:72-126]`, `[VERIFIED: src/components/StoreChooser.tsx:46-102]`); (2) there is no automated "no runtime network request" test anywhere, although `src/` currently contains no `fetch(`/`XMLHttpRequest`/`sendBeacon` call at all (`[VERIFIED: grep of src/ this session — no matches]`); (3) the STATE.md Phase 5 blocker — "Re-check service-worker precache after the data rebuild so the offline snapshot is not stale" (`[VERIFIED: .planning/STATE.md:200]`) — has no automated guard; (4) the installed bundle size has no automated gate (measured 1,842,847 bytes this session, under budget).

**Primary recommendation:** Add exactly four automated guards — chooser attribution/freshness invariants, a zero-network spy + source guard, a `dist/` + `sw.js` build-gate, and a byte-gate command assertion — then route the two inherently manual criteria (offline install flow, devtools network silence) to the existing end-of-phase human backstop. Do not install packages, raise the byte ceiling, hardcode dates/premise codes, or add runtime fetches.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Reachability invariants (165 districts, all shops) | Database / Storage (committed snapshot) | API / Backend (pure `src/lib/` domain functions) | The artifacts (`prices.json`, `areas.json`) and the pure `districtCatalog`/`shopsForArea`/`buildBasket` functions are the source of truth; tests are headless Node/jsdom checks, not UI rendering. |
| Zero-runtime-network assertion | Browser / Client | Build tooling (source-level grep) | The prohibition is about the browser bundle; spy on browser globals in jsdom and grep `src/` so a future `fetch` cannot sneak in. |
| Byte gate (snapshot + installed bundle) | Build tooling (`scripts/refresh-data.mjs`) | CDN / Static (`dist/` precache payload) | The ceiling is enforced at build time, not at runtime; `dist/` is the static payload actually installed. |
| Attribution/freshness on both choosers | Browser / Client | API / Backend (`src/lib/price-data.ts` supplies `meta.license`, dates) | Rendering is a component concern; the strings come from the bundled snapshot's `meta`, never from a network response. |
| SW precache freshness after data rebuild | Browser / Client (service worker) | Build tooling (`vite.config.ts` / `workbox`) | `registerType: 'autoUpdate'` + a hashed precache manifest is the install/update contract; the guard verifies the manifest matches the current build. |
| Offline end-to-end flow + devtools check | Browser / Client (human) | — | Install/disconnect/devtools cannot be automated in jsdom; explicit end-of-phase human verification (`config.json` `human_verify_mode: "end-of-phase"`, `[VERIFIED: .planning/config.json:33]`). |

## Phase Requirements

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| DATA-02 | "Automated invariant tests prove every bundled shop and every district remains reachable and that no runtime network request is introduced" (`[VERIFIED: .planning/REQUIREMENTS.md:27]`) | Reachability is already covered by `tests/areas.test.ts:29-48,75-86` and `tests/coverage.test.ts:22-76`; the missing half is the zero-network guard (new `tests/offline.test.tsx` + source-level grep) documented in Architecture Patterns, Code Examples, and Validation Architecture. |
</phase_requirements>

## Project Constraints (from AGENTS.md)

These are authoritative and must not be contradicted by the plan:

- **Offline-first:** "no runtime network calls; all area/store data must be bundled or derived at build time." (`[VERIFIED: AGENTS.md Constraints]`)
- **Data shape:** only `state`, `district`, `premise`, free-text `address` available from PriceCatcher. (`[VERIFIED: AGENTS.md Constraints]`)
- **Size:** "the committed snapshot was kept under ~2 MB; expanding shop coverage must be balanced against install size." (`[VERIFIED: AGENTS.md Constraints]`)
- **Halal:** all recipes and priced items remain halal-filtered. (`[VERIFIED: AGENTS.md Constraints]`)
- **Attribution:** "CC BY 4.0 data.gov.my attribution must stay in UI and README." (`[VERIFIED: AGENTS.md Constraints]`)
- **Quality:** suite must stay green (`AGENTS.md` says 114 tests; actual verified count is 250 — see Finding F5). (`[VERIFIED: AGENTS.md Constraints]` + `[VERIFIED: npm test run 2026-12-03]`)
- **Stack/runtime:** Node 24+ and npm; strict TypeScript (`tsc -b`), plain CSS with no design system, React 19, Vitest 5 + jsdom, Vite 8, `vite-plugin-pwa` 2.0.0 with `registerType: 'autoUpdate'`. (`[VERIFIED: AGENTS.md stack section]`, `[VERIFIED: vite.config.ts:1-29]`, `[VERIFIED: package.json:1-33]`)
- **No new dependencies / no new design tokens / no runtime fetch** in this phase. (`[VERIFIED: .planning/phases/05-.../05-UI-SPEC.md:14,28,150-156]`)
- **GSD workflow enforcement:** use GSD commands before file edits; `commit_docs: true`, `nyquist_validation: true`, `security_enforcement: true` at ASVS level 1, `human_verify_mode: end-of-phase`. (`[VERIFIED: AGENTS.md workflow section]`, `[VERIFIED: .planning/config.json:3,25,33,50-52]`)

No `CONTEXT.md` exists for this phase (orchestrator-confirmed; `init.phase-op 5` reports `has_context: false`), so there are no locked user decisions beyond AGENTS.md, ROADMAP success criteria, and the 05-UI-SPEC design contract.

## Standard Stack

This phase installs **no** packages. Every recommendation reuses the committed stack (`[VERIFIED: package.json:17-33]`).

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Vitest | 5.1.2 | All invariant tests, jsdom component tests, source-level guards | `test` script is `vitest run`; config lives in `vite.config.ts` (`[VERIFIED: package.json:10]`, `[VERIFIED: vite.config.ts:25-28]`) |
| @testing-library/react + user-event + jest-dom | 16.3.3 / 14.6.13 / 8.0.0 | Render choosers/App, drive area→store→basket, assert footer copy | Already used by `areapicker.test.tsx`, `storechooser.test.tsx`, `app.test.tsx` (`[VERIFIED: package.json:22-24]`) |
| jsdom | 31.0.1 | DOM environment where browser globals (`fetch`, XHR, `sendBeacon`) can be spied | Test environment is `'jsdom'` (`[VERIFIED: vite.config.ts:26]`) |
| TypeScript | 7.0.2 (strict) | Compile gate via `tsc -b` inside `npm run build` | `strict: true`, `noEmit: true` (`[VERIFIED: package.json:8,29]`, AGENTS.md stack) |
| Vite + @vitejs/plugin-react | 8.3.8 / 6.3.0 | Production bundle; where JSON snapshots become hashed JS chunks | Build is `tsc -b && vite build` (`[VERIFIED: package.json:8,27,30]`) |
| vite-plugin-pwa | 2.0.0 | Generates `dist/sw.js` + `manifest.webmanifest`; `registerType: 'autoUpdate'` | Precache/install contract (`[VERIFIED: package.json:31]`, `[VERIFIED: vite.config.ts:3,8-9]`) |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| Node built-ins (`node:fs`, `node:child_process`) | Node v24.22.3 | Source-level guards (`readFileSync`) and CLI byte-gate assertions | Same pattern as `tests/contrast.test.ts:4-8` and `tests/phase04-presentation.test.tsx:4-11` — `@types/node` deliberately absent, use `@ts-expect-error` (`[VERIFIED: tests/contrast.test.ts:4-8]`) |
| `scripts/refresh-data.mjs` CLI flags | in-repo | `--max-bytes 2097152`, `--from-snapshot` | Byte-gate reproduction without touching committed snapshots (`[VERIFIED: scripts/refresh-data.mjs:58-96,346-370]`) |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Vitest-built-in `vi.spyOn` on globals | `msw`, `nock`, Playwright network interception | Those are new dependencies / new harness; a spy is sufficient because the app should make **zero** requests, and jsdom already runs the real components. |
| Source-level `readFileSync` grep for banned APIs | Runtime-only spy | A spy catches calls during the tested flow only; a source grep fails-detect a `fetch` added to an untested branch. Use both. |
| Reusing existing test files | New `tests/offline.test.tsx` | A dedicated file gives the invariant a name the planner can reference; no new config needed because Vitest auto-discovers `tests/*.test.tsx`. |
| Human-only PWA check | Automated SW manifest assertion | Devtools offline install cannot run in jsdom; keep the human backstop but add a build-artifact assertion so a stale SW is detected automatically. |

**Installation:** none. Do not run `npm install` in this phase.

**Version verification:** verified from `package.json` (read this session) and the running environment: Node `v24.22.3`, npm `11.19.1`, suite `250 passed (25)` (`[VERIFIED: shell probes 2026-12-03]`). No registry lookup needed — no new packages.

## Package Legitimacy Audit

**Not applicable — this phase installs no external packages.** Every recommendation above reuses dependencies already present in `package.json` and confirmed in `node_modules` by prior phases. No WebSearch/training-discovered package name is introduced, so the package-name provenance rule and the `package-legitimacy check` gate are not triggered. (`[VERIFIED: package.json:17-33]`; `[VERIFIED: 05-UI-SPEC.md:150-156]`)

**Packages removed due to [SLOP] verdict:** none.
**Packages flagged as suspicious [SUS]:** none.

## Architecture Patterns

### System Architecture Diagram

```text
BUILD TIME (scripts/, not in browser)
  data.gov.my CSVs  ──▶ refresh-data.mjs ──▶ prices.json + areas.json
                            │  --max-bytes 2097152 ─▶ FAIL if combined > ceiling
                            ▼
                     static JSON imports (src/lib/price-data.ts, areas.ts, shops.ts)
                            │
                            ▼
RUNTIME (browser bundle — ZERO network after install)
  index.html ▶ main.tsx ▶ App.tsx
                          ├─▶ Onboarding / Settings ▶ AreaPicker  ─┐
                          │                           (searchAreas) │  area → store
                          └─▶ StoreChooser (shopsForArea) ──────────┘
                                        │ selectedCodes (React state only)
                                        ▼
                                buildBasket ▶ ShoppingList
                                        │
                                        ├─ .as-of  "Prices as of {dates}"
                                        └─ .attribution "Price data: {license}"
                                                 (both must also appear in BOTH choosers)

INSTALL / UPDATE (vite-plugin-pwa, registerType autoUpdate)
  npm run build ▶ dist/assets/index-<hash>.js (embeds both JSONs)
               ▶ dist/sw.js precache manifest [index-<hash>.js, css, html, icons, manifest]
               ▶ changed snapshot ⇒ changed hash ⇒ new precache manifest ⇒ SW auto-update

PHASE 5 VERIFICATION GATES (headless, added this phase)
  areas.test.ts / coverage.test.ts   ─▶ 165 districts + every shop reachable
  offline.test.tsx (NEW)             ─▶ fetch/XHR/sendBeacon spies = 0; src grep clean
  chooser invariant tests (NEW)      ─▶ /Prices as of/ + /CC BY 4.0/i in every state
  dist + sw.js gate (NEW)            ─▶ dist bytes < 2 MiB; sw.js references current hash
  pipeline.test.mjs                  ─▶ byte gate fails loudly; --from-snapshot works
  └─▶ HUMAN BACKSTOP: install PWA, disconnect, devtools network tab = empty
```

### Recommended Project Structure

```text
tests/
├── areas.test.ts               # existing — 165 districts / all shops reachable (do not weaken)
├── coverage.test.ts            # existing — priced week + basket in every district (do not weaken)
├── pipeline.test.mjs           # existing — determinism + byte-ceiling CLI tests
├── areapicker.test.tsx         # extend — chooser freshness/attribution invariant
├── storechooser.test.tsx       # extend — chooser freshness/attribution invariant
├── settings.test.tsx           # existing — license already asserted; optionally pin freshness
├── shoppinglist.test.tsx       # existing — exact strings pinned at :490,:493
├── offline.test.tsx            # NEW — zero-network spy + source-level banned-API guard
└── build-gate.test.ts          # NEW — dist byte total + sw.js precache manifest hash guard
src/
├── components/AreaPicker.tsx   # add compact .as-of + .attribution footer (all branches)
├── components/StoreChooser.tsx # add compact .as-of + .attribution footer (all branches)
└── styles.css                  # UNCHANGED — .as-of/.attribution already exist at :399-404
scripts/refresh-data.mjs        # UNCHANGED — byte gate already present
vite.config.ts                  # UNCHANGED — autoUpdate already present
```

### Pattern 1: Source-level guard (fail-detect a reverted mechanism)

**What:** Read source/config files with `readFileSync` inside a Vitest test and assert on their literal content. jsdom does not compute the CSS cascade and a DOM-only test cannot see a removed SW config line, so source-level guards are the established project pattern.
**When to use:** Any invariant about "no `fetch`", "`registerType: 'autoUpdate'` still present", CSS rule bodies, or generated-file bytes.
**Example** (adapted from the verified pattern in `tests/contrast.test.ts:4-8` and `tests/phase04-presentation.test.tsx:4-21`):

```ts
// @ts-expect-error - @types/node is intentionally absent; fs is available at runtime.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const pwaConfig = readFileSync('vite.config.ts', 'utf8');
const srcFiles = ['src/App.tsx', 'src/main.tsx', 'src/lib/price-data.ts', /* ... */];

describe('offline hardening source guard', () => {
  it('keeps autoUpdate registration', () => {
    expect(pwaConfig).toMatch(/registerType:\s*'autoUpdate'/);
  });
  it('introduces no browser network API', () => {
    for (const file of srcFiles) {
      expect(readFileSync(file, 'utf8'), file).not.toMatch(/\bfetch\s*\(|XMLHttpRequest|sendBeacon/);
    }
  });
});
```

`[VERIFIED: tests/contrast.test.ts:4-8]` `[VERIFIED: tests/phase04-presentation.test.tsx:4-21]` `[VERIFIED: vite.config.ts:8-9]`

### Pattern 2: Zero-network spy around the real flow

**What:** Install `vi.spyOn(globalThis, 'fetch')` / `vi.spyOn(XMLHttpRequest.prototype, 'open')` / `vi.spyOn(navigator, 'sendBeacon')` before rendering, drive the area → store → basket interaction with user-event, assert zero calls.
**When to use:** DATA-02's "no runtime network request is introduced" clause. The app has no HTTP client today (`[VERIFIED: grep of src/ this session — no matches]`), so the spy should stay at zero; a future `fetch` becomes a red test.
**Example** (shape grounded in `tests/app.test.tsx` / `tests/areapicker.test.tsx` interaction patterns; the spy choice is `[ASSUMED]` best practice, not verified against official docs because WebSearch was unavailable — see Assumptions Log):

```ts
const fetchSpy = vi.spyOn(globalThis, 'fetch');
const openSpy = vi.spyOn(XMLHttpRequest.prototype, 'open');
// render App → type a postcode → click a result → tick a shop → regenerate basket
expect(fetchSpy).not.toHaveBeenCalled();
expect(openSpy).not.toHaveBeenCalled();
```

### Pattern 3: Chooser provenance footer in every branch

**What:** Put the `.as-of` and `.attribution` nodes **after** the `error ? … : empty ? … : populated` conditional, inside the component's root element, so they survive error, empty, and populated states alike.
**When to use:** Success criterion 4 — attribution and `as of` on every data-bearing screen including both choosers (`[VERIFIED: .planning/ROADMAP.md:149]`).
**Exact strings to render** (verbatim from the pinned source and UI-SPEC):
- `Prices as of {dates}` — from `priceData.meta.sourceDates`, most-recent-first; fallback literal `Prices as of unknown` (`[VERIFIED: .planning/phases/05-.../05-UI-SPEC.md:96]`, `[VERIFIED: src/components/ShoppingList.tsx:224]`).
- `Price data: {license}` where `license` is `CC BY 4.0 — data.gov.my PriceCatcher (Jabatan Perangkaan Malaysia)` (`[VERIFIED: scripts/refresh-data.mjs:56]`, `[VERIFIED: src/components/ShoppingList.tsx:248]`, `[VERIFIED: tests/shoppinglist.test.tsx:493]`).

```tsx
<section className="card store-chooser">
  {/* existing heading / count / conditional lists — unchanged */}
  <p className="as-of">Prices as of {latestDate}</p>
  <footer className="attribution">Price data: {priceData.meta.license}</footer>
</section>
```

`latestDate = [...priceData.meta.sourceDates].sort().reverse()[0] ?? 'unknown'` — mirrors the existing `[...new Set(...)].sort().reverse()` derivation in `ShoppingList.tsx:46,134` and `Settings.tsx:108`, but reads `meta.sourceDates` as the UI-SPEC directs. **Do not hardcode `2026-11-25` in a test** — that value is a current fixture and will change on data refresh (`[VERIFIED: tests/shoppinglist.test.tsx:490]`). Invariant assertions should use `/Prices as of/` and `/CC BY 4.0/i` as the UI-SPEC hardening section prescribes (`[VERIFIED: 05-UI-SPEC.md:100,133]`).

### Pattern 4: Build-artifact verification

**What:** After `npm run build`, assert `dist/` total bytes and that `dist/sw.js` precache manifest references the current hashed JS chunk. Measured baseline this session:
- `npm run build` exit 0; `dist/` total **1,842,847 bytes** (< 2,097,152) (`[VERIFIED: shell build + find, 2026-12-03]`).
- Main chunk `dist/assets/index-D7nKkIc7.js` = **1,813,903 bytes**; it embeds the 1.39 MB snapshot (`[VERIFIED: shell build, 2026-12-03]`).
- `dist/sw.js` contains **8** precache entries including `assets/index-D7nKkIc7.js`, `favicon.svg`, `icon-192.png`, `icon-512.png`, `manifest.webmanifest`, with `skipWaiting()` + `clientsClaim()` (`[VERIFIED: cat dist/sw.js, 2026-12-03]`).

This confirms both JSONs are compiled into the JS chunk (static imports at `src/lib/price-data.ts:3`, `src/lib/areas.ts:3`, `src/lib/shops.ts:3`), so Workbox precaches them via the hashed JS asset by default (`[VERIFIED: src/lib/*.ts imports]`, `[CITED: https://vite-pwa-org.netlify.app/guide/service-worker-precache]`).

### Anti-Patterns to Avoid

- **Hardcoding premise codes, district labels, or freshness dates in the new guards.** Prior phases deliberately derive fixtures from committed JSON (`[VERIFIED: tests/storechooser.test.tsx:22-41]`, `[VERIFIED: STATE.md:128]`); a data refresh must not require test edits.
- **Asserting a single exact freshness date** (e.g. `Prices as of 2026-11-25`) for the new chooser footers — use regex `/Prices as of/`. The exact-string pin at `tests/shoppinglist.test.tsx:490` is a legacy screen assertion, not a model for new invariants.
- **Raising `--max-bytes` to make a gate pass.** The UI-SPEC locks the 2,097,152-byte ceiling (`[VERIFIED: 05-UI-SPEC.md:132]`); the current artifacts are at 1,569,506 bytes combined (`[VERIFIED: wc -c, 2026-12-03]`), ~528 KB of headroom.
- **Adding a `fetch` "prewarmer" or an analytics beacon to verify offline** — that would violate the offline-first constraint and fail the new guard.
- **Building a new design system or touching `styles.css` for the footer** — `.as-of`/`.attribution` already exist at `src/styles.css:399-404` with `font-size: 0.9rem; margin: 0.5rem 0` (`[VERIFIED: src/styles.css:399-404]`).
- **Weakening the 165-district count or the per-district basket assertions** — explicitly locked (`[VERIFIED: 05-UI-SPEC.md:130]`).

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Byte gate | Custom compression/size calculator | `node scripts/refresh-data.mjs --from-snapshot … --max-bytes 2097152`; `find dist -type f` sum | The CLI already throws `exceeds the … byte offline budget` and is tested (`[VERIFIED: scripts/refresh-data.mjs:361-363]`, `[VERIFIED: tests/pipeline.test.mjs:151-158]`) |
| Offline precache | Custom service worker or cache script | Existing `VitePWA({ registerType: 'autoUpdate' })` + Workbox default globPatterns | Official docs: Workbox traverses `dist/` and precaches JS/CSS/HTML; a changed resource changes the precache manifest and triggers a new SW version (`[CITED: https://vite-pwa-org.netlify.app/guide/service-worker-precache]`) |
| Network blocking in tests | Custom `fetch` replacement / mock server | `vi.spyOn` on `fetch`, `XMLHttpRequest.prototype.open`, `navigator.sendBeacon` | Zero expected calls; a spy is the minimal fail-detect mechanism (`[ASSUMED]` — pattern choice) |
| Attribution strings | New copy constants | `priceData.meta.license` and the existing `Prices as of` derivation | Strings are already pinned in `tests/shoppinglist.test.tsx:490,493` and rendered in Settings/ShoppingList (`[VERIFIED: src/components/Settings.tsx:178]`, `[VERIFIED: src/components/ShoppingList.tsx:224,248]`) |
| Reachability enumeration | New district list | `tests/areas.test.ts` + `tests/coverage.test.ts` | Both already scan the full committed snapshot (`[VERIFIED: tests/areas.test.ts:12-27]`, `[VERIFIED: tests/coverage.test.ts:26-40]`) |

**Key insight:** almost every hard problem in this phase was solved in Phases 1–4. The planner's job is to **add guards around existing behaviour**, not to reimplement it.

## Runtime State Inventory

> Omit — this is not a rename/refactor/migration phase. No string rename, no data migration, no OS-registered state, no secret/env-var rename. The data rebuild concern is a *build artifact freshness* check, covered in Architecture Patterns / Environment Availability, not a runtime-state migration.

## Common Pitfalls

### Pitfall 1: The stale "114-test" baseline
**What goes wrong:** A plan asserts "114 tests pass" and appears to fail because the real count is 250 (or a future count differs).
**Why it happens:** AGENTS.md/ROADMAP/UI-SPEC were authored when the suite had 114 tests; it has grown through Phases 3–4 (`[VERIFIED: .planning/STATE.md:164]` mentions 201 tests at one point).
**How to avoid:** Write the gate as `npm test` green with no hardcoded test count. Record the observed baseline (250 passed / 25 files, `[VERIFIED: npm test 2026-12-03]`) as informational only.
**Warning signs:** A task command like `npm test -- --reporter=dot | grep '114'`.

### Pitfall 2: SW precache serves a stale snapshot after a data rebuild
**What goes wrong:** `prices.json`/`areas.json` are regenerated but the installed PWA keeps serving the old embedded data because the SW was not updated.
**Why it happens:** The snapshot is compiled into a hashed JS chunk; Workbox only downloads new precache resources when the SW itself changes (`[CITED: https://vite-pwa-org.netlify.app/guide/service-worker-precache]`). The STATE.md Phase 5 blocker names this explicitly (`[VERIFIED: .planning/STATE.md:200]`).
**How to avoid:** Re-run `npm run build` after any snapshot change, then assert `dist/sw.js` references the current `dist/assets/index-*.js` hash and that `registerType: 'autoUpdate'` still exists in `vite.config.ts`; route the actual install/disconnect check to end-of-phase human verification.
**Warning signs:** `sw.js` references an old hash; no `skipWaiting`/`clientsClaim` in the generated SW (current SW has both, `[VERIFIED: cat dist/sw.js]`).

### Pitfall 3: Chooser footer disappears in empty/error states
**What goes wrong:** Attribution is added only to the populated branch; `No areas found` / `No shops found` / `role="alert"` states show unattributed panels, failing success criterion 4.
**Why it happens:** Both `AreaPicker` and `StoreChooser` use a nested `error ? … : empty ? … : populated` ternary inside their root (`[VERIFIED: src/components/AreaPicker.tsx:87-124]`, `[VERIFIED: src/components/StoreChooser.tsx:52-100]`).
**How to avoid:** Place the footer **after** the conditional block, as a sibling inside the root element; test each state explicitly.
**Warning signs:** An invariant that renders only a postcode query and checks one tree.

### Pitfall 4: Hardcoded dates/premise codes in new tests
**What goes wrong:** A data refresh changes `asOf` dates or premise codes and the "invariant" test goes red for a non-defect.
**Why it happens:** The committed snapshot regenerates; `tests/shoppinglist.test.tsx:490` pins `Prices as of 2026-11-25` as a legacy screen assertion, which is not a safe pattern for new guards.
**How to avoid:** Assert `/Prices as of/` and `/CC BY 4.0/i`; derive any premise fixtures from committed JSON as `tests/storechooser.test.tsx:22-41` does.
**Warning signs:** New test files containing `2026-11-25` or a literal premise code.

### Pitfall 5: Raising the byte ceiling
**What goes wrong:** The gate is relaxed instead of the artifact being controlled.
**Why it happens:** Time pressure when a rebuild grows the snapshot.
**How to avoid:** Keep `--max-bytes 2097152` (`[VERIFIED: scripts/refresh-data.mjs:70]`, `[VERIFIED: scripts/area-index.mjs:11-12]` with verbatim `export const MAX_GENERATED_BYTES = 2 * 1024 * 1024;`); current combined artifacts are 1,569,506 bytes (`[VERIFIED: wc -c]`).
**Warning signs:** A diff changing `2097152` or `2 * 1024 * 1024`.

### Pitfall 6: Source-level guard reads a path that doesn't exist / misses files
**What goes wrong:** A grep guard passes trivially because it checks only `src/App.tsx`, or crashes on a missing path.
**Why it happens:** New guard is added hastily.
**How to avoid:** Enumerate all `.ts`/`.tsx` files under `src/` (Node `readdirSync` with recursion, or an explicit list maintained alongside the guard) and assert the file list is non-empty before asserting no banned APIs.
**Warning signs:** `expect(files.length).toBeGreaterThan(0)` missing.

### Pitfall 7: Pre-existing React duplicate-key warnings
**What goes wrong:** A planner/executor mistakes `Encountered two children with the same key, 1964-oats` stderr output for a Phase 5 regression.
**Why it happens:** The warnings come from the existing ShoppingList test fixtures, not from Phase 5 changes (`[VERIFIED: npm test stderr 2026-12-03]`); the suite still reports 250 passed.
**How to avoid:** Treat as known noise; do not add a task to fix it in this hardening phase unless separately scoped.
**Warning signs:** A task titled "fix duplicate keys" appearing in the Phase 5 plan.

## Code Examples

All examples are grounded in files read this session or the official docs page cited.

### Byte gate (verify without touching committed data)

```bash
# Verified command shape: --from-snapshot derives only areas.json into /tmp and
# checks pricesBytes + areasBytes against the ceiling.
node scripts/refresh-data.mjs --from-snapshot src/data/generated/prices.json \
  --output /tmp/opencode/meal-planner-phase5/prices.json --max-bytes 2097152
# Success signal: "combined generated data: 1.50 MB / 2.00 MB ceiling"
# Failure signal: "generated data N bytes exceeds the 2097152 byte offline budget"
```

`[VERIFIED: scripts/refresh-data.mjs:346-370]` `[VERIFIED: tests/pipeline.test.mjs:151-158]` — the CLI writes only `areas.json`; the `--output` prices file is not created (`[VERIFIED: tests/pipeline.test.mjs:168]`).

### Chooser footer — exact strings from committed source

```tsx
// AreaPicker.tsx / StoreChooser.tsx root, AFTER the conditional branch:
<p className="as-of">Prices as of {latestDate}</p>
<footer className="attribution">Price data: {priceData.meta.license}</footer>
```
where `priceData.meta.license` = `CC BY 4.0 — data.gov.my PriceCatcher (Jabatan Perangkaan Malaysia)` (`[VERIFIED: scripts/refresh-data.mjs:56]`) and `latestDate` is derived from `priceData.meta.sourceDates` most-recent-first with `'unknown'` fallback (`[VERIFIED: 05-UI-SPEC.md:96]`). The comparable verbatim source lines are `<p className="as-of">Prices as of {dates.length > 0 ? dates.join(', ') : 'unknown'}</p>` (`[VERIFIED: src/components/ShoppingList.tsx:223-225]`) and `<footer className="attribution">Price data: {priceData.meta.license}</footer>` (`[VERIFIED: src/components/ShoppingList.tsx:248]`).

### Invariant assertion shape

```ts
// Both choosers, in each of empty / populated (and error where reachable):
expect(container).toHaveTextContent(/Prices as of/);
expect(container).toHaveTextContent(/CC BY 4\.0/i);
```
Grounded in `[VERIFIED: 05-UI-SPEC.md:100,133]` and the existing regex style at `[VERIFIED: tests/price-data.test.ts:59]` (`expect(priceData.meta.license).toMatch(/CC BY 4\.0/)`).

### SW precache check (build artifact)

```bash
npm run build
grep -o 'url:' dist/sw.js | wc -l          # observed: 8
grep -oE 'assets/index-[A-Za-z0-9_-]+\.js' dist/sw.js \
  | grep -F "$(basename "$(ls dist/assets/index-*.js | grep -v css)")"
# Success: the hashed chunk in dist/assets is the one named in dist/sw.js.
```
`[VERIFIED: shell build + cat dist/sw.js, 2026-12-03]`; Workbox behaviour `[CITED: https://vite-pwa-org.netlify.app/guide/service-worker-precache]`.

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `PREMISES_PER_DISTRICT = 2` cap | All 2,137 priced premises, columnar `[catalog index, sen]` encoding | Phase 03 (G-03-14), `[VERIFIED: STATE.md:160-165]` | 1,569,506 bytes combined, under the unchanged 2 MiB gate; invariants now scan all districts/shops |
| Separate nested per-premise price objects | Single global catalog + integer-sen pairs inflated by `decodePriceData` | Phase 03, `[VERIFIED: src/lib/price-data.ts:6-27]` | Snapshot fits budget; no runtime fetch |
| Runtime price fetch / geocoder (considered) | Build-time snapshot + offline search only | Locked in REQUIREMENTS Out of Scope, `[VERIFIED: .planning/REQUIREMENTS.md:54-56]` | Phase 5 guard must prove zero network calls |
| Manual SW freshness assumption | `registerType: 'autoUpdate'` + hashed precache manifest | `vite.config.ts:8-9`, `[CITED: official docs]` | New build → new manifest → auto update; needs the STATE.md blocker guard |

**Deprecated/outdated:**
- The literal "114-test suite" baseline — superseded by 250 passing tests (`[VERIFIED: npm test 2026-12-03]`).
- The `PREMISES_PER_DISTRICT = 2` cap — explicitly superseded (`[VERIFIED: STATE.md:165]`).

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | `vi.spyOn` on `fetch`/`XHR.open`/`sendBeacon` is a sufficient automated proxy for "no runtime network request" (WebSearch was unavailable — HTTP 402 — so this is not doc-verified). | Architecture Pattern 2, Validation Architecture | Low: a real network call in the covered flow would still be caught; a call outside the driven flow needs the source grep backstop. |
| A2 | "Installed bundle under ~2 MB" means the raw `dist/` total, not a compressed transfer size. | Architecture Pattern 4, Open Questions | Low: measured 1,842,847 bytes passes either interpretation; if compressed is intended, the gate is looser, not stricter. |
| A3 | Deriving the chooser freshness date from `priceData.meta.sourceDates` (most-recent-first) is the intended string source, per UI-SPEC row 96, even though existing screens derive from rendered shop `asOf` values. | Architecture Pattern 3, Open Questions | Medium: the two derivations can display different dates; invariant tests should use `/Prices as of/` so both remain acceptable. |
| A4 | The end-of-phase human backstop covers PWA install + devtools network silence because jsdom cannot exercise a real service worker. | Architectural Responsibility Map, Validation Architecture | Low: `config.json` `human_verify_mode: "end-of-phase"` supports this (`[VERIFIED: .planning/config.json:33]`). |
| A5 | The 8-entry precache manifest observed in `dist/sw.js` will remain stable unless `vite.config.ts` or asset names change. | Architecture Pattern 4 | Low: the guard should assert the *current hash is referenced*, not an exact entry count. |

## Open Questions (RESOLVED)

1. **Exact meaning of "installed bundle under ~2 MB"** (`ROADMAP.md:150`) — RESOLVED: gate on raw `dist/` total ≤ 2,097,152 bytes (adopted in plans 05-01/05-03/05-04).
   - What we know: `dist/` totals 1,842,847 bytes raw; the snapshot alone is 1,569,506 bytes (`[VERIFIED: shell]`).
   - What's unclear: whether the budget counts raw precache bytes, gzip/brotli transfer, or just the data artifacts.
   - Recommendation: gate on raw `dist/` total ≤ 2,097,152 (strictest reading, currently green) and note the interpretation in VERIFICATION.md.

2. **Which date the chooser freshness line should show** (`05-UI-SPEC.md:96` vs `ShoppingList.tsx:224`) — RESOLVED: choosers derive from most-recent `sourceDates`, asserted with `/Prices as of/` regex (adopted in plans 05-02/05-03; UI-SPEC contract).
   - What we know: UI-SPEC says most-recent `priceData.meta.sourceDates` (currently 2026-11-29); screens derive from rendered shop `asOf` (e.g. 2026-11-25 pinned in a test).
   - What's unclear: whether "consistent across every data-bearing screen" requires identical displayed dates.
   - Recommendation: implement the UI-SPEC derivation (most-recent `sourceDates`) in the two choosers and assert only `/Prices as of/`; do not rewrite existing screens in a hardening phase.

3. **How much of the SW freshness blocker can be automated** (`STATE.md:200`) — RESOLVED: Wave 0 `tests/build-gate.test.ts` asserts current-hash presence in `dist/sw.js`; PWA install/offline flow remains a human backstop (adopted in plans 05-01/05-04).
   - What we know: `sw.js` is generated with the current hashed chunk this session; docs say a changed resource changes the precache manifest (`[CITED: official docs]`).
   - What's unclear: whether to add a build-time script that fails if `sw.js` references a non-existent chunk, or only a test that reads `dist/` after a build.
   - Recommendation: add a `tests/build-gate.test.ts` that (a) confirms `dist/` exists and is under budget, (b) extracts the `index-*.js` filename from `dist/` and asserts it appears in `dist/sw.js`; make it a Wave 0 task so the build runs before the assertion. Pair with the human offline check.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | Build, tests, refresh-data CLI | ✓ | v24.22.3 (AGENTS.md requires 24+) | — |
| npm | `npm test`, `npm run build` | ✓ | 11.19.1 | — |
| Vitest 5.1.2 | All invariant tests | ✓ | installed in `node_modules` | — |
| jsdom 31.0.1 | Component/network-spy tests | ✓ | installed | — |
| TypeScript 7.0.2 | `tsc -b` strict gate | ✓ | installed | — |
| Vite 8.3.8 + plugin-react 6.3.0 | `npm run build` | ✓ | installed | — |
| vite-plugin-pwa 2.0.0 | `dist/sw.js`, `manifest.webmanifest` | ✓ | installed; build emitted 8-entry precache manifest | — |
| `data/pricecatcher/*.csv` | Full data refresh (`refresh-data.mjs`) | ✗ (not needed) | absent | `--from-snapshot` mode regenerates only `areas.json` from committed `prices.json`; no CSVs required (`[VERIFIED: scripts/refresh-data.mjs:346-370]`) |
| Browser with Service Worker + HTTPS | Human PWA install/offline check | human step | — | end-of-phase human verification; not runnable in jsdom |

**Missing dependencies with no fallback:** none for automated work.
**Missing dependencies with fallback:** raw CSVs (fallback: `--from-snapshot`); real browser SW install (fallback: end-of-phase human check).

## Validation Architecture

`workflow.nyquist_validation` is `true` (`[VERIFIED: .planning/config.json:25]`) — section included.

### Test Framework

| Property | Value |
|----------|-------|
| Framework | Vitest 5.1.2 + @testing-library/react 16.3.3 + jsdom 31.0.1 (`[VERIFIED: package.json:21-32]`) |
| Config file | `vite.config.ts` (`test.environment: 'jsdom'`, `setupFiles: ['tests/setup.ts']`) (`[VERIFIED: vite.config.ts:25-28]`) |
| Quick run command | `npm test -- tests/<file>.test.tsx` (prior-phase proven form; e.g. `npm test -- tests/shoppinglist.test.tsx`) |
| Full suite command | `npm test` — observed `250 passed (25)` on 2026-12-03 (`[VERIFIED: npm test -- --reporter=dot]`) |
| Strict build | `npm run build` (`tsc -b && vite build`) — exit 0 observed this session (`[VERIFIED: shell build]`) |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|--------------|
| DATA-02 (reachability half) | Every bundled shop referenced; all 165 districts reachable as labeled rows | unit / data-wide | `npm test -- tests/areas.test.ts` | ✅ (`[VERIFIED: tests/areas.test.ts:29-86]`) |
| DATA-02 (reachability half) | Every district yields priced 4-meal week + non-empty basket; arithmetic invariants | unit / data-wide | `npm test -- tests/coverage.test.ts` | ✅ (`[VERIFIED: tests/coverage.test.ts:22-76]`) |
| DATA-02 (no-network half) | No `fetch`/`XHR`/`sendBeacon` call in area→store→basket flow | component + source guard | `npm test -- tests/offline.test.tsx` | ❌ Wave 0 |
| DATA-02 (no-network half) | `src/` contains no network API token; `registerType: 'autoUpdate'` retained | source guard | `npm test -- tests/offline.test.tsx` | ❌ Wave 0 |
| SC-4 (attribution) | Both choosers show `/Prices as of/` and `/CC BY 4.0/i` in empty + populated states | component invariant | `npm test -- tests/areapicker.test.tsx tests/storechooser.test.tsx` | ⚠️ files exist; assertions ❌ Wave 0 |
| SC-4 (attribution) | ShoppingList/Settings keep exact existing strings | regression | `npm test -- tests/shoppinglist.test.tsx tests/settings.test.tsx` | ✅ (`[VERIFIED: tests/shoppinglist.test.tsx:487-494]`, `[VERIFIED: tests/settings.test.tsx:274-289]`) |
| SC-5 (size) | Snapshot combined ≤ 2,097,152 bytes; gate fails loudly | CLI test | `npm test -- tests/pipeline.test.mjs` | ✅ (`[VERIFIED: tests/pipeline.test.mjs:151-177]`) |
| SC-5 (size) | `dist/` total < 2 MiB; `sw.js` references current hashed chunk | build artifact gate | `npm run build` then `npm test -- tests/build-gate.test.ts` | ❌ Wave 0 |
| SC-1 / SC-2 (offline install + devtools) | Install PWA, disconnect, full flow, zero network requests | manual-only | human backstop (no automated command); justify: jsdom cannot exercise a real service worker or devtools network tab | n/a |
| SC-5 (suite) | Full suite green + strict build | regression | `npm test` && `npm run build` | ✅ |

### Sampling Rate

- **Per task commit:** `npm test -- tests/<touched-file>.test.tsx` (plus the exact prior-phase commands: `npm test -- tests/app.test.tsx`, `npm test -- tests/basket.test.ts`, `npm test -- tests/shoppinglist.test.tsx`, `npm test -- tests/phase04-presentation.test.tsx`).
- **Per wave merge:** `npm test` (full suite, currently 250) **and** `npm run build`.
- **Phase gate:** Full suite green + strict build green + byte-gate command green + `dist/`/`sw.js` gate green before `/gsd-verify-work`; then the end-of-phase human offline check.

### Wave 0 Gaps

- [ ] `tests/offline.test.tsx` — zero-network spy + source-level banned-API/autoUpdate guard (covers DATA-02 no-network half).
- [ ] `tests/build-gate.test.ts` — `dist/` byte total + `sw.js` current-hash assertion; requires `npm run build` to have run first (covers SC-5 installed bundle + SW freshness blocker).
- [ ] `tests/areapicker.test.tsx` — add footer presence assertions for empty and populated states (existing file, new cases).
- [ ] `tests/storechooser.test.tsx` — add footer presence assertions for empty, populated, and error states (existing file, new cases).
- [ ] Footer implementation in `src/components/AreaPicker.tsx` and `src/components/StoreChooser.tsx` (production code these tests target).
- [ ] Framework install: none — all dependencies present; no `npm install` task needed.

*(Existing infrastructure otherwise covers reachability, size-ceiling CLI, and screen attribution.)*

### Failure Signals (explicit)

| Gate | Pass signal | Fail signal |
|------|-------------|-------------|
| Byte gate CLI | `combined generated data: 1.50 MB / 2.00 MB ceiling` | `generated data N bytes exceeds the 2097152 byte offline budget` (`[VERIFIED: scripts/refresh-data.mjs:362]`) |
| Snapshot size | `prices.json` 1,391,019 + `areas.json` 178,487 = 1,569,506 bytes (`[VERIFIED: wc -c]`) | Either artifact grows so combined > 2,097,152 |
| Build | `npm run build` exit 0 | any `tsc -b` error or Vite build error |
| dist bytes | `find dist -type f …` sum = 1,842,847 bytes this session; gate ≤ 2,097,152 | sum > 2,097,152 |
| SW freshness | `dist/sw.js` contains `assets/index-D7nKkIc7.js` (current hash) | SW references a hash not present in `dist/assets/`, or no `skipWaiting`/`clientsClaim` |
| No network | spies at 0 calls; source grep clean | any `fetch`/`XHR.open`/`sendBeacon` call or token |
| Attribution | `/Prices as of/` and `/CC BY 4.0/i` in each chooser tree, all states | missing in any state |
| Suite | `250 passed (25)` or greater, zero failed | any failed test |

## Security Domain

`security_enforcement: true`, `security_asvs_level: 1` (`[VERIFIED: .planning/config.json:50-51]`). This phase adds no auth/session/crypto surface; its security value is provenance integrity and input handling.

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|------------------|
| V2 Authentication | no | No accounts, no login, no backend (`[VERIFIED: REQUIREMENTS.md:59]`) |
| V3 Session Management | no | No sessions; one versioned `localStorage` state blob (`[VERIFIED: AGENTS.md stack/CONVENTIONS]`) |
| V4 Access Control | no | Single-user offline app, no roles |
| V5 Input Validation | yes | `isAppState` runtime guards on load; `safeSearch`/`safeShops` catch raw exceptions and render documented `role="alert"` copy (`[VERIFIED: src/components/AreaPicker.tsx:25-32]`, `[VERIFIED: src/components/StoreChooser.tsx:20-28]`); postcode keys pinned to `/^\d{5}$/` (`[VERIFIED: tests/areas.test.ts:50-58]`) |
| V6 Cryptography | no | No secrets, no crypto; HTTPS is a hosting requirement for SW install only |

### Known Threat Patterns for {static React PWA + build-time JSON}

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Runtime fetch exfiltrating user data / injecting prices | Information disclosure / Tampering | Zero network APIs in `src/`; zero-network spy + source grep guard (`[VERIFIED: grep this session]`) |
| Stale service worker serving superseded snapshot | Tampering / Repudiation | `registerType: 'autoUpdate'` + hashed precache manifest assertion + human offline re-check (`[VERIFIED: vite.config.ts:8-9]`, `[CITED: official docs]`) |
| Raw exception text leaking to UI | Information disclosure | Defensive `role="alert"` copy only; tests assert raw sentinel never reaches DOM (`[VERIFIED: tests/storechooser.test.tsx:219-231]`) |
| Attribution/license removed from a data-bearing screen | Repudiation (compliance) | CC BY 4.0 + `as of` footer invariants on all choosers/screens (`[VERIFIED: 05-UI-SPEC.md:133]`; AGENTS.md attribution constraint) |

## Sources

### Primary (HIGH confidence)
- Files read this session: `tests/coverage.test.ts:1-77`, `tests/areas.test.ts:1-87`, `tests/pipeline.test.mjs:130-177`, `scripts/refresh-data.mjs:1-392`, `scripts/area-index.mjs:1-94`, `vite.config.ts:1-29`, `package.json:1-34`, `.planning/config.json:1-96`, `src/components/AreaPicker.tsx:1-129`, `src/components/StoreChooser.tsx:1-105`, `src/components/ShoppingList.tsx:40-84,215-252`, `src/components/Settings.tsx:160-184`, `src/lib/price-data.ts:1-60`, `src/styles.css:390-409`, `tests/shoppinglist.test.tsx:470-496`, `tests/areapicker.test.tsx:1-176`, `tests/storechooser.test.tsx:1-249`, `tests/phase04-presentation.test.tsx:1-60`, `tests/contrast.test.ts:1-30`, `tests/price-data.test.ts:1-72`, `tests/smoke.test.ts:1-2`.
- Commands run this session: `npm test -- --reporter=dot` (250 passed/25 files), `npm run build` (exit 0), `wc -c` on both snapshots, `find dist`, `cat dist/sw.js`, `grep` for network APIs in `src/`, Node/npm version probes, `init.phase-op 5`.
- Source-tier for external docs: `context7` → MEDIUM per `classify-confidence`; context7 MCP unavailable, so WebFetch used for the official page below.

### Secondary (MEDIUM confidence)
- `[CITED: https://vite-pwa-org.netlify.app/guide/service-worker-precache]` — Workbox precaches JS/CSS/HTML from `dist/`; browser downloads precache resources on first visit or when a new app version changes the manifest; `globPatterns` customization for other asset types. Cross-checked against the locally generated `dist/sw.js` (8 entries, all app assets including icons).

### Tertiary (LOW confidence)
- WebSearch was attempted for two queries and failed with HTTP 402 in this environment; no findings were derived from it. The spy-pattern recommendation (A1) is `[ASSUMED]` and logged above.

## Metadata

**Confidence breakdown:**
- Standard stack: **HIGH** — versions read from `package.json` and confirmed by running build/tests this session.
- Architecture: **HIGH** — all component/module boundaries read directly; SW precache behaviour cross-checked between official docs and the generated `dist/sw.js`.
- Pitfalls: **HIGH** for in-repo pitfalls (read + command-confirmed); **MEDIUM** for the SW staleness mechanism (docs + local artifact, not a live browser test).
- Recommendations: **MEDIUM** — the no-network spy pattern and the exact byte-gate interpretation are `[ASSUMED]` and flagged in the Assumptions Log.

**Research date:** 2026-12-03
**Valid until:** 2026-12-17 (stable codebase; re-verify after any data rebuild or dependency change).
