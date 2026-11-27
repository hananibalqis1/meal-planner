---
last_mapped_commit: cd927f88b6b9d84ccad3a0b25da91be6ddd28bec
last_mapped_at: 2026-11-27
---
# Codebase Concerns

**Analysis Date:** 2026-11-27

This audit reflects the current tree at commit `cd927f8` (clean except for untracked `.planning/`). Findings are grounded in source files, the committed data snapshot, the test suite, and the implementation ledger in `.superpowers/sdd/meal-planner-implementation-plan/progress.md` and `.superpowers/sdd/meal-planner-implementation-plan/final-fix-report.md`. `npm test` currently passes (15 files / 114 tests); a passing suite does not clear the gaps listed below.

## Tech Debt

**Cheat-log state duplication across three owners:**
- Issue: The cheat log lives in three separate places that are only loosely synchronized: `state.cheatLog` in `src/lib/storage.ts`, `WeekPlan.cheatLogKcal` produced by `generateWeekPlan()` in `src/lib/plan.ts`, and local `cheatLog` / `kcalInput` state inside `src/components/WeekPlan.tsx`. `WeekPlanView` seeds its local state from `plan.cheatLogKcal` (`src/components/WeekPlan.tsx:51-58`) and receives no `cheatLog` prop at all (`src/components/WeekPlan.tsx:35-44`). `handleSettingsChange()` preserves the stored log but regenerates the plan with `cheatLogKcal: 0` (`src/App.tsx:67-82`, `src/lib/plan.ts:372`).
- Files: `src/App.tsx`, `src/components/WeekPlan.tsx`, `src/lib/plan.ts`, `src/lib/storage.ts`
- Impact: A single source of truth does not exist. Any new code path that regenerates the plan will silently blank the displayed log unless it also threads the stored log through. This is the root cause of the highest-priority bug below.
- Fix approach: Make `src/App.tsx` hydrate the regenerated plan from the preserved log (`plan.cheatLogKcal = state.cheatLog[profile.cheatDay] ?? 0`) in `handleSettingsChange()`, and/or pass `cheatLog` into `WeekPlanView` as a prop and initialize local state from it. Add a test that reloads the app *after* a body-stat save.

**Build-time-only price data with no freshness guard:**
- Issue: `src/data/generated/prices.json` is a committed, minified (1.7 MB) build-time snapshot. Its `meta.generatedAt` is `2026-11-26T09:16:06.470Z` and `meta.sourceDates` cover `2026-11-01` … `2026-11-25`; source URLs point at `pricecatcher_2026-11.csv`. There is no runtime fetch, no freshness check, and no CI step that regenerates it. `README.md` documents manual refresh only.
- Files: `src/data/generated/prices.json`, `scripts/refresh-data.mjs`, `README.md`, `package.json`
- Impact: Prices silently go stale as months pass. `npm run refresh-data` requires manually downloading three bulk CSVs (~40 MB/month) into an input directory; the script deliberately does not fetch them. No test asserts the snapshot's age or source month.
- Fix approach: Refresh the snapshot with `npm run refresh-data -- --input-dir data/pricecatcher --output src/data/generated/prices.json --window-days 30`, rebuild, and add a build/CI check (or at minimum a documented monthly reminder) that warns when `meta.sourceDates` is older than an agreed window.

