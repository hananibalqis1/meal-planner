---
phase: 03-area-shop-list-store-chooser
verified: 2026-11-27T08:32:31Z
status: human_needed
score: 18/18 must-haves verified
covered_files:
  - ".planning/phases/03-area-shop-list-store-chooser/03-01-PLAN.md"
  - ".planning/phases/03-area-shop-list-store-chooser/03-01-SUMMARY.md"
  - ".planning/phases/03-area-shop-list-store-chooser/03-02-PLAN.md"
  - ".planning/phases/03-area-shop-list-store-chooser/03-02-SUMMARY.md"
  - ".planning/phases/03-area-shop-list-store-chooser/03-03-PLAN.md"
  - ".planning/phases/03-area-shop-list-store-chooser/03-03-SUMMARY.md"
  - "src/App.tsx"
  - "src/components/Onboarding.tsx"
  - "src/components/Settings.tsx"
  - "src/components/StoreChooser.tsx"
  - "src/lib/shops.ts"
  - "src/styles.css"
  - "tests/app.test.tsx"
  - "tests/onboarding.test.tsx"
  - "tests/settings.test.tsx"
  - "tests/shops.test.ts"
  - "tests/storechooser.test.tsx"
covered_digest: "v4:sha256:89c7a4e8f1ae17cf76c2a9d669995ea753ff518bd8d5f844893ec96178ba6532"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "Visual backstop — overflow: in a real browser, choose an area with a long shop list and narrow the window; confirm the list scrolls inside the 18rem container with no clipping or horizontal page scroll."
    expected: "Rows remain reachable by scrolling inside the panel; the page itself never gains horizontal scroll."
    why_human: "jsdom does not lay out CSS, so overflow behavior cannot be observed by DOM assertions. styles.css:209-213 carries the cap; visual sign-off is required."
  - test: "Visual backstop — long text: inspect a premise with an unusually long name and a free-text address; confirm both wrap inside the row."
    expected: "No horizontal scroll or clipped text; the label stays readable and the 44px row target holds."
    why_human: "overflow-wrap: anywhere (styles.css:244-254) is a stylesheet rule; its rendered effect needs a browser."
  - test: "Visual backstop — affordances: visually confirm the selected-row border/tint and the keyboard focus ring on a checkbox and both bulk buttons."
    expected: "Selected row shows #1b5e20 border + #f1f8e9 tint; focus-visible shows a 3px #ff8f00 ring at 2px offset."
    why_human: "Contrast and focus visibility are visual qualities; presence of CSS rules is not proof of visible affordance."
  - test: "MVP user-flow walk-through in a real browser: fresh app → choose an area → see its shops → tick shops → observe live count → select all → clear → change area → confirm reset."
    expected: "Each step matches the UI-SPEC copy and the selected set resets on area change; no shop is selected on first load or after reload."
    why_human: "Unit/DOM tests exercise each step in isolation; MVP verification requires the complete user flow to be observed end to end by a human."
---

# Phase 03: Area Shop List & Store Chooser — Verification Report

**Phase Goal (ROADMAP):** After choosing an area, users can see its real shops and pick exactly which ones will price their basket.
**MVP user story used (validated `true` by `user-story.validate`, restated in all three PLANs without new scope):** As a user who has just chosen a grocery area, I want to see every real shop in that area and tick the ones I actually visit, so that my grocery list will later be priced only from those shops.
**Verified:** 2026-11-27T08:32:31Z
**Status:** human_needed — all automated checks pass; human sign-off required for visual backstops and the MVP user flow. No gaps, no blockers.
**Re-verification:** No — initial verification (no prior VERIFICATION.md found).

> Goal-format note: the ROADMAP goal string itself fails the centralized `user-story.validate` check (`valid: false`). All three PLANs restate it into a validated user story and state that no scope was invented; verification therefore used that story. Aligning the ROADMAP string with `/gsd-mvp-phase 03` is recommended but is not goal-blocking for this pass.

