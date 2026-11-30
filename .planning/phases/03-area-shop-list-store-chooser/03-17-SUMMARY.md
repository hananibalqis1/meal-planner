---
phase: 03-area-shop-list-store-chooser
plan: 17
subsystem: data
tags: [supper, recipes, nutrition, kcal, fruit, dairy, vitest, gap-closure, slot-coverage]
requires:
  - phase: 03-area-shop-list-store-chooser
    provides: Plans 12-16 shipped the store chooser, week-plan UI and catalogue guards; this closure replaces only the supper template data built on that catalogue
provides:
  - Seven priceable fruit/yogurt/milk/oats supper templates at 114-143 kcal, each below the 288 kcal lightest main meal
  - tests/recipes.test.ts pins seven suppers, a 100-160 kcal band, the ingredient allowlist and relative lightness
  - A yogurt+milk template keeps every one of the 165 districts fully priceable after the supper pool change
affects: [03-area-shop-list-store-chooser, G-03-13, D-SUPPER, Phase 5 verification, future recipe data edits]
actuals:
  tokens: 1600
  tasks: 2
  commits: 2
  plan_head_before: 0b53ae7adf26a018facb21ef298fe1c7f840dbb8
  plan_head_after: 559fa72
  note: "chars/4 over 6,400 bytes of realized +/- diff across three files. The 36k-token estimate assumed a larger refactor; this was a data-only swap plus two focused tests."
tech-stack:
  added: []
  patterns:
    - recipeKcal stays the sole kcal source; only ingredient names and grams are tuned, never a kcal field
    - Data-level invariants derive the main-meal baseline from RECIPES instead of hardcoding per-recipe kcal
key-files:
  created:
    - tests/recipes.test.ts
  modified:
    - src/data/recipes.ts
    - tests/plan.test.ts
key-decisions:
  - "Supper ids, slots, proteinFamily values and tags stay byte-for-byte stable so planner rotation and fixture references are unaffected; only name, ingredients and note changed."
  - "Per plan 13's diagnosis, SUPPER_CAP = 0.2 and src/lib/plan.ts remain untouched — lighter templates pass the existing relative-share filter without an algorithm change."
  - "Threat T-3-26 is mitigated by restricting suppers to the existing nutrition/alias allowlist and pinning composition plus a 160 kcal ceiling in tests/recipes.test.ts; no kCal value is hand-written."
  - "One template uses low-fat yogurt + milk rather than papaya + milk so Perlis, whose premises stock only those two allowlist items, keeps a fully priceable supper slot."
  - "tests/nutrition.test.ts needed no extension: its existing per-ingredient loop already covers every new fruit/dairy entry with both a nutrition record and an alias code."
patterns-established:
  - "Supper lightness is a data invariant: seven entries, 100-160 kcal, allowlisted ingredients, and strictly below the cheapest non-supper template."
  - "Thin-district priceability is checked by the existing all-165-district coverage suite before a recipe-data change is accepted."
requirements-completed: [DATA-02, STORE-01]
coverage:
  - id: D1
    description: "Seven supper templates remain dedicated to the supper slot and are uniquely identified, so planner rotation is unchanged"
    requirement: DATA-02
    verification:
      - kind: unit
        ref: "tests/recipes.test.ts#keeps exactly seven uniquely identified supper templates"
        status: pass
    human_judgment: false
  - id: D2
    description: "Every supper is a 100-160 kcal snack whose kcalPerServing is derived solely by recipeKcal from ingredient grams"
    requirement: DATA-02
    verification:
      - kind: unit
        ref: "tests/recipes.test.ts#keeps every supper between 100 and 160 kcal with kcal derived by recipeKcal"
        status: pass
      - kind: other
        ref: "recipeKcal printout: 143, 141, 126, 120, 139, 114, 138 kcal; grep -cF '160' tests/recipes.test.ts = 2"
        status: pass
    human_judgment: false
  - id: D3
    description: "Supper ingredients are restricted to banana, papaya, watermelon, pineapple, grapes, guava, dragon fruit, low-fat yogurt, milk and oats"
    requirement: STORE-01
    verification:
      - kind: unit
        ref: "tests/recipes.test.ts#permits only fruit, yogurt, milk and oats in a supper"
        status: pass
    human_judgment: false
  - id: D4
    description: "Each supper is lighter than the lowest-kcal non-supper main template (288 kcal), so lightness is relative to the main meals"
    requirement: DATA-02
    verification:
      - kind: unit
        ref: "tests/recipes.test.ts#keeps every supper lighter than the lowest-kcal main meal"
        status: pass
    human_judgment: false
  - id: D5
    description: "The normal profile still hits 3% daily targets, keeps supper at or below 20% and emits no relaxation warning; all 165 districts still get priced four-meal weeks"
    requirement: DATA-02
    verification:
      - kind: unit
        ref: "tests/plan.test.ts#keeps the light fruit suppers inside the daily target without relaxing the cap; tests/coverage.test.ts#generates four priced meals a day and a non-empty basket in every district"
        status: pass
      - kind: other
        ref: "npm test 24 files / 209 tests passed; neighbour suites 14/14; grep -cF 'SUPPER_CAP' src/lib/plan.ts = 2"
        status: pass
    human_judgment: false
  - id: D6
    description: "No planner, storage, generated-data or package change; strict tsc -b + Vite PWA build stays green"
    requirement: DATA-02
    verification:
      - kind: other
        ref: "git diff 0b53ae7..559fa72 over src/lib/plan.ts, src/lib/storage.ts, src/data/generated, package.json and package-lock.json is empty; npm run build passed"
        status: pass
    human_judgment: false
  - id: D7
    description: "Supper suggestions read as visibly light fruit or simple snacks to a user in the running app"
    verification: []
    human_judgment: true
    rationale: "Data values, kcal math and the all-district planner tests prove the numbers, but whether the labelled meals feel like a light supper is a subjective UI judgement reserved for UAT of G-03-13."
