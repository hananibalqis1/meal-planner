# Phase 4 — UI Review

**Audited:** 2026-12-02
**Baseline:** `04-UI-SPEC.md` (approved 2026-12-01) + locked D-01…D-07 in `04-CONTEXT.md`
**Screenshots:** not captured — dev server answered at `http://localhost:5173`, but all 3 CLI captures failed (`npx playwright screenshot`: Chromium headless-shell binary absent at `/home/hanan/.cache/ms-playwright/chromium_headless_shell-1255/...`; `npx playwright install` not run). Code-derived audit; visual pillars scored from source/CSS/tests, not from pixels.
**Interaction captures:** off (workflow.ui_interaction_capture is false); no MCP browser tools in session.

---

## Pillar Scores

| Pillar | Score | Key Finding |
|--------|-------|-------------|
| 1. Copywriting | 4/4 | All 7 contract copy strings verbatim in `ShoppingList.tsx`; no generic labels. |
| 2. Visuals | 3/4 | Grand-total anchor + text-first estimates correct, but `.subtotal` at 700 and 20px/700 store headings compete with the single anchor. |
| 3. Color | 4/4 | 60/30/10 palette preserved; estimate tint/labels use existing shades; no new hex added. |
| 4. Typography | 2/4 | Store name, subtotal and summary labels/figures deviate from the declared sizes/weights; off-scale 0.95rem table text. |
| 5. Spacing | 3/4 | 24px grand-total separation correct, but `.summary-figures p` uses off-scale 0.35rem (5.6px); buttons 0.6rem vs declared 8px control padding. |
| 6. Experience Design | 3/4 | Excellent state coverage (5 ordered empty states, defensive error, clipboard fail-soft), but long-text `overflow-wrap` backstop missing on store cards/ingredients; held-out checks unverifiable. |

**Overall: 19/24**

No BLOCKER-level defects found: no crashes, no misleading totals, no silent shop widening, no broken flow. All findings are WARNING level.

---

## Top 3 Priority Fixes

1. **Restore the single visual anchor and match the declared hierarchy** — store `<h2>` renders at 20px/700 (UA default bold; `styles.css:34-36,411-413`) and `.subtotal` at 16px/700 (`styles.css:509-513`), both competing with the 21px/700 `.grand-total` (`styles.css:376-381`); the contract requires store name 16px/600 and subtotal 16px/600, "never bolder than the grand total" (`04-UI-SPEC.md:80`). Users cannot scan the one number to act on at a glance. Fix: add `.store-card h2 { font-size: 1rem; font-weight: 600; }` and change `.subtotal { font-weight: 700 }` → `600`.

2. **Add the long-text/overflow backstop to Phase 4 content** — the contract requires premise names, addresses and ingredient names to wrap via `overflow-wrap: anywhere` (`04-UI-SPEC.md:130`), but `.store-address` (`styles.css:66-72`), `.store-card h2` and `.ingredient` (`styles.css:503-507`) have no such rule (only `.area-picker__*`, `.store-chooser__*` and `.source-urls` do). Long vendor names/addresses can force horizontal page scroll at 375px. Fix: add `overflow-wrap: anywhere` to `.store-card h2`, `.store-address`, `.ingredient` (the `.table-scroll` overflow-x already covers the table itself).

3. **Differentiate summary label vs figure typography and return to the spacing scale** — "Confirmed: RM x" / "Estimated: RM x" render as plain 16px/400 lines (`ShoppingList.tsx:210-211`) with no 14px/600 label treatment, and `.summary-figures p { margin: 0.35rem }` (`styles.css:383-385`) is 5.6px, not a multiple of 4 (`04-UI-SPEC.md:35,60`). Fix: wrap label/value in separate spans styled 14px/600 and 16px/600, and change the margin to `0.25rem` (4px).

---

## Detailed Findings

### Pillar 1: Copywriting (4/4)

Every string declared in the `04-UI-SPEC.md` Copywriting Contract is present verbatim in `src/components/ShoppingList.tsx`:

- Primary/secondary CTAs `"Copy list"` / `"Print list"` (`:236-237`).
- Per-store `"Subtotal: {money}"` (`:200`) + exact estimate note (`:29`, `:202`).
- `"Confirmed: {money}"`, `"Estimated: {money}"`, `"Estimated prices are included in the grand total."`, `"Grand total: {money}"` (`:210-213`).
- Both estimate labels `"estimated — average from your selected shops"` / `"estimated — average from shops in this area"` (`:33-35`).
- All four empty states verbatim (`:13-28`) and the defensive error string (`:10-11`).
- Unpriced group `"Not priced from your shops"` + body (`:222-223`).

Grep for generic copy found no `"Submit"`, `"Click Here"`, `"OK"`, `"No data"`, `"No results"` in phase-touched UI; `"Save settings"` (`Settings.tsx:171`) and dialog `"Cancel"` (`Dialog.tsx:23`) are pre-existing/spec-sanctioned. Error copy is specific and actionable, and raw exception text is never rendered (`App.tsx:53`, `ShoppingList.tsx:105-111`). Clipboard text mirrors the screen (`asText`, `:47-80`).

