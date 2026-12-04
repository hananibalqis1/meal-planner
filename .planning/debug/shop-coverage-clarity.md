---
status: diagnosed
trigger: "Investigate merged gaps G-03-8 and G-03-10: only 2 shops shown per area, unclear whether visible shops are suggestions or selections, and unexplained coverage limit."
created: 2026-11-30T06:00:00Z
updated: 2026-11-30T06:23:58Z
audit_acknowledged:
  milestone: v1.0
  at: 2026-12-03
  status: diagnosed
---

## Current Focus

bug_class: Bohrbug (deterministic UI copy + deterministic build-time cap; no timing/concurrency)
known_pattern_candidate: none (no knowledge base, no MemPalace available)
hypothesis: Two independent causes — (a) the chooser renders only a heading, an "N selected" count and checkbox rows with no visible copy saying the rows are unselected options the user should tick, and no copy explaining the 2-shop dataset cap; (b) the build-time pipeline deliberately keeps at most 2 premises per district and derives the area index only from those kept premises, so the chooser can never show more and some postcode/town queries return zero areas/shops.
test: Read StoreChooser.tsx, shops.ts, areas.ts, refresh-data.mjs, area-index.mjs, generated JSON counts, 01-CONTEXT/01-RESEARCH/REQUIREMENTS/ARCHITECTURE ledger rulings, 03-UAT/03-CONTEXT and component tests.
expecting: Confirm sub-issue (a) is a copy/UI fix and sub-issue (b) is an intentional documented size-policy decision, not a broken join.
next_action: Return ROOT CAUSE FOUND with per-sub-issue file:line evidence, quantified funnel and cap-change options; do not modify source files (diagnose-only goal).

## Symptoms

expected: The chooser makes clear that visible shops are unselected options the user can tick, and either shows the full available set or explains the 2-per-district coverage limit honestly.
actual: User reported only 2 shops display per area with no explanation; with 0 selected the visible list looks like suggestions rather than selectable options; source data has 3,932 premises but pipeline keeps top 2 per district; some areas return 0 results.
errors: None reported
reproduction: UAT gaps G-03-8 and G-03-10 (merged), tests 4 and 7 re-check
started: Discovered during UAT re-check

## Eliminated

- hypothesis: "The three-table join is broken / shop lookup silently drops valid shops at runtime."
  evidence: `src/lib/shops.ts:15-21` builds a complete premiseCode→PremisePrice map from every premise in prices.json; `shopsForCodes` (28-38) skips only unknown/duplicate codes; `shopsForArea` (46-55) resolves codes from the area index. Verified prices.json holds 325 premises and areas.json references all 325 (`areas.json meta.counts.premises: 325`). Nothing is lost at runtime — the data was never emitted by the pipeline.
  timestamp: 2026-11-30T06:23:58Z
- hypothesis: "Only 2 shops show because the UI applies a display limit / pagination."
  evidence: `StoreChooser.tsx:62-89` maps the full `shops` array with no `.slice`, `RESULT_LIMIT` search cap in `areas.ts:13` limits area result rows to 8, not shops. The 2-shop ceiling is in the build pipeline (`refresh-data.mjs:57,251`), not the renderer.
  timestamp: 2026-11-30T06:23:58Z

## Evidence

- timestamp: 2026-11-30T06:10:00Z
  checked: `src/components/StoreChooser.tsx` (read complete)
  found: Only copy is HEADING "Shops in your area" (line 11, rendered 43), count "0/1/N selected" in a role="status" (44-46), buttons "Select all shops"/"Clear selection" (15-16, 56-61), empty state "No shops found in this area" + "Try choosing a different grocery area, then pick the shops you actually visit" (12-13, 49-53). Checkbox rows carry only an aria-label "Select <name> — <address>" (75-81); no visible instruction that rows are selectable options, and no text explaining the 2-per-area cap.
  implication: Directly explains sub-issue (a). At 0 selected the user sees a heading + two bare buttons + unchecked rows with no affordance copy, so the list reads as a suggestion/current-shops display. The empty state wrongly implies the user chose the wrong area rather than disclosing dataset coverage.
- timestamp: 2026-11-30T06:12:00Z
  checked: `03-CONTEXT.md:23-33,89-95` and `03-DISCUSSION-LOG.md:64-82`
  found: Locked decisions only require D-06 "Each shop row has a checkbox with an accessible label; a live 'N selected' count sits near the shop-list heading" and D-07 "No shops are selected by default". "Select-all/clear-all details, result limits and empty-state copy" were explicitly left to planner discretion; "Top two by item coverage" was rejected as a default selection choice but the underlying data cap was out of scope.
  implication: The missing explanatory copy was never explicitly required or implemented — a specification/copy gap, not a regression.