## User Flow Coverage (MVP mode)

User story: «As a user who has just chosen a grocery area, I want to see every real shop in that area and tick the ones I actually visit, so that my grocery list will later be priced only from those shops.»

| Step | Expected | Evidence | Status |
|------|----------|----------|--------|
| Open / fresh onboarding | Area picker followed by "Shops in your area" chooser; count reads "0 selected" | `src/components/Onboarding.tsx:140-141`; `src/components/StoreChooser.tsx:42-45`; `tests/onboarding.test.tsx:113-114` | ✓ |
| Choose an area | Every shop referenced by that area's `premiseCodes` renders as premise + address only | `src/lib/shops.ts:15-56`; `tests/shops.test.ts` (multi-district + no-widening invariants) | ✓ |
| Tick shops | Native labelled checkbox toggles; count updates 0→1→N | `src/components/StoreChooser.tsx:74-84`; `tests/storechooser.test.tsx:71-108` | ✓ |
| Select all / Clear | One action emits all listed codes / empty array | `src/components/StoreChooser.tsx:55-60`; `tests/storechooser.test.tsx:111-121` | ✓ |
| Change area | Previous selection is cleared in both hosts | `src/components/Onboarding.tsx:83-90`, `src/components/Settings.tsx:82-86`; named tests green (below) | ✓ |
| Outcome (selection available for later pricing) | Codes held in App React state only; absent from persisted v2 payload and from a reload | `src/App.tsx:29-30,48-51,82-85,90-94,112-118`; `tests/app.test.tsx:172-239` | ✓ |

User-flow coverage is complete at the code/DOM level. The interactive walk-through itself is recorded under Human Verification Required (MVP rule: a green unit suite is not a substitute for observing the flow).

## Goal Achievement

### Observable Truths