duration: 7min
completed: 2026-11-30
status: complete
---

# Phase 03 Plan 17: Light Fruit/Snack Supper Templates Summary

**Seven priceable fruit/yogurt/milk/oats suppers at 114-143 kcal replace the rice-and-protein templates, pinned by an allowlist and 160 kcal data invariant with SUPPER_CAP and plan.ts unchanged**

## Performance

- **Duration:** 7 min (433 s)
- **Started:** 2026-11-30T10:14:02Z
- **Completed:** 2026-11-30T10:21:15Z
- **Tasks:** 2/2
- **Files modified:** 3
- **Task commits:** 2

## Accomplishments

- Replaced all seven `slots: ['supper']` templates in `src/data/recipes.ts` with fruit/dairy snacks built only from ingredients already present in the curated nutrition table and alias catalogue: yogurt-papaya-oats, banana-milk, watermelon-yogurt, yogurt-milk, grape-yogurt-oats, pineapple-guava and dragon-fruit-yogurt.
- Renamed the four former main-meal-style entries (boiled egg with rice, prawn vermicelli soup, sardine rice, chicken potato soup) to watermelon yogurt cup, papaya milk bowl, pineapple guava cup and dragon-fruit yogurt bowl; every `id`, `slots`, `proteinFamily` and tag is unchanged.
- Computed base kcal from `recipeKcal` only: 114, 120, 126, 138, 139, 141 and 143 kcal, all below the cheapest non-supper template at 288 kcal and inside the 100-150 target band.
- Created `tests/recipes.test.ts`: exactly seven supper entries, kcal between 100 and 160, `kcalPerServing === recipeKcal(...)`, an allowlist check that rejects any heavy ingredient, and a relative-lightness check derived from the recipe pool.
- Added one planner regression case beside the 20% cap test asserting 3% daily-target accuracy on all six non-cheat days, a supper share at or below 20%, no target miss and no cap-relaxation warning for the normal profile.
- Kept `SUPPER_CAP = 0.2`, `src/lib/plan.ts`, storage, generated JSON and package manifests byte-for-byte unchanged; full suite 24 files / 209 tests green, neighbour suites 14/14, strict `tsc -b` + Vite PWA build green.

## Task Commits

Each task was committed atomically:

1. **Task 1: Replace the seven supper templates with light fruit and dairy snacks** — `412eb13` (feat)
2. **Task 2: Add the supper data invariant and verify daily targets still hold** — `559fa72` (fix)

**Plan metadata:** bundled in the final docs commit (SUMMARY + STATE + ROADMAP + REQUIREMENTS + state.json).

## Files Created/Modified

- `src/data/recipes.ts` — seven supper entries rewritten with priceable fruit/dairy ingredients and lighter notes; the yogurt-milk fallback keeps Perlis priceable
- `tests/recipes.test.ts` — new data-level composition, kcal-band and relative-lightness guard
- `tests/plan.test.ts` — one new normal-profile case for daily targets, the 20% cap and no relaxation warning

## Decisions Made

