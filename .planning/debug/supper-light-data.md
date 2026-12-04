---
status: diagnosed
trigger: "[UAT gap G-03-13 part 2] supper food looks like its a heavy intake, please suggest to change the data to be like only fruits or simple snacks only that require small kcal intake compare to the other main meal time."
created: 2026-11-30T00:00:00.000Z
updated: 2026-11-30T00:00:00.000Z
mode: find_root_cause_only
audit_acknowledged:
  milestone: v1.0
  at: 2026-12-03
  status: diagnosed
---

## Current Focus

hypothesis: CONFIRMED — the supper template pool in `src/data/recipes.ts` is composed of main-meal-style dishes (rice, noodles, sardines, chicken, potato, egg+rice) merely tagged `light`; `SUPPER_CAP = 0.2` in `src/lib/plan.ts` only limits the supper's *share of scaled daily kcal*, never its composition or absolute kcal, so heavy suppers pass the cap at ordinary daily targets.
test: [complete — computed all template kcal from the nutrition table, verified alias codes in the 325-premise snapshot, ran the real planner via Vite SSR with current vs. proposed light supper pools across 4 profiles × 2 districts]
expecting: [confirmed]
next_action: "Hand ROOT CAUSE FOUND report to caller; no source changes made (diagnose-only mode)"

reasoning_checkpoint:
  hypothesis: "Supper looks heavy because recipes.ts supplies rice/noodle/protein supper templates and the 20% cap is a relative-share filter that permits them."
  confirming_evidence:
    - "Computed base kcal: supper templates 166–279 (up to 392 at wide factor 1.4) vs main meals 288–784."
    - "Real planner run: current suppers land at 99–345 kcal (8–17% of daily total), with rice/sardine/noodle dishes selected and zero cap-relaxation warnings."
    - "Replacing the supper pool with fruit/snack templates (103–149 kcal base) yields 62–194 kcal suppers (5–12% share) and still hits daily targets within 0–2 kcal."
  falsification_test: "If a fruit-only supper pool caused repeated target misses, increased cap-relaxation warnings, or lost slot coverage, the data-only fix hypothesis would be wrong. It did not."
  fix_rationale: "Change only the supper template data; the planner's scaling + cap mechanism already works and compensates by scaling mains."
  blind_spots: "Did not exhaustively test all 165 districts for slot coverage after replacement; alias codes confirmed present in the global snapshot but per-district availability varies (fallback ladder handles gaps)."
  candidate_causes:
    - "code: data-modeling choice in recipes.ts (supper templates reuse main-meal ingredients)"
    - "config: SUPPER_CAP threshold is a relative share, not an absolute/composition rule"
  and_gate: "No — either cause alone explains the symptom; the cap's permissiveness is what lets the heavy templates through."
bug_class: Bohrbug (deterministic data/algorithm mismatch, fully reproducible)

## Symptoms

expected: Supper slots contain only light options (fruit or simple snacks) with kcal clearly lower than breakfast/lunch/dinner, while daily targets still sum correctly.
actual: User reported supper suggestions look like heavy meals.
errors: None reported
reproduction: UAT gap G-03-13, Test 11 — "supper food looks like a heavy intake; suggest changing supper data to only fruits or simple snacks with small kcal compared to main meals"
started: Discovered during final UAT round

## Eliminated

- hypothesis: "Planner bug — SUPPER_CAP is broken/not enforced so suppers are unconstrained."
  evidence: "tests/plan.test.ts:72-78 asserts supper ≤20% and passes; two real district runs showed 8–17% shares with zero cap-relaxation warnings. Cap is enforced correctly; it is simply the wrong kind of constraint for the user's expectation."
  timestamp: 2026-11-30T00:00:00.000Z
- hypothesis: "Daily targets break if suppers get lighter (kcal shortfall cannot be recovered)."
  evidence: "Real planner with light supper pool hit targets within 0–2 kcal on normal profiles (deviations 0–2); the pre-existing low-target F55 profile improved from 5–6 misses to 0–2. Mains scale up via BASE_FACTORS/WIDE_FACTORS to absorb the difference."
  timestamp: 2026-11-30T00:00:00.000Z
- hypothesis: "Light fruit suppers are not priceable with the committed catalogue."
  evidence: "All proposed ingredients have alias codes present in the 325-premise snapshot: banana 18/19 (95/39 premises), papaya 16 (123), watermelon 20/21/24 (86/118/115), pineapple 25 (105), grapes 26/27 (3/155), guava 38/39 (86/81), dragon fruit 22 (100), low-fat yogurt 1955/2020 (202/221), milk 224/1960 (170/147)."
  timestamp: 2026-11-30T00:00:00.000Z

## Evidence

