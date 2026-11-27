---
phase: "2"
slug: "area-search-picker-ui"
status: verified
threats_open: 0
asvs_level: 1
created: "2026-11-27"
---

# Phase 02 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| Bundled index → search | Committed `areas.json` / `prices.json` read by `src/lib/areas.ts` | Public CC BY 4.0 area and premise data |
| User input → search | Search query typed into `AreaPicker` | Plain text; normalized, never compiled into a RegExp |
| Saved profile → load | Versioned `localStorage` payload through `src/lib/storage.ts` | Profile shape including chosen area; migrated before validation |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-2-01 | Denial of service | `src/lib/areas.ts` `searchAreas` | high | mitigate | Literal startsWith/includes on normalized strings; no RegExp/Number from input; odd input returns empty array | closed |
| T-2-02 | Tampering | `src/components/AreaPicker.tsx` result rows | high | mitigate | React text interpolation only; no dangerouslySetInnerHTML; migration label from validated district | closed |
| T-2-03 | Tampering | `src/lib/storage.ts` `loadState` | high | mitigate | v1→v2 migration before guard; isAppState requires new area shape; unknown versions rejected | closed |
| T-2-04 | Denial of service | `src/components/AreaPicker.tsx` rendering | medium | mitigate | 8-row cap, scroll container, long-label wrapping | closed |
| T-2-05 | Information disclosure | static search imports | high | mitigate | Only committed JSON static imports; no fetch/geocoder/runtime API | closed |
| T-2-06 | Tampering | `src/components/Settings.tsx` `changesLocationOrCheatDay` | high | mitigate | Area key compared in Settings and App so area-only edits trigger confirm/regeneration | closed |
| T-2-07 | Tampering | `src/lib/storage.ts` reload path | high | mitigate | isProfile validates area; migration before accept; reload test proves saved area is source of truth | closed |
| T-2-SC | Tampering | package installs | high | mitigate | No packages added; package.json unchanged | closed |

---

## Accepted Risks Log

No accepted risks.

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-11-27 | 8 | 8 | 0 | gsd-security-auditor |

---

## Sign-Off

- [x] All threats have a disposition
- [x] Accepted risks documented (none)
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-11-27
