---
status: diagnosed
trigger: "[UAT gap G-03-7] Button function is fine, the ux about the button needs to be enhance. For example, after user enter grocery area, shops in your area section visible. Previously it is hidden. For both button of select all and clear selection, would it be ok if only 1 button where to 'Select all shops' and if all is selected, change to 'Clear all selection' where it only will cange the text copy without having 2 buttons"
created: 2026-11-30T00:00:00Z
updated: 2026-11-30T00:12:00Z
audit_acknowledged:
  milestone: v1.0
  at: 2026-12-03
  status: diagnosed
---

## Current Focus

bug_class: Bohrbug (deterministic UX/spec gap — no runtime failure; no failing tests to localize)
hypothesis: CONFIRMED — G-03-7 is a two-part, never-implemented UX design gap. (a) No "user entered an area" signal exists: both hosts render <StoreChooser> unconditionally and Onboarding pre-seeds a non-null DEFAULT_AREA, so the section is never gated on area entry (it is actually shown from first load, not hidden). (b) The bulk action is hard-coded as two separate buttons with static labels and no derived selection-state label.
test: Read complete StoreChooser.tsx, both hosts, styles.css, all related tests, git history and UI-SPEC; no source modified.
expecting: file:line evidence for unconditional rendering and the two-button implementation
next_action: Return ROOT CAUSE FOUND to the orchestrating session (diagnose-only mode — no fix applied).
known_pattern_candidate: none (no .planning/debug/knowledge-base.md exists)

## Symptoms

expected: The shops section appears when an area is selected; one bulk button toggles all/none with a label reflecting the next action.
actual: User reported: "Button function is fine, the ux about the button needs to be enhance. For example, after user enter grocery area, shops in your area section visible. Previously it is hidden. For both button of select all and clear selection, would it be ok if only 1 button where to 'Select all shops' and if all is selected, change to 'Clear all selection' where it only will cange the text copy without having 2 buttons"
errors: None reported
reproduction: UAT gap G-03-7, Test 4 re-check
started: Discovered during UAT re-check

## Eliminated

- hypothesis: CSS hides the shops section until area entry (display:none / visibility:hidden).
  evidence: styles.css lines 188-263 contain only presentational .store-chooser rules; the only display:none rules are lines 503-511 inside @media print, unrelated to area entry. No .store-chooser--hidden class exists anywhere.
  timestamp: 2026-11-30T00:12:00Z
- hypothesis: A JSX conditional (`area !== null && <StoreChooser ...>`) gates the section in a host.
  evidence: Onboarding.tsx:141 and Settings.tsx:147-151 render <StoreChooser> unconditionally; repo-wide grep for area gating found only Settings.tsx:37 (areaKey) and StoreChooser.tsx:20 (safeShops null guard). Git history of StoreChooser.tsx (commits 8bc506d, d0218ca) contains no visibility gate.
  timestamp: 2026-11-30T00:12:00Z
- hypothesis: The section is genuinely hidden in the current build and a fix is needed to un-hide it.
  evidence: onboarding.test.tsx:115 (initial Onboarding render) and settings.test.tsx:210 (initial Settings render) both assert the 'Shops in your area' heading is present with no user area entry. The section is visible from first load; what is missing is the coupling of its appearance to a user-entered area, not un-hiding.
  timestamp: 2026-11-30T00:12:00Z

## Evidence

- timestamp: 2026-11-30T00:00:00Z
  checked: StoreChooser.tsx (full), tests/storechooser.test.tsx (full)
  found: StoreChooser always renders <section className="card store-chooser"> unconditionally when mounted; it receives `area` but does not gate its own visibility. Two bulk buttons at lines 56-61: "Select all shops" (onChange(all codes)) and "Clear selection" (onChange([])) are both rendered side-by-side in .store-chooser__actions. Copy constants at lines 15-16.
  implication: Visibility gating lives (or is absent) in the hosts; the two-button UX is implemented directly in StoreChooser.tsx.