- timestamp: 2026-11-30T00:00:00.000Z
  checked: "src/data/recipes.ts:121-214 — all 7 supper templates"
  found: "4 of 7 suppers are main-meal style: telur-rebus-nasi (egg+rice+kangkung), bihun-sup-udang (rice vermicelli+prawn soup), nasi-sardin-simple (rice+sardine+tomato), sup-ayam-kentang (chicken+potato soup); all tagged 'light'. Only yogurt-betik, pisang-susu, oats-yogurt-anggur resemble snacks (but include oats/milk)."
  implication: "The visible 'heavy' suggestions come directly from template data, not from a rendering or scaling defect."
- timestamp: 2026-11-30T00:00:00.000Z
  checked: "Computed recipeKcal for every template from src/data/nutrition.ts values"
  found: "Supper base kcal: sup-ayam-kentang 166, yogurt-betik 201, oats-yogurt-anggur 211, pisang-susu 218, telur-rebus-nasi 220, bihun-sup-udang 266, nasi-sardin-simple 279. At wide factor 1.4: 233–392. Main meals: yogurt-buah-oats 288, oats-banana-egg 436, nasi-kangkung-ayam 564, nasi-ayam-brokoli 597, nasi-lemak-ayam 784."
  implication: "Suppers overlap the main-meal kcal range and are built from the same staple ingredients."
- timestamp: 2026-11-30T00:00:00.000Z
  checked: "src/lib/plan.ts:24,217,256-257,362-367 — SUPPER_CAP logic"
  found: "SUPPER_CAP = 0.2; scaleDay filters with `if (cap && supper.kcal > Math.floor(total * SUPPER_CAP)) continue;`. It is a relative-share filter on the scaled combination only; if none passes, cap is relaxed silently apart from a warning. No absolute kcal limit and no ingredient/composition rule."
  implication: "At typical targets 1400–2500 kcal the allowance is 280–500 kcal, so 200–350 kcal rice/noodle suppers always pass. The cap cannot make a supper 'light' in the user's sense."
- timestamp: 2026-11-30T00:00:00.000Z
  checked: "Real generateWeekPlan run (Vite SSR, no source edits) — current recipes, 4 profiles × Selangor/Petaling + Johor/Johor Bahru"
  found: "Supper kcal 99–345, share 8–17%, no cap-relaxation warnings, daily targets met (dev 0–2 kcal for normal profiles). Heaviest observed suppers were rice/noodle/sardine dishes."
  implication: "Bug reproduces exactly as user described; existing guardrails pass."
- timestamp: 2026-11-30T00:00:00.000Z
  checked: "Same run with 7 fruit/simple-snack supper templates (all priceable items)"
  found: "Base kcal 103–149; planned supper kcal 62–194 (5–12% share). Daily targets still met: M80 moderate 2078/2078 exact; M95 moderate within 0–4 kcal; F65 light within 0–40 kcal (<3% tolerance); low-target F55 improved (5–6 misses → 0–2 in Johor). No new cap-relaxation warnings."
  implication: "A data-only change satisfies the user's request without regressing the 20% cap or daily totals; mains scale up to absorb the freed kcal."
- timestamp: 2026-11-30T00:00:00.000Z
  checked: "src/data/item-aliases.ts:19-20,26,53-59 vs src/data/generated/prices.json (325 premises)"
  found: "Fruit/yogurt/milk/oats alias codes are present in the snapshot with parseable units (mostly 1kg, yogurt 130g). All proposed light templates are fully priceable where these items are stocked."
  implication: "Concrete replacement templates can be implemented with zero new catalogue data."
- timestamp: 2026-11-30T00:00:00.000Z
  checked: "src/lib/catalog.ts:26-46,75-83 + src/lib/packs.ts:27-52"
  found: "Eligibility requires every template ingredient to be priceable in the district, else the fallback ladder selects another district. Fruit-only templates are highly priceable (papaya 123 premises, watermelon 86–118), so coverage should remain complete in most areas; per-district coverage was not exhaustively enumerated."
  implication: "Fix is low-risk but should be validated with a coverage test across districts."

## Resolution

root_cause: "Data-modeling gap in src/data/recipes.ts: the supper template pool is defined with main-meal ingredients (rice, rice vermicelli, sardines, chicken, potato, egg+rice) merely tagged 'light'. The only lightness guard — SUPPER_CAP = 0.2 in src/lib/plan.ts — is a relative-share filter on scaled totals, not a food-composition or absolute-kcal rule; at ordinary daily targets its 280–500 kcal allowance admits 200–350 kcal rice/noodle suppers, so the weekly plan presents what the user perceives as heavy meals. The planner itself behaves as designed."
fix: "Diagnose-only: no source files modified. Suggested direction: replace heavy supper templates with fruit/simple-snack templates (103–149 kcal base) using existing priceable catalogue items; keep SUPPER_CAP unchanged; add a data-level test asserting every supper template's kcalPerServing is below a light threshold (e.g. ≤160 kcal) and that all ingredients are fruit/yogurt/milk/oats-only."
verification: "Not applicable (find_root_cause_only). Empirical simulation of the proposed fix confirmed targets still met and cap still satisfied."
files_changed: []
