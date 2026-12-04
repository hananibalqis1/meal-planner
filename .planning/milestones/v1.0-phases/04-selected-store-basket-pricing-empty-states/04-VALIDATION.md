---
phase: "4"
slug: "selected-store-basket-pricing-empty-states"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-01"
audited: "2026-12-02"
---

# Phase 4 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution. Refreshed in place by the 2026-12-02 Nyquist audit after all four plans executed.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest 5.1.2 + jsdom 31.0.1 + @testing-library/react 16.3.3 (25 files / 243 tests green; `npm test` → `vitest run`) |
| **Config file** | `vite.config.ts` (`test.environment: 'jsdom'`, `setupFiles: ['tests/setup.ts']`; `@testing-library/jest-dom/vitest` in `tests/setup.ts`); types `vitest/globals` + `@testing-library/jest-dom` |
| **Quick run command** | `npx vitest run tests/basket.test.ts tests/shoppinglist.test.tsx tests/app.test.tsx tests/phase04-presentation.test.tsx` |
| **Full suite command** | `npm test` (`vitest run`) |
| **Strict build command** | `npm run build` (`tsc -b && vite build`) — green 2026-12-02 |
| **Estimated runtime** | ~30 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run tests/basket.test.ts tests/shoppinglist.test.tsx tests/app.test.tsx tests/phase04-presentation.test.tsx`
- **After every plan wave:** Run `npm test`
- **Before `/gsd-verify-work`:** Full suite must be green (`npm test` + `npm run build`)
- **Max feedback latency:** 30 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 04-01-01 | 01 | 1 | BASKET-01 / BASKET-02 | T-4-12 / — | only ticked stores price the basket; no silent widening; grand total = sum of subtotals; no total in empty states | integration | `npm test -- tests/app.test.tsx` (15 passed; includes `one ticked shop prices the basket end to end`) | ✅ | ✅ green |
| 04-01-02 | 01 | 1 | BASKET-01 | T-4-12 | pool subset, empty-selection/empty-plan no-total, exact arithmetic, every ticked store seeded, purity, thrown-error propagation | unit | `npm test -- tests/basket.test.ts` (24 passed) | ✅ | ✅ green |
| 04-02-01 | 02 | 2 | BASKET-01 | T-4-14 / T-4-15 | strict ticked subset emits labelled `estimateSource: 'selected'`; D-03 area fallback; unpriced; confirmed+estimated=grand | unit | `npm test -- tests/basket.test.ts` (24 passed; strict-subset D-02 test executes and passes) | ✅ | ✅ green |
| 04-02-02 | 02 | 2 | BASKET-01 | T-4-14 / T-4-15 | exact D-02/D-03 labels in DOM and clipboard, neutral unknown-source label, single summary after stores | component | `npm test -- tests/shoppinglist.test.tsx` (18 passed) | ✅ | ✅ green |
| 04-03-01 | 03 | 2 | BASKET-01 | T-4-16 | shop-only toggle writes nothing, no dialog, exact version-2 key set, plan/cheat/log unchanged, total changes | integration | `npm test -- tests/app.test.tsx` (15 passed) | ✅ | ✅ green |
| 04-03-02 | 03 | 2 | BASKET-01 | T-4-16 | regeneration preserves meals/cheat day/logged kcal; area change clears stale selection; STATE_VERSION constant | integration | `npm test -- tests/app.test.tsx` (15 passed) | ✅ | ✅ green |
| 04-04-01 | 04 | 3 | BASKET-02 / BASKET-01 | T-4-17 | five ordered empty states + defensive error render verbatim copy with role=status/alert and no total; unpriced group excluded | component | `npm test -- tests/shoppinglist.test.tsx` (18 passed) | ✅ | ✅ green |
| 04-04-02 | 04 | 3 | BASKET-01 / BASKET-02 | T-4-18 | summary typography, long-text wrap backstop, provenance, clipboard parity, strict build | component + source | `npx vitest run tests/phase04-presentation.test.tsx tests/shoppinglist.test.tsx tests/contrast.test.ts && npm run build` (3 + 18 + contrast passed; build green) | ✅ (`tests/phase04-presentation.test.tsx` added by audit) | ✅ green via corrected command — plan `<automated>` is truncated (see WARNING below) |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

> **Nyquist audit WARNING — 04-04-02 plan command is truncated.** The plan's `<automated>` body embeds four inline `# [HEAD=0 EXPECT>=1 @UNPINNED]` markers. Bash treats the first `#` as the start of a comment, so running that body verbatim executes **only** `awk '/^\.store-card h2 \{/,/^\}/' src/styles.css | grep -cF 'overflow-wrap: anywhere'` — observed output was a single `1` with exit 0. The remaining three CSS gates, `npm test -- tests/shoppinglist.test.tsx tests/contrast.test.ts` and `npm run build` never run. All six intended gates were run individually during the audit and each passed; `tests/phase04-presentation.test.tsx` now makes the full contract fail-detectable in one command. The authoritative command above is registered as this task's check. The planner-side fix (move the four gate markers out of the `<automated>` body onto their own lines in `<verify>`) is outside the auditor's allowed edits.

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| BASKET-01 | Priced only from ticked stores; no unselected shop section; `stores ⊆ selectedShops` (D-01) | unit | `npx vitest run tests/basket.test.ts -t selected` | ✅ `tests/basket.test.ts` |
| BASKET-01 | Per-store subtotals sum exactly to grand total; `round2`; no `NaN`; no negative; empty→0 | unit | `npx vitest run tests/basket.test.ts -t sums` | ✅ `tests/basket.test.ts` |
| BASKET-01 | `confirmed + estimated = grandTotal`; `confirmedTotal + estimatedTotal = grandTotal`; estimated in subtotals (D-04) | unit | `npx vitest run tests/basket.test.ts -t estimated` | ✅ `tests/basket.test.ts` |
| BASKET-01 | One section per ticked store; every ticked rendered; `<article aria-label="{premise} basket">`; summary after stores; Confirmed/Estimated/Grand total (D-06) | component | `npx vitest run tests/shoppinglist.test.tsx -t summary` | ✅ `tests/shoppinglist.test.tsx` |
| BASKET-01 | Estimated lines labelled `estimated — average from your selected shops` (D-02) / `estimated — average from shops in this area` (D-03); row tint; text-first; in clipboard | component | `npx vitest run tests/shoppinglist.test.tsx -t estimated` | ✅ `tests/shoppinglist.test.tsx` |
| BASKET-01 | Estimate ladder: no ticked stocking → selected-average (D-02) → area-average (D-03); pack-averaging; `round2`; `estimateSource`; never invent pack; `packGrams===null` excluded | unit | `npx vitest run tests/basket.test.ts -t estimate` | ✅ `tests/basket.test.ts` |
| BASKET-01 | Pack selection unchanged & correct for arbitrary selected subsets; minimal-surplus + fewest + cheapest + `cheaper`; `ITEM_ALIASES`-only; `purchaseGrams`; `unpriced` for no usable pack | unit | `npx vitest run tests/basket.test.ts -t pack` | ✅ `tests/basket.test.ts` |
| BASKET-01 | Selection change recomputes ONLY basket (D-07): `plan`, `cheatDay`, `cheatLog`, `planVersion`, storage untouched; no `saveState`/`setItem` on toggle; no Settings `Dialog` for shop-only changes | component | `npx vitest run tests/app.test.tsx -t selection` | ✅ `tests/app.test.tsx` |
| BASKET-01 | Regeneration keeps meal plan + cheat day + logged kcal intact while recomputing totals (criterion 5; D-07) | component | `npx vitest run tests/app.test.tsx -t regenerat` | ✅ `tests/app.test.tsx` |
| BASKET-01 | No silent store widening incl. `districtCatalog` widening NOT feeding basket; empty selection not default-all (D-01) | unit | `npx vitest run tests/basket.test.ts -t widen` | ✅ `tests/basket.test.ts` |
| BASKET-01 | Provenance preserved: pack `line.unit`, `as of`/`Price date`, `Prices as of`, verbatim `itemCode`/`item`, title-case boundary, `sourceNote`, CC BY 4.0 footer, `Print list`, `Copy list`, clipboard `asText` incl. estimate labels + breakdown (criterion 3) | component | `npx vitest run tests/shoppinglist.test.tsx` | ✅ `tests/shoppinglist.test.tsx` |
| BASKET-02 | No shops found in this area (`areaShops.length===0`): verbatim heading+body, `role="status"`, no crash, no total | component | `npx vitest run tests/shoppinglist.test.tsx -t "no shops found"` | ✅ `tests/shoppinglist.test.tsx` |
| BASKET-02 | No shops selected (`selectedShops.length===0`): verbatim heading+body; no total; no silent add | component | `npx vitest run tests/shoppinglist.test.tsx -t "no shops selected"` | ✅ `tests/shoppinglist.test.tsx` |
| BASKET-02 | No area chosen: verbatim heading+body; no total | component | `npx vitest run tests/shoppinglist.test.tsx -t "area"` | ✅ `tests/shoppinglist.test.tsx` |
| BASKET-02 | Meal plan empty (`needs.size===0`): verbatim heading+body; no total; no crash | component | `npx vitest run tests/shoppinglist.test.tsx -t "plan empty"` | ✅ `tests/shoppinglist.test.tsx` |
| BASKET-02 | Ingredient no coverage → `unpriced` group `Not priced from your shops`; not in total; not silently priced; `role` | component | `npx vitest run tests/shoppinglist.test.tsx -t unpriced` | ✅ `tests/shoppinglist.test.tsx` |
| BASKET-02 | Defensive error: resolution/`buildBasket` throw → caught → `role="alert"` verbatim copy; no raw exception; no crash; no total | component | `npx vitest run tests/shoppinglist.test.tsx -t error` | ✅ `tests/shoppinglist.test.tsx` |
| BASKET-02 | No misleading total in any empty state; `Grand total` only when populated | component | `npx vitest run tests/shoppinglist.test.tsx` | ✅ `tests/shoppinglist.test.tsx` |

