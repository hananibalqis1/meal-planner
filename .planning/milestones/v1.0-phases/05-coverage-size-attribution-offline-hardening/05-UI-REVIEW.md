# Phase 5 — UI Review

**Audited:** 2026-12-03
**Baseline:** `05-UI-SPEC.md` (approved design contract, `reviewed_at: 2026-12-03`) — hardening/verification phase, no new components, two provenance footers added to existing choosers
**Screenshots:** not captured — dev server answered on `http://localhost:5173`, but every Playwright capture failed (`desktop 1440×900`, `mobile 375×812`, `tablet 768×1024`). Cause: no system Chrome binary and Playwright's Chromium is not installed (`/home/hanan/.cache/ms-playwright/chromium_headless_shell-1255/...` missing); download requires network access (denied). Code-only audit.
**Interaction captures:** off (`workflow.ui_interaction_capture is false` per config; interaction findings below are code-derived, none screenshot-confirmed)

> Registry audit: not applicable — `shadcn_initialized: false`, no `components.json`, and `05-UI-SPEC.md` lists no third-party registries. No registry flags.

---

## Pillar Scores

| Pillar | Score | Key Finding |
|--------|-------|-------------|
| 1. Copywriting | 3/4 | New footer copy is verbatim-approved with a correct `unknown` fallback; cross-screen freshness string is inconsistent (single date vs all 29 dates). |
| 2. Visuals | 3/4 | Clear text hierarchy and labelled controls; `.attribution` lacks the `overflow-wrap: anywhere` the contract claims, and no screenshots confirm layout. |
| 3. Color | 3/4 | New footers add zero palette values and inherit #1b5e20 correctly; pre-existing inline hex values remain outside `styles.css`. |
| 4. Typography | 3/4 | Footers are exactly 14px/400 per contract; stylesheet carries 8 sizes / 3 weights vs 4 declared roles / 2 in-scope weights (inherited, out of scope). |
| 5. Spacing | 4/4 | Footer margins are 8px (on-scale `sm`); no arbitrary spacing values introduced; no issues found. |
| 6. Experience Design | 3/4 | States, focus, zero-network all handled in code; the four defining backstops are still unverified human checks and one CSS wrap mechanism is absent. |

**Overall: 19/24**

---

## Top 3 Priority Fixes

1. **`.attribution` does not wrap via `overflow-wrap: anywhere`** — The UI-SPEC long-text backstop (`05-UI-SPEC.md:124`) explicitly claims `.attribution` uses `overflow-wrap: anywhere`, but the shared rule at `src/styles.css:399-404` contains only `font-size: 0.9rem; margin: 0.5rem 0;`. The new chooser footers render the 78-character license string inside `.attribution`, so at 375px the backstop currently relies on ordinary word wrapping rather than the contracted mechanism. — **Fix:** add `overflow-wrap: anywhere;` to the `.as-of, .copy-status, .attribution` rule in `src/styles.css` (and confirm the `Prices as of` line with all dates), then close it via the 375px human backstop in `05-VALIDATION.md`. **Severity: WARNING.**

2. **Freshness date presentation is inconsistent across data-bearing screens** — Both choosers derive a single most-recent date (`AreaPicker.tsx:42`, `StoreChooser.tsx:38`: `[...sourceDates].sort().reverse()[0] ?? 'unknown'`) and render `Prices as of 2026-11-29`; `ShoppingList.tsx:50,224` and `Settings.tsx:178` join all 29 `sourceDates` with commas. `05-UI-SPEC.md:97` defines `{dates}` as the single most-recent date *and* pins the "unchanged" multi-date ShoppingList/Settings strings — an internal contract contradiction users can see as conflicting provenance. — **Fix:** choose one canonical freshness string, align `05-UI-SPEC.md:97` with the actual approved strings, and either render all dates or most-recent-only consistently. **Severity: WARNING.**

3. **The phase's defining acceptance checks have no browser-level evidence** — `05-VALIDATION.md` records SC-1 (PWA offline install + area→store→basket), SC-2 (devtools network silence), and both 375px visual backstops as human-only and still pending. jsdom/source-level guards (25 passing chooser tests, three zero-call network spies) cannot prove service-worker install or CSS layout. — **Fix:** run the already-served build in a real browser at 375px, confirm offline completion and zero network requests, and record verdicts in `05-VALIDATION.md` / `05-UAT.md` before treating this hardening phase as visually verified. **Severity: WARNING (process gap for a verification phase).**

---

## Detailed Findings

### Pillar 1: Copywriting (3/4)

**PASS — approved copy reused verbatim.** The only new production copy is the provenance footer added to each chooser:
- `src/components/AreaPicker.tsx:127-128` — `<p className="as-of">Prices as of {latestDate}</p>` and `<footer className="attribution">Price data: {priceData.meta.license}</footer>`.
- `src/components/StoreChooser.tsx:103-104` — identical two nodes.

