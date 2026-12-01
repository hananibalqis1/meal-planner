---
phase: "4"
slug: "selected-store-basket-pricing-empty-states"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-01"
---

# Phase 4 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest 5.1.2 + jsdom 31.0.1 + @testing-library/react 16.3.3 (baseline 24 files / 209 tests green; `npm test` → `vitest run`) |
| **Config file** | `vite.config.ts` (`test.environment: 'jsdom'`, `setupFiles: ['tests/setup.ts']`; `@testing-library/jest-dom/vitest` in `tests/setup.ts`); types `vitest/globals` + `@testing-library/jest-dom` |
| **Quick run command** | `npx vitest run tests/basket.test.ts tests/shoppinglist.test.tsx tests/app.test.tsx` |
| **Full suite command** | `npm test` (`vitest run`) |
| **Estimated runtime** | ~30 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run tests/basket.test.ts tests/shoppinglist.test.tsx tests/app.test.tsx`
- **After every plan wave:** Run `npm test`
- **Before `/gsd-verify-work`:** Full suite must be green (`npm test` + `npm run build`)
- **Max feedback latency:** 30 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| {N}-01-01 | 01 | 1 | BASKET-01 / BASKET-02 | T-4-01 / — | only ticked stores price the basket; no silent widening; estimates labelled; no total in empty states; no raw exception | unit/component | `npx vitest run tests/basket.test.ts tests/shoppinglist.test.tsx tests/app.test.tsx` | ✅ / ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| BASKET-01 | Priced only from ticked stores; no unselected shop section; `stores ⊆ selectedShops` (D-01) | unit | `npx vitest run tests/basket.test.ts -t selected` | ❌ Wave 0 |
| BASKET-01 | Per-store subtotals sum exactly to grand total; `round2`; no `NaN`; no negative; empty→0 | unit | `npx vitest run tests/basket.test.ts -t sums` | existing partial + extend |
| BASKET-01 | `confirmed + estimated = grandTotal`; `confirmedTotal + estimatedTotal = grandTotal`; estimated in subtotals (D-04) | unit | `npx vitest run tests/basket.test.ts -t estimated` | ❌ Wave 0 |
| BASKET-01 | One section per ticked store; every ticked rendered; `<article aria-label="{premise} basket">`; summary after stores; Confirmed/Estimated/Grand total (D-06) | component | `npx vitest run tests/shoppinglist.test.tsx -t summary` | existing partial + extend |
| BASKET-01 | Estimated lines labelled `estimated — average from your selected shops` (D-02) / `estimated — average from shops in this area` (D-03); row tint; text-first; in clipboard | component | `npx vitest run tests/shoppinglist.test.tsx -t estimated` | ❌ Wave 0 |
| BASKET-01 | Estimate ladder: no ticked stocking → selected-average (D-02) → area-average (D-03); pack-averaging; `round2`; `estimateSource`; never invent pack; `packGrams===null` excluded | unit | `npx vitest run tests/basket.test.ts -t estimate` | ❌ Wave 0 |
| BASKET-01 | Pack selection unchanged & correct for arbitrary selected subsets; minimal-surplus + fewest + cheapest + `cheaper`; `ITEM_ALIASES`-only; `purchaseGrams`; `unpriced` for no usable pack | unit | `npx vitest run tests/basket.test.ts -t pack` | existing pack tests + extend on restricted pools |
| BASKET-01 | Selection change recomputes ONLY basket (D-07): `plan`, `cheatDay`, `cheatLog`, `planVersion`, storage untouched; no `saveState`/`setItem` on toggle; no Settings `Dialog` for shop-only changes | component | `npx vitest run tests/app.test.tsx -t selection` | partial + extend |
| BASKET-01 | Regeneration keeps meal plan + cheat day + logged kcal intact while recomputing totals (criterion 5; D-07) | component | `npx vitest run tests/app.test.tsx -t regenerat` | extend `tests/app.test.tsx` |
| BASKET-01 | No silent store widening incl. `districtCatalog` widening NOT feeding basket; empty selection not default-all (D-01) | unit | `npx vitest run tests/basket.test.ts -t widen` | ❌ Wave 0 |
| BASKET-01 | Provenance preserved: pack `line.unit`, `as of`/`Price date`, `Prices as of`, verbatim `itemCode`/`item`, title-case boundary, `sourceNote`, CC BY 4.0 footer, `Print list`, `Copy list`, clipboard `asText` incl. estimate labels + breakdown (criterion 3) | component | `npx vitest run tests/shoppinglist.test.tsx` | existing + extend |
| BASKET-02 | No shops found in this area (`areaShops.length===0`): verbatim heading+body, `role="status"`, no crash, no total | component | `npx vitest run tests/shoppinglist.test.tsx -t "no shops found"` | ❌ Wave 0 |
| BASKET-02 | No shops selected (`selectedShops.length===0`): verbatim heading+body; no total; no silent add | component | `npx vitest run tests/shoppinglist.test.tsx -t "no shops selected"` | ❌ Wave 0 |
| BASKET-02 | No area chosen: verbatim heading+body; no total | component | `npx vitest run tests/shoppinglist.test.tsx -t "area"` | ❌ Wave 0 |
| BASKET-02 | Meal plan empty (`needs.size===0`): verbatim heading+body; no total; no crash | component | `npx vitest run tests/shoppinglist.test.tsx -t "plan empty"` | ❌ Wave 0 |
| BASKET-02 | Ingredient no coverage → `unpriced` group `Not priced from your shops`; not in total; not silently priced; `role` | component | `npx vitest run tests/shoppinglist.test.tsx -t unpriced` | existing + reword |
| BASKET-02 | Defensive error: resolution/`buildBasket` throw → caught → `role="alert"` verbatim copy; no raw exception; no crash; no total | component | `npx vitest run tests/shoppinglist.test.tsx -t error` | ❌ Wave 0 |
| BASKET-02 | No misleading total in any empty state; `Grand total` only when populated | component | `npx vitest run tests/shoppinglist.test.tsx` | revise existing |

### Sampling Rate
- **Per task commit:** `npx vitest run tests/basket.test.ts tests/shoppinglist.test.tsx tests/app.test.tsx` (quick, <30s)
- **Per wave merge:** `npm test` (full suite; no regressions; keep green; baseline 209)
- **Phase gate:** full `npm test` + `npm run build` (strict `tsc -b`) green before `/gsd-verify-work`

---

## Wave 0 Requirements

- [ ] Extend `tests/basket.test.ts` for selected-subset pool, estimate ladder, `confirmedTotal`/`estimatedTotal`, arithmetic invariants, no-widening, pack-on-restricted-pools, store-count policy change, and update `buildBasket(plan, catalog)` calls → 4-arg (existing tests currently 2-arg).
- [ ] Extend `tests/shoppinglist.test.tsx`: additive fixture fields; estimate rendering + clipboard; summary reorder; four empty states + error; reword unpriced; revise `still shows a grand total...` (no total in empty state); note `role="status"`.
- [ ] Extend `tests/app.test.tsx`: D-07 isolation (selection change → recompute only basket; no `setItem`; no `planVersion`; plan/cheat unchanged; regeneration keeps meal+cheat+log; no new persisted key; `STATE_VERSION` 2).
- [ ] `tests/storage.test.ts` / `tests/basket.test.ts` fixtures remain valid (additive optional fields; `isBasket` unchanged).
- [ ] No framework install; no new files strictly required (extend existing test files); `tests/setup.ts` already provides jest-dom.

*If none: "Existing infrastructure covers all phase requirements."*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| overflow | basket tables, summary box | 🧪 backstop per 04-UI-SPEC `## UI Considerations` | held-out/visual check at narrow widths confirms no clipping; tables stay inside `.table-scroll` (`overflow-x: auto`) |
| long-text | premise names, addresses, ingredient names | 🧪 backstop per 04-UI-SPEC `## UI Considerations` | held-out/visual check confirms no horizontal page scroll; labels wrap via `overflow-wrap: anywhere` |

*If none: "All phase behaviors have automated verification."*

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 30s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** approved 2026-12-01

## Validation Audit 2026-12-01

| Metric | Count |
|---|---|
| Gaps found | 0 |
| Resolved | 0 |
| Escalated | 0 |