### Sampling Rate
- **Per task commit:** `npx vitest run tests/basket.test.ts tests/shoppinglist.test.tsx tests/app.test.tsx tests/phase04-presentation.test.tsx` (quick, <30s)
- **Per wave merge:** `npm test` (full suite; no regressions; keep green; baseline now 243)
- **Phase gate:** full `npm test` + `npm run build` (strict `tsc -b`) green before `/gsd-verify-work`

---

## Wave 0 Requirements

- [x] Extend `tests/basket.test.ts` for selected-subset pool, estimate ladder, `confirmedTotal`/`estimatedTotal`, arithmetic invariants, no-widening, pack-on-restricted-pools, store-count policy change, and update `buildBasket(plan, catalog)` calls → 4-arg (verified: 24 named tests pass).
- [x] Extend `tests/shoppinglist.test.tsx`: additive fixture fields; estimate rendering + clipboard; summary reorder; four empty states + error; reword unpriced; revise `still shows a grand total...`; note `role="status"` (verified: 18 named tests pass).
- [x] Extend `tests/app.test.tsx`: D-07 isolation, regeneration preservation, exact version-2 key set, `STATE_VERSION` (verified: 15 named tests pass).
- [x] `tests/storage.test.ts` / `tests/basket.test.ts` fixtures remain valid (additive optional fields; `isBasket` unchanged) — full suite green.
- [x] No framework install; no new package. One cross-cutting test file (`tests/phase04-presentation.test.tsx`) was added by the Nyquist audit to cover the truncated 04-04-02 command; `tests/setup.ts` already provides jest-dom.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| overflow | basket tables, summary box | 🧪 backstop per 04-UI-SPEC `## UI Considerations` | held-out/visual check at narrow widths confirms no clipping; tables stay inside `.table-scroll` (`overflow-x: auto`) |
| long-text | premise names, addresses, ingredient names | 🧪 backstop per 04-UI-SPEC `## UI Considerations` | held-out/visual check confirms no horizontal page scroll; labels wrap via `overflow-wrap: anywhere` (mechanism now asserted by `tests/phase04-presentation.test.tsx`) |

