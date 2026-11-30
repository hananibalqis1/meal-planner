---
phase: 03-area-shop-list-store-chooser
plan: 09
subsystem: ui
tags: [react, store-chooser, aria-pressed, area-entry-gate, vitest, css, accessibility]

requires:
  - phase: 03-area-shop-list-store-chooser
    provides: "Approved 03-UI-SPEC contract plus the inline StoreChooser and both hosts built by earlier phase plans"
provides:
  - "Shops in your area section revealed only after explicit area entry in Onboarding and Settings"
  - "One derived bulk toggle with matching label, aria-pressed and select-all/clear payload"
  - "Updated Copywriting Contract and interaction rules in 03-UI-SPEC.md"
affects: [03-area-shop-list-store-chooser, 03-UAT.md]

actuals:
  tokens: 5209
  tasks: 3
  commits: 3

commits: 3
plan_head_before: 4a53c59ae833861a41df7c17215d410d3202e78a
plan_head_after: 850fddc223619fb1410c52ceb072feb772bf2167

tech-stack:
  added: []
  patterns:
    - "Transient host-local areaEntered flag set only by selectArea gates a child section without touching Profile or storage"
    - "Single derived boolean drives a toggle's label, aria-pressed and either all codes or an empty array"

key-files:
  created: []
  modified:
    - src/components/StoreChooser.tsx
    - src/components/Onboarding.tsx
    - src/components/Settings.tsx
    - src/styles.css
    - tests/storechooser.test.tsx
    - tests/onboarding.test.tsx
    - tests/settings.test.tsx
    - tests/app.test.tsx
    - .planning/phases/03-area-shop-list-store-chooser/03-UI-SPEC.md

key-decisions:
  - "Visibility gating lives in both hosts as a transient areaEntered flag set by selectArea; StoreChooserProps and the v2 storage shape stay unchanged."
  - "One allSelected boolean derived from listed shops and selectedCodes drives the label, aria-pressed and either all premise codes or []."
  - "Pressed-state styling reuses the approved #1b5e20 / #f1f8e9 selected-row tokens with a #c8e6c9 base border to avoid layout shift."
  - "Enter in the area search remains a visibility no-op; only selecting a result row reveals the chooser."

patterns-established:
  - "Area-entry-gated sections are verified by asserting the heading is absent initially and present only after a picker row click."

requirements-completed: [STORE-01, STORE-02]

coverage:
  - id: D1
    description: "One bulk control flips from 'Select all shops' to 'Clear all selection' with aria-pressed matching, and its click payload selects every listed code or clears the set."
    requirement: STORE-02
    verification:
      - kind: unit
        ref: "tests/storechooser.test.tsx#uses one derived toggle whose label and aria-pressed follow selection state"
        status: pass
    human_judgment: false
  - id: D2
    description: "A partial selection keeps the 'Select all shops' label and aria-pressed false, and still selects all listed shops on click."
    requirement: STORE-02
    verification:
      - kind: unit
        ref: "tests/storechooser.test.tsx#keeps the select-all label and pressed state off for a partial selection"
        status: pass
    human_judgment: false
  - id: D3
    description: "Both hosts hide the shop heading, count and rows on first render and after Enter in the search, revealing them only after an explicit area row selection."
    requirement: STORE-01
    verification:
      - kind: unit
        ref: "tests/onboarding.test.tsx#resolves shops, clears selection on area change and never persists it; tests/settings.test.tsx#renders the chooser inline after the picker with an initial 0 selected count; tests/app.test.tsx#App shop-selection ephemerality"
        status: pass
    human_judgment: false
  - id: D4
    description: "Live count, row checkboxes and accessible names, area-change reset, ephemerality, default-area submit and the v2 storage shape stay unchanged."
    verification:
      - kind: unit
        ref: "npm test (196 passed) — all chooser, host and storage-shape suites"
        status: pass
    human_judgment: false
  - id: D5
    description: "The pressed toggle shows the approved selected-row border and tint without layout shift."
    verification: []
    human_judgment: true
    rationale: "CSS color/border rendering is a visual-affordance judgment; no automated test asserts the computed style."
  - id: D6
    description: "The approved UI-SPEC records one bulk toggle with both state labels and aria-pressed, plus the visibility-gate interaction rule."
    requirement: STORE-01
    verification:
      - kind: other
        ref: "grep -cF 'Clear all selection' .planning/phases/03-area-shop-list-store-chooser/03-UI-SPEC.md (2)"
        status: pass
    human_judgment: true
    rationale: "Grep proves the copy exists but contract wording and checker enforceability need human review."
  - id: D7
    description: "Full test suite and TypeScript/Vite build stay green with no new dependency or storage change."
    verification:
      - kind: other
        ref: "npm test (196 passed) and npm run build (tsc -b clean, Vite build succeeded)"
        status: pass
    human_judgment: false

duration: 7 min
completed: 2026-11-30
status: complete
---

# Phase 03 Plan 09: Shop Chooser Visibility Gate and Single Toggle Summary

**Shop chooser now appears only after explicit area entry, with one derived select-all/clear toggle whose label, aria-pressed and click payload agree**

## Performance

