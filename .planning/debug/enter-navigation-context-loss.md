---
status: diagnosed
trigger: "Enter on area query navigates away from form. After typing a grocery area query and pressing Enter, the app navigates to the dashboard/meal-plan summary, losing the user's context with no way to go back to the form they were filling."
created: 2026-11-30T00:00:00.000Z
updated: 2026-11-30T00:00:00.000Z
audit_acknowledged:
  milestone: v1.0
  at: 2026-12-03
  status: diagnosed
---

## Current Focus

hypothesis: "The Grocery area search <input> in AreaPicker has no onKeyDown/preventDefault. Because AreaPicker is rendered inside the <form> in Onboarding (and Settings), pressing Enter in that text input triggers the browser's implicit form submission. The form's onSubmit calls onComplete(profile) -> App.start() -> persist(), which sets AppState; App then renders the Dashboard/WeekPlan/ShoppingList/Settings instead of Onboarding. There is no back affordance because the state transition is one-way (persisted state removes the onboarding branch)."
test: "Grep all onKeyDown handlers and <form>/<input> declarations in src; confirm the Enter handler is attached only to result rows, never the search input; confirm the form submit path flips App from onboarding to dashboard."
expecting: "Enter on the search input is not intercepted and bubbles to implicit form submit; Enter on a focused result row is intercepted (preventDefault) and only selects."
next_action: "Grep onKeyDown/form/input across src and the component tests to confirm no input-level Enter handling and no regression test covering Enter on the Grocery area search input."

## Symptoms

expected: "Pressing Enter in the Grocery area search should keep the user in the form (or select a highlighted result) without submitting the form and navigating away; the user should be able to continue filling the form and go back if needed."
actual: "User reported: 'after entering a query in the Grocery area and click enter, i lose context on what i chose previously. it directs bring me to a different page automatically (where it shows the summary of bmi and the meal planner etc). since i feel lost with the changes of context, i wanted to go to previous page where i fill in the input just now but there's no going back. i feel so much confused'"
errors: "None reported"
reproduction: "Test 4 in .planning/phases/03-area-shop-list-store-chooser/03-UAT.md — fresh app, type a query in Grocery area, press Enter. Observed during Phase 3 UAT."
started: "Discovered during UAT of Phase 3 (2026-11-27)"

## Eliminated

(none yet)

## Evidence

- timestamp: 2026-11-30T00:00:00Z
  checked: "src/components/AreaPicker.tsx lines 51-59, 65-71, 92-100"
  found: "An onRowKeyDown handler calls event.preventDefault() on Enter, but it is attached ONLY to result <div role='option'> rows (line 99). The search <input id='area-search'> (lines 65-71) has only value + onChange and NO onKeyDown handler."
  implication: "Enter pressed while typing in the search input is not intercepted; it reaches the browser's default implicit form submission."

- timestamp: 2026-11-30T00:00:00Z
  checked: "src/components/Onboarding.tsx lines 105, 140, 160; src/components/Settings.tsx lines 112, 146, 168"
  found: "AreaPicker is rendered INSIDE a <form onSubmit={submit}> in both hosts. Each form has a <button type='submit'> (Onboarding 'Start my plan', Settings 'Save settings')."
  implication: "The form has a default submit button, satisfying the HTML implicit-submission condition: Enter in any text field descendant of the form submits it."

- timestamp: 2026-11-30T00:00:00Z
  checked: "src/components/Onboarding.tsx lines 92-102; src/App.tsx lines 43-52, 88-96"
  found: "submit() calls onComplete(profile) -> App.start() -> persist() which sets AppState; App.tsx then takes the `if (!state) return <Onboarding/>` false branch and renders Dashboard + WeekPlanView + ShoppingList + Settings."
  implication: "This is exactly the reported navigation to the BMI/meal-plan summary. The user's typed/selected context is lost because a successful submit ends onboarding."

- timestamp: 2026-11-30T00:00:00Z
  checked: "src/App.tsx state model"
  found: "No back/edit affordance returns to the onboarding form once state exists: persistence is the only transition into the dashboard view, and there is no 'back to form' control."
  implication: "Explains 'no going back' — the state machine has no reverse edge from persisted state to the onboarding form."

- timestamp: 2026-11-30T00:00:00Z
  checked: "Grep of onKeyDown|<form|<input|type=submit across src/**/*.tsx"
  found: "AreaPicker has exactly one onKeyDown (line 99), on the result row; the search input (line 65) has none. Both host forms have onSubmit + a type=submit button (Onboarding 105/160, Settings 112/168)."
  implication: "Confirms the gap is specific to the search input: only the result-row path intercepts Enter; the typing path does not."

- timestamp: 2026-11-30T00:00:00Z
  checked: "tests/areapicker.test.tsx:78-89 and tests/onboarding.test.tsx:33,54,71"
  found: "The only Enter test focuses a result row first (row.focus(); user.keyboard('{Enter}')). AreaPicker is rendered standalone (no <form> ancestor), and Onboarding tests submit only by clicking 'Start my plan'. No test presses Enter while focus is in the Grocery area search input."
  implication: "Why not caught: the implicit-submit behavior requires a <form> ancestor with a submit button, which the standalone AreaPicker test lacks; the integration test never exercises Enter in the search field."

## Resolution

root_cause: "Implicit form submission: the Grocery area search <input> in AreaPicker.tsx:65-71 has no onKeyDown/preventDefault, and AreaPicker is rendered inside the <form onSubmit={submit}> in Onboarding.tsx:105/140 (and Settings.tsx:112/146) whose submit buttons are Onboarding.tsx:160 / Settings.tsx:168. Pressing Enter while typing in that text input therefore triggers the form's submit handler (Onboarding.tsx:92-102) -> onComplete -> App.start (App.tsx:43-52) -> persist() sets AppState, so App.tsx:88-96 swaps the onboarding form for Dashboard/WeekPlan/ShoppingList/Settings. The Enter guard that exists (AreaPicker.tsx:51-59) is wired only to result rows (line 99), never the search input. No back/edit affordance exists because persisting state removes the onboarding branch — a one-way transition."

fix: ""
verification: ""
files_changed: []
