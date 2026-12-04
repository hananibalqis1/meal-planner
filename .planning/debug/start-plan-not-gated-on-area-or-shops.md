---
status: diagnosed
trigger: "[prefilled] start-plan-not-gated-on-area-or-shops — UAT Test 6: Start my plan still clickable with no area chosen and with area chosen but no shops selected; no empty states appear except shopping list 'No shops selected'."
created: 2026-12-02T00:00:00Z
updated: 2026-12-02T09:20:00Z
audit_acknowledged:
  milestone: v1.0
  at: 2026-12-03
  status: diagnosed
---

## Current Focus

hypothesis: CONFIRMED — This is primarily an EXPECTATION MISMATCH with prior locked decisions, compounded by a Phase 4 verification-scope gap — not a Phase 4 implementation defect that should be fixed by gating the button.
test: Traced submit path, area defaulting, plan-generation inputs, empty-state wiring, and how tests exercise the states.
expecting: Show that gating contradicts locked decisions, that three empty states are unreachable in the real flow by design, and that tests pass only via direct props / invalid verification kind.
next_action: Return ROOT CAUSE FOUND (diagnose-only); no fix applied.

## Symptoms

expected: Choosing a grocery area and at least one shop should be required before the user can start/preview the plan; otherwise explicit non-crashing empty states should appear ("Choose a grocery area first", "No shops selected", etc.).
actual: "I still can click [ Start my plan ] even though i dont choose any grocery area. And if i did choose the grocery area but not select any stores.. still also can click the button and preview the meal plan. There's no empty states happens for all these empty state scenarios. Only the shopping list shows \"No shops selected\"."
errors: None reported
reproduction: Test 6 in .planning/phases/04-selected-store-basket-pricing-empty-states/04-UAT.md
started: Discovered during UAT

## Eliminated

