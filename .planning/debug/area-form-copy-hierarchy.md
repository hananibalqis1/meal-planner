---
status: diagnosed
trigger: "[UAT gap G-03-5 / Test 1 re-check] the form copywriting in this section makes user think they only can enter postcode for their grocery area. Even the visual hierarchy of the information and the text are mixed up."
created: 2026-11-30T11:20:00Z
updated: 2026-11-30T11:20:00Z
audit_acknowledged:
  milestone: v1.0
  at: 2026-12-03
  status: diagnosed
---

## Current Focus

hypothesis: CONFIRMED — the only always-visible guidance beside the grocery-area search field is a postcode-only formatting tip (`LEADING_ZERO_HINT`); the "postcode OR town" capability is hidden in the input's `aria-label` and in conditional empty/error copy that only appears after a failed search. The visual hierarchy therefore promotes a secondary postcode detail and buries the primary dual-input capability.
test: Static evidence from AreaPicker.tsx, styles.css, the approved 02-UI-SPEC copywriting contract, 02-02 plan instruction, and tests. `searchAreas` confirmed to support postcode + town + district, so the copy — not the capability — is wrong.
expecting: No falsifying evidence found; all four independent sources agree.
next_action: Return `## ROOT CAUSE FOUND` to the orchestrator (goal: find_root_cause_only — do NOT modify source).

reasoning_checkpoint:
  hypothesis: "Users think only postcodes are accepted because the sole always-visible hint under the Grocery area input is postcode-specific ('Postcodes include a leading zero, e.g. 01000.'), while the 'postcode or town' statement exists only as a screen-reader aria-label and in failure-state copy."
  confirming_evidence:
    - "AreaPicker.tsx:16,85 — LEADING_ZERO_HINT is the only hint rendered next to the input, unconditionally."
    - "AreaPicker.tsx:79 — 'Search area by postcode or town' is aria-label only (invisible to sighted users)."
    - "AreaPicker.tsx:13,15,88,92 — town capability appears only in EMPTY_BODY / ERROR_COPY, i.e. after zero results."
    - "AreaPicker.tsx:76-83 — input has no placeholder."
    - "02-UI-SPEC.md:78-90 — Copywriting Contract has a leading-zero-hint row but NO visible 'postcode or town' guidance row and NO hierarchy order rule."
    - "02-02-PLAN.md:140 — explicitly instructed only 'Show the leading-zero hint near the input'."
    - "areapicker.test.tsx:44 — test locks in the postcode-only hint; no test asserts visible 'town' copy."
  falsification_test: "If a visible element in the default (pre-search) DOM contained the words 'postcode or town', the hypothesis would be disproved. Grep over all src/*.tsx found the phrase only in aria-label (line 79) and conditional error/empty strings (lines 13,15)."
  fix_rationale: "A fix must add always-visible dual-mode guidance above/near the input and re-order the hierarchy (label → capability line → input → secondary leading-zero tip → states), not merely tweak the tip wording."
  blind_spots: "Did not run a real browser visual rendering; hierarchy assessment is from DOM order + CSS. Did not audit Settings host for additional copy (grep showed none)."
  candidate_causes:
    - "code: AreaPicker.tsx copy constants + render order; styles.css:105-109 de-emphasises the only visible hint"
    - "config/spec: 02-UI-SPEC Copywriting Contract omits the visible capability copy and hierarchy rule; 02-02-PLAN only mandated the leading-zero hint"
    - "test: areapicker.test.tsx asserts the postcode hint and uses aria-label as query, so no gate checks visible dual-mode copy"
  and_gate: "No single cause is sufficient alone — code placement + spec omission + test gap combine to let the postcode-only hierarchy ship and persist. root_cause records the code placement as primary with spec/test as contributing."

## Symptoms

expected: The Grocery area form clearly says users can search by postcode OR town name, with a readable visual hierarchy (primary capability stated first, secondary format tips subordinate).
actual: "the form copywriting in this section makes user think they only can enter postcode for their grocery area. Even the visual hierarchy of the information and the text are mixed up."
errors: None reported.
reproduction: UAT gap G-03-5, Test 1 re-check (03-UAT.md:15-19). Open onboarding/Settings, look at the Grocery area field before typing anything.
started: Discovered during UAT re-check (2026-11-30); code introduced in commit 87bf206 (2026-11-27).

## Eliminated

- hypothesis: "Town search is not implemented, so the copy is accurate."
  evidence: "src/lib/areas.ts:61-151 implements exact postcode → prefix → town startsWith → town includes → district; tests/areaSearch.test.ts proves town ranking. Capability exists."
  timestamp: 2026-11-30T11:18:00Z
