---
phase: "01"
slug: "build-time-area-index-pipeline"
status: verified
threats_open: 0
asvs_level: 1
created: "2026-11-27"
---

# Phase 01 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| Build-time CSV → generated JSON | Public PriceCatcher CSVs are parsed by local scripts into committed JSON | Public premise names, addresses, codes and prices |
| Generated JSON → runtime bundle | Committed `prices.json` / `areas.json` are imported as static data | Public, CC BY 4.0 attributed, no personal data |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-1-01 | Tampering | `scripts/address-parse.mjs` `parseAddress` | high | mitigate | Standalone 5-digit scan + LOT/PTD marker rejection + town-adjacent choice; fixture proves `37087` is not a postcode | closed |
| T-1-02 | Tampering | `scripts/address-parse.mjs` `normalizeTown` | medium | mitigate | Address text treated as data; literal regex constants only; fixed NFKD normalization | closed |
| T-1-03 | Denial of service | `scripts/refresh-data.mjs` artifact write | high | mitigate | Combined byte gate at `MAX_GENERATED_BYTES` throws before shipping an oversized snapshot | closed |
| T-1-04 | Tampering | `scripts/refresh-data.mjs` `parseArgs` | medium | mitigate | Strict flag whitelist and `resolve()` path handling; unknown flags throw | closed |
| T-1-05 | Tampering | `scripts/area-index.mjs` `deriveAreaIndex` | medium | mitigate | Sorted keys, fixed `schemaVersion`, no wall-clock field | closed |
| T-1-06 | Tampering | `scripts/address-parse.mjs` `parseAddress` | high | mitigate | Standalone-token scan, literal marker rejection including `CO.NO.`, last town-adjacent survivor | closed |
| T-1-07 | Tampering | `scripts/address-parse.mjs` regex construction | medium | mitigate | Module-level literal regex constants only; no `new RegExp` from address or query text | closed |
| T-1-08 | Denial of service | `scripts/refresh-data.mjs` artifact write | high | mitigate | Combined `prices.json` + `areas.json` byte gate at 2 MiB, configurable via `--max-bytes` | closed |
| T-1-09 | Tampering | `scripts/refresh-data.mjs` `parseArgs` | medium | mitigate | Strict whitelist, positive-integer validation and `resolve()` on paths | closed |
| T-1-10 | Tampering | `scripts/area-index.mjs` serialization | medium | mitigate | Sorted keys and `premiseCode` arrays, fixed schema, two-run byte identity | closed |
| T-1-11 | Tampering | `src/data/generated/areas.json` postcode keys | high | mitigate | Data-wide test rejects non-5-digit keys and unknown `premiseCode` references | closed |
| T-1-12 | Denial of service | committed artifact size | high | mitigate | Byte gate in `--from-snapshot` mode throws before writing | closed |
| T-1-13 | Tampering | artifact key stability | medium | mitigate | Fixed `schemaVersion`, no `generatedAt`, tuple-key invariants | closed |
| T-1-14 | Information disclosure | committed `areas.json` references | low | accept | Published data contains only public CC BY 4.0 `premiseCode` references; no new address or personal data is introduced | accepted |

*Status: closed · open — below high threshold (non-blocking)*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-01 | T-1-14 | `areas.json` contains only `premiseCode` references to already-public CC BY 4.0 data; no personal data or new address information | gsd-security-auditor verdict, recorded by orchestrator | 2026-11-27 |

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-11-27 | 14 | 13 | 1 (low, accepted; 0 blocking) | gsd-security-auditor |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-11-27