**Priced catalog omissions constrain recipe design:**
- Issue: `tofu`, `tempeh`, `brown rice`, `apple` and `orange` are absent from the priced catalog — verified by scanning all 19,855 item records in `src/data/generated/prices.json` (111 distinct item names). `src/data/recipes.ts:8-12` explicitly excludes them; the sole legume-protein recipes use `kacang buncis` as a substitute (`src/data/recipes.ts:277`, `src/data/recipes.ts:415-425`). `src/data/nutrition.ts` even carries nutrition entries for `tofu` and `tempeh` annotated "no priced item code in snapshot". The refresh allowlist in `scripts/refresh-data.mjs:31-50` matches `TAUHU`, `TEMPE`, `BASMATHI`, `ROTI SANDWICH` but has **no pattern for apple or orange at all**, so those can never enter the snapshot without a code change. `basmati` and `roti` patterns exist but no matching items were present in the 2026-11 data.
- Files: `src/data/recipes.ts`, `src/data/nutrition.ts`, `src/data/item-aliases.ts`, `scripts/refresh-data.mjs`, `src/data/generated/prices.json`
- Impact: Plant-based variety and common fruit choices are unavailable; the legume protein family is represented by only 2 of 28 templates (`.superpowers/.../progress.md`, Task 3 family counts: chicken 7, egg 9, fish 5, seafood 3, legume 2, redMeat 2). Rotation can degrade to fewer than four distinct families in thin districts.
- Fix approach: Extend `RECIPE_ITEM_PATTERNS` in `scripts/refresh-data.mjs` for apple/orange (e.g. `EPAL`, `ORANG`/`LIMAU MANIS`) after confirming source naming, re-run refresh, then add `ITEM_ALIASES` entries and recipes. Do not add recipes whose ingredients cannot be priced — the coverage ladder in `src/lib/catalog.ts` would filter them out anyway.

**Duplicated constants and logic:**
- Issue: The weekday list is hand-copied in `src/lib/plan.ts:16`, `src/lib/storage.ts:34`, `src/components/WeekPlan.tsx:9` and `src/components/Settings.tsx:20`. The 1% weekly tolerance is hardcoded as `0.01` in `src/lib/plan.ts:357` and again in `src/components/WeekPlan.tsx:27-29`, while daily tolerance is a separate `0.03` at `src/lib/plan.ts:23`. `titleCase()` is duplicated in `src/components/WeekPlan.tsx:17-19` and `src/components/Settings.tsx:24-26`.
- Files: `src/lib/types.ts`, `src/lib/plan.ts`, `src/lib/storage.ts`, `src/components/WeekPlan.tsx`, `src/components/Settings.tsx`
- Impact: A future change (e.g. a different tolerance or new weekday handling) must be made in multiple places; divergence is already visible between daily (3%) and weekly (1%) thresholds.
- Fix approach: Export `WEEKDAYS`, `WEEKLY_TOLERANCE`, `titleCase` and `weeklyStatus()` from a shared module (e.g. a new `src/lib/constants.ts` / `src/lib/format.ts`) and import everywhere.

**Dead parameter in the planner:**
- Issue: `chooseMains(pools, offset, warnings)` accepts an `offset` used to rotate candidate selection (`src/lib/plan.ts:68-102`), but the only call site passes literal `0` (`src/lib/plan.ts:294`). Rotation variety actually comes from `buildVariants(..., offset)` (`src/lib/plan.ts:153-170`).
- Files: `src/lib/plan.ts`
- Impact: Dead configurability; a reader may assume main-course rotation varies by offset when it does not.
- Fix approach: Remove the parameter or use it deliberately for main-course variants.

**CSV parser edge case:**
- Issue: `parseCsv()` in `scripts/csv.mjs:29-31` only enters quoted mode when `ch === '"' && field === ''`. Leading whitespace before an opening quote (`  "text, with comma"`) keeps the field unquoted, so embedded commas split the field.
- Files: `scripts/csv.mjs`, `scripts/refresh-data.mjs`
- Impact: A future source file with padded quoted fields could silently corrupt item names/prices. The current fixture (`scripts/fixtures/pricecatcher/`) does not exercise this case.
- Fix approach: Treat a quote as opening when `field.trim() === ''`, and add a parser test with whitespace-padded quoted fields.

**Nutrition data caveats:**
- Issue: `src/data/nutrition.ts:18` labels `chicken breast` at `120 kcal/100 g` as "cooked", although 120 kcal/100 g is a raw-value figure (cooked skinless breast is higher). Five `proteinFamily: 'egg'` templates contain no egg at all and are dairy/oat based (`yogurt-buah-oats`, `oatmeal-susu-pisang`, `yogurt-betik`, `pisang-susu`, `oats-yogurt-anggur` in `src/data/recipes.ts`). The family counts and kcal are still valid for rotation math, but the label is misleading.
- Files: `src/data/nutrition.ts`, `src/data/recipes.ts`
- Impact: Calorie estimates for chicken-based days may be low; "egg" protein days may not deliver egg protein.
- Fix approach: Correct the chicken source note or the value after checking the reference table, and rename/reclassify the dairy-light templates (e.g. a `dairy` family) only if rotation coverage remains ≥4 families in all 165 districts.