- timestamp: 2026-11-30T00:06:00Z
  checked: Onboarding.tsx, Settings.tsx (full)
  found: Onboarding.tsx:141 renders <StoreChooser area={area} .../> directly after <AreaPicker> with no condition; area state is initialised at line 56 to DEFAULT_AREA defined at lines 30-39, so it is never null in the real app. Settings.tsx:147-151 likewise renders <StoreChooser area={draft.area} .../> unconditionally; draft is seeded from the persisted profile (line 57/61). selectArea callbacks (Onboarding 83-90, Settings 82-86) only reset the selection (onSelectionChange([])); neither records that the user entered an area.
  implication: There is no boolean/flag representing "user has entered an area", so section appearance cannot be driven by that event. The only null-area path is the StoreChooser unit test (storechooser.test.tsx:48).
- timestamp: 2026-11-30T00:08:00Z
  checked: StoreChooser.tsx:19-26, 42-61; styles.css:188-198, 259-263; styles.css:497-519
  found: safeShops(null) returns zero shops (line 20) and the error/empty branches (lines 47-54) replace the bulk buttons with empty/error copy; the two buttons exist only in the populated branch (lines 55-61). CSS .store-chooser__actions is a flex row with 0.5rem gap sized for two buttons (styles.css:194-198), and focus-visible targets `.store-chooser__actions button` (line 260). Print-only display:none at lines 503-511 is unrelated.
  implication: The two-button layout is baked into markup, CSS and the focus-ring selector; a single toggle needs its label derived from selectedCodes vs shops, with aria-pressed to expose toggle state.
- timestamp: 2026-11-30T00:09:00Z
  checked: tests/storechooser.test.tsx:112-122, 158-167, 183-190; tests/onboarding.test.tsx:115, 154; tests/settings.test.tsx:202-215; 03-UI-SPEC.md:80-91, 120-132; 03-UAT.md:92-100
  found: Tests assert two distinct buttons by name ('Select all shops' at 116/164/187 and 'Clear selection' at 119/188). Onboarding/Settings tests assert the heading on initial render. UI-SPEC Copywriting Contract lists two separate bulk labels and the interaction rule says both bulk actions operate on listed shops. Gap G-03-7 truth requires the section visible after area entry plus ONE label-changing toggle.
  implication: Fix scope spans StoreChooser.tsx, both hosts (for an area-entry signal), styles.css (single-button action row), UI-SPEC copy, and the tests that encode the two-button behavior.
- timestamp: 2026-11-30T00:11:00Z
  checked: git log --follow StoreChooser.tsx; repo grep for area gating; src/lib/areas.ts:searchAreas
  found: Only two commits touched StoreChooser.tsx (8bc506d feature, d0218ca title-case); none introduced a visibility gate. searchAreas('') returns [] so an empty query shows AreaPicker's "No areas found" state but never hides StoreChooser.
  implication: The "previously hidden" recollection is not reproduced by any code path in the current tree; treat G-03-7 as an unimplemented UX requirement rather than a regression.

## Resolution

root_cause: "G-03-7 has two independent, deterministic design gaps — no failing runtime code. (1) Visibility coupling: StoreChooser.tsx:42 always renders the 'Shops in your area' section, and both hosts render it unconditionally (Onboarding.tsx:141; Settings.tsx:147-151) while Onboarding pre-seeds a non-null DEFAULT_AREA (Onboarding.tsx:30-39, 56), so the component's only empty-state condition `area === null` (StoreChooser.tsx:20) never occurs in the app. There is no state that records that the user actually entered/selected a grocery area (selectArea at Onboarding.tsx:83-90 and Settings.tsx:82-86 only clears selection), so the section's appearance cannot be tied to area entry as the requirement demands — in the current build it is present from first load instead of appearing after entry. (2) Two-button UX: StoreChooser.tsx:15-16 define static SELECT_ALL_LABEL/CLEAR_LABEL constants and lines 56-61 render two separate <button> elements with fixed handlers onChange(all codes) and onChange([]); there is no derived `allSelected` boolean and no single-toggle handler, while styles.css:194-198/259-260 and tests/storechooser.test.tsx:112-122/158-167/183-190 encode the two-button design, as does UI-SPEC.md:85-86/128."
fix: [not applied — diagnose-only mode]
verification: [not applicable — diagnose-only mode]
files_changed: []
