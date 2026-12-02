# Phase 4 — UI Review

**Audited:** 2026-12-02
**Baseline:** `04-UI-SPEC.md` (approved 2026-12-01) + locked D-01…D-07 in `04-CONTEXT.md`
**Screenshots:** not captured — dev server answered at `http://localhost:5173` (HTTP 200), but all 3 CLI captures failed (`npx playwright screenshot`: Chromium headless-shell binary absent at `/home/hanan/.cache/ms-playwright/chromium_headless_shell-1255/...`; `npx playwright install` not run). Code-only audit: visual pillars scored from source/CSS/tests, not from pixels. Outcome line: **NOT captured** (dev server answered, every capture failed).
**Interaction captures:** off (workflow.ui_interaction_capture is false — key absent from `.planning/config.json`); no Chrome binary driven, no MCP browser tools in session.

> **Refreshed review.** This supersedes the earlier 19/24 review of the same phase. Three of its findings were resolved by commit `c1dbe40` (`feat(04-04)`): the store `<h2>` is now 1rem/600, the Confirmed/Estimated figures are split into `.label`/`.value` spans at 14px/600 and 16px/600, and `overflow-wrap: anywhere` is present on `.store-card h2`, `.store-address` and `.ingredient`. Scores below reflect the code at HEAD (`6b2cc62`), not the earlier snapshot.

---

## Pillar Scores

| Pillar | Score | Key Finding |
|--------|-------|-------------|
| 1. Copywriting | 4/4 | All contract strings verbatim in `ShoppingList.tsx`; no generic labels; clipboard text mirrors screen. |
| 2. Visuals | 3/4 | Grand-total anchor + text-first estimates correct and store headings now secondary, but `.subtotal` remains 700 — as bold as the anchor — on every store card. |
| 3. Color | 4/4 | 60/30/10 palette preserved; estimate tint/labels use existing shades; no new hex added in this phase. |
| 4. Typography | 3/4 | Core Phase 4 roles now match, but `.subtotal` is 700 vs declared 600 and table/ingredient text uses off-scale 0.95rem/0.8rem. |
| 5. Spacing | 3/4 | 24px grand-total separation and 8px/16px spacing correct, but `.summary-figures p` is 0.35rem (5.6px) and button padding 0.6rem (9.6px) — off-scale. |
| 6. Experience Design | 3/4 | Excellent state coverage (5 ordered empty states, defensive error, unpriced group, clipboard fail-soft, wrapping backstop now fixed); two held-out 375px checks remain unverifiable without screenshots. |

**Overall: 20/24**

No BLOCKER-level defects found: no crashes, no misleading totals, no silent shop widening, no broken flow. All findings are WARNING level.

---

## Top 3 Priority Fixes

1. **Bring `.subtotal` back to the declared 16px/600** — `src/styles.css:539-540` sets `font-weight: 700`, equal to the `.grand-total`'s 700 (`styles.css:376-381`), on every store card. The contract requires subtotals at 16px/600 that "must never be styled larger or bolder than the grand total" (`04-UI-SPEC.md:80`, D-06); the code's own comment at `styles.css:387-388` even claims the grand total is "the only 700 weight in the basket", which this rule contradicts. Users scanning for the one actionable number see several equally-bold figures before it. Fix: change `.subtotal { font-weight: 700 }` → `600` (optionally add `font-size: 1rem` explicitly).

2. **Return the summary and primary controls to the spacing scale** — `.summary-figures p { margin: 0.35rem 0 }` (`styles.css:383-385`) is 5.6px, not a multiple of 4 (`04-UI-SPEC.md:35,47`); the Copy/Print buttons use the global `button { padding: 0.6rem 1rem }` (`styles.css:165-174`) = 9.6px/16px instead of the declared 8px Phase 4 control padding (`04-UI-SPEC.md:47`). The summary lines read cramped and the controls break the scale. Fix: `margin: 0.25rem 0` (4px) and scope `.list-actions button { padding: 0.5rem 1rem }` so the primary controls match the contract without disturbing other buttons.