- **Duration:** 7 min
- **Started:** 2026-11-30T07:15:24Z
- **Completed:** 2026-11-30T07:23:18Z
- **Tasks:** 3
- **Files modified:** 9

## Accomplishments

- Replaced the two static bulk buttons in `StoreChooser.tsx` with one derived control: `allSelected` (listed shops vs `selectedCodes`) drives the label, `aria-pressed` and an either-all-or-empty click payload.
- Added `.store-chooser__actions button[aria-pressed='true']` styling reusing the approved `#1b5e20` / `#f1f8e9` selected-row tokens, with a `#c8e6c9` base border to avoid layout shift.
- Added a transient `areaEntered` flag to both Onboarding and Settings, set only inside `selectArea`, and gated `<StoreChooser>` on it; `DEFAULT_AREA`, submit, confirm dialog and storage remain untouched.
- Updated the four chooser/host test files so shop assertions happen only after explicit area entry, including the simulated reload, while preserving count, reset, ephemerality and storage-shape assertions.
- Updated the `## Copywriting Contract` table and `### Store-chooser interaction rules` in `03-UI-SPEC.md`; no other section, token or sign-off box changed.

## Task Commits

Each task was committed atomically:

1. **Task 1: Replace the two bulk buttons with one derived toggle** - `dac6ded` (feat)
2. **Task 2: Gate the shop section on explicit area entry in both hosts** - `3fad36c` (feat)
3. **Task 3: Update the approved copy and interaction contract** - `850fddc` (docs)

**Plan metadata:** `docs(03-09): complete shop chooser visibility and toggle plan`

## Files Created/Modified

- `src/components/StoreChooser.tsx` - single derived bulk toggle with label, aria-pressed and payload.
- `src/styles.css` - pressed-state styling for the toggle reusing selected-row tokens.
- `src/components/Onboarding.tsx` - transient `areaEntered` flag and gated chooser render.
- `src/components/Settings.tsx` - same transient gate in the draft host.
- `tests/storechooser.test.tsx` - single-toggle contract tests (all, none, partial, payload, no-persist).
- `tests/onboarding.test.tsx` - hidden-before-entry and Enter-guard assertions.
- `tests/settings.test.tsx` - chooser revealed via `choosePostcode`, Profile-shape assertions kept.
- `tests/app.test.tsx` - `enterDefaultArea()` helper used in all three ephemerality tests, including after reload.
- `.planning/phases/03-area-shop-list-store-chooser/03-UI-SPEC.md` - copy contract and interaction rules.

## Decisions Made

- The area-entry flag is component-local, set only by `selectArea`, so no new prop, `Profile` field, `AppState` field, `STATE_VERSION` or generated JSON is introduced.
- `allSelected` is derived once from the actually listed valid shops, so partial resolution and missing-premise cases keep the toggle consistent with the rows on screen.
- The CSS base border was added because the selected-state `border-color` needs an explicit border to render consistently across browsers.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Stale no-dialog assertion in the settings shop-selection test**
- **Found during:** Task 2 (gate the shop section in both hosts)
- **Issue:** The plan required each Settings shop test to call `choosePostcode('47500')` first while keeping its dialog assertions unchanged. Selecting a postcode changes the area key, so `changesLocationOrCheatDay` becomes true and the existing save now opens the regeneration confirmation dialog; `expect(queryByRole('dialog')).not.toBeInTheDocument()` could not hold.
- **Fix:** Confirm the dialog (`Regenerate plan`) before the `onChange` assertion, preserving the Profile key-set and no-selection-field assertions verbatim.
- **Files modified:** `tests/settings.test.tsx`
- **Verification:** `npm test -- tests/onboarding.test.tsx tests/settings.test.tsx tests/app.test.tsx` → 30 passed; full `npm test` → 196 passed.
- **Committed in:** `3fad36c` (Task 2 commit)

---

**Total deviations:** 1 auto-fixed (1 stale test expectation forced by the planned visibility gate).
**Impact on plan:** Test-flow adaptation only; production behavior matches the plan's contract and no storage, schema or generated-data change was introduced.

## Issues Encountered

None. Verification: `tests/storechooser.test.tsx` 11 passed; the four chooser/host suites 41 passed; neighbour suites (`areapicker`, `shoppinglist`, `weekplan`) 25 passed; full `npm test` 196 passed; `npm run build` clean (`tsc -b` and Vite). The Vite chunk-size advisory is pre-existing and unrelated. No authentication gates were hit.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

Gap G-03-7 (D-TOGGLE) is closed: the shop section is a response to explicit area entry in both hosts, and one derived toggle handles select-all/clear with a truthful `aria-pressed`. `src/lib/storage.ts`, `STATE_VERSION`, generated JSON and `scripts/refresh-data.mjs` are absent from the diff. Remaining round-2 gaps (G-03-8/9/10) are tracked by their own gap-closure plans.

## Self-Check: PASSED

- All 9 modified files exist on disk.
- All three task commits (`dac6ded`, `3fad36c`, `850fddc`) are ancestors of HEAD; `git rev-list --count 4a53c59..HEAD` = 3.
- Full suite 196 passed, focused suites passed, `npm run build` succeeded, grep gates non-zero, no forbidden files in the diff.

---
*Phase: 03-area-shop-list-store-chooser*
*Completed: 2026-11-30*