*The code-level mechanism for both backstops is automated; only the rendered layout at 375px remains a human check.*

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies (8/8; 04-04-02 superseded by the corrected command above — WARNING recorded)
- [x] Sampling continuity: no 3 consecutive tasks without automated verify (8/8 have one)
- [x] Wave 0 covers all MISSING references (no MISSING sentinels remained after execution)
- [x] No watch-mode flags
- [x] Feedback latency < 30s (observed 1.4–6.1s per task command)
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** approved 2026-12-01; refreshed 2026-12-02 after Nyquist audit

## Validation Audit 2026-12-01 (pre-execution seed)

| Metric | Count |
|--------|-------|
| Gaps found | 0 |
| Resolved | 0 |
| Escalated | 0 |

## Validation Audit 2026-12-02 (Nyquist, post-execution)

| Metric | Count |
|--------|-------|
| Tasks audited | 8 |
| Failing-capable automated checks | 8/8 (7 plan commands + 1 corrected command registered above) |
| Check 8g notation present | 8/8 (`[VALIDATED: bash -n exit 0]`) |
| Check 8g read-only re-run (`bash -n` on each body in OS temp dir) | 8/8 exit 0 |
| Gaps found | 1 (04-04-02 `<automated>` truncated by inline `#` markers) |
| Resolved | 1 (`tests/phase04-presentation.test.tsx` added, 3/3 pass; corrected command registered) |
| Escalated (BLOCKER) | 0 |
| Warnings | 1 (planner must fix the 04-04-02 `<automated>` body; auditor may not edit plans) |
| Prior verifier gaps re-verified | 2/2 closed (D-02 selected-source estimate; long-text `overflow-wrap: anywhere`) |
| Full suite | `npm test` → 25 files / 243 tests passed |
| Strict build | `npm run build` → `tsc -b && vite build` succeeded |

