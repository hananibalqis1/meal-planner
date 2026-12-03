---
phase: "5"
slug: "coverage-size-attribution-offline-hardening"
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-03"
---

# Phase 5 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.
> Source: `05-RESEARCH.md` § Validation Architecture (verified against the live repo 2026-12-03).

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest 5.1.2 + @testing-library/react 16.3.3 + jsdom 31.0.1 |
| **Config file** | `vite.config.ts` (`test.environment: 'jsdom'`, `setupFiles: ['tests/setup.ts']`) |
| **Quick run command** | `npm test -- tests/<file>.test.tsx` |
| **Full suite command** | `npm test` — baseline `250 passed (25)` on 2026-12-03 (AGENTS.md's "114 tests" is stale) |
| **Strict build** | `npm run build` (`tsc -b && vite build`) — exit 0 baseline |
| **Estimated runtime** | ~30 seconds full suite; ~5 seconds quick run |

---

## Sampling Rate

- **After every task commit:** `npm test -- tests/<touched-file>.test.tsx` (plus any prior-phase proven command that covers the same path).
- **After every plan wave:** `npm test` **and** `npm run build`.
- **Before `/gsd-verify-work`:** Full suite green (≥250 passed, zero failed), strict build green, byte gates green.
- **Max feedback latency:** ~30 seconds.

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 5-01-01 | 01 | W0 | DATA-02 | — | N/A (offline source guard) | unit + source guard | `npm test -- tests/offline.test.tsx` | ❌ W0 | ⬜ pending |
| 5-01-02 | 01 | W0 | DATA-02 | — | N/A (build artifact gate) | CLI/build | `npm run build && npm test -- tests/build-gate.test.ts` | ❌ W0 | ⬜ pending |
| 5-02-01 | 02 | 1 | DATA-02 | — | N/A (reachability, never weaken) | data-wide | `npm test -- tests/areas.test.ts tests/coverage.test.ts` | ✅ | ⬜ pending |
| 5-02-02 | 02 | 1 | DATA-02 | — | N/A (no runtime network) | component + source guard | `npm test -- tests/offline.test.tsx` | ❌ W0 | ⬜ pending |
| 5-03-01 | 03 | 2 | DATA-02 | — | N/A (attribution text only) | component invariant | `npm test -- tests/areapicker.test.tsx tests/storechooser.test.tsx` | ⚠️ assertions W0 | ⬜ pending |
| 5-03-02 | 03 | 2 | DATA-02 | — | N/A (regression) | component | `npm test -- tests/shoppinglist.test.tsx tests/settings.test.tsx` | ✅ | ⬜ pending |
| 5-04-01 | 04 | 3 | DATA-02 | — | N/A (size + SW freshness) | CLI/build | `npm test -- tests/pipeline.test.mjs && npm run build && npm test -- tests/build-gate.test.ts` | ⚠️ partial W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `tests/offline.test.tsx` — zero-network spy + banned-API source guard + `registerType: 'autoUpdate'` guard (DATA-02 no-network half).
- [ ] `tests/build-gate.test.ts` — `dist/` total ≤ 2,097,152 bytes and `dist/sw.js` references the current hashed chunk (SC-5 + STATE.md Phase 5 SW-staleness blocker).
- [ ] `tests/areapicker.test.tsx` — add `/Prices as of/` + `/CC BY 4.0/i` assertions for empty and populated states.
- [ ] `tests/storechooser.test.tsx` — add the same assertions for empty, populated and error states.
- [ ] Framework install: none — all dependencies present; no `npm install` task needed.

*Existing infrastructure already covers reachability (`tests/areas.test.ts`, `tests/coverage.test.ts`), the snapshot byte ceiling (`tests/pipeline.test.mjs`), and ShoppingList/Settings attribution.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Install PWA, disconnect network, complete area → store → basket with zero failed requests | SC-1 | jsdom cannot exercise a real service worker or a browser network tab | Build (`npm run build`), serve `dist/` over HTTPS/localhost, install PWA, go offline, complete the full flow; watch Network tab for failures |
| Devtools show no runtime network request from area/store flow | SC-2 | Requires a real browser devtools session | With Network tab open, run area search and store selection; assert zero requests to geocoders or price APIs |

*All other phase behaviors have automated verification.*

---

## Explicit Failure Signals

| Gate | Pass signal | Fail signal |
|------|-------------|-------------|
| Byte gate CLI | `combined generated data: 1.50 MB / 2.00 MB ceiling` | `generated data N bytes exceeds the 2097152 byte offline budget` |
| Snapshot size | `prices.json` + `areas.json` = 1,569,506 bytes | Combined > 2,097,152 bytes |
| Build | `npm run build` exit 0 | Any `tsc -b` or Vite build error |
| dist bytes | `dist/` total 1,842,847 bytes | Sum > 2,097,152 bytes |
| SW freshness | `dist/sw.js` references the current hashed JS chunk with `skipWaiting`/`clientsClaim` | Stale/absent hash in `dist/sw.js` |
| No network | All spies at 0 calls; source grep clean | Any `fetch`/`XMLHttpRequest.open`/`sendBeacon` call or token |
| Attribution | `/Prices as of/` and `/CC BY 4.0/i` in each chooser tree in all states | Missing in any state |
| Suite | `250 passed (25)` or greater | Any failed test |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 30s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending 2026-12-03