**Warning precedence and rounding:**
- Issue: `calculateBudget()` uses `else if` so a maintenance warning suppresses the safety-floor warning (`src/lib/profile.ts:52-61`), and the floor branch compares the unrounded `plannedDayTargetRaw < floorRaw` but prints the rounded `plannedDayTarget` and `Math.round(floorRaw)` (`src/lib/profile.ts:57-59`).
- Files: `src/lib/profile.ts`, `src/components/Dashboard.tsx`
- Impact: In a narrow band the message can read "target X is below floor X" with identical numbers, or omit a relevant floor warning for a maintenance user.
- Fix approach: Compare rounded values consistently, or print one decimal; decide explicitly whether maintenance should also surface the floor warning.

**Incomplete runtime profile validation:**
- Issue: `calculateBudget()` validates age, height, weight and activity (`src/lib/profile.ts:7-25`) but not `sex`, `cheatDay`, `state` or `district`. Any value other than exactly `'male'` silently takes the female BMR offset (`src/lib/profile.ts:41`). `isProfile()` in `src/lib/storage.ts:43-55` does validate those fields on load, so this only affects direct callers and future code paths.
- Files: `src/lib/profile.ts`, `src/lib/storage.ts`
- Impact: Corrupted or hand-built profiles reaching `calculateBudget()` produce quietly wrong budgets rather than an error.
- Fix approach: Add enum/presence checks for `sex`, `cheatDay`, `state`, `district` in `validate()`.

**Package metadata and documentation drift:**
- Issue: `README.md` requires Node 24+, but `package.json` declares no `engines` field. `package.json` license remains `ISC` — deliberately left by the final review because it describes code, not the CC BY 4.0 dataset; flagged for maintainer decision (`.superpowers/sdd/meal-planner-implementation-plan/final-fix-report.md`, Minor 11).
- Files: `package.json`, `README.md`, `src/data/generated/prices.json`
- Impact: Unsupported Node versions fail confusingly; license intent stays ambiguous despite correct in-app attribution (`src/components/ShoppingList.tsx:141`, `src/components/Settings.tsx:158-162`).
- Fix approach: Add `"engines": { "node": ">=24" }`; make an explicit code-vs-data licensing decision with the maintainer.

**Module size near split threshold:**
- Issue: `src/data/recipes.ts` is 450 lines, `src/lib/plan.ts` 378, `src/styles.css` 363. The ledger says split recipes into per-slot files only past 30 templates (currently 28).
- Files: `src/data/recipes.ts`, `src/lib/plan.ts`, `src/styles.css`
- Impact: Adding the missing tofu/tempeh/fruit recipes would cross the noted threshold and make the files harder to review.
- Fix approach: Split by meal slot when the 30-template threshold is reached; keep `recipeKcal()`-derived kcal and the coverage invariant intact.

## Known Bugs