3. **Resolve off-scale typography on the basket surface** — `.basket-table { font-size: 0.95rem }` ≈ 15.2px (`styles.css:452`) and `.ingredient` 0.8rem ≈ 12.8px (`:532-537`, with the same 0.8rem on `.meal-kcal` at `:526-530`) are outside the declared 16/14/20/26 set (`04-UI-SPEC.md:53-60`); the ingredient text is the smallest text carrying shopping-critical information. Fix: use `1rem` for table body and `0.9rem` for the ingredient sub-line (the declared Label size), or formally amend `04-UI-SPEC.md` if these sizes are intended to stay.

---

## Detailed Findings

### Pillar 1: Copywriting (4/4)

Every string in the `04-UI-SPEC.md` Copywriting Contract is present verbatim in `src/components/ShoppingList.tsx`:

- Primary/secondary CTAs `"Copy list"` / `"Print list"` (`:241-242`).
- Per-store `"Subtotal: {money}"` (`:201`) + exact estimate note `"Includes estimated prices — see the labels on each line."` (`:29`, `:203`).
- `"Confirmed:"` / `"Estimated:"` label spans and `"Grand total:"` (`:212`, `:215`, `:218`) plus `"Estimated prices are included in the grand total."` (`:217`).
- Both estimate labels `"estimated — average from your selected shops"` / `"estimated — average from shops in this area"` (`:33-34`).
- All four empty states verbatim (`:13-28`, rendered via `emptyState()` at `:118-126`, gated `:130-133`) and the defensive error string (`:10-11`, rendered `:110`).
- Unpriced group `"Not priced from your shops"` + body (`:227-228`) and clipboard line (`:77`).
- Provenance: `"Price date:"` (`:166`), `"Prices as of"` (`:53`, `:221`), `"Catalog source"` (`:236`), license footer (`:245`).

Generic-label grep found no `"Submit"`, `"Click Here"`, `"OK"`, `"No data"` or `"No results"` in phase-touched UI. `"Save settings"` (`Settings.tsx:171`) and `"Cancel"` (`Dialog.tsx:23`) are pre-existing and spec-sanctioned. No raw exception text is rendered (`App.tsx:52-54,66`, `ShoppingList.tsx:106-111`).

Verified positive finding: `asText()` (`:47-81`) includes every estimate label actually rendered (`:64`), the confirmed/estimated/grand breakdown (`:71-75`), the estimate note (`:73`), dates and license — clipboard matches the screen line for line, as `04-UI-SPEC.md:144` requires.

One benign addition (not a defect): the neutral fallback `"estimated — average price"` (`:36`) is outside the contract's two labels but is the documented IN-01 fail-safe — it avoids a false area claim when `estimateSource` is null/unknown (`04-02-SUMMARY.md:33,130-131`).

### Pillar 2: Visuals (3/4)

Working as specified:
- Grand total is last in the summary box, isolated by `margin-top: 1.5rem` = 24px, and is the largest/most-emphasised figure (`.grand-total` 1.3rem/700, `styles.css:376-381`; DOM order `ShoppingList.tsx:209-219`) — the single primary visual anchor of `04-UI-SPEC.md:78-80`.
- Store-name headings are now the correct secondary tier: `.store-card h2 { font-size: 1rem; font-weight: 600 }` (`styles.css:425-430`), matching `04-UI-SPEC.md:60,80`.
- Estimate meaning is text-first via `<span className="estimate-label">` (`ShoppingList.tsx:188-190`) with italic muted text (`.estimate-label`, `styles.css:487-493`) and a `#f1f8e9` row tint (`styles.css:483-485`) — `04-UI-SPEC.md:76,153`.
- Confirmed/Estimated now separate label from value (`.label`/`.value` spans, `ShoppingList.tsx:212,215`; `styles.css:389-397`), so the figures no longer read as one undifferentiated block.
- No icon-only buttons exist in this phase (text buttons only), so no missing aria-label risk; `<article aria-label="{premise} basket">` + `<h2>` preserved (`ShoppingList.tsx:158-163`).
- Clear tiering: h1 → store cards → tables → subtotal → summary (`styles.css:30-36,38-58,368-381`).