**No copywriting defects found** — the strongest pillar of this phase.

### Pillar 2: Visuals (3/4)

Working as specified:
- Grand total is last, isolated by 24px, and the largest/most-emphasised figure (`.grand-total` 1.3rem/700, `styles.css:376-381`; DOM order `ShoppingList.tsx:208-218`).
- Estimate meaning is text-first with a secondary tint cue (`<span className="estimate-label">` at `:187-189`; `.estimate-label` italic + muted at `styles.css:458-464`; row tint `styles.css:454-456`) — matches `04-UI-SPEC.md:76`.
- No icon-only buttons exist in this phase (text buttons only), so no missing aria-label risk; store `<article aria-label="… basket">` + `<h2>` preserved (`ShoppingList.tsx:157-162`).
- Clear tiering exists: `h1` → store cards → tables → subtotal → summary (`styles.css:30-36,38-58,368-381`).

Gaps (WARNING):
- `.subtotal { font-weight: 700 }` (`styles.css:509-513`) is as bold as the grand total; the contract explicitly requires subtotals at 16px/600 "and must never be styled larger or bolder than the grand total" (`04-UI-SPEC.md:80`, D-06). This dilutes the single focal point across every store card.
- Store headings inherit UA `<h2>` bold → 20px/700 (`styles.css:34-36`; `.store-card h2` only sets `margin-top` at `:411-413`), not the specified 16px/600 secondary tier (`04-UI-SPEC.md:60,80`). The secondary tier visually rivals the anchor.
- Confirmed/Estimated summary lines have no visual separation of label from value (`ShoppingList.tsx:210-211`), so the two figures and the estimate note read as one undifferentiated block.

### Pillar 3: Color (4/4)

60/30/10 split preserved exactly as declared (`04-UI-SPEC.md:66-76`):
- Dominant `#e8f5e9` body/`:root` background (`styles.css:3-5,15-17`).
- Secondary `#ffffff` card/summary surfaces with `#c8e6c9` borders (`styles.css:38-45`).
- Accent `#1b5e20` for inherited text, store headings (via `:root`), links (`styles.css:275-277`), primary buttons (`:165-174`) and grand-total text — and, correctly, **not** for estimate markers (`:458-464` uses muted `#436b47`).
- Destructive `#b71c1c` confined to error text (`.basket-error`, `styles.css:407-409`); focus indicator `#ff8f00` 3px/2px retained (`:180-186`).
- Estimate tint uses existing surface shade `#f1f8e9` (`:454-456`) and label `#436b47` (`:463`) — no new palette value.

Phase 4 `styles.css` diff adds only existing palette hexes; no hardcoded colors were introduced in `.tsx` for this phase (the two `#fff8e1`/`#1b5e20` inline styles are pre-existing `WeekPlan.tsx:25-26`, out of scope). Color pillar fully compliant.

### Pillar 4: Typography (2/4)

Declared scale (`04-UI-SPEC.md:51-60`): Body 16/400, Label 14/600, Heading 20/600, Display 26/600; weights limited to 400/600 for new UI, no new 700 beyond the inherited `.grand-total`.

Compliant:
- New Phase 4 additions are exact: `.estimate-note` 0.9rem/400 and `.estimate-label` 0.9rem/400 italic (14px/400) at `styles.css:394-400,458-464`; `.grand-total` 1.3rem/700 is the single permitted legacy 700 (`:376-381`).

Deviations (WARNING):
- Store name: contract 16px/600; actual `<h2>` 1.2rem (20px) with UA default 700 (`styles.css:34-36,411-413`). No rule sets store name to 1rem/600.
- Summary labels: contract 14px/600; actual Confirmed/Estimated lines inherit body 16px/400 with no label/value span split (`ShoppingList.tsx:210-211`; `.summary-figures p { margin }` only, `styles.css:383-385`). Summary figures likewise lack the declared 16px/600.
- Per-store subtotal: contract 16px/600; actual 16px/700 (`styles.css:509-513`).
- Table body text uses 0.95rem ≈ 15.2px (`styles.css:423`), an off-scale size not in the declared 16/14/20/26 set; `.ingredient` and `.meal-kcal` use 0.8rem ≈ 12.8px (`:499,505`).
- Additional 700 weights remain in scope (`.subtotal` `:510`, plus pre-existing `.metric-value` `:62`, `.status-ring` `:284`) despite "introduce no additional 700 weights"; Phase 4 did not add new ones but did not reconcile the subtotal.

Multiple explicit size/weight mismatches across the main screen → partial contract adherence, scored 2/4.

### Pillar 5: Spacing (3/4)