**Residual (highest priority): body-stat-only Settings save makes the persisted cheat log appear empty after reload:**
- Symptoms: Log e.g. 2500 kcal on the cheat day, change only weight/height in `src/components/Settings.tsx` and Save. `src/App.tsx:67-82` correctly preserves `state.cheatLog` in storage, but it regenerates the plan via `generateWeekPlan()` (`src/lib/plan.ts:294-375`), which always returns `cheatLogKcal: 0` (`src/lib/plan.ts:372`). `WeekPlanView` receives no `cheatLog` prop and seeds its display from `plan.cheatLogKcal` (`src/components/WeekPlan.tsx:51-58`, `src/components/WeekPlan.tsx:63-64`). Because `planVersion` is not bumped for a body-stat save, the currently mounted view still shows the old local state — so the bug is invisible until reload. After save → reload, the stored log is correct but the input and weekly roll-up show 0.
- Files: `src/App.tsx:67-82`, `src/components/WeekPlan.tsx:51-58`, `src/lib/plan.ts:372`
- Trigger: Log cheat kcal → change a body stat (no cheat day / state / district change) → Save settings → reload the page.
- Workaround: Re-log the kcal after reload. This defect was surfaced at the final-review handoff and deliberately not fixed there (one-fix-wave rule); it is recorded as "real and load-bearing" in `.superpowers/sdd/meal-planner-implementation-plan/final-fix-report.md` and should be treated as the first remediation item.
- Fix approach: In `handleSettingsChange()`, set `plan.cheatLogKcal = state.cheatLog[profile.cheatDay] ?? 0` and recompute `plan.weeklyActualKcal` / `plan.status` from it; alternatively pass `cheatLog` into `WeekPlanView` and initialize from the stored log. Add a regression test that unmounts/remounts `App` **after** the body-stat save.

**Rotation warning misattributes failure cause:**
- Symptoms: When `chooseMains()` fails search with ≥4 distinct families, the warning always says the "20,000-step search limit was reached" (`src/lib/plan.ts:130-134`), even when the search exhausted candidates without hitting the limit.
- Files: `src/lib/plan.ts:68-152`
- Trigger: A catalogue with several families but no valid adjacency/count sequence.
- Workaround: None; informational only.
- Fix approach: Report `steps` and distinguish `steps > STEP_LIMIT` from candidate exhaustion.

**Maintenance plans report "Over" against the deficit budget:**
- Symptoms: Users at or below BMI-22 target get a maintenance plan at TDEE, but the weekly roll-up compares against the 80% deficit `weeklyBudget`, so status reads `Over`. A note in `src/components/WeekPlan.tsx:208-212` explains it, but the headline status is still misleading.
- Files: `src/lib/profile.ts:52-56`, `src/lib/plan.ts:352-358`, `src/components/WeekPlan.tsx:208-212`
- Trigger: Onboarding with `weightKg <= 22 * heightM²`.
- Workaround: Read the maintenance note.
- Fix approach: Compute maintenance status against TDEE-based weekly budget, or use a distinct "Maintenance" status label.

**Aggregate fallback can exceed the two-store rule:**
- Symptoms: When no one- or two-store candidate covers all priceable ingredients, `buildBasket()` falls back to `candidateFor(premises.map(...))` — every stocking premise (`src/lib/basket.ts:229-236`). The refresh pipeline caps each district at two premises (`scripts/refresh-data.mjs:56,233`), but the state-wide aggregate in `src/lib/catalog.ts:104-111` flattens all districts of a state, so 3+ stores are possible.
- Files: `src/lib/basket.ts`, `src/lib/catalog.ts`, `scripts/refresh-data.mjs`
- Trigger: A state whose individual districts each lack full slot coverage but whose union does cover it.
- Workaround: None; the shopping list correctly shows all stores used.
- Fix approach: Decide whether to honor a hard two-store cap (and drop coverage) or document the exception in `README.md`.

**Unpriced-ingredient crash path:**
- Symptoms: `purchaseGrams()` throws `No nutrition entry for ingredient: X` (`src/lib/nutrition.ts:18-23`) when an ingredient lacks a nutrition entry; `ingredientKcal()` throws similarly (`src/lib/nutrition.ts:7-11`). A recipe using such an ingredient would crash plan generation rather than being reported as unpriced.
- Files: `src/lib/nutrition.ts`, `src/lib/plan.ts`, `src/lib/basket.ts`
- Trigger: Adding a recipe with an ingredient present in `ITEM_ALIASES` but absent from `src/data/nutrition.ts`.
- Workaround: None.
- Fix approach: Validate recipe ingredients at module load or filter them out in `eligible()` (`src/lib/plan.ts:36-42`), with a warning.

