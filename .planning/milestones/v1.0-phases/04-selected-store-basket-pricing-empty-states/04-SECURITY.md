---
phase: "4"
slug: "selected-store-basket-pricing-empty-states"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-12-01"
---

# Phase 4 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| bundled snapshot → domain | `src/data/generated/prices.json` + `src/lib/price-data.ts`; read-only static import; data treated as data, never instructions | `premise`/`address`/`item`/`unit`/`asOf`/`itemCode` |
| user shop selection → basket | ephemeral `selectedCodes`; `shopsForCodes` skips unknown + dedups; pool = `areaShops ∩ selectedCodes`; no silent widening | shop codes (untrusted-ish) |
| derived basket → ShoppingList | read-only `Basket|null`; `null` → `role=alert`; no total in empty | `Basket` totals + lines |
| derived basket → clipboard/print | plain-string `asText` == screen; fail-soft `role=status` | formatted text |
| localStorage → AppState | `isAppState`/`isBasket` guards + silent reset; `STATE_VERSION=2`; no new key | persisted JSON |
| provenance rendering → CC BY 4.0 | verbatim `sourceNote`/`asOf`/pack/`itemCode`; display-only `titleCaseLabel` | attribution strings |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-04-01 | Tampering | `buildBasket` pool selection | high | mitigate | D-01 pool `areaShops ∩ selectedCodes`; never `catalog.premises`; no silent widening; tests `stores ⊆ selectedShops` + no-widening | closed |
| T-04-02 | Tampering | estimated pricing | high | mitigate | D-02/D-03 labelled estimates; `estimateSource`; pack-averaging; `round2`; no invented pack/provenance; `unpriced` after ladder | closed |
| T-04-03 | Tampering | totals arithmetic | high | mitigate | `round2`; `Σsubtotals=grand`; `confirmed+estimated=grand`; `Number.isFinite`; no total in empty | closed |
| T-04-04 | Tampering / Elevation | recompute isolation + persisted state | high | mitigate | D-07 `useMemo`; no `setItem`/`persist` on selection; no `planVersion` bump; plan/cheat untouched | closed |
| T-04-05 | Tampering | persisted `AppState`/`Basket` | medium | mitigate | `STATE_VERSION=2`; guards; additive-optional fields only; rendered basket derived | closed |
| T-04-06 | Tampering | provenance / attribution | medium | mitigate | verbatim `sourceNote`/`asOf`/`itemCode`/`unit`; `Prices as of`; CC BY 4.0 footer; no fabricated provenance | closed |
| T-04-07 | Tampering | rendering + clipboard | medium | mitigate | React escaping; no `dangerouslySetInnerHTML`; plain-string clipboard; fail-soft | closed |
| T-04-08 | Tampering / Elevation | `buildBasket` error handling | medium | mitigate | throw → `try/catch` → `basket=null` → documented `role=alert`; no raw exception | closed |
| T-04-09 | Tampering | regeneration path | medium | mitigate | `safeBasket` → empty Basket; regeneration keeps meal/cheat; no stale `selectedCodes` read | closed |
| T-04-10 | Spoofing / Tampering | provenance honesty | low | accept | `sourceNote=catalog.note` verbatim; transparent labels; no pricing-source rewrite (research A5) | closed |
| T-04-11 | Repudiation | `unpriced` + estimated split | low | accept | `unpriced` surfaced/excluded; estimates labelled; `confirmed+estimated=grand` | closed |
| T-04-SC | Tampering | package installs | high | mitigate | No new dependency; no install; package-legitimacy gate satisfied | closed |

*Status: open · closed · open — below high threshold (non-blocking)*
*Severity: critical > high > medium > low — only open threats at or above workflow.security_block_on count toward threats_open*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-01 | T-04-10 | No pricing-source rewrite; harm limited to label accuracy; flagged assumption recorded | gsd-plan-phase | 2026-12-01 |
| AR-02 | T-04-11 | Full transparency preserved via `unpriced` + labelled estimates | gsd-plan-phase | 2026-12-01 |

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-01 | 12 | 12 | 0 | gsd-execute-phase (ASVS L1; register authored at plan time; mitigations verified against source + tests) |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-01

## Security Audit 2026-12-01

| Metric | Count |
|---|---|
| Threats found | 12 |
| Closed | 12 |
| Open | 0 |
