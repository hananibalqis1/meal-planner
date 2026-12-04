---
status: diagnosed
trigger: "Investigate issue: ALL-CAPS store/address/item labels are distracting. Summary: Store names, addresses and item names are displayed in ALL CAPS, which the user finds distracting; they want normal readable capitalization."
created: 2026-11-30T00:00:00Z
updated: 2026-11-30T00:00:00Z
audit_acknowledged:
  milestone: v1.0
  at: 2026-12-03
  status: diagnosed
---

## Current Focus

hypothesis: CONFIRMED — ALL CAPS is baked into the bundled PriceCatcher-derived strings and rendered verbatim; there is no CSS uppercase rule anywhere
test: Compared rendered data paths against CSS and build script; quantified casing across all snapshot strings
expecting: Data-only cause; every display surface renders raw strings with no case transformation
next_action: Return ROOT CAUSE FOUND to orchestrator (find_root_cause_only mode — no source edits)

reasoning_checkpoint:
  hypothesis: "Raw uppercase PriceCatcher premise/address/item strings flow untransformed from generated JSON into JSX text, aria-labels and clipboard text; no CSS participates."
  confirming_evidence:
    - "prices.json: 324/325 premises, 306/325 addresses, 19759/19855 item names are whole-string ALL CAPS"
    - "No text-transform/font-variant/uppercase in src/styles.css (only CSS source file)"
    - "StoreChooser.tsx:82-83, ShoppingList.tsx:79/81/99 render raw strings; refresh-data.mjs:143/169-170 only trims"
  falsification_test: "Finding an active CSS rule or runtime toUpperCase() applied to these labels would refute the data-only hypothesis — searched both, none found"
  fix_rationale: "Normalize at display boundary (JSX + aria-label + clipboard), not in generated data, to preserve snapshot fidelity and data-wide tests"
  blind_spots: "No live-browser run; conclusion based on source + committed artifacts. dist/assets CSS is a stale build artifact but also contains no uppercase rule."
  candidate_causes:
    - "code: missing display-time case formatter in components"
    - "data: upstream PriceCatcher CSVs are uppercase and pipeline preserves them verbatim"
    - "config: CSS text-transform rule (eliminated — none exists)"
  and_gate: "No — data is necessary and sufficient: raw strings are all caps and no layer changes them."

## Symptoms

expected: Store names, addresses and grocery item names are displayed with normal title/normal case, not as whole words in uppercase.
actual: User reported: "Avoid capitalized whole words for the stores, addresses and the items. It looks so distracting"
errors: None reported
reproduction: Test 4 in .planning/phases/03-area-shop-list-store-chooser/03-UAT.md
started: Discovered during UAT of Phase 3

## Eliminated

- hypothesis: CSS `text-transform: uppercase` (or equivalent font styling) causes the caps
  evidence: `grep -rn "text-transform|font-variant|uppercase|small-caps"` across all CSS found zero matches; `src/styles.css` is the only authored stylesheet and `.store-chooser__name` (244-248), `.store-chooser__address` (250-254), `.area-picker__label` and `.store-card` rules only set size/weight/wrap/colour.
  timestamp: 2026-11-30T00:00:00Z
- hypothesis: Runtime `toUpperCase()` call inflates labels
  evidence: `grep -rn "toUpperCase"` in `src/` found only weekday/slot label formatting (Onboarding.tsx:148, Settings.tsx:28, WeekPlan.tsx:23/127/147/187/229) and matching normalization (areas.ts:37, catalog.ts:22, nutrition.ts:35, packs.ts:17) — none touches premise/address/item strings.
  timestamp: 2026-11-30T00:00:00Z

## Evidence

- timestamp: 2026-11-30T00:00:00Z
  checked: `.planning/phases/03-area-shop-list-store-chooser/03-UAT.md` test 4 + gap G-03-4
  found: User reported store names, addresses and item names in ALL CAPS as distracting; gap truth requires "data labels must not be ALL CAPS".
  implication: Issue is scoped to data labels, not static UI copy.

- timestamp: 2026-11-30T00:00:00Z
  checked: `src/data/generated/prices.json` string casing across all 325 premises / 19,855 priced items
  found: 324/325 premises (99.7%), 306/325 addresses (94.2%), 19,759/19,855 item names (99.5%) are whole-string ALL CAPS. Examples `TF VALUE-MART BATU CAVES`, `10243, JALAN BATU CAVES,,TAMAN SAMUDRA, 68100, BATU CAVES, SELANGOR,`, `AYAM BERSIH - STANDARD`. Pack units are 0% caps.
  implication: The caps are an intrinsic property of the committed snapshot's PriceCatcher strings.