**Firefox quota error misclassified:**
- Symptoms: `saveState()` recognizes only `QuotaExceededError` / code `22` as "storage is full" and labels everything else "storage is blocked" (`src/lib/storage.ts:108-111`). Firefox's `NS_ERROR_DOM_QUOTA_REACHED` gets the wrong message.
- Files: `src/lib/storage.ts`, `src/App.tsx:31-37`
- Trigger: Firefox with a full localStorage quota.
- Workaround: Functional behavior is correct (error banner shown); only the wording is wrong. Parked as cosmetic in the final review.
- Fix approach: Also match `cause.name === 'NS_ERROR_DOM_QUOTA_REACHED'`.

## Security Considerations

**No server-side attack surface (by design):**
- Risk: None from a backend — `README.md` states there is no backend, account or runtime price API. All state is in `localStorage` under key `meal-planner` (`src/lib/storage.ts:7`). React JSX escapes user-visible strings; no `dangerouslySetInnerHTML` was found.
- Files: `src/App.tsx`, `src/lib/storage.ts`, `README.md`
- Current mitigation: `loadState()` validates the entire versioned shape (`isAppState()` in `src/lib/storage.ts:93-101`) before use; malformed/corrupt payloads are discarded rather than executed.
- Recommendations: Keep the structural validation; note that there is no schema migration — bumping `STATE_VERSION` (`src/lib/storage.ts:8`) silently discards all user data.

**External links and clipboard:**
- Risk: Settings renders source URLs with `target="_blank"` and `rel="noreferrer"` (`src/components/Settings.tsx:158-162`). `navigator.clipboard.writeText()` is used behind an availability check (`src/components/ShoppingList.tsx:55-66`).
- Files: `src/components/Settings.tsx`, `src/components/ShoppingList.tsx`
- Current mitigation: `noreferrer` implies `noopener` in modern browsers; clipboard failures degrade to a manual-copy message.
- Recommendations: Add explicit `noopener` for older browsers; provide a `document.execCommand('copy')` fallback for non-secure contexts (HTTP LAN installs), which is a functional gap rather than a data-exposure issue.

**Dependency advisories:**
- Risk: The setup ledger records "4 moderate transitive npm audit advisories — review before release" (`.superpowers/.../progress.md`, Task 1 minor). An offline `npm audit --offline` run during this audit reported 0, so the current online status is unverified.
- Files: `package.json`, `package-lock.json`
- Current mitigation: None recorded beyond the note.
- Recommendations: Run `npm audit` with network access before release and address anything above the agreed threshold.

**Data attribution:**
- Risk: Misattribution of CC BY 4.0 PriceCatcher data.
- Files: `src/data/generated/prices.json` (`meta.license`), `README.md`, `src/components/ShoppingList.tsx:141`, `src/components/Settings.tsx:158-162`
- Current mitigation: Attribution string is carried in the snapshot metadata and rendered in both UI locations; README documents provenance.
- Recommendations: Keep the attribution when regenerating data — `scripts/refresh-data.mjs:17` writes the constant automatically.

## Performance Bottlenecks

**Per-keystroke persistence and recomputation on the cheat-kcal input:**
- Problem: Every keystroke in the cheat-kcal field calls `logCheat()` → `onChange()` (`src/components/WeekPlan.tsx:66-82`) → `handlePlanChange()` in `src/App.tsx:51-65`, which rebuilds the district catalog (`districtCatalog()`, including `slotCoverage()` over all premises × 28 recipes) and the entire basket (DP pack selection) and writes the whole state to `localStorage` via `persist()` → `saveState()` → `JSON.stringify`.
- Files: `src/components/WeekPlan.tsx`, `src/App.tsx`, `src/lib/catalog.ts`, `src/lib/basket.ts`, `src/lib/storage.ts`
- Cause: No debouncing, no memoization, and catalog is also recomputed on every render at `src/App.tsx:87`.
- Improvement path: Debounce persistence, memoize `districtCatalog(data, state, district)` with `useMemo`, and skip basket rebuild when only `cheatLogKcal` changes (the basket depends on meal ingredients, not the cheat log).

