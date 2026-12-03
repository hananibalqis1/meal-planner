---
phase: "5"
slug: "coverage-size-attribution-offline-hardening"
status: validated
nyquist_compliant: true
wave_0_complete: true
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
| **Full suite command** | `npm test` — observed green at `264 passed (27)` on 2026-12-03 (AGENTS.md's "114 tests" is stale; count is informational, never a gate) |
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
| 5-01-01 | 01 | W0 | DATA-02 | — | N/A (offline source guard) | unit + source guard | `npm test -- tests/offline.test.tsx` | ❌ W0 | ✅ green |
| 5-01-02 | 01 | W0 | DATA-02 | — | N/A (build artifact gate) | CLI/build | `npm run build && npm test -- tests/build-gate.test.ts` | ❌ W0 | ✅ green |
| 5-02-01 | 02 | 1 | DATA-02 | — | N/A (reachability, never weaken) | data-wide | `npm test -- tests/areas.test.ts tests/coverage.test.ts` | ✅ | ✅ green |
| 5-02-02 | 02 | 1 | DATA-02 | — | N/A (no runtime network) | component + source guard | `npm test -- tests/offline.test.tsx` | ❌ W0 | ✅ green |
| 5-03-01 | 03 | 2 | DATA-02 | — | N/A (attribution text only) | component invariant | `npm test -- tests/areapicker.test.tsx tests/storechooser.test.tsx` | ⚠️ assertions W0 | ✅ green |
| 5-03-02 | 03 | 2 | DATA-02 | — | N/A (regression) | component | `npm test -- tests/shoppinglist.test.tsx tests/settings.test.tsx` | ✅ | ✅ green |
| 5-04-01 | 04 | 3 | DATA-02 | — | N/A (size + SW freshness) | CLI/build | `npm test -- tests/pipeline.test.mjs && npm run build && npm test -- tests/build-gate.test.ts` | ⚠️ partial W0 | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky — all seven automated rows are green*

---

## Wave 0 Requirements

- [x] `tests/offline.test.tsx` — zero-network spy + banned-API source guard + `registerType: 'autoUpdate'` guard (DATA-02 no-network half).
- [x] `tests/build-gate.test.ts` — `dist/` total ≤ 2,097,152 bytes and `dist/sw.js` references the current hashed chunk (SC-5 + STATE.md Phase 5 SW-staleness blocker).
- [x] `tests/areapicker.test.tsx` — add `/Prices as of/` + `/CC BY 4.0/i` assertions for empty and populated states.
- [x] `tests/storechooser.test.tsx` — add the same assertions for empty, populated and error states.
- [x] Framework install: none — all dependencies present; no `npm install` task needed.

*Existing infrastructure already covers reachability (`tests/areas.test.ts`, `tests/coverage.test.ts`), the snapshot byte ceiling (`tests/pipeline.test.mjs`), and ShoppingList/Settings attribution.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Install the built PWA from the locally served `dist/` (localhost/HTTPS), disconnect the network, then complete area search → store selection → priced basket | SC-1 | jsdom cannot exercise a real service worker or a real offline toggle | The agent has built and is serving `dist/` locally; visit it, install the PWA, go offline, complete the full flow. Expected: no failed requests, and the freshness + CC BY 4.0 footer is visible in both choosers. |
| With browser devtools Network tab open, run area search and store selection against the served build | SC-2 | Requires a real browser devtools session | Observe the Network tab while searching and selecting shops. Expected: zero requests to geocoders or price APIs, no runtime network activity from the area/store flow. |
| At 375px viewport, inspect long premise names, addresses and the CC BY 4.0 license line in both choosers and the shopping list | UI-SPEC long-text backstop | jsdom does not compute the CSS cascade or visual wrapping | Expected: text wraps via `overflow-wrap: anywhere` with no horizontal scroll. |
| At 375px viewport, open a chooser with many shops and the basket table | UI-SPEC overflow backstop | Scroll and sticky-column layout are visual outcomes not representable in jsdom | Expected: chooser lists stay within the 18rem scroll cap and the basket table's 10rem wrapped Item column within the 44rem min-width shows no horizontal overflow of the page. |

*All other phase behaviors have automated verification. These four rows are the only remaining non-green items and are harvested as end-of-phase human checks — no verdict is fabricated or auto-approved.*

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
| Suite | All tests pass (observed `264 passed (27)`); never gate on the stale `114` literal | Any failed test |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 30s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** approved 2026-12-03 — consolidated release gate exited 0 (full suite 264/27, nine guard files 97/9, strict build, byte-gate success + loud failure). Four human checks remain explicitly pending.

## Validation Audit 2026-12-03

| Metric | Count |
|---|---|
| Gaps found | 0 |
| Resolved | 0 |
| Escalated | 4 |
