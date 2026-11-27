---
phase: "1"
slug: "build-time-area-index-pipeline"
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-11-27"
---

# Phase 1 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest 5.1.2 + `node:test` alias in `tests/pipeline.test.mjs` |
| **Config file** | `vite.config.ts` (`test.environment: 'jsdom'`, `setupFiles: ['tests/setup.ts']`) |
| **Quick run command** | `npm test -- tests/pipeline.test.mjs` |
| **Full suite command** | `npm test` (114 existing tests plus new phase tests) |
| **Estimated runtime** | ~10 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npm test -- tests/pipeline.test.mjs`
- **After every plan wave:** Run `npm test`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 15 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 01-01 | 01 | 1 | AREA-02 | T-1-01 | Lot/PTD marker rejection; no lot number indexed as postcode | unit (fixture) | `npm test -- tests/pipeline.test.mjs` | ❌ W0 | ✅ green |
| 01-01 | 01 | 1 | AREA-02 | T-1-01 | `01000` preserved as 5-char string; numeric query `1000` pads | unit (fixture) | `npm test -- tests/pipeline.test.mjs` | ❌ W0 | ✅ green |
| 01-01 | 01 | 1 | AREA-02 | T-1-01 | `81900 KOTA TINGGI` wins over `LOT 37087` | unit (fixture) | `npm test -- tests/pipeline.test.mjs` | ❌ W0 | ✅ green |
| 01-01 | 02 | 2 | AREA-02 | T-1-07 | Cross-border prefix keeps postcode; source state/district authoritative (soft prefix signal) | unit (fixture) | `npm test -- tests/pipeline.test.mjs` | ❌ W0 | ✅ green |
| 01-01 | 01 | 1 | DATA-01 | T-1-05 | Index derived at build time, committed, no runtime parse | integration (CLI output) | `npm test -- tests/pipeline.test.mjs` | ❌ W0 | ✅ green |
| 01-01 | 03 | 3 | DATA-01 | T-1-11 | All 325 shops and 165 districts reachable, each via its own `state|district` fallback record | data-wide invariant | `npm test -- tests/areas.test.ts` | ❌ W0 | ✅ green |
| 01-01 | 02 | 2 | DATA-01 | T-1-08 | Byte gate fails loudly above cap | unit (CLI) | `npm test -- tests/pipeline.test.mjs` | ❌ W0 | ✅ green |
| 01-01 | 02 | 2 | DATA-01 | T-1-10 | Deterministic keys across two rebuilds | unit (CLI) | `npm test -- tests/pipeline.test.mjs` | ❌ W0 | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `scripts/fixtures/pricecatcher/lookup_premise.csv` — add lot+postcode, leading-zero, marker-only, P.O. BOX decoy and comma-separated town addresses
- [ ] `tests/pipeline.test.mjs` — parser/index fixture assertions, byte gate, determinism
- [ ] `tests/areas.test.ts` (or `.mjs`) — data-wide reachability invariant
- [ ] `scripts/address-parse.mjs` and `scripts/area-index.mjs` — new pure helpers (implementation, not test infra)
- [ ] Framework install: none needed

---

## Manual-Only Verifications

All phase behaviors have automated verification. The install/offline devtools check belongs to Phase 5.

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 15s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** validated 2026-11-27

## Validation Audit

| Audit Date | Gaps found | Resolved | Escalated |
|------------|------------|----------|-----------|
| 2026-11-27 | 0 | 0 | 0 |

## Validation Audit 2026-11-27

| Metric | Count |
|---|---|
| Gaps found | 0 |
| Resolved | 0 |
| Escalated | 0 |