**Large inlined JS bundle:**
- Problem: `dist/assets/index-*.js` is 1.9 MB because `src/data/generated/prices.json` (1.7 MB, 19,855 price records) is statically imported by `src/App.tsx:8`, `src/components/Settings.tsx:5`, `src/components/ShoppingList.tsx:2` and `src/lib/catalog.ts` consumers. The build log's only warning is the pre-existing >500 kB chunk-size advisory (`.superpowers/sdd/meal-planner-implementation-plan/final-fix-report.md`, Verification).
- Files: `src/data/generated/prices.json`, `vite.config.ts`, `dist/assets/`
- Cause: Build-time snapshot intentionally bundled for offline use.
- Improvement path: Accept as a deliberate trade-off, or split the snapshot into a separate cached asset fetched once at startup; keep the offline-first guarantee either way.

**Planner combinatorial work:**
- Problem: `scaleDay()` evaluates up to 9⁴ = 6,561 factor combinations per day (`WIDE_FACTORS`) across 6 days × 5 variants in the worst case, and `chooseMains()` backtracks with a 20,000-step cap (`src/lib/plan.ts:23,68-150,175-230`). No benchmark exists for low-end devices.
- Files: `src/lib/plan.ts`
- Cause: Brute-force gram scaling and backtracking.
- Improvement path: Benchmark on a throttled CPU; short-circuit when zero-miss is found (already done via `break`) and consider caching `scoreWeek()` results per variant/factor set.

**Test environment overhead:**
- Problem: Vitest recreates jsdom 15 times (one per test file, 29.75 s total) — reported in the test run output.
- Files: `vite.config.ts`, `tests/`
- Cause: Default per-file isolation.
- Improvement path: Consider `pool: 'vmThreads'` with per-file isolation (as suggested by Vitest) if suite time becomes painful.

## Fragile Areas

**Basket pack-selection DP:**
- Files: `src/lib/basket.ts:130-186`
- Why fragile: The DP indexes arrays by gram totals and assumes integer grams; `purchaseGrams()` rounds but `packGrams()` can return non-integer values from curated overrides. Aliases that share one item code (e.g. `chicken breast` and `chicken thigh` both use codes 1 and 2 in `src/data/item-aliases.ts:9-10`) can over-purchase the same code across ingredients. The no-full-coverage fallback can silently visit more than two stores (`src/lib/basket.ts:229-236`).
- Safe modification: Keep the shared `packGrams()` contract in `src/lib/packs.ts`; add tests for fractional grams and shared-code aliases before changing `bestChoice()` or `collectOffers()`.
- Test coverage: `tests/basket.test.ts` covers coverage-first choice, the 5% rule and unknown `1 pack` eggs; no test for fractional grams or duplicate-code over-purchase.

**Storage validation and migration:**
- Files: `src/lib/storage.ts:93-125`, `src/lib/types.ts:96-113`
- Why fragile: `isAppState()` checks structural shape but not cross-field consistency (e.g. `plan.budget` vs `budget`, `plan.days` non-empty, all seven weekday keys in `cheatLog`). There is no migration path; a schema version bump wipes state silently.
- Safe modification: Add field-level and cross-field checks with a migration branch before changing `STATE_VERSION`.
- Test coverage: `tests/storage.test.ts` covers corrupt profiles and the current version gate; no migration tests.

**Dialog focus management:**
- Files: `src/components/Dialog.tsx`, `src/components/WeekPlan.tsx:218-229`, `src/components/Settings.tsx:166-178`
- Why fragile: The focus trap relies on a `document`-level keydown listener and `document.activeElement`; no background `aria-hidden`/inert handling, so screen readers can still reach content behind the modal. `cancelRef` is needed to avoid re-registering the listener when `onCancel` changes.
- Safe modification: Preserve Escape/Tab-wrap/focus-restore behavior; add inertness only after verifying the existing Dialog tests.
- Test coverage: `tests/settings.test.tsx` and dialog tests assert focus start, wrap, Escape and restore; no screen-reader/inert assertions.

