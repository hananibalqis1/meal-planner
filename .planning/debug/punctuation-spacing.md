---
status: diagnosed
trigger: "Investigate issue: displayed address/label text lacks a space after commas. Summary: User asked to clean up text formatting, e.g. a space after commas in displayed addresses/labels."
created: 2026-11-30T00:00:00Z
updated: 2026-11-30T00:00:00Z
audit_acknowledged:
  milestone: v1.0
  at: 2026-12-03
  status: diagnosed
---

## Current Focus

hypothesis: CONFIRMED — comma spacing is never normalized anywhere. Raw PriceCatcher addresses contain commas with no following space in all 325 snapshot rows, and `titleCaseLabel()` deliberately preserves every separator byte-for-byte, so no display surface inserts a space after a comma.
test: Reproduced against a real snapshot address, inspected formatter source + contract + tests, and grepped all src/tests/scripts for any comma normalizer.
expecting: Every rendered surface emits e.g. "No. 1b Jalan Persiaran Flora Utama,Taman Flora Utama,83000 Batu Pahat, Johor." with the no-space comma intact.
next_action: Return ROOT CAUSE FOUND to orchestrator (find_root_cause_only mode — no source edits).

reasoning_checkpoint:
  hypothesis: "Comma spacing is never normalized anywhere in the display pipeline; titleCaseLabel's /[A-Za-z0-9]+/g only touches word characters and its guard early-returns strings with no uppercase ASCII letter, so punctuation (including commas without following spaces) is preserved verbatim into JSX text, aria-labels and clipboard text."
  confirming_evidence:
    - "src/lib/display.ts:16-20 — regex matches letters/digits only; comment line 13 says 'all separators survive exactly'"
    - "03-05-PLAN.md:133/144 explicitly contracts 'every separator ... is preserved exactly' — the formatter was designed to preserve commas, not normalize them"
    - "tests/display.test.ts:48-57 — 'preserves digits, punctuation and repeated separators byte-for-byte' asserts separator spacing is untouched"
    - "Reproduction: 325/325 snapshot addresses have a comma not followed by whitespace; after titleCaseLabel the no-space comma remains"
  falsification_test: "Finding a comma-spacing normalizer (`/,\\s*/` replacement) in display.ts, the pipeline, or any render surface would refute this — grep found none in src/tests/scripts; CSS has no content/whitespace rule that inserts spaces."
  fix_rationale: "Normalize at the display boundary by extending titleCaseLabel with a `,\\s*` -> ', ' rule plus tests; do not hand-edit generated JSON (breaks data-wide tests + snapshot convention). Apply normalization outside the uppercase early-return so lowercase-only labels are covered too; keep digit/acronym preservation."
  blind_spots: "No live-browser run; conclusion from source + committed artifacts + direct reproduction. CSS inspected for whitespace/content rules — none insert spaces."
  candidate_causes:
    - "code: titleCaseLabel lacks comma-normalization (by design) and its test locks separators byte-for-byte"
    - "data: upstream PriceCatcher addresses contain commas with no following space (325/325 rows)"
    - "config: CSS pseudo-content/whitespace rule (eliminated — none inserts spaces)"
  and_gate: "Yes — AND. Data must supply the no-space commas AND the display formatter must preserve them. Fix belongs only at the display boundary."

## Symptoms

expected: Displayed addresses and labels use correct punctuation spacing — a space after each comma.
actual: User reported: "clean up the text writing to a correct format. For example, a space after ','"
errors: None reported
reproduction: UAT gap G-03-6, Test 2 re-check
started: Discovered during UAT re-check

## Eliminated

- hypothesis: "titleCaseLabel already handles comma spacing (title-casing implies punctuation cleanup)"
  evidence: "src/lib/display.ts:16-20 regex /[A-Za-z0-9]+/g touches only alphanumeric runs; line 13 comment: 'all separators survive exactly'. Reproduction: 'NO. 1B JALAN ... UTAMA,TAMAN ... ,83000 ...' -> 'No. 1b Jalan ... Utama,Taman ... ,83000 ...' — no-space comma remains (verified /,(?!\\s)/ still matches after transform)."
  timestamp: 2026-11-30T00:00:00Z
- hypothesis: "A build-time pipeline step inserts spaces after commas"
  evidence: "grep for comma-normalization across src/, tests/, scripts/ found none (only tests/display.test.ts:48 'preserves ... punctuation' and scripts/address-parse.mjs:55 unrelated tokenization). Prior allcaps-labels.md diagnosis: scripts/refresh-data.mjs:143,169-170 only .trim() source values."
  timestamp: 2026-11-30T00:00:00Z
- hypothesis: "CSS inserts the missing space visually (pseudo-element/white-space)"
  evidence: "src/styles.css contains no ::before/::after content or whitespace rule that injects spaces; only white-space:nowrap at 401/405 applies to unrelated elements."
  timestamp: 2026-11-30T00:00:00Z

## Evidence

