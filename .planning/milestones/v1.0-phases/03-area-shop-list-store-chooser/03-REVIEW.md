---
phase: 03-area-shop-list-store-chooser
reviewed: 2026-11-27T16:35:00Z
depth: standard
files_reviewed: 11
files_reviewed_list:
  - src/App.tsx
  - src/components/Onboarding.tsx
  - src/components/Settings.tsx
  - src/components/StoreChooser.tsx
  - src/lib/shops.ts
  - src/styles.css
  - tests/app.test.tsx
  - tests/onboarding.test.tsx
  - tests/settings.test.tsx
  - tests/shops.test.ts
  - tests/storechooser.test.tsx
findings:
  critical: 0
  warning: 1
  info: 1
  total: 2
  necessity: 0
status: issues_found
---

# Phase 3: Code Review Report

**Reviewed:** 2026-11-27T16:35:00Z
**Depth:** standard
**Files Reviewed:** 11
**Status:** issues_found

## Summary

Reviewed the area→shop resolution (`src/lib/shops.ts`), the inline `StoreChooser`, its
integration into `App.tsx` / `Onboarding.tsx` / `Settings.tsx`, the CSS additions, and the
five scoped test files against the locked D-01..D-08 decisions, the UI-SPEC and STORE-01/02.

The core contract is sound: shops resolve from the chosen area's verbatim `premiseCodes`
(D-01), missing codes are skipped (D-03), rows show premise + address only (D-02), the
selection is React-state only and never persisted (D-04), and area changes clear it (D-08).
A full-snapshot check confirmed all 165 district keys, 107 postcode records and 250 town
records resolve against `prices.json` (325 unique premises, zero duplicate codes, zero
unresolved codes). `npm test` (183 tests) and `npm run build` (strict `tsc -b` + Vite) both
pass. No security issues: all data is bundled, no `fetch`, no `eval`, no
`dangerouslySetInnerHTML`, no secrets, and React escapes the premise/address text and
attribute values.

Two defects were found: one cancellation-semantics bug in the Settings host and one brittle
test assertion. Note for downstream work: the captured `selectedCodes` are still inert —
`App.tsx` prices the basket with `districtCatalog` and never reads them — which is expected
for v1 (BASKET-01 is Phase 4), but it means the UI currently offers a selection with no
visible effect on prices.

## Narrative Findings (AI reviewer)

The findings below are from direct review of the scoped files.

## Warnings

### WR-01: Cancelling a Settings area change discards the shop selection irreversibly

**File:** `src/components/Settings.tsx:82-86`, `src/components/Settings.tsx:97-105`,
`src/components/Settings.tsx:194`, `src/App.tsx:30`

**Issue:** `selectArea()` calls `onSelectionChange([])` **immediately** when the user picks a
new area in the draft. The selection is not draft state — it is owned by `App` (`App.tsx:30`).
When the user submits, the confirm dialog opens, but `onCancel={() => setPending(null)}`
(`Settings.tsx:194`) only drops the pending *profile*; it never restores the selection. So a
user who has selected shops, then changes area and clicks "Cancel" (or presses Escape) ends
up with the **original area but an empty selection**, and must re-select everything. The same
loss occurs when a user simply re-clicks the area they already have selected (the picker keeps
that row clickable with `aria-selected="true"`), even though no area actually changed. This
is a real side effect of an operation the UI presents as cancelled/no-op. The UI-SPEC's
"clears the draft selection" wording implies the selection belongs to the draft and would be
revertible; with the selection lifted to `App`, cancellation cannot restore it.

**Fix:** Snapshot the pre-change selection and restore it on cancel/confirm dismissal, e.g.:

```tsx
const priorSelection = useRef<number[] | null>(null);

const selectArea = (next: SelectedArea): void => {
  if (priorSelection.current === null) priorSelection.current = selectedCodes;
  update({ area: next, state: next.state, district: next.district });
  onSelectionChange([]);
};

const cancel = (): void => {
  if (priorSelection.current !== null) {
    onSelectionChange(priorSelection.current);
    priorSelection.current = null;
  }
  setPending(null);
};

const confirm = (): void => {
  if (pending === null) return;
  priorSelection.current = null;
  onChange(pending);
  setPending(null);
};

// ... <Dialog onCancel={cancel} onConfirm={confirm} />
```

Alternatively, defer `onSelectionChange([])` to `confirm()` and key the displayed selection
to the draft area. Add a `settings` test that changes area → Save → Cancel and asserts the
selection callback is restored.

## Info

### IN-01: Brittle JSON-substring assertion in the ephemerality test

**File:** `tests/app.test.tsx:208-209`

**Issue:** `expect(JSON.stringify(state)).not.toMatch(/selectedCodes|"shops"/)` asserts on the
serialized payload rather than on its shape. Any bundled premise name, address or item string
containing "shops" would make this test fail after a routine `refresh-data` run even though
the storage shape is correct; the term `selectedCodes` could also appear in a future unrelated
string value. The explicit assertions that follow (`Object.keys(state)` /
`Object.keys(state.profile)` and `not.toHaveProperty(...)` at lines 201-211) already prove the
contract without this fragility.

**Fix:** Delete the regex assertion and rely on the key-set and property assertions, or
recursively collect object keys and compare them to an allowlist if a nested check is wanted.

---

_Reviewed: 2026-11-27T16:35:00Z_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: standard_
