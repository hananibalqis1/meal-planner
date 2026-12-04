---
phase: "3"
slug: "area-shop-list-store-chooser"
status: verified
threats_open: 0
asvs_level: 1
created: "2026-11-27"
---

# Phase 03 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| Area index → shop list | Committed `areas.json` premiseCodes resolved against committed `prices.json` | Public CC BY 4.0 premise data |
| User selection → basket boundary | Checkbox selection held only in React state | premiseCode numbers; never persisted |

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-3-01 | Tampering | `src/components/StoreChooser.tsx` rows | high | mitigate | React text interpolation only; native label association; no state/district appended | closed |
| T-3-02 | Information disclosure | `src/lib/shops.ts` `shopsForArea` | high | mitigate | Resolve only selected area premiseCodes; skip unknown codes; no district-wide or nationwide fallback | closed |
| T-3-03 | Tampering | checkbox label association | medium | mitigate | Native `htmlFor` labels; toggles emit premiseCode numbers only | closed |
| T-3-04 | Denial of service | long names / long lists | medium | mitigate | 18rem scroll cap, 44px row target, `overflow-wrap: anywhere` | closed |
| T-3-05 | Information disclosure | `src/App.tsx` persist payload | high | mitigate | `selectedCodes` stays in React state; `storage.ts` and `STATE_VERSION = 2` untouched | closed |
| T-3-06 | Tampering | Settings `selectArea` draft reset | medium | mitigate | `onSelectionChange([])` on area change; selection excluded from draft/onChange | closed |
| T-3-SC | Tampering | package installs | high | mitigate | No packages added; package.json unchanged | closed |

## Accepted Risks Log

No accepted risks.

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-11-27 | 7 | 7 | 0 | orchestrator (ASVS L1 grep-depth short-circuit) |

## Sign-Off

- [x] All threats have a disposition
- [x] Accepted risks documented (none)
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-11-27