- hypothesis: "A CSS uppercase/formatting bug (the sibling all-caps issue) causes the confusion."
  evidence: "This field's copy has no uppercase transform; titleCaseLabel is applied at line 113. Separate gap G-03-6 / debug allcaps-labels.md."
  timestamp: 2026-11-30T11:18:00Z

## Evidence

- timestamp: 2026-11-30T11:15:00Z
  checked: "src/components/AreaPicker.tsx:12-17,73-93"
  found: "LEADING_ZERO_HINT='Postcodes include a leading zero, e.g. 01000.' rendered unconditionally at line 85 as the only always-visible hint. 'Search area by postcode or town' is only the input's aria-label (line 79). EMPTY_BODY (line 13) and ERROR_COPY (line 15), the only other text mentioning town, render only in zero-result/error branches (lines 88,92). No placeholder on the input (lines 76-83)."
  implication: "Before any search, a sighted user sees 'Grocery area' + input + a postcode-only tip. The dual-mode capability is invisible."
- timestamp: 2026-11-30T11:16:00Z
  checked: "src/styles.css:74-83,105-109"
  found: ".field label is 600 weight; .area-picker__hint/.area-picker__count are 0.9rem with 0.5rem margin — the postcode-only hint is styled as de-emphasised small text, with no dedicated primary 'how to search' style."
  implication: "The inverted hierarchy is structural: a subordinate-formatting note is the only guidance; no style marks a primary capability statement."
- timestamp: 2026-11-30T11:16:00Z
  checked: ".planning/phases/02-area-search-picker-ui/02-UI-SPEC.md:78-90,127"
  found: "Copywriting Contract prescribes 'Leading-zero hint: Postcodes include a leading zero, e.g. 01000.' but has no row for visible search-field guidance and no hierarchy/order rule. Accessibility note says only 'aria-label on the input'. Checker sign-off boxes are unchecked/pending (03-UI-SPEC.md:146-156)."
  implication: "The approved contract itself lacks the copy and ordering that the UAT truth requires; the UI checker had nothing to reject."
- timestamp: 2026-11-30T11:16:00Z
  checked: ".planning/phases/02-area-search-picker-ui/02-02-PLAN.md:140"
  found: "Plan step: 'Show the leading-zero hint near the input.' No instruction to show postcode-or-town guidance visibly."
  implication: "Implementation faithfully followed a postcode-centric instruction."
- timestamp: 2026-11-30T11:17:00Z
  checked: "tests/areapicker.test.tsx:20,41-49"
  found: "Test asserts 'Postcodes include a leading zero, e.g. 01000.' is present (line 44) and finds the input via getByLabelText('Search area by postcode or town') (line 20/120); no test asserts visible text mentioning town before search."
  implication: "Test suite locked in the postcode-only default and used the hidden aria-label as the accessible query, so the gap had no gate."
- timestamp: 2026-11-30T11:17:00Z
  checked: "git blame -L 12,17 / 73,86 src/components/AreaPicker.tsx"
  found: "All copy constants and the hint placement originate in commit 87bf206 (feat 02-02, 2026-11-27); unchanged since."
  implication: "Deterministic, long-standing hierarchy issue — a Bohrbug of missing copy, not a regression."
- timestamp: 2026-11-30T11:17:00Z
  checked: ".planning/phases/03-area-shop-list-store-chooser/03-UAT.md:111-118"
  found: "G-03-5 truth requires copy AND visual hierarchy to clearly communicate postcode OR town with readable order; status failed."
  implication: "The diagnosis target is exactly the visible copy + hierarchy, not the search behavior."

## Resolution

root_cause: "AreaPicker.tsx places a postcode-only formatting tip (LEADING_ZERO_HINT, line 16) as the sole always-visible guidance under the Grocery area input (line 85), while the actual 'postcode or town' capability is hidden in the input's aria-label (line 79) and only surfaced in conditional empty/error copy (lines 13,15 rendered at 88,92); the input has no placeholder. Styles.css:105-109 styles that tip as de-emphasised 0.9rem text, so the visible hierarchy promotes a secondary postcode detail and buries the primary dual-input capability. Contributing: the approved 02-UI-SPEC Copywriting Contract (lines 78-90) never defined visible 'postcode or town' guidance or a hierarchy order, 02-02-PLAN.md:140 only mandated the leading-zero hint, and tests/areapicker.test.tsx:44 locked in the postcode-only hint without asserting visible town copy."
fix: "Not applied (find_root_cause_only mode)."
verification: "N/A — diagnosis-only. Static evidence cross-checked across 4 independent artifacts; search capability confirmed implemented in areas.ts:61-151."
files_changed: []