Gaps (WARNING):
- `.subtotal { font-weight: 700 }` (`styles.css:539-540`) is as bold as the grand total and repeats on every card; `04-UI-SPEC.md:80` requires subtotals at 16px/600 "and must never be styled larger or bolder than the grand total" (D-06). The anchor remains distinguishable by size (21px vs 16px), so this dilutes rather than breaks the hierarchy.
- The contract's visual-anchor statement excludes the page `h1`, which is legitimately the Display role (1.6rem ≈ 26px, `styles.css:30-32`); no competing emphasis was found there.

### Pillar 3: Color (4/4)

60/30/10 split preserved exactly as declared (`04-UI-SPEC.md:66-76`):
- Dominant `#e8f5e9` on `body`/`:root` (`styles.css:3-5,15-17`).
- Secondary `#ffffff` card/summary surfaces with `#c8e6c9` borders (`styles.css:38-45`).
- Accent `#1b5e20` for inherited text, store headings (`:425-430` inherits from `:root`), links (`:275-277`), primary buttons (`:165-174`) and grand-total text — and, correctly, **not** for estimate markers (`:487-493` uses muted `#436b47`).
- Destructive `#b71c1c` confined to error text (`.basket-error`, `styles.css:419-421`); focus indicator `#ff8f00` 3px/2px retained (`:180-186`, `:269-273`).
- Estimate tint uses existing surface shade `#f1f8e9` (`:483-485`) and label `#436b47` (`:492`) — no new palette value; the legacy warning palette (`#fff8e1`/`#ef6c00`, `:303-311`) is not reused for estimates, per `04-UI-SPEC.md:74`.

Verified finding: the Phase 4 diff (`git diff c9a9dd7 HEAD -- src/` → `src/styles.css` +30 lines) adds only existing palette hexes; the only hardcoded hexes in `.tsx` are pre-existing inline styles in `WeekPlan.tsx:25-26` (out of scope). Accent is also the default text colour by `:root` design, so the 10% budget is conceptual rather than element-counted — consistent with the contract's own token definitions. Color pillar fully compliant.

### Pillar 4: Typography (3/4)

Declared scale (`04-UI-SPEC.md:51-60`): Body 16/400, Label 14/600, Heading 20/600, Display 26/600; weights 400/600 for new UI, no new 700 beyond the inherited `.grand-total`.

Compliant (verified, all now matching):
- Store name `.store-card h2` 1rem/600 = 16px/600 (`styles.css:425-429`).
- Summary labels `.summary-figures .label` 0.9rem/600 = 14px/600 and values `.value` 1rem/600 = 16px/600 (`styles.css:389-397`).
- `.estimate-note` 0.9rem/400 (`:407-412`), `.estimate-label` 0.9rem/400 italic (`:487-493`), `.store-meta`/`.price-date`/`.store-address` 0.9rem/400 (`:432-442`) — all 14px/400 as declared.
- `.grand-total` 1.3rem/700 is the single permitted legacy 700 (`:376-381`); `h1` 1.6rem (26px, Display) and global `h2` 1.2rem (20px, Heading) at `:30-36`.

