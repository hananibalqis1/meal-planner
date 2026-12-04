---
status: diagnosed
trigger: "[UAT gap G-03-11] area-field copy refinements: title 'Search your grocery area' only; 'Search by postcode or town' + example in placeholder; remove leading-zero tip; 'No areas found' only after typed text with zero matches; result ranking town before postcode"
created: 2026-11-30T00:00:00Z
updated: 2026-11-30T00:00:00Z
audit_acknowledged:
  milestone: v1.0
  at: 2026-12-03
  status: diagnosed
---

## Current Focus

hypothesis: CONFIRMED — all four refinements map to concrete code sites: AreaPicker.tsx still renders the superseded 03-07 copy layout (label 'Grocery area', standalone capability paragraph, leading-zero tip, placeholder without capability text) and an empty-state branch ungated on query; areas.ts adds postcode rows before town rows.
test: Static file:line evidence across AreaPicker.tsx / areas.ts / styles.css / both test files / both UI-SPECs / git blame, plus a baseline test run (18/18 pass).
expecting: No falsifying evidence found; the four defects are deterministic and independent.
next_action: Return `## ROOT CAUSE FOUND` to the orchestrator (goal: find_root_cause_only — do NOT modify source).

bug_class: Bohrbug (deterministic copy/gating/ordering; no timing or concurrency). SBFL skipped — baseline suite is green (18/18), no failing test to localize.

reasoning_checkpoint:
  hypothesis: "G-03-11's four symptoms are each a concrete, single-site defect: (1) AreaPicker.tsx:77 label is 'Grocery area' and :78 renders the 03-07 capability paragraph instead of a 'Search your grocery area' title; (2) :16/:89 keep the leading-zero tip; (3) :93 gates the empty state only on results.length===0 while searchAreas('') returns [] (areas.ts:63), so 'No areas found' shows by default; (4) areas.ts:112-119 adds postcode results before the town blocks at :121-128."
  confirming_evidence:
    - "AreaPicker.tsx:12-18,77-97 — direct reads of every copy constant and render branch; git blame confirms L17/L18/L78/L86/L89 were introduced by 03-07 commit 350675f."
    - "areas.ts:61-63 (empty query -> []) + AreaPicker.tsx:42,93 — deterministic proof the empty state renders before typing."
    - "areas.ts:52-60 JSDoc + :112-128 add order — postcode exact/prefix runs before town startsWith/includes."
    - "tests/areapicker.test.tsx:41-49,51-66 lock the tip + capability DOM order; baseline run 18/18 pass confirms the suite enforces the old copy."
    - "No digit-bearing town names (0/250) means postcode and town match branches are mutually exclusive for any query."
  falsification_test: "If the default DOM already showed the title 'Search your grocery area' with capability in the placeholder, no tip, no default empty state, and towns added before postcodes, the hypothesis is disproved. All five points are contradicted by direct code reads."
  fix_rationale: "Remove/merge the 03-07 additions (capability paragraph + tip) into the label/placeholder, gate the empty state on a non-empty query, and reorder the add-blocks in searchAreas; update the JSDoc/UI-SPEC which document the superseded order."
  blind_spots: "No real-browser visual check; assessment is DOM-order + CSS. Did not modify source (diagnosis-only). No query can produce both postcode and town matches, so town-before-postcode cannot be demonstrated by a single query with current fixtures."
  candidate_causes:
    - "code: AreaPicker.tsx copy constants/render order + ungated empty-state branch; areas.ts postcode-before-town add order"
    - "config/spec: 02-UI-SPEC.md:84-94,125 and 03-07 plan/summary codify the superseded hierarchy, so reviewers had no gate"
    - "test: areapicker.test.tsx:41-66 asserts old visible copy; no test for default-empty suppression or town-first ranking"
    - "data: none — verified 0/250 town names contain digits"
  and_gate: "No — each of the four refinements is an independent single-site defect; no failure requires >1 contributing condition simultaneously. root_cause records the code sites as primary, with spec/test gaps as contributing."

## Symptoms