- hypothesis: "Start my plan is ungated because Phase 4 forgot to add required area/shop validation (implementation defect)."
  evidence: Locked decisions never required gating. 04-UI-SPEC.md:88 states "No new submit CTA: shop selection is committed via the existing 'Save settings' button in Settings"; Phase 4 CONTEXT phase boundary says the phase "does not change the meal plan"; D-07 says shop-only changes leave the plan untouched; git history shows the submit button added in first commit 6aecb51 and never gated (only the chooser's visibility was gated in 3fad36c). app.test.tsx:106-119 asserts a fresh Start my plan persists the default area with no typed query.
  timestamp: 2026-12-02T09:20:00Z
- hypothesis: "The four empty states are missing/unimplemented."
  evidence: All four are implemented and correctly ordered in src/components/ShoppingList.tsx:127-132 with approved copy and role=status; tests/shoppinglist.test.tsx:300-337 asserts each. They are reachable only when caller-supplied props force them.
  timestamp: 2026-12-02T09:20:00Z

## Evidence

- timestamp: 2026-12-02T09:10:00Z
  checked: src/components/Onboarding.tsx submit path
  found: submit() (lines 93-103) calls only calculateBudget(profile) and catches body-stat validation errors; it never checks area or selectedCodes. The submit button (line 161) has no disabled attribute. area is initialised to DEFAULT_AREA (lines 29-38, 55) so it is always a valid SelectedArea.
  implication: No code path gates plan start on area or shop selection; by design.

- timestamp: 2026-12-02T09:11:00Z
  checked: src/lib/profile.ts validate()
  found: Only age, heightCm, weightKg (and activity in calculateBudget) are validated; no area/shop requirement.
  implication: "No area chosen" is not a validation failure the form can produce.

- timestamp: 2026-12-02T09:12:00Z
  checked: src/App.tsx start() / basket wiring
  found: start() (line 70-80) calls generateWeekPlan(profile, budget, catalog, RECIPES) which takes no selected-shop input; selectedCodes is used only for safeBasket() (line 75), the persisted schema-compat basket that is never rendered. ShoppingList receives hasArea={!!state.profile.area} (line 145) and planEmpty from generated days (line 56-57).
  implication: Plan generation is intentionally independent of shop selection; the week plan always renders.

- timestamp: 2026-12-02T09:13:00Z
  checked: Locked decisions (STATE.md, 03-CONTEXT.md, 04-CONTEXT.md, 04-UI-SPEC.md)
  found: STATE.md:113 locked the deterministic Johor|Batu Pahat district default so a fresh submit is valid without a typed query. STATE.md:115 shop codes are ephemeral React state only. 03-CONTEXT D-04/D-07/D-08: ephemeral selection, no shops selected by default, changing area clears selection. 04-CONTEXT phase boundary "does not change the meal plan"; D-07 shop-only changes leave plan intact. 04-UI-SPEC.md:88 explicitly says no new submit CTA; shop selection is committed via Save settings.
  implication: Requiring shops to start the plan, or removing the default area, would override locked Phase 2/3/4 decisions.

- timestamp: 2026-12-02T09:14:00Z
  checked: src/lib/types.ts:58, src/lib/storage.ts:48/155, Settings.tsx
  found: Profile.area is a required (non-null) SelectedArea; the version-2 storage contract requires the whole selected area; Settings.selectArea always writes a concrete area. No code path sets area to null/empty.
  implication: hasArea is always true in the real flow, so "Choose a grocery area first" is unreachable.

- timestamp: 2026-12-02T09:15:00Z
  checked: tests/shoppinglist.test.tsx vs tests/app.test.tsx
  found: tests/shoppinglist.test.tsx:300-337 renders <ShoppingList> directly with forced props hasArea={false}, areaShopCount={0}, planEmpty — never through App. tests/app.test.tsx:305-310 drives the real flow and asserts "No shops selected" appears while the week plan still renders; app.test.tsx:106-119 asserts the ungated default-area submit.
  implication: The states are unit-verified in isolation but three are unreachable end-to-end; only "No shops selected" appears in the real flow, matching the report.

- timestamp: 2026-12-02T09:16:00Z
  checked: 04-01-SUMmary.md coverage D5 + 04-UAT.md rationale
  found: SUMMARY D5 coverage uses verification kind "component" (invalid kind); UAT Test 6 rationale says it was treated as a human checkpoint, hence surfaced. SUMMARY claims "five ordered states... show documented copy" but tests inject props rather than exercising App defaults.
  implication: Automated green suite (re-run: 31/31 pass in app+shoppinglist tests) coexists with the UAT failure; the verification never exercised the real defaults.

- timestamp: 2026-12-02T09:17:00Z
  checked: npx vitest run tests/app.test.tsx tests/shoppinglist.test.tsx
  found: 2 files passed, 31 tests passed.
  implication: Confirms the coverage gap — the suite is green while the reported real-flow behavior persists.

## Resolution

root_cause: "Primarily an EXPECTATION MISMATCH with prior locked decisions, compounded by a Phase 4 verification-scope gap — not a Phase 4 implementation defect. (1) The 'Start my plan' button is deliberately ungated: Onboarding.submit() validates only body stats (age/height/weight/activity) and never checks area or selectedCodes, and the button has no disabled attribute. This is intentional because (a) area is always present — Onboarding initialises it to the deterministic DEFAULT_AREA and Profile.area is required by the v2 storage contract (STATE.md:113 locked default area keeps a fresh submit valid with no typed query; app.test.tsx:106-119 asserts this), and (b) shop selection is pricing-only and deliberately optional for plan generation (03-CONTEXT D-04/D-07/D-08; 04-CONTEXT phase boundary 'does not change the meal plan' and D-07; 04-UI-SPEC.md:88 'No new submit CTA'; generateWeekPlan takes no selected shops; selectedCodes feeds only the persisted-but-unrendered safeBasket). (2) All four empty states exist and are correctly ordered in ShoppingList, but three are unreachable in the real flow: 'no area' (App passes hasArea=!!state.profile.area, always true), 'empty meal plan' (generateWeekPlan always yields meal days so planEmpty stays false), and 'no shops found in area' (requires an area resolving to zero priced premises, absent from the tested flow); only 'No shops selected' is reachable, exactly matching the report. The tests pass only because shoppinglist.test.tsx renders the component with forced props instead of the real App flow, and SUMMARY D5 used the invalid verification kind 'component', so the real-flow gap was never caught. Gating the button to satisfy the report would contradict locked Phase 2/3/4 decisions and is out of Phase 4 scope; making the other empty states appear would likewise require reversing the locked deterministic default area."

fix: "N/A — diagnosis-only mode; no fix applied. Non-binding direction if pursued: (a) preferred — close as expectation mismatch, document that plan generation intentionally requires only valid body stats with a default area and that shops affect pricing only, replace SUMMARY D5's invalid 'component' verification with a valid end-to-end App test, and add app-level tests asserting which states are actually reachable; or (b) only with explicit user sign-off to override locked decisions — remove the default area / require explicit area selection and decide whether to block plan preview until shops are ticked."

verification: "Static trace of submit/validation, area defaulting, storage contract, plan-generation inputs, and empty-state wiring; cross-checked locked decisions and UI-SPEC; confirmed git history shows submit never gated; re-ran app+shoppinglist tests (31/31 pass) proving automated suite green while UAT fails. No runtime code changes made."

files_changed: []

## Diagnosis Notes

- **Classification:** Bohrbug / deterministic — the behavior is consistent and fully explained by code + locked decisions; no concurrency or environmental factor.
- **Specialist hint:** typescript (React/TSX application code, hooks, no platform-specific error).
- **Confidence:** High. Aligned, direct evidence from source, locked artifacts, and tests; no remaining plausible competing root cause for the ungated button.