**Print output:**
- Files: `src/styles.css:341-361`, `src/components/ShoppingList.tsx:118-131`
- Why fragile: Print correctness is CSS-only (`#root > :not(.shopping-list) { display: none !important; }`); jsdom does not evaluate print media, so no automated assertion exists.
- Safe modification: Keep the `.shopping-list` selector stable when adding top-level components to `src/App.tsx`; verify manually with browser print preview.
- Test coverage: No automated print test.

## Scaling Limits

**Price snapshot size cap:**
- Current capacity: 165 districts, 16 states, 325 premises, 19,855 price records, 111 distinct item names, 1.7 MB compact JSON, 1.9 MB bundled JS chunk.
- Limit: `README.md` and the Task 2 ruling target a snapshot under 2 MB; `scripts/refresh-data.mjs:54` caps two premises per district specifically to stay under it. Adding ingredients/premises will cross the cap.
- Scaling path: Move the snapshot to a separately cached asset, or tighten the name-pattern allowlist further.

**Two-store basket assumption:**
- Current capacity: Best single store vs best pair with a 5% discount gate (`MIXED_DISCOUNT = 0.95` in `src/lib/basket.ts:27`); pipeline keeps two premises per district.
- Limit: The aggregate fallback already exceeds two stores; more premises per district would make pair search O(n²) per ingredient.
- Scaling path: Decide a firm store-count policy; if two stores remain the rule, report uncovered ingredients instead of adding stores.

**Planner template count:**
- Current capacity: 28 templates; 165-district invariant test requires 4 positive-kcal meals per planned day and a non-empty basket in every district (`tests/coverage.test.ts`).
- Limit: Ledger notes splitting `src/data/recipes.ts` past 30 templates; rotation needs ≥4 distinct protein families, and only 2 legume templates exist.
- Scaling path: Add priced tofu/tempeh/fruit first, then split recipe data by slot and re-run `tests/coverage.test.ts` across all districts.

**Snapshot freshness window:**
- Current capacity: 30-day median window ending 2026-11-25, computed from a ~40 MB monthly CSV that must be downloaded manually.
- Limit: No automated refresh; older snapshots still render as current prices with only an `asOf` date to hint staleness.
- Scaling path: Add a freshness check to build/CI and an operational cadence for refresh.

## Dependencies at Risk

**Rapid major versions:**
- Package: `react`/`react-dom` `^19.3.1`, `typescript` `^7.0.2`, `vite` `^8.3.8`, `vitest` `^5.1.2`, `jsdom` `^31.0.1` (`package.json`).
- Risk: All are recent majors; caret ranges will pull future minors automatically on `npm install` without a lockfile review.
- Impact: Toolchain drift can break the `tsc -b && vite build` gate or jsdom-based tests between refreshes.
- Migration plan: Keep `package-lock.json` authoritative, use `npm ci` (documented in `README.md`), and schedule deliberate major-version upgrades with a full test/build run.

**Transitive advisories:**
- Package: Transitive dependencies recorded as 4 moderate advisories during Task 1 (`.superpowers/.../progress.md`); offline audit now reports 0.
- Risk: Possibly still vulnerable in an online audit.
- Impact: Release blocker only if severity is above the project's threshold.
- Migration plan: Run `npm audit` online, then `npm audit fix` or targeted overrides; re-run `npm test` and `npm run build`.

**Node runtime:**
- Package: Node 24+ required by `README.md`; no `engines` field in `package.json`.
- Risk: Install on older Node produces cryptic failures from Vite 8 / Vitest 5.
- Impact: Onboarding friction.
- Migration plan: Add `engines` and consider CI matrix pinning Node 24.

## Missing Critical Features

**Automated price-data lifecycle:**
- Problem: No CI job, script or test verifies that `src/data/generated/prices.json` is reasonably current or that `npm run refresh-data` still works against live source URLs; `tests/pipeline.test.mjs` only runs against small fixtures in `scripts/fixtures/pricecatcher/`.
- Blocks: Confidence that shipped prices reflect a recent month.

**Schema migration:**
- Problem: `STATE_VERSION` is a hard gate with no migration (`src/lib/storage.ts:8,93-101`).
- Blocks: Any future state-shape change without losing every user's saved plan and cheat log.