Deviations (WARNING):
- Per-store subtotal: contract 16px/600; actual 16px/700 (`styles.css:539-540`). This is an in-scope element and contradicts both `04-UI-SPEC.md:60,80` and the source comment at `:387-388`.
- Table body: `.basket-table { font-size: 0.95rem }` ≈ 15.2px (`:452`), off-scale.
- Supporting text: `.ingredient` and `.meal-kcal` at 0.8rem ≈ 12.8px (`:532-537`, `:526-530`), off-scale. Pre-existing, but on the Phase 4 screen and within the audit's "only declared sizes" check.
- Additional 700s remain in scope (`.subtotal` `:540`, plus pre-existing `.metric-value` `:62` and `.status-ring` `:284`) despite "introduce no additional 700 weights"; Phase 4 added none but did not reconcile the subtotal.

Three explicit mismatches remain, but the contract's headline Phase 4 roles (store heading, summary label/value, estimate label, grand total) all match, so the contract is substantially met → 3/4.

### Pillar 5: Spacing (3/4)

Compliant:
- `.grand-total { margin: 1.5rem 0 0.5rem }` = 24px top separation (`styles.css:380`), exactly `04-UI-SPEC.md:43,80`.
- `.estimate-note` / `.estimate-label` margins 0.5rem = 8px (`:411`, and `.as-of`/`.copy-status`/`.attribution` `:399-404`), `.empty-state`/`.basket-error` padding 0.75rem 1rem = 12/16px (`:414-417`), `.card` padding 1rem = 16px (`:38-45`) — all multiples of 4.
- `.cards` / `.store-list` grid gap 0.75rem = 12px (`:47-53`) — declared exception; `.table-scroll` margin 0.75rem and `overflow-x: auto` (`:444-447`); table-cell padding 0.5rem = 8px (`:455-463`) — the spec's two spacing statements disagree on cell padding (16px baseline at `:47` vs 8px "existing" at `:47`), so this is left as an ambiguity rather than scored against it.

Deviations (WARNING):
- `.summary-figures p { margin: 0.35rem 0 }` (`styles.css:383-385`) = 5.6px — not a multiple of 4, violating "Every declared spacing value is a multiple of 4" (`04-UI-SPEC.md:35,47`). Unchanged from the prior review.
- Interactive controls `"Copy list"` / `"Print list"` use `button { padding: 0.6rem 1rem }` (`styles.css:165-174`) = 9.6px/16px, not the declared 8px (0.5rem) Phase 4 control padding (`04-UI-SPEC.md:47`). Pre-existing global rule, but these are the screen's primary controls; `.cheat-buckets button { padding: 0.4rem 0.6rem }` (`:326-330`) is out of scope.

### Pillar 6: Experience Design (3/4)

Strongest area after copy. Verified in source and tests:

- **Ordered empty states** exactly as locked (`ShoppingList.tsx:128-133`): defensive error → no area → no shops in area → no shops selected → empty plan; each `role="status"` (`:121`) / error `role="alert"` (`:110`); no `Grand total` rendered in any empty state (asserted in `tests/shoppinglist.test.tsx` per `04-04-SUMMARY.md:47-62`).
- **Defensive error**: `buildBasket` wrapped in `try/catch → null` (`App.tsx:48-55`), rendered as the documented `role="alert"` copy (`ShoppingList.tsx:10-11,106-111`), never raw exception text.
- **Unpriced** group surfaced, not silently priced, `role="status"` (`:225-233`).
- **Clipboard / print fail-soft** with three status messages (`:139-150`, `:244`); `asText()` parity including estimate labels and the confirmed/estimated/grand breakdown (`:47-81`).
- **Zero-one-many store set**: one `<article>` per ticked store including `Subtotal: RM 0.00`, summary after all stores (`ShoppingList.tsx:156-219`; D-06). Gating is consistent: App's `selectedShops` (`App.tsx:43-47`) and `buildBasket`'s pool (`src/lib/basket.ts:264-276`) both resolve `selectedCodes` against the area's shops with dedupe and unknown-code skipping, so `selectedCount` cannot disagree with the rendered store count — no false-empty state and no total-with-no-card edge.
- **Accessibility**: store `<article aria-label>` + `<h2>` (`:158-163`), text-first estimates (`:188-190`), summary labels on separate spans (`:212-218`), `#ff8f00` focus ring (`styles.css:180-186`), `role="status"`/`role="alert"` conventions (`:110,121,226,244`).
- **Loading** correctly dismissed (synchronous bundled JSON — no fetch, spinner or skeleton) per `04-UI-SPEC.md:131`.
- **Long-text backstop now complete**: `overflow-wrap: anywhere` on `.store-card h2` (`styles.css:429`), `.store-address` (`:441`) and `.ingredient` (`:536`) — resolves the prior review's main Experience gap (`04-UI-SPEC.md:130`); `.table-scroll { overflow-x: auto }` (`:444-447`) contains the tables.
- **Recompute isolation / regeneration**: shop toggles write nothing and open no dialog (`App.tsx:29-30,43-55,143-149`); regeneration preserves cheat log except on real cheat-day/location changes (`:99-119`) — D-07, verified by named tests in `04-03-SUMMARY.md`.