Compliant:
- `.grand-total` top margin changed to `1.5rem` = 24px (`styles.css:380`), exactly the declared separation between summary box and figures (`04-UI-SPEC.md:43,80`).
- `.estimate-note` / `.estimate-label` margins `0.5rem` = 8px, `.empty-state`/`.basket-error` padding `0.75rem 1rem` = 12/16px — all multiples of 4 (`styles.css:399,404,418`).
- `.table-scroll { overflow-x: auto }` and 0.5rem table-cell padding preserved (`styles.css:415-418,426-434`).

Deviations (WARNING):
- `.summary-figures p { margin: 0.35rem 0 }` (`styles.css:383-385`) = 5.6px — not a multiple of 4, violating "Every declared spacing value is a multiple of 4" (`04-UI-SPEC.md:35,47`).
- Interactive controls `"Copy list"` / `"Print list"` use the global `button { padding: 0.6rem 1rem }` = 9.6px/16px (`styles.css:165-174`), not the declared 8px (0.5rem) Phase 4 control padding (`04-UI-SPEC.md:47`). Pre-existing rule, but these are the screen's primary controls.
- `.basket-table` cell padding is 0.5rem = 8px (`styles.css:431`) whereas the spacing table declares 16px cell-padding baseline (`04-UI-SPEC.md:47`); the spec text elsewhere treats 8px as the existing table padding, so this is ambiguous but unresolved.

### Pillar 6: Experience Design (3/4)

Strongest area after copy. Verified in source and tests:

- **Ordered empty states** exactly as locked (`ShoppingList.tsx:129-132`): defensive error → no area → no shops in area → no shops selected → empty plan; each `role="status"` / error `role="alert"` (`:109,120`), no `Grand total` rendered (asserted in `tests/shoppinglist.test.tsx:217,307,317,327,336,345`).
- **Defensive error**: `buildBasket` wrapped in `try/catch → null` (`App.tsx:48-55`), never raw exception text (`ShoppingList.tsx:10-11,105-111`).
- **Unpriced** group surfaced, not silently priced, `role="status"` (`:220-227`).
- **Clipboard / print fail-soft** with three status messages (`:138-149,239`); `asText()` parity including estimate labels and confirmed/estimated/grand breakdown (`:47-80`).
- **Zero-one-many store set**: one `<article>` per ticked store, including `Subtotal: RM 0.00`, summary after stores (`ShoppingList.tsx:156-218`; tests `:193,279,285-294`).
- **Accessibility**: store `<article aria-label>` + `<h2>` (`:157-162`), text-first estimates (`:187-189`), summary labels on separate `<p>` (`:210-213`), `#ff8f00` focus ring retained (`styles.css:180-186`).
- **Loading** correctly dismissed (synchronous bundled JSON, no fetch/spinner) per `04-UI-SPEC.md:131`.

Gaps (WARNING):
- The long-text backstop is only partially implemented: `overflow-wrap: anywhere` exists on `.area-picker__*`, `.store-chooser__*` and `.source-urls` (`styles.css:141,148,255,261,538`) but **not** on `.store-card h2`, `.store-address` or `.ingredient` (`:66-72,411-413,503-507`), which the contract explicitly lists for premise names, addresses and ingredient names (`04-UI-SPEC.md:130`). `.basket-table td:nth-child(n+3) { white-space: nowrap }` (`:450-452`) is fine inside `.table-scroll`, but the store meta lines are outside it.
- The two held-out visual checks (narrow-width table clipping, long-label wrapping) could not be confirmed — no screenshots were capturable in this session; jsdom cannot measure overflow. Flagged as unverified rather than passed.
- No disabled-state treatment on Copy/Print when the list is empty — but empty states short-circuit before the buttons render (`:129-132`), so no broken action is exposed. No destructive action exists in this phase, so no confirmation needed (correct per D-07).

---

## Files Audited

- `.planning/phases/04-selected-store-basket-pricing-empty-states/04-01-SUMMARY.md`
- `.planning/phases/04-selected-store-basket-pricing-empty-states/04-01-PLAN.md`
- `.planning/phases/04-selected-store-basket-pricing-empty-states/04-UI-SPEC.md` (audit baseline)
- `.planning/phases/04-selected-store-basket-pricing-empty-states/04-CONTEXT.md` (locked D-01…D-07)
- `src/components/ShoppingList.tsx` (phase-modified, primary render surface)
- `src/App.tsx` (phase-modified, derived basket / state gating)
- `src/styles.css` (phase-modified; Phase 4 diff isolated via `git diff 209cd53 HEAD`)
- `tests/shoppinglist.test.tsx`, `tests/app.test.tsx` (state-coverage evidence)
- `AGENTS.md` (project constraints)
- `git log` / `git diff --stat 209cd53 HEAD` (phase scope confirmation)

Registry audit: skipped — shadcn not initialized (`components.json` absent) and `04-UI-SPEC.md` declares no third-party registries; no Registry Safety section required. Per the orchestrator's config, no commits were made by this audit.