- timestamp: 2026-11-30T06:14:00Z
  checked: `scripts/refresh-data.mjs:32-57,244-275,299,312-343`
  found: `RECIPE_ITEM_PATTERNS` allowlist (34-53) narrows the ~16 MB full catalogue (comment line 33); `const PREMISES_PER_DISTRICT = 2` (57) with comment 55-56 "At most two shops per district (best item coverage first) keep the snapshot small while still allowing the basket's two-store price comparison"; per-location premises ranked by item count then `ranked.slice(0, PREMISES_PER_DISTRICT)` (246-251) with `droppedPremises` counted (250); `areaPremises` (268-273) contains only chosen shops and feeds `deriveAreaIndex` (299).
  implication: Directly explains sub-issue (b). The area index itself only knows the 2 kept shops per district; dropped premises have no postcode/town record at all.
- timestamp: 2026-11-30T06:16:00Z
  checked: generated data counts via node
  found: prices.json = 16 states, 165 districts, 325 premises, 19,855 item rows; premises-per-district histogram {1:5, 2:160} (min 1, max 2 — cap strictly enforced). areas.json = 325 premises, 107 postcodes, 250 towns, 165 districts; distinct premises reachable across all indexes = 325, via postcodes only = 133. Byte sizes: prices.json 1,698,695 + areas.json 55,864 = 1,754,559 bytes (~1.67 MiB) vs 2,097,152 ceiling.
  implication: Quantifies the current dataset and proves the 2-shop cap is the operative limit; headroom to the 2 MiB gate is only ~327 KB, so a global cap increase will break the build gate.
- timestamp: 2026-11-30T06:18:00Z
  checked: `src/lib/areas.ts:61-151,12-13` and `src/components/AreaPicker.tsx:12-15,89-98`
  found: Search is a literal scan over the capped areas.json only, with `RESULT_LIMIT = 8` on area rows. No results → "No areas found" / "Try a 5-digit postcode…, or type a town or district name" (AreaPicker.tsx:12-13, 89-93); results report "1 area found" / "N areas found" (96-98).
  implication: Explains the user's "some can be 0 area found" symptom: postcodes/towns belonging only to dropped premises are absent from the index, so those queries return nothing, with no disclosure that coverage was capped at build time.
- timestamp: 2026-11-30T06:20:00Z
  checked: SDD/planning ledger rulings — `01-RESEARCH.md:394-397`, `REQUIREMENTS.md:48,57`, `research/ARCHITECTURE.md:301-303,307-309,350-356`, `01-CONTEXT.md:29-31,83`, `01-PATTERNS.md:188-191`, `SKELETON.md:40`, `03-UAT.md:64-70`
  found: "more shops per area is v2/DATA-03"; "RESOLVED: Plans 01–03 index exactly the 325 committed premises and leave PREMISES_PER_DISTRICT = 2 unchanged. No open question remains." DATA-03 = "More shops per area rebalanced within the ~2 MB snapshot budget"; "Unlimited shop list / exhaustive coverage" is Out of Scope (conflicts with ~2 MB and choice overload). Architecture: current 325 shops keeps 2-shop cap; "Expanding PREMISES_PER_DISTRICT globally is the fastest way to blow the budget; prefer expanding only areas the chooser actually surfaces"; Anti-pattern 5 warns against raising the cap without a byte gate. UAT D-COVERAGE records the funnel as 3,932 source premises → ~2,137 with prices → 325 kept.
  implication: The cap is a deliberate, ruled-on v1 policy, not a defect. Raising it globally contradicts locked scope and the byte gate; the only in-scope defect is the absence of honest UI copy.
- timestamp: 2026-11-30T06:22:00Z
  checked: source CSV availability and tests
  found: `data/pricecatcher/` is absent, so the 3,932→~2,137 figures cannot be recomputed locally (recorded in `03-UAT.md:70`). Component tests (`tests/storechooser.test.tsx`, `tests/onboarding.test.tsx:115-116,154-155`, `tests/settings.test.tsx:203-214`, `tests/app.test.tsx:246`) assert only the existing heading/count/button copy, so no test catches the missing explanation.
  implication: Funnel figures are from the recorded diagnosis note; verified artifact counts (325/165) are direct. No test guards the clarity requirement.

## Resolution

root_cause: "(a) UI clarity — `src/components/StoreChooser.tsx:11-16,43-53,62-89` provides no visible copy stating that the 1–2 rows are unselected options to tick or explaining why only 1–2 shops appear; the empty state (12-13) instead implies the user picked the wrong area. Locked decisions (`03-CONTEXT.md:26-27`) required only an accessible checkbox + live 'N selected' count and left explanatory/empty-state copy to planner discretion (32,94), so the affordance was never communicated. (b) Coverage limit — `scripts/refresh-data.mjs:34-53,57,246-251,268-273,299` deliberately narrows the item catalogue (~16 MB→1.7 MB), caps premises at 2 per district by item coverage, and derives `areas.json` only from those 325 kept premises; `src/lib/areas.ts:61-151` searches only that capped index (RESULT_LIMIT=8). This is a ruled-on v1 size/basket policy (`01-RESEARCH.md:394-397`, `REQUIREMENTS.md:48,57`, `research/ARCHITECTURE.md:307-309,350-356`), not a broken join — so 160/165 districts show exactly 2 shops, 5 show 1, and postcode/town queries mapping only to dropped premises return 'No areas found'."
fix:
verification:
files_changed: []