Gaps (WARNING):
- The two held-out visual checks — no clipped tables and no horizontal page scroll around long premise/address/ingredient labels at 375px (`04-UI-SPEC.md:129-130`, `04-04-SUMMARY.md:112-117`) — remain **unverified**. jsdom cannot measure layout and no screenshots were capturable in this session; the CSS mechanisms are proven by source, but pixel-level correctness is not claimed.
- No explicit disabled-state styling on Copy/Print when the list is empty; this is neutralised in practice because the empty states short-circuit before `.list-actions` renders (`ShoppingList.tsx:130-133` vs `:240-243`), so no broken action is exposed.
- No destructive action exists in this phase, so no confirmation dialog is needed (correct per D-07); E2E pricing coverage is asserted in `04-01-SUMMARY.md`.

---

## Files Audited

- `.planning/phases/04-selected-store-basket-pricing-empty-states/04-UI-SPEC.md` (approved baseline; design contract)
- `.planning/phases/04-selected-store-basket-pricing-empty-states/04-01-SUMMARY.md` … `04-04-SUMMARY.md` (what was built and verified)
- `.planning/phases/04-selected-store-basket-pricing-empty-states/04-UI-REVIEW.md` (prior 19/24 review, refreshed here)
- `src/components/ShoppingList.tsx` (phase-modified, primary render surface)
- `src/App.tsx` (phase-modified, derived basket / state gating)
- `src/styles.css` (phase-modified; Phase 4 diff isolated via `git diff c9a9dd7 HEAD -- src/`)
- `src/lib/shops.ts`, `src/lib/basket.ts:252-301` (selection/pool consistency check)
- `tests/shoppinglist.test.tsx`, `tests/app.test.tsx` (state-coverage evidence, via summaries)
- `.planning/config.json` (interaction-capture toggle), `AGENTS.md` (project constraints)
- Repo state: HEAD `6b2cc62`; Phase 4 production diff = `src/App.tsx`, `src/components/ShoppingList.tsx`, `src/lib/basket.ts`, `src/styles.css`

Registry audit: skipped — shadcn not initialized (`components.json` absent) and `04-UI-SPEC.md:164-169` declares no third-party registries; no Registry Safety section required. Per the orchestrator's config (`commit_docs: true` applies to workflow artifacts; this audit made no commits), no code or git changes were made by this review other than refreshing this file and the git-safe capture directory.

### Minor recommendations (non-blocking)

1. Re-run the 3 CLI captures once `npx playwright install chromium` is available, and confirm the two held-out 375px checks; close them as passed or file a defect.
2. Reconcile the `.basket-table` cell-padding ambiguity in `04-UI-SPEC.md:47` (16px baseline vs 8px "existing") so future audits have a single value to check.
3. Consider an explicit `aria-disabled`/visual muted state for Copy/Print if future empty-state ordering changes; today the short-circuit makes it unnecessary.