- timestamp: 2026-11-30T00:00:00Z
  checked: `scripts/refresh-data.mjs:142-170` (CSV ingestion)
  found: item/premise/address/state/district are only `.trim()`ed; no case normalization anywhere in the pipeline.
  implication: Generated `prices.json` faithfully mirrors uppercase source CSV strings; casing was never a build-time concern.

- timestamp: 2026-11-30T00:00:00Z
  checked: `src/data/generated/areas.json` town `raw` labels + `src/lib/areas.ts:90-99`
  found: 237/250 town `raw` values (94.8%) are ALL CAPS (e.g. `ALOR GAJAH`); `searchAreas()` sets `label: town.raw` at line 94. Phase 1 D-08 (01-CONTEXT.md:27) deliberately preserves the raw token for display; Phase 2 UI-SPEC:119 repeats it.
  implication: AreaPicker town rows (`AreaPicker.tsx:101`) are an additional ALL-CAPS surface beyond the three the user named.

- timestamp: 2026-11-30T00:00:00Z
  checked: `src/components/StoreChooser.tsx:74-84`, `src/components/ShoppingList.tsx:11-35,73-109,116-129`
  found: StoreChooser renders `{shop.premise}` / `{shop.address}` directly and uses them in the checkbox `aria-label` (line 77). ShoppingList renders `{store.premise}` (79), `{store.address}` (81), `{line.item}` (99), uses premise/address in `aria-label` (77), and writes raw premise/address/item into the clipboard text via `asText()` (20, 24). `ShoppingList.tsx:41-44` JSDoc explicitly says names are shown "exactly as they appear in the bundled snapshot; only the presentation is ours".
  implication: Every reported label reaches the user untransformed in visual text, accessible name and clipboard output — a CSS-only fix would leave aria-labels and copied text ALL CAPS.

- timestamp: 2026-11-30T00:00:00Z
  checked: Locked decisions and product docs for a verbatim-name requirement
  found: No locked CONTEXT/PROJECT/REQUIREMENTS decision mandates letter-case fidelity. Relevant language: `03-UI-SPEC.md:123` "premise name + address verbatim as text only" (paired with D-02, marked reversible presentation only, and "No dangerouslySetInnerHTML"); `README.md:55-56` "Product names, pack units … and prices are displayed verbatim from the source data; the planner never invents a price"; Phase 1 D-08 raw-token preservation marked reversible. `ShoppingList.tsx:11,41-44` says presentation is ours.
  implication: There is a wording tension with "verbatim", but its documented purpose is fidelity of source values / no invented prices / no injected markup, not uppercase styling. Display-time case normalization is compatible with the locked decisions; docs/JSDoc should be clarified if the change lands.

- timestamp: 2026-11-30T00:00:00Z
  checked: Regression surface for a potential fix
  found: Data-wide tests compare resolved objects directly to snapshot rows (`tests/shops.test.ts:69,99`, `tests/areas.test.ts:37-39`) and one test pins the raw town label `ALOR GAJAH` (`tests/areaSearch.test.ts:84`). Component fixtures use uppercase raw strings (`tests/shoppinglist.test.tsx:19,37`) but derive most assertions from fixture objects.
  implication: Editing generated data would break tests and the "do not hand-edit generated snapshot" convention; a display-only formatter is safer.

## Resolution

root_cause: "Data-only: the committed PriceCatcher-derived snapshots contain premise names, addresses and item names as whole-string ALL CAPS (prices.json: 324/325 premises, 306/325 addresses, 19,759/19,855 items; areas.json: 237/250 raw town labels), and the UI renders those strings verbatim with no case transformation (StoreChooser.tsx:77,82-83; ShoppingList.tsx:20,24,79,81,99; AreaPicker.tsx:101 via lib/areas.ts:94). No CSS text-transform and no runtime toUpperCase affect these labels; scripts/refresh-data.mjs:143,169-170 only trims source values. 'Verbatim' language in README.md:55-56, 03-UI-SPEC.md:123 and Phase 1 D-08 concerns value fidelity / no markup injection and is reversible presentation, not a lock on uppercase letters."
fix: "Not applied — find_root_cause_only mode."
verification: "Static source + generated-artifact inspection; no reproduction run needed because the symptom is directly visible in the committed data and render paths."
files_changed: []