Both match `05-UI-SPEC.md:97-98` and are copied from `ShoppingList.tsx:223-224,248`. The license renders from `priceData.meta.license` (`"CC BY 4.0 — data.gov.my PriceCatcher (Jabatan Perangkaan Malaysia)"`), never a fabricated literal.

**PASS — no fabricated freshness date.** `latestDate` falls back to the literal `unknown` via `?? 'unknown'` when `sourceDates` is empty (`AreaPicker.tsx:42`, `StoreChooser.tsx:38`), satisfying the prohibition in `05-01-PLAN.md:81-84`. No `YYYY-MM-DD` literal appears in the added lines.

**PASS — retained empty/error copy, no raw exceptions.** `AreaPicker.tsx:13-18` and `StoreChooser.tsx:12-19` keep documented empty/error strings; `safeSearch`/`safeShops` (`AreaPicker.tsx:26-33`, `StoreChooser.tsx:21-29`) guard `role="alert"` branches. Generic-label grep found only approved CTAs ("Save settings", Dialog "Cancel") and documented error copy — no "Submit / Click Here / OK".

**WARNING — cross-screen freshness inconsistency (see Top Fix 2).** Choosers show one date; ShoppingList/Settings show 29. The `unknown` fallback wording also differs between choosers (`Prices as of unknown`) and ShoppingList (`Price date unavailable` in clipboard at `ShoppingList.tsx:50`, `unknown` on screen at `:224`) — a minor divergence from the single contract string.

### Pillar 2: Visuals (3/4)

**PASS — hierarchy and labelling.** Chooser headers are `h2` 20px/600 (`styles.css:34-36`), body 16px/400 (`:root`, `styles.css:1-6`), provenance footer 14px/400 (`styles.css:399-404`). No icon-only buttons exist (text labels/native controls only, per UI-SPEC Design System). The search input carries `aria-label="Search area by postcode or town"` (`AreaPicker.tsx:81`); each shop checkbox carries a descriptive `aria-label` including premise and address (`StoreChooser.tsx:89`).

**PASS — footer survives every state.** The two nodes sit after the `error ? … : empty ? … : populated` ternary and before the root close (`AreaPicker.tsx:126-129`, `StoreChooser.tsx:102-105`), so empty, populated and `role="alert"` error states all stay attributed. Confirmed at DOM level: `npm test -- tests/areapicker.test.tsx tests/storechooser.test.tsx` → 25 passed / 2 files.

**WARNING — no visual confirmation.** Static captures failed (no browser binary), so focal-point balance, footer spacing against the chooser list, and 375px behaviour are code-derived only. No screenshot evidence for this pillar.

**WARNING — `.attribution` wrap mechanism absent (see Top Fix 1).** `styles.css:399-404` has no `overflow-wrap: anywhere`, while `05-UI-SPEC.md:124` states `.attribution` wraps this way. By contrast `.store-card h2` (`:429`) and `.store-address` (`:441`) do carry it. Practical risk is low (longest license token `PriceCatcher` ≈ 12 chars, well under 375px content width), but the contract-vs-code deviation is concrete.

### Pillar 3: Color (3/4)

**PASS — no new palette value.** Both footers inherit `#1b5e20` from `:root`/`body` (`styles.css:3,15`) and add no hex/rgb literal. Hardcoded-color grep on TSX returns only two pre-existing inline styles in `WeekPlan.tsx:25-26` (`backgroundColor: '#fff8e1'`, `border: '2px solid #1b5e20'`) — Phase-4 code untouched by this phase. The 60/30/10 split (`#e8f5e9` / `#ffffff` / `#1b5e20`) is unchanged; accent on the two new footer text elements is explicitly sanctioned by `05-UI-SPEC.md:86`.

**WARNING — pre-existing out-of-scope inline colors.** `#fff8e1` is a "legacy warning surface" that `05-UI-SPEC.md:86` says is "not introduced anywhere in this phase" — true (Phase-4 inherited), but the hardcoded value lives in JSX rather than `styles.css`. Not a blocker; consider migrating to a CSS class in a future presentation phase.

### Pillar 4: Typography (3/4)

**PASS — in-scope footers exact.** `.as-of`/`.attribution` render at `font-size: 0.9rem` = 14px with inherited 400 weight (`styles.css:399-404`), exactly matching `05-UI-SPEC.md:70` ("Attribution and freshness lines render at 14px/400"). No new type role introduced.

**WARNING — contract-vs-stylesheet type scale gap (inherited, out of scope).** The stylesheet declares 8 distinct sizes (`0.8rem` `.ingredient`/`.meal-kcal` at `:558,:566`; `0.9rem`; `0.95rem` table bodies at `:461,:539`; `1rem`; `1.2rem`; `1.3rem` `.grand-total`; `1.5rem` `.metric-value` at `:61`; `1.6rem`) and 3 weights (`400`, `600`, `700`). The contract declares 4 roles / 2 in-scope weights and carves out only `.grand-total` (1.3rem/700) and `.metric-value`/`.status-ring` (700) — it does not reconcile `0.8rem`, `0.95rem`, or `1.5rem`. These are pre-existing and outside this hardening phase; no new divergence was added.