expected: Concise title 'Search your grocery area'; explanatory placeholder with 'Search by postcode or town' + example; no leading-zero tip; no default empty-state message; town-ranked results before postcode.
actual: User reported exactly the four refinements above after the 03-07 copy fix.
errors: None reported
reproduction: UAT gap G-03-11, Test 8 (verbatim: "1. Title maybe can change to 'Search your grocery area' only, 'Search by postcode or town' can be in placeholder with the example. 2. Remove 'Postcode include a leading zero' text, because people will know it. 3. No areas found should only appear when user already input a text and there's no area found. For default state, hide. 4. Hierarchy should be town first, then postcode.")
started: Discovered during final UAT round (round 2 re-check of test 8)

## Eliminated

- hypothesis: "The search engine cannot rank towns first / town capability is missing."
  evidence: "areas.ts:121-128 implements town startsWith/includes, and tests/areaSearch.test.ts:53-86 prove town ranking works. The capability exists; only add-order and copy are at issue."
  timestamp: 2026-11-30T00:00:00Z
- hypothesis: "The four symptoms share one root cause (e.g., a bad CSS rule or a single broken state value)."
  evidence: "They live in distinct code sites: copy constants (AreaPicker.tsx:16-18), render branches (:77-97), empty-state gate (:93), and search add-order (areas.ts:112-128). No single condition explains all four."
  timestamp: 2026-11-30T00:00:00Z
- hypothesis: "A mixed town+postcode query exists and needs a ranking tie-break."
  evidence: "Verified 0/250 town names contain digits and numericPostcode (areas.ts:43-50) requires an all-digit query; the two branches are mutually exclusive. Ranking change is code-order/spec, not observable via a single fixture query."
  timestamp: 2026-11-30T00:00:00Z

## Evidence

- timestamp: 2026-11-30T00:00:00Z
  checked: src/components/AreaPicker.tsx
  found: label='Grocery area' (L77); CAPABILITY_COPY='Search by postcode or town' (L17) rendered as visible paragraph (L78); PLACEHOLDER_COPY='e.g. 01000 or Batu Pahat' (L18, L86) lacks capability phrase; LEADING_ZERO_HINT 'Postcodes include a leading zero, e.g. 01000.' (L16) rendered as tip (L89); empty state renders on `results.length === 0` (L93-97) with EMPTY_HEADING='No areas found' (L12), ungated on query. aria-label 'Search area by postcode or town' (L82) unchanged.
  implication: Refinements 1-3 are all local to this component; D-COPY added the capability line (L78), placeholder (L86) and repositioned the tip (L89) that the user now wants removed/merged.
- timestamp: 2026-11-30T00:00:00Z
  checked: src/lib/areas.ts searchAreas()
  found: results added in order postcode exact/prefix (L112-119) → town startsWith (L121-123) → town includes (L124-128) → district (L132-143); JSDoc at L52-60 documents 'exact postcode → postcode prefix → town startsWith → town includes → district name'. Empty query returns [] at L62-63. RESULT_LIMIT=8 (L13); district reachability backstop L145-150.
  implication: Postcode rows precede town rows in every ranked result set; town-before-postcode needs the add-blocks reordered plus JSDoc update. Empty query returning [] is what makes the default empty state appear.
- timestamp: 2026-11-30T00:00:00Z
  checked: git blame + log on AreaPicker.tsx / areas.ts / tests
  found: 03-07 commit 350675f added CAPABILITY_COPY (L17), PLACEHOLDER_COPY (L18), capability paragraph (L78), placeholder prop (L86) and moved the tip to L89; commit efc6cd0 added the regression test + UI-SPEC rows. LEADING_ZERO_HINT (L16) and EMPTY_HEADING (L12) date to 87bf206 (2026-11-27). Ranking order in areas.ts unchanged since 6b62753.
  implication: G-03-11 is a direct follow-up that supersedes part of the just-shipped 03-07 fix; the empty-state and ranking defects are long-standing Bohrbugs.