- timestamp: 2026-11-30T00:00:00Z
  checked: "UAT gap G-03-6 and test 2 note (03-UAT.md:21-24, 102-109)"
  found: "User asked during re-check to 'clean up the text writing to a correct format, e.g. a space after \",\"'. Gap truth: 'Displayed address/label text uses correct punctuation spacing (a space after commas), in addition to normal title case.' Severity minor."
  implication: "Issue is scoped to display punctuation of the same PriceCatcher labels that 03-05 title-cased."

- timestamp: 2026-11-30T00:00:00Z
  checked: "src/lib/display.ts:1-21 (titleCaseLabel, added in 03-05)"
  found: "Guard returns value unchanged for '' or strings with no uppercase ASCII letter (line 17). Replacement /[A-Za-z0-9]+/g title-cases each alphanumeric run (18-20). JSDoc line 13: 'all separators survive exactly.' No comma handling."
  implication: "The formatter is case-only by design; it cannot add a space after a comma."

- timestamp: 2026-11-30T00:00:00Z
  checked: "Concrete reproduction on committed snapshot with the exact function logic"
  found: "325/325 addresses have a comma not followed by whitespace. Example input: 'NO. 1B JALAN PERSIARAN FLORA UTAMA,TAMAN FLORA UTAMA,83000 BATU PAHAT, JOHOR.' Output after titleCaseLabel: 'No. 1b Jalan Persiaran Flora Utama,Taman Flora Utama,83000 Batu Pahat, Johor.' — /,(?!\\s)/ still matches."
  implication: "Symptom is deterministically reproducible directly from committed data; root cause confirmed."

- timestamp: 2026-11-30T00:00:00Z
  checked: "03-05-PLAN.md:133,144,218 and tests/display.test.ts:48-57"
  found: "Formatter contract explicitly says 'every separator ... is preserved exactly, including repeated spaces'. Test 'preserves digits, punctuation and repeated separators byte-for-byte' asserts separators(formatted) === separators(original)."
  implication: "A fix must update this test/contract: inserting spaces after commas changes the separator string, so the current test actively locks in the bug."

- timestamp: 2026-11-30T00:00:00Z
  checked: "All display surfaces importing titleCaseLabel"
  found: "StoreChooser.tsx:78,83-84 (aria-label + name/address spans); ShoppingList.tsx:22-23,28,82,84,86,104 (clipboard asText + aria-label + h2/address/item cells); AreaPicker.tsx:113 (town label). All route through titleCaseLabel; none normalizes commas."
  implication: "Every reported surface — visual text, accessible name and copied text — inherits the no-space comma; one formatter change fixes all three."

- timestamp: 2026-11-30T00:00:00Z
  checked: "ShoppingList.tsx:12,45-49 and tests that derive expectations from titleCaseLabel"
  found: "asText() uses the same formatter so clipboard matches screen; component tests (shoppinglist/storechooser/areapicker/onboarding/settings/app) derive expected strings by calling titleCaseLabel, so they will follow a formatter change automatically."
  implication: "Fix is narrowly scoped: extend titleCaseLabel, update display.test.ts contract/test, and add comma-spacing cases; generated JSON and search/persisted data must stay verbatim."

## Resolution

root_cause: "Display-time punctuation is never normalized. The committed PriceCatcher-derived `src/data/generated/prices.json` addresses contain commas with no following space in 325/325 rows (e.g. `NO. 1B JALAN PERSIARAN FLORA UTAMA,TAMAN FLORA UTAMA,83000 BATU PAHAT, JOHOR.`). The only formatting layer, `titleCaseLabel` (`src/lib/display.ts:16-20`, added in 03-05), title-cases alphanumeric runs via `/[A-Za-z0-9]+/g` but by explicit contract preserves every separator byte-for-byte (JSDoc line 13; 03-05-PLAN.md:133,144) — it has no comma-spacing rule, and its `!/[A-Z]/.test(value)` early return (line 17) skips any normalization for uppercase-free strings. All display surfaces route through it (`StoreChooser.tsx:78,83-84`; `ShoppingList.tsx:22-23,28,82,84,86,104`; `AreaPicker.tsx:113`), so visual text, aria-labels and clipboard text all render `Utama,Taman` with no space. `tests/display.test.ts:48-57` actively locks separator spacing in. No pipeline, CSS or runtime normalizer inserts the space."
fix: "Not applied — find_root_cause_only mode. Suggested: extend `titleCaseLabel` (or add a sibling helper used by it) to normalize `,\\s*` -> ', ' at the display boundary, applying the normalization outside the uppercase early-return so lowercase-only labels are covered; preserve digits/acronyms and do not hand-edit generated JSON. Update `tests/display.test.ts` (replace/augment the byte-for-byte separator assertion) and add cases derived from snapshot addresses with no-space commas plus idempotence; downstream component tests derive expectations via titleCaseLabel so they will follow. Keep stored labels, `searchAreas()` results and prices verbatim."
verification: "Static source/contract inspection plus a direct reproduction against the committed snapshot using the exact titleCaseLabel logic; no source files modified."
files_changed: []