### Pillar 5: Spacing (4/4)

**PASS — on-scale, no arbitrary values.** The footer rule uses `margin: 0.5rem 0` = 8px, the declared `sm` token (`05-UI-SPEC.md:47`, `styles.css:403`). Chooser cards retain `.card` padding `1rem` = 16px (`md`, `styles.css:42`). Arbitrary-value grep on TSX (`[Npx]`/`[Nrem]`) returns none. No spacing token was added, matching `05-UI-SPEC.md:55` ("Chooser provenance footers … use the existing `.as-of` / `.attribution` rule … no new spacing value").

### Pillar 6: Experience Design (3/4)

**PASS — state coverage in code.** Empty, populated and `role="alert"` error states are all present in both choosers, with the footer rendered outside the ternary so no state is unattributed (`AreaPicker.tsx:89-128`, `StoreChooser.tsx:54-104`). Counts use `role="status"` (`AreaPicker.tsx:98`, `StoreChooser.tsx:51`). Disabled state exists for the primary submit (`Onboarding.tsx:187: disabled={area === null}`). Focus indicators are defined for rows/buttons/inputs (`styles.css:134,180-183,269-270`) and the `Dialog` traps focus with restoration (`Dialog.tsx:14-27`). No destructive action is added — the "Clear all selection" bulk button is reversible and re-selected via `onChange`, consistent with `05-UI-SPEC.md:105`.

**PASS — offline source invariant.** `grep -rE '\bfetch\s*\(|XMLHttpRequest|sendBeacon' src/` returns zero. Prices are a static import (`price-data.ts:3,60`); no loading/skeleton state is needed (UI-SPEC `:126` dismisses it by design). Per-plan summaries report three network spies at zero calls across four screens.

**WARNING — defining backstops unverified (see Top Fix 3).** SC-1, SC-2 and the two 375px checks remain human-only/pending in `05-VALIDATION.md`. A real service-worker install, offline toggle and devtools Network tab were not exercised in this audit (no browser binary). Attributing a "verified offline experience" score from jsdom alone would overstate the evidence.

**WARNING — missing CSS wrap mechanism (see Top Fix 1).** Affects the 375px long-text backstop specifically.

**Note — no React ErrorBoundary.** Error handling is local (`safeSearch`/`safeShops` catches, `App.tsx:66` save-error normalization) rather than a boundary component. Acceptable for this scope; no raw exception reaches the UI, matching `05-UI-SPEC.md:104,145`.

---

## Additional Minor Recommendations (beyond top 3)

- Reconcile the UI-SPEC artifact state: frontmatter says `status: approved` (`05-UI-SPEC.md:4`) while the Checker Sign-Off block is wholly unchecked and reads "Approval: pending" (`:160-170`). Contract hygiene only.
- Migrate the two inline hex styles in `WeekPlan.tsx:25-26` to `styles.css` in a future presentation phase.
- Reconcile the 0.8rem/0.95rem/1.5rem type sizes into the declared scale or document them as explicit exceptions in the contract.
- Re-run this audit with a browser binary available so Visuals/Experience can be scored from 1440px, 768px and 375px captures rather than code alone.

---

## Files Audited

**Production UI (changed this phase):**
- `src/components/AreaPicker.tsx` — provenance footer, `latestDate` derivation
- `src/components/StoreChooser.tsx` — provenance footer, `latestDate` derivation

**Supporting production UI (read for copy/CSS comparison, unchanged this phase):**
- `src/components/ShoppingList.tsx` — source-of-truth freshness/attribution strings
- `src/components/Settings.tsx` — source-of-truth provenance line
- `src/lib/price-data.ts` — static snapshot import / `meta.sourceDates` / `meta.license`
- `src/styles.css` — `.as-of`/`.attribution` (399-404), overflow-wrap sites, color/type/spacing tokens
- `src/components/Onboarding.tsx`, `src/components/WeekPlan.tsx`, `src/components/Dialog.tsx`, `src/App.tsx` — state/disabled/focus patterns (scoped grep)

**Contract & planning:**
- `.planning/phases/05-coverage-size-attribution-offline-hardening/05-UI-SPEC.md` (approved baseline)
- `.planning/phases/05-coverage-size-attribution-offline-hardening/05-0{1,2,3,4}-PLAN.md`
- `.planning/phases/05-coverage-size-attribution-offline-hardening/05-0{1,2,3,4}-SUMMARY.md`
- `/home/hanan/projects/meal-planner/AGENTS.md`

**Verification commands run:**
- `npm test -- tests/areapicker.test.tsx tests/storechooser.test.tsx` → 25 passed / 2 files
- `git diff be522d0..HEAD -- src/` → 8 insertions across 2 files, no CSS change
- grep sweeps: generic copy labels, hardcoded hex/rgb, font sizes/weights, arbitrary spacing, loading/error/empty/disabled/focus, banned network APIs