- timestamp: 2026-11-30T00:00:00Z
  checked: tests/areapicker.test.tsx
  found: input() helper queries getByLabelText('Search area by postcode or town') (L20, also L65, L137). L41-49 asserts the leading-zero tip is present; L51-66 asserts the capability paragraph text + DOM order + tip presence. L31-39 asserts the empty state after typing '@#'. No test asserts default state hides 'No areas found'.
  implication: After the fix, L41-49 and L51-66 will fail and must be rewritten (title text, placeholder containing capability + example, no tip, no capability paragraph, no default empty state). If the aria-label is changed, the shared input() helper breaks every test — keep it byte-for-byte or update the helper.
- timestamp: 2026-11-30T00:00:00Z
  checked: tests/areaSearch.test.ts
  found: L35-40 and L42-51 assert searchAreas('1000'/'01000')[0] is a postcode row; L53-67/L69-76/L78-86/L88-98 assert town/district order on alphabetic queries. All pass today.
  implication: Reordering town before postcode does NOT break these tests because numeric queries yield no town rows (0/250 towns contain digits), so postcode stays first for those queries. There is no test that can express town-before-postcode; the change is verified via code order/spec, not a single fixture query.
- timestamp: 2026-11-30T00:00:00Z
  checked: .planning/phases/02-area-search-picker-ui/02-UI-SPEC.md and 03-07 plan/summary/verification
  found: 02-UI-SPEC.md:84-94 copy rows prescribe 'No areas found', visible 'Search by postcode or town' capability, leading-zero hint and hierarchy 'label → capability → input → secondary tip → count/empty/error'; :125 documents ranking 'exact postcode → postcode prefix → town startsWith → ...'. 03-07-PLAN.md:105,128,130 and 03-07-SUMMARY.md:11,105,126 codify the capability line/tip. 03-VERIFICATION.md:142,144 mark those as verified.
  implication: Spec and verification records must be updated to the new title/placeholder-only copy, tip removal, empty-state gate and town-first ranking, or they contradict the code.
- timestamp: 2026-11-30T00:00:00Z
  checked: src/styles.css:105-116 and baseline test run
  found: .area-picker__capability (L105-109) styles the now-unwanted paragraph; .area-picker__tip (L111-116) styles the now-unwanted tip (shared with __hint/__count). Baseline `npx vitest run tests/areapicker.test.tsx tests/areaSearch.test.ts` = 2 files, 18 tests passed.
  implication: CSS rules for __capability and __tip become dead after the fix (the __tip rule is shared, so remove only the selector). Green baseline confirms no pre-existing failing test for SBFL.

## Resolution

root_cause: "Four independent, deterministic (Bohrbug) defects. (1) Title/capability copy: src/components/AreaPicker.tsx:77 still labels the field 'Grocery area' and :17/:78 render the 03-07 standalone 'Search by postcode or town' capability paragraph, instead of a single 'Search your grocery area' title with the capability text folded into the placeholder (:18/:86 currently 'e.g. 01000 or Batu Pahat'). (2) Leading-zero tip: the LEADING_ZERO_HINT constant (:16) and its render (:89) — repositioned by 03-07 commit 350675f — are still present and should be removed. (3) Default empty state: the branch at :93 is keyed only on `results.length === 0`, and searchAreas('') returns [] (src/lib/areas.ts:62-63), so 'No areas found' (EMPTY_HEADING :12) renders before the user types; it needs gating on a non-empty query. (4) Ranking: src/lib/areas.ts:112-119 adds postcode exact/prefix rows before the town startsWith/includes blocks at :121-128 (JSDoc :52-60 explicitly documents postcode-first), so town matches never precede postcode matches. Contributing: 02-UI-SPEC.md:84-94/125 and 03-07 plan/summary/verification codify the superseded hierarchy, and tests/areapicker.test.tsx:41-49/51-66 lock the old tip and capability paragraph while no test gates default-empty suppression or town-first ordering."
fix: "Not applied (find_root_cause_only mode)."
verification: "N/A — diagnosis-only. Static evidence cross-checked across source, CSS, git blame, tests, both UI-SPECs; baseline suite 18/18 pass confirms the old behavior is currently enforced."
files_changed: []