Dedup note: the four ROADMAP success criteria were kept verbatim; plan truths that restate them were merged into the matching row rather than counted twice. 4 roadmap + 19 plan truths → 18 consolidated truths.

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | User can see every shop in the chosen area with premise name and address before committing a selection (ROADMAP SC1; merges PLAN 01 T1, PLAN 02 T2 population half) | ✓ VERIFIED | `shopsForArea` resolves the area record's own `premiseCodes` (`src/lib/shops.ts:46-56`); `StoreChooser` renders premise/address as text (`StoreChooser.tsx:81-84`); `tests/shops.test.ts` multi-district resolution; `tests/storechooser.test.tsx:71-90` |
| 2 | User can multi-select stores from that list and sees a live count (ROADMAP SC2; merges PLAN 02 T3) | ✓ VERIFIED | Native checkboxes + `role="status"` count (`StoreChooser.tsx:43-45,74-84`); `tests/storechooser.test.tsx:92-108` asserts 0/1/2 selected |
| 3 | User can select all shops or clear the selection in one action (ROADMAP SC3; merges PLAN 01 T4, PLAN 02 T5) | ✓ VERIFIED | Two buttons emit `shops.map(premiseCode)` / `[]` over listed valid shops only (`StoreChooser.tsx:55-60`); `tests/storechooser.test.tsx:111-121` asserts exact payloads; no confirmation dialog exists |
| 4 | Shop list is scoped to the chosen area with state/district context, not a nationwide catalog (ROADMAP SC4 per D-02 conflict note; merges PLAN 01 T1, PLAN 02 T2) | ✓ VERIFIED | Key-based `premiseCodes` lookup with no district-wide/nationwide branch (`shops.ts:28-56`); `tests/shops.test.ts` asserts no widening over all area records; area context shown by the preceding Phase 2 picker meta (`AreaPicker.tsx:101-103`), while D-02 forbids per-row labels |
| 5 | Each row is a native checkbox labelled `Select {premise} — {address}`; clicking only its label toggles that shop, with the count beside the heading (D-06) | ✓ VERIFIED | `StoreChooser.tsx:74-84` (htmlFor + aria-label + text-only spans); `tests/storechooser.test.tsx:71-90,123-141` (checkbox and label clicks, exact accessible names) |
| 6 | No shop selected on first area choice; changing the area clears the previous selection (D-07, D-08) | ✓ VERIFIED | `onSelectionChange([])` in both hosts (`Onboarding.tsx:89`, `Settings.tsx:85`); named tests pass: onboarding tracer, settings area-change reset, app reload (see Behavioral Spot-Checks) |
| 7 | Chosen codes live only in App React state; no selection field in localStorage; v2 AppState shape and STATE_VERSION unchanged (D-04) | ✓ VERIFIED | `App.tsx:29-30,48-51,82-85` (no selection in either persist payload); `storage.ts:3-14` unchanged (`STATE_VERSION = 2`); `tests/app.test.tsx:172-221` spies `setItem` and asserts exact key sets; `tests/onboarding.test.tsx:128,136` |
| 8 | UI states handled synchronously: empty, populated, zero-one-many, partial skip, defensive error copy, 18rem cap, long-text wrap; loading dismissed (UI-SPEC § UI Considerations) | ✓ VERIFIED | Error/empty/populated/partial branches in `StoreChooser.tsx:46-90` with exact copy; cap/wrap rules in `styles.css:209-265`; no fetch/spinner path anywhere. Rendered visual effect of the CSS rules is a human item (#1-#3 below) |
| 9 | No fetch, geocoder, map/GPS or new runtime dependency on the path | ✓ VERIFIED | grep over phase source: zero matches for `fetch(`, `geocod`, `navigator.geolocation`; `package.json` runtime deps still only react/react-dom; both JSON snapshots are static imports |
| 10 | Empty state renders "No shops found in this area" + next-step body, never a blank panel or raw error (D-03) | ✓ VERIFIED | `StoreChooser.tsx:10-13,46-52`; `tests/storechooser.test.tsx:45-68` asserts heading/body and absence of checkbox rows/alert |
| 11 | Partial resolution keeps all surviving rows; defensive throw yields documented `role="alert"` copy with no raw exception text | ✓ VERIFIED | Skip-unknown + dedupe in `shops.ts:28-38`; `safeShops` try/catch in `StoreChooser.tsx:17-25`; `tests/storechooser.test.tsx:140-178` (partial + spied throw, raw text absent) |
| 12 | 18rem capped scroll, 44px row target, #1b5e20 selected border, #f1f8e9 tint, #ff8f00 focus ring and `overflow-wrap: anywhere` match UI-SPEC with no off-scale token | ✓ VERIFIED | `styles.css:192-265` contains every named rule and only approved tokens/colors; visual appearance deferred to human (#1-#3) |
| 13 | Settings renders the chooser inline directly after its AreaPicker; both hosts expose the same list/multi-select (D-05) | ✓ VERIFIED | `Settings.tsx:146-151` plus `App.tsx:112-118`; `tests/settings.test.tsx:202-214` uses `compareDocumentPosition` to prove placement |
| 14 | Changing the area in the Settings draft clears the ephemeral selection; persistence still happens only on submit/confirm (D-08) | ✓ VERIFIED | `Settings.tsx:82-86,88-105`; `tests/settings.test.tsx:250-282` (reset payload + provenance/confirm still intact) |
| 15 | Selection never enters the draft Profile or saved AppState; no `selectedCodes`/`shops` key; `STATE_VERSION` stays 2 (D-04) | ✓ VERIFIED | `tests/settings.test.tsx:245-247,279-281`; `tests/app.test.tsx:192-221` asserts exact six-key AppState and nine-key Profile; `storage.ts:4` |
| 16 | After a simulated reload the previously chosen shop set is not restored (D-04) | ✓ VERIFIED | Named app test "restores no checked shop after a simulated reload without submit" passes; `App.tsx:30` initializes `[]` from no persisted selection |
| 17 | Settings provenance block, area-change confirmation dialog and save/regeneration flow unchanged | ✓ VERIFIED | `Settings.tsx:171-197` intact; `tests/settings.test.tsx:263-282` asserts `catalog.note` + `data.meta.license` after confirm; pre-existing area-only confirmation case retained |
| 18 | No runtime network call, map/GPS, new dependency or store-selection persistence introduced (merges PLAN 03 T6) | ✓ VERIFIED | Same evidence as #7 and #9; `git status` clean and `package.json` unchanged; no selection key in any persist payload |

**Score:** 18/18 truths verified (0 behavior-unverified, 0 overrides applied).

### Deferred Items

None. No failed truth was moved to a later phase; BASKET-01/02 (Phase 4) and STORE-03/04 / DATA-02 remain out of this phase's contract by design.

### Advisory (New Scope, Unevidenced)

Not applicable — initial verification (no re-verification, no new-scope blocker downgrade).

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|--------|
| `src/lib/shops.ts` | Pure premise-code resolution | ✓ VERIFIED | 56 lines; exports `shopsForCodes`, `shopsForArea` (L1/L2/L3 pass) |
| `src/components/StoreChooser.tsx` | Accessible inline multi-select | ✓ VERIFIED | 95 lines; named + default exports; wired from both hosts |
| `src/components/Onboarding.tsx` | Chooser after picker, reset on area change | ✓ VERIFIED | L141 renders chooser; L89 clears selection |
| `src/App.tsx` | Ephemeral `selectedCodes` pair, no persistence | ✓ VERIFIED | L30 state; L92/L116 forwarded; persist payloads unchanged |
| `tests/shops.test.ts` | Resolution invariants | ✓ VERIFIED | 112 lines; data-derived fixtures |
| `tests/onboarding.test.tsx` | End-to-end tracer | ✓ VERIFIED | 138 lines; tracer at L106-137, named test green |
| `tests/storechooser.test.tsx` | Full chooser contract | ✓ VERIFIED | 191 lines; 10 cases, no skips |
| `src/styles.css` | Approved-token chooser CSS | ✓ VERIFIED | 77 added lines at L190-265; no new token |
| `src/components/Settings.tsx` | Second host with draft reset | ✓ VERIFIED | L147-151 chooser; L85 reset |
| `tests/settings.test.tsx` | Draft-confirm + no-selection proof | ✓ VERIFIED (verb false positive) | `verify.artifacts` reported `Missing pattern: Clear selection`. Manually checked: the file's 283 lines directly prove the declared `provides` claim at L202-282 (inline placement, selection isolation, area-change reset to `[]`, provenance after confirm); it asserts reset via `onSelectionChange([])` rather than by clicking the bulk button. The literal "Clear selection" button payload is covered in `tests/storechooser.test.tsx:111-121`. No implementation gap. |
| `tests/app.test.tsx` | No-write / schema / no-restore | ✓ VERIFIED | 240 lines; three ephemerality cases at L165-239 |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| StoreChooser.tsx | shops.ts | `shopsForArea` inside try/catch | ✓ WIRED | verb: verified; `StoreChooser.tsx:1,18-24` |
| Onboarding.tsx | StoreChooser.tsx | render after AreaPicker + reset | ✓ WIRED | verb: verified; `Onboarding.tsx:140-141,89` |
| App.tsx | Onboarding.tsx | controlled selection props | ✓ WIRED | verb: verified; `App.tsx:90-94` |
| shops.ts | areas.json | key → premiseCodes → prices.json | ✓ WIRED | verb: verified; `shops.ts:3-4,46-55` |
| storechooser.test.tsx | StoreChooser.tsx | controlled props + UI-SPEC copy assertions | ✓ WIRED (manual) | verb reported "pattern is not valid RE2 syntax"; manual grep confirms `getByRole('checkbox'` at L73,77,128,140,150 and exact-copy assertions throughout — tooling limitation, not a broken link |
| styles.css | StoreChooser.tsx | emitted class names styled | ✓ WIRED | verb: verified; `styles.css:190-265` |
| Settings.tsx | StoreChooser.tsx | chooser after picker + reset | ✓ WIRED | verb: verified; `Settings.tsx:146-151,85` |
| App.tsx | Settings.tsx | forwards same pair, no persist field | ✓ WIRED | verb: verified; `App.tsx:112-118` |
| app.test.tsx | storage.ts | no setItem / exact keys / no restore | ✓ WIRED | verb: verified; `app.test.tsx:172-239` |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|---------------|--------|--------------------|--------|
| `src/lib/shops.ts` | `premiseByCode` | Static import `prices.json`, keyed by premiseCode via `Object.fromEntries` | Yes — real premise rows | ✓ FLOWING |
| `src/components/StoreChooser.tsx` | `shops` / `count` | `shopsForArea(area)` → bundled JSON; count from controlled `selectedCodes` | Yes — no static fallback rendered as shops | ✓ FLOWING |
| `src/App.tsx` | `selectedCodes` | Checkbox/label clicks → `onSelectionChange` → App `useState` | Yes — live React state, deliberately not persisted (D-04) | ✓ FLOWING |
| Persisted AppState | `version/profile/budget/plan/basket/cheatLog` | `persist()` → `saveState` only on submit/confirm | Yes — exact six-key shape asserted; selection correctly excluded | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Whole suite | `npm test` (run once) | 20 files / 183 tests passed, exit 0 | ✓ PASS |
| Strict type-check + PWA bundle | `npm run build` | exit 0; only pre-existing >500 kB advisory for bundled snapshot | ✓ PASS |
| Area-change clears selection (Onboarding) | `npm test -- tests/onboarding.test.tsx -t "resolves shops, clears selection on area change and never persists it"` | 1 passed, exit 0 | ✓ PASS |
| Area-change clears draft selection (Settings) | `npm test -- tests/settings.test.tsx -t "clears the draft selection when the area changes"` | 1 passed, exit 0 | ✓ PASS |
| No restore after reload (App) | `npm test -- tests/app.test.tsx -t "restores no checked shop after a simulated reload without submit"` | 1 passed, exit 0 | ✓ PASS |

### Probe Execution

SKIPPED — the phase declares no probes (`grep` of PLANs/SUMMARYs found no `probe-*.sh` paths) and no conventional `scripts/*/tests/probe-*.sh` file exists.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|-------------|-------------|--------|----------|
| STORE-01 | 03-01, 03-02, 03-03 | See shops in chosen area with premise name and address before committing | ✓ SATISFIED | `shops.ts` premiseCodes resolution; `StoreChooser` rows; `tests/shops.test.ts`; `tests/storechooser.test.tsx:71-90`; ROADMAP SC1/SC4 |
| STORE-02 | 03-01, 03-02, 03-03 | Multi-select with select-all/none and visible selected count | ✓ SATISFIED | `StoreChooser.tsx:43-60,74-84`; `tests/storechooser.test.tsx:92-121`; `tests/app.test.tsx:172-221`; ROADMAP SC2/SC3 |

Orphan check: REQUIREMENTS.md maps exactly STORE-01 and STORE-02 to Phase 3; both are declared in all three plans. No orphaned requirements.

### Decision Coverage

`check.decision-coverage-verify` → 8 trackable CONTEXT.md decisions, 8 honored, 0 not honored: "All trackable CONTEXT.md decisions are honored by shipped artifacts." Non-blocking gate. The D-02/ROADMAP-SC4 conflict note was applied as scoping (not per-row labels) and is reflected in truth #4.

### Test Quality Audit

| Test File | Linked Req | Active | Skipped | Circular | Assertion Level | Verdict |
|-----------|-----------|--------|---------|----------|-----------------|---------|
| `tests/shops.test.ts` | STORE-01 | 5 | 0 | none | value + invariant | PASS |
| `tests/storechooser.test.tsx` | STORE-02 | 10 | 0 | none | value + behavioral | PASS |
| `tests/onboarding.test.tsx` | STORE-02 | 9 | 0 | none | behavioral | PASS |
| `tests/settings.test.tsx` | STORE-02 | 12 | 0 | none | value + behavioral | PASS |
| `tests/app.test.tsx` | STORE-02 | 8 | 0 | none | value + behavioral | PASS |

Disabled tests on requirements: 0. Circular patterns: 0 (no fixture-writing scripts). Fixtures derive from committed `areas.json`/`prices.json` (external snapshot provenance). Assertion strength meets value/behavioral level for every linked requirement. No BLOCKERs.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| `src/App.tsx` | 30 | Initial `useState<number[]>([])` | ℹ️ Info | Legitimate ephemeral default; overwritten by user interaction and explicitly never persisted — not a stub |
| `src/lib/shops.ts` | 30,47 | Empty accumulator/initial `codes` | ℹ️ Info | Populated immediately from `codes` loop / area lookup — not a stub |
| `tests/app.test.tsx` | 208 | `JSON.stringify(state)` assertion | ⚠️ Warning (IN-01) | Brittle but redundant with explicit key assertions; already dispositioned non-blocking in `03-REVIEW-DISPOSITION.md` |
| Settings cancel after area change | `Settings.tsx:194` | WR-01: clearing App-owned selection is not restored on dialog cancel | ⚠️ Warning | Real UX follow-up, recorded open in `03-REVIEW-DISPOSITION.md`; outside the v1 goal (selection is ephemeral by D-04/D-08) and non-blocking |

No `TBD`/`FIXME`/`XXX`, no TODO/PLACEHOLDER, no `dangerouslySetInnerHTML`, no `fetch`, no console-log-only implementation, no new dependency. Stub classification: none of the empty-value matches flow to user-visible output without a real data path. No BLOCKER.

### Human Verification Required

1. **Visual backstop — overflow**
   **Test:** In a real browser, choose an area with a long shop list and narrow the window.
   **Expected:** The list scrolls inside the 18rem container; no clipping or horizontal page scroll.
   **Why human:** jsdom does not lay out CSS; only the rule (`styles.css:209-213`) is programmatically visible.

2. **Visual backstop — long text**
   **Test:** Inspect a premise with an unusually long name and a free-text address.
   **Expected:** Both wrap inside the row, no horizontal scroll, 44px row target retained.
   **Why human:** `overflow-wrap: anywhere` is a stylesheet rule whose rendered effect needs a browser.

3. **Visual backstop — selected state and focus ring**
   **Test:** Visually confirm the selected-row border/tint and keyboard focus ring on a checkbox and both bulk buttons.
   **Expected:** #1b5e20 border + #f1f8e9 tint; 3px #ff8f00 focus outline at 2px offset.
   **Why human:** Contrast and focus visibility cannot be judged from DOM assertions.

4. **MVP user-flow walk-through**
   **Test:** In a real browser: fresh app → choose an area → see its shops → tick shops → observe live count → select all → clear → change area → confirm reset; optionally reload to confirm nothing is restored.
   **Expected:** Every step matches the UI-SPEC copy; selection starts empty, updates live, and resets on area change.
   **Why human:** MVP mode requires the complete user flow to be observed end to end; green isolated tests are not a substitute.

### Gaps Summary

No goal-blocking gaps. All four ROADMAP success criteria, both requirements (STORE-01, STORE-02), all 18 consolidated must-have truths, all 11 key links and all 11 declared artifacts are satisfied (two verb warnings were manually confirmed as tooling false positives: an unsupported RE2 pattern and a literal `contains: "Clear selection"` hint that asserts reset via `onSelectionChange([])` instead). 183/183 tests, clean build, 8/8 decisions honored, 0 open threats open, no debt markers or new dependencies. Status is `human_needed` solely because UI visual backstops and the MVP end-to-end walk-through require human sign-off; no `/gsd-plan-phase --gaps` cycle is required.

---

_Verified: 2026-11-27T08:32:31Z_
_Verifier: the agent (gsd-verifier)_