**Offline/PWA verification:**
- Problem: `README.md` explicitly says the offline install check must be done manually (`npm run preview` → install → offline reload). No automated PWA/service-worker assertion exists despite `vite-plugin-pwa` being configured in `vite.config.ts`.
- Blocks: Regression detection for `registerType: 'autoUpdate'`, precache entries (8 in the build report), and manifest icons.

**Medical/nutritional guardrails:**
- Problem: Only BMI-22 target weight, a hard 1200/1500 kcal floor and a "not medical advice" framing exist (`src/lib/profile.ts:43-61`, `README.md`). No pregnancy, sport-specific or condition-specific handling; ages are limited to 18–59.
- Blocks: Use beyond the deliberately narrow adult audience; should remain an explicit limitation rather than being silently expanded.

## Test Coverage Gaps

**The residual cheat-log bug is not covered:**
- What's not tested: No test reloads `App` **after** a body-stat-only save and asserts the cheat-kcal input / roll-up still shows the logged value. `tests/app.test.tsx` reloads *before* the body-stat save and then checks the still-mounted view; `tests/settings.test.tsx` ("Settings body-stat save through App") seeds a plan with `cheatLogKcal: 900` and checks the input without remounting. Both pass because `WeekPlanView` keeps local state.
- Files: `tests/app.test.tsx`, `tests/settings.test.tsx`, `src/App.tsx`, `src/components/WeekPlan.tsx`
- Risk: The highest-priority known bug ships undetected.
- Priority: High.

**Quota error variants:**
- What's not tested: Only `QuotaExceededError` is simulated (`tests/app.test.tsx`); Firefox `NS_ERROR_DOM_QUOTA_REACHED` and blocked-storage paths are not asserted end to end.
- Files: `tests/app.test.tsx`, `tests/storage.test.ts`, `src/lib/storage.ts`
- Risk: Wrong user-facing message in rare cases.
- Priority: Low.

**Planner warning branches:**
- What's not tested: The cap-preserving greedy branch of `chooseMains()` and the exact rotation-warning text (`src/lib/plan.ts:118-152`); the ledger flags the blame-the-step-limit message as deferred.
- Files: `tests/plan.test.ts`, `src/lib/plan.ts`
- Risk: Misleading notes in thin districts.
- Priority: Medium.

**Snapshot freshness and catalog omissions:**
- What's not tested: No assertion on `meta.generatedAt` / `meta.sourceDates` age, and no guard that `tofu`, `tempeh`, `brown rice`, `apple`, `orange` stay absent (or are added intentionally) with a refresh.
- Files: `tests/coverage.test.ts`, `tests/pipeline.test.mjs`, `src/data/generated/prices.json`
- Risk: Stale or accidentally broadened snapshots.
- Priority: Medium.

**Basket DP edge cases:**
- What's not tested: Fractional gram inputs, aliases sharing one item code, and the >2-store aggregate fallback.
- Files: `tests/basket.test.ts`, `src/lib/basket.ts`, `src/data/item-aliases.ts`
- Risk: Over-purchase or unexpected store count.
- Priority: Medium.

**Print and clipboard fallback:**
- What's not tested: `@media print` rules (jsdom limitation) and the non-secure-context clipboard failure path.
- Files: `src/styles.css`, `tests/shoppinglist.test.tsx`, `src/components/ShoppingList.tsx`
- Risk: Broken print output or unusable copy button on HTTP installs.
- Priority: Low.

**Test hygiene:**
- What's not tested/fixed: `tests/shoppinglist.test.tsx:98-101` defines `navigator.clipboard` with `Object.defineProperty` without restoring it; `tests/pipeline.test.mjs` writes to a fixed `/tmp/opencode/meal-planner-prices-test.json` at module import time; `tests/smoke.test.ts` is a plan-mandated `1+1` harness check with no behavioral value.
- Files: `tests/shoppinglist.test.tsx`, `tests/pipeline.test.mjs`, `tests/smoke.test.ts`
- Risk: Cross-test pollution and false confidence from the smoke test.
- Priority: Low.

---

*Concerns audit: 2026-11-27*