- Kept ids, slots, protein families and tags fixed so rotation and all existing fixture references stay valid; changed only name, ingredients and note as the plan required.
- Left `recipeKcal` as the only kcal authority — no `kcalPerServing` value was hand-edited in template data (threat T-3-26).
- Did not modify `tests/nutrition.test.ts`: its existing loop already asserts every recipe ingredient has both a nutrition entry and a priced alias, which covers all new fruit/dairy items without a code change.
- Used a low-fat yogurt + milk cup for one entry instead of the planned papaya + milk bowl so districts that stock only those two allowlist items still have a complete supper pool (see Deviations).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fruit-only supper pool removed all supper slot coverage in Perlis**
- **Found during:** Task 2 verification (`tests/coverage.test.ts`, the plan-level neighbour gate)
- **Issue:** The diagnosis warned that per-district availability was not exhaustively enumerated. In practice 45 districts' exact catalogues had no priceable supper after the fruit-only pool; the fallback ladder rescued all but Perlis, where Arau/Kangar stock only low-fat yogurt and milk and Padang Besar stocks neither allowlist item. `Perlis/Arau/monday` failed with zero-kcal meals and three districts reported "No price data available for this area".
- **Fix:** Changed `bihun-sup-udang` from papaya 160 g + milk 100 g to low-fat yogurt 100 g + milk 100 g (120 kcal, still in the allowlist and below 160), renamed it to a yogurt milk cup and updated its note. A fully priceable supper now exists for the minimal yogurt+milk catalogue, so the fallback ladder completes all 165 districts.
- **Files modified:** `src/data/recipes.ts`
- **Verification:** `tests/coverage.test.ts` all 165 districts passes; neighbour suites 14/14; full suite 209/209; strict build passes; `recipeKcal` recomputed for all seven suppers.
- **Committed in:** `559fa72`

---

**Total deviations:** 1 auto-fixed (1 correctness bug). **Impact:** Necessary to preserve the project's all-district priced-week invariant; no planner, storage, generated-data or dependency change, and the light-supper goal is intact.

## Issues Encountered

- `gsd_run` is not installed in this environment, so STATE.md, ROADMAP.md, REQUIREMENTS.md, state.json and the final metadata commit were handled with direct file edits and native git commands, matching 03-16's approach.
- The pre-existing Vite >500 kB chunk advisory persists (bundled snapshot ~1.81 MB / 403 kB gzip); unchanged by this data-only plan and already accepted under the enforced 2 MiB artifact gate.
- `tests/nutrition.test.ts` was intentionally left unchanged because the required coverage already exists in its generic per-ingredient loop.

## Known Stubs

None — the stub scan over the realized diff found no empty values, placeholder text, TODO/FIXME or unconnected data sources.

## Threat Flags

None — all supper ingredients were already in the committed nutrition and alias tables; no new endpoint, file access or schema boundary was introduced, and threat T-3-26 is mitigated by the allowlist plus 160 kcal test guard.

## User Setup Required

None - no external service configuration, env vars or new dependencies.

## Next Phase Readiness

- Phase 3 is complete: all 17 plans have summaries, the full suite (24 files / 209 tests) and strict build are green, and the roadmap/state mark the phase ready for verification.
- UAT for G-03-13 (Test 11) should confirm in a real browser that the supper suggestions present as fruit/yogurt snacks with visibly lighter kcal than the main meals (coverage item D7).
- DATA-02 is now checked off in REQUIREMENTS.md: all five phase-3 plans that declare it (12, 13, 14, 16, 17) have summaries, so the shared-ID gate is satisfied.
- Phase 4 can be planned next; no planner, storage or snapshot work was deferred by this plan.

---
*Phase: 03-area-shop-list-store-chooser*
*Completed: 2026-11-30*

## Self-Check: PASSED

- All four key files exist on disk (`src/data/recipes.ts`, `tests/recipes.test.ts`, `tests/plan.test.ts`, SUMMARY.md)
- Both task commits (`412eb13`, `559fa72`) are ancestors of HEAD; ledger base `0b53ae7` is their parent and `commits: 2` is measured from it
- Guards hold: `grep -cF '160' tests/recipes.test.ts` = 2, `grep -cF 'SUPPER_CAP' src/lib/plan.ts` = 2, protected-path diff empty
- Final `npm test`: 24 files / 209 tests passed; neighbour suites 14/14; `npm run build` passed
- Stub scan over the realized diff found no TODO/FIXME/placeholder/empty-value flows
