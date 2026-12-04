---
phase: "5"
slug: "coverage-size-attribution-offline-hardening"
status: verified
threats_open: 0
asvs_level: 1
created: "2026-12-03"
---

# Phase 5 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.
> Register authored at plan time in all four PLAN.md files; L1 grep-depth verification sufficient (ASVS 1, no open threats).

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| `src/` → test source guard | Every TypeScript source file is enumerated before the banned-API assertion | source text, no network |
| bundled snapshot → chooser DOM | `priceData.meta` is authoritative for freshness/license; no network response may supply attribution | CC BY 4.0 license + dates |
| invariant tests → committed snapshot | Tests scan the real snapshot without weakening counts or raising the ceiling | JSON data, byte counts |
| build CLI → generated output | `--from-snapshot` writes only under `/tmp/opencode/`, never to committed data | generated JSON |
| test harness → browser globals | Four-screen spy sweep observes all data-bearing screens | spy call counts |
| generated SW → installed bundle | `dist/sw.js` must name the current hashed chunk and retain auto-update hooks | hashed asset names |
| agent → human reviewer | Manual observations are handed off, never guessed or auto-approved | human UAT verdicts |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-5-01 | Tampering | `tests/offline.test.tsx` source guard | high | mitigate | Recursive `.ts`/`.tsx` enumeration, non-empty assertion, zero banned API tokens and `registerType: 'autoUpdate'` pin. | closed |
| T-5-02 | Spoofing | `tests/offline.test.tsx` / `tests/build-gate.test.ts` | medium | mitigate | Each guard has a fail-detect baseline and concrete `<fails_when>`; a vacuous guard cannot pass green. | closed |
| T-5-03 | Information disclosure | chooser defensive branches | medium | mitigate | Footer sits outside the ternary; existing `role="alert"` copy untouched and raw-exception sentinel assertion retained. | closed |
| T-5-04 | Repudiation | chooser footer placement | high | mitigate | Footer is a sibling after the ternary in both choosers, asserted in empty/populated/error states with `/Prices as of/` and `/CC BY 4.0/i`. | closed |
| T-5-05 | Tampering | `tests/coverage.test.ts`, `scripts/area-index.mjs` | high | mitigate | Source guards pin `expect(districts).toBe(165)` and `2 * 1024 * 1024`; invariant files were never edited. | closed |
| T-5-06 | Repudiation | `dist/sw.js` after data rebuild | high | mitigate | Build-gate asserts the current `index-*.js` hash plus `skipWaiting()`/`clientsClaim()`; real-browser install is a human backstop. | closed |
| T-5-07 | Information disclosure | locally served `dist/` | high | mitigate | Only the freshly built `dist/` was served (`localhost:4173`, HTTP 200 for `/` and `/sw.js`); SW hash confirmed current before handoff. | closed |
| T-5-08 | Repudiation | validation sign-off record | high | mitigate | `05-VALIDATION.md` edited only after the full command chain exited 0; manual rows remain explicitly unverified. | closed |
| T-5-SC | Tampering | package managers | high | mitigate | No install task exists in Phase 5; reserved sentinel retained and no `npm install` was run. | closed |

*Status: open · closed · open — below high threshold (non-blocking)*
*Severity: critical > high > medium > low — only open threats at or above `workflow.security_block_on` count toward `threats_open`*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|

No accepted risks.

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-03 | 9 | 9 | 0 | gsd-execute-phase (ASVS L1 verification) |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log (none)
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-03
