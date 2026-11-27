---
phase: "2"
slug: "area-search-picker-ui"
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-11-27"
---

# Phase 2 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest 5.1.2 (jsdom) + Testing Library + user-event + jest-dom |
| **Config file** | `vite.config.ts` (`test.environment: 'jsdom'`, `setupFiles: ['tests/setup.ts']`) |
| **Quick run command** | `npm test -- tests/areaSearch.test.ts tests/areapicker.test.tsx` |
| **Full suite command** | `npm test` (baseline 132/132 in 16 files) |
| **Estimated runtime** | ~10 seconds |

---

## Sampling Rate

- **After every task commit:** Run the narrowest touched test file(s).
- **After every plan wave:** Run `npm test` and `npm run build`.
- **Before `/gsd-verify-work`:** Full suite must be green.
- **Max feedback latency:** 15 seconds.

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 02-01 | 01 | 1 | AREA-01 | T-2-01 | `01000` and `1000` resolve to Perlis/Kangar; no RegExp from input | unit | `npm test -- tests/areaSearch.test.ts` | ❌ W0 | ✅ green |
| 02-01 | 01 | 1 | AREA-01/03 | T-2-02 | Ranked exact→prefix→town→district; all 165 districts reachable within 8-row cap | unit + invariant | `npm test -- tests/areaSearch.test.ts tests/areas.test.ts` | ❌ W0 | ✅ green |
| 02-01 | 02 | 2 | AREA-01/03 | T-2-03 | Empty/populated/zero-one-many states; district row in same list; no regeneration on selection | component | `npm test -- tests/areapicker.test.tsx` | ❌ W0 | ✅ green |
| 02-01 | 02 | 2 | D-01/D-04 | T-2-04 | v1→v2 migration preserves plan/cheat log; unknown versions rejected | unit | `npm test -- tests/storage.test.ts` | ❌ W0 | ✅ green |
| 02-01 | 03 | 3 | AREA-01/03 | T-2-05 | Onboarding/Settings use picker; area-only change triggers confirm; reload restores area | integration | `npm test -- tests/onboarding.test.tsx tests/settings.test.tsx tests/app.test.tsx` | ❌ W0 | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `tests/areaSearch.test.ts` — normalization, `padStart`, ranking, postcode context, unusual input, 8-row cap
- [ ] `tests/areapicker.test.tsx` — empty/populated/zero-one-many, row badges, Enter selection
- [ ] `tests/areas.test.ts` — all 165 district names reachable via search
- [ ] `tests/storage.test.ts` — v2 round-trip, v1 migration, new type guard, unknown-version rejection
- [ ] `tests/onboarding.test.tsx` / `tests/settings.test.tsx` / `tests/app.test.tsx` — picker interactions and area-only confirm
- [ ] Framework install: none needed

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| No runtime network request from picker | AREA-01 | Offline install/reload check belongs to Phase 5 | Install PWA, disconnect, search and select an area |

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