**Commands executed and observed (2026-12-02):**

| Check | Command as run | Result |
|-------|----------------|--------|
| 04-01-01 / 04-03-01 / 04-03-02 | `npm test -- tests/app.test.tsx` | 15 passed |
| 04-01-02 / 04-02-01 | `npm test -- tests/basket.test.ts` | 24 passed |
| 04-02-02 / 04-04-01 | `npm test -- tests/shoppinglist.test.tsx` | 18 passed |
| 04-04-02 gap test | `npx vitest run tests/phase04-presentation.test.tsx` | 3 passed |
| Prior gap — D-02 | `npx vitest run tests/basket.test.ts -t "estimated: a strict ticked subset yields a D-02 selected-source estimate"` | 1 passed / 23 skipped |
| Prior gap — E2E tracer | `npx vitest run tests/app.test.tsx -t "one ticked shop prices the basket end to end"` | 1 passed / 14 skipped |
| CSS gates (each run individually; all print 1) | `awk … .store-card h2 …`, `awk … .store-address …`, `awk … .ingredient …`, `grep -cF '.summary-figures .label' src/styles.css`, `awk … .table-scroll … \| grep -cF 'overflow-x: auto'` | 1 / 1 / 1 / 1 / 1 |
| Original 04-04-02 command (verbatim) | plan `<automated>` body | prints only `1`, exit 0 — rest commented out (root cause of the WARNING) |
| Full suite + strict build | `npm test` + `npm run build` | 25/243 passed; build succeeded |
