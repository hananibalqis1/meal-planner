---
status: diagnosed
trigger: "G-03-12 and part of G-03-13 — WCAG contrast failures on buttons. 'Clear all selection' toggle button has white text on light background (unreadable); disabled cheat-day quick-log buttons also fail WCAG contrast."
created: 2026-11-30T00:00:00Z
updated: 2026-11-30T17:15:00Z
audit_acknowledged:
  milestone: v1.0
  at: 2026-12-03
  status: diagnosed
---

## Current Focus

bug_class: "Bohrbug — deterministic CSS cascade, 100% reproducible in any browser at the pressed state"
hypothesis: "Both failing states share one mechanism: a pressed-state CSS rule swaps the button background to the light surface token #f1f8e9 but leaves the base rule's `color: #ffffff` intact, producing white-on-light at ~1.09:1."
test: "Computed WCAG 2.x contrast ratios from the exact hex pairs in styles.css and mapped the JSX aria-pressed derivation that activates each rule."
expecting: "Ratios <4.5:1 on pressed toggle and pressed quick-log bucket; ≥4.5:1 on default/hover states."
next_action: "Return ROOT CAUSE FOUND (diagnose-only mode); no source edits."

## Symptoms

expected: All button text meets WCAG AA contrast (≥4.5:1 for normal text) in every state — enabled, pressed/active, and disabled.
actual: User reported white text on light background for "Clear all selection"; disabled cheat buttons also fail WCAG.
errors: None reported
reproduction: UAT gaps G-03-12 (Test 9) and G-03-13 (Test 11)
started: Discovered during final UAT round

## Eliminated

- hypothesis: "The base/default button style itself is non-compliant."
  evidence: "Base `button` is #ffffff on #1b5e20 → 7.87:1; hover #ffffff on #2e7d32 → 5.13:1. Both pass AA. Only the pressed override fails."
  timestamp: 2026-11-30T17:15:00Z
- hypothesis: "A native `disabled` attribute / `:disabled` rule causes the quick-log failure."
  evidence: "Repo-wide grep of src/, tests/, index.html found `disabled` only inside the Dialog focus-trap selector string (Dialog.tsx:14-15). No button has a disabled attribute and styles.css has no `:disabled` rule. The unreadable quick-log button is the pressed/selected bucket (light tint reads visually as 'disabled')."
  timestamp: 2026-11-30T17:15:00Z
- hypothesis: "Hover rescues the pressed state because `button:hover` sets a dark green background."
  evidence: "Specificity: `.store-chooser__actions button[aria-pressed='true']` and `.cheat-buckets button[aria-pressed='true']` are (0,2,1); `button:hover` is (0,1,1). The pressed rule wins, so #f1f8e9 persists on hover."
  timestamp: 2026-11-30T17:15:00Z

## Evidence

- timestamp: 2026-11-30T17:15:00Z
  checked: "src/styles.css:172-185 (base button + hover)"
  found: "`button { background: #1b5e20; color: #ffffff }`; `button:hover { background: #2e7d32 }`; no colour override for the text in any state."
  implication: "White text is inherited by every button state unless a later rule explicitly sets `color`."
- timestamp: 2026-11-30T17:15:00Z
  checked: "src/styles.css:249-256 + src/components/StoreChooser.tsx:36-38,64-72"
  found: "`.store-chooser__actions button[aria-pressed='true'] { border-color: #1b5e20; background: #f1f8e9; }` — no `color`. StoreChooser derives `allSelected` → label 'Clear all selection' and `aria-pressed={true}`, activating exactly this rule."
  implication: "G-03-12 root cause located: #ffffff on #f1f8e9."
- timestamp: 2026-11-30T17:15:00Z
  checked: "src/styles.css:332-341 + src/components/WeekPlan.tsx:115-120,176-188"
  found: "`.cheat-buckets button[aria-pressed='true'] { border: 2px solid #1b5e20; background: #f1f8e9; }` — no `color`. WeekPlan derives `activeBucket` from `loggedKcal` and sets `aria-pressed` on the matching quick-log bucket (plus a `cheat-bucket--selected` class that has NO matching CSS rule)."
  implication: "G-03-13 contrast root cause is the same cascade issue as G-03-12, not a distinct disabled-state bug."
- timestamp: 2026-11-30T17:15:00Z
  checked: "WCAG 2.x relative-luminance math on the exact hex pairs"
  found: "#ffffff on #f1f8e9 = 1.09:1 (FAIL, need 4.5:1); #ffffff on #1b5e20 = 7.87:1 (PASS); #ffffff on #2e7d32 = 5.13:1 (PASS); #1b5e20 on #f1f8e9 = 7.25:1 (PASS); #436b47 on #f1f8e9 = 5.64:1 (PASS); #1b5e20 on #e8f5e9 = 7.00:1 (PASS); #1b5e20 on #c8e6c9 = 5.85:1 (PASS)."
  implication: "Adding `color: #1b5e20` (or the existing muted token #436b47) to both pressed rules fixes both gaps without introducing new palette values."
- timestamp: 2026-11-30T17:15:00Z
  checked: ".planning/phases/03-area-shop-list-store-chooser/03-UI-SPEC.md:64-74"
  found: "Locked palette: #e8f5e9 dominant, #ffffff surface, #1b5e20 accent, #ff8f00 focus; #f1f8e9 is the approved selected-row surface shade."
  implication: "Fix must be a colour-pair change using existing tokens, not a new colour or a redesign of the pressed affordance."
- timestamp: 2026-11-30T17:15:00Z
  checked: "Branching check (code / config / environment / data) and AND-gate"
  found: "code = cascade override missing `color` (CONFIRMED); config = no theme/token config (ELIMINATED); environment = pure CSS, browser-independent (ELIMINATED); data = state derivation only selects which rule applies, colours are static (ELIMINATED). AND-gate: no — one condition (pressed rule applies) is sufficient; both UI sites merely reuse the same defective rule pattern."
  implication: "Single root cause with two call sites; no multi-condition coincidence required."

## Resolution

root_cause: "A CSS cascade omission shared by two pressed-state rules: styles.css:253-256 (`.store-chooser__actions button[aria-pressed='true']`) and styles.css:338-341 (`.cheat-buckets button[aria-pressed='true']`) override `background` to the light surface token #f1f8e9 and `border-color`/`border`, but never override `color`, so the base rule's `color: #ffffff` (styles.css:177) persists. The resulting pair #ffffff on #f1f8e9 has a WCAG contrast ratio of 1.09:1 versus the required 4.5:1. StoreChooser.tsx:36-38,64-72 activates the first rule when all shops are selected (label 'Clear all selection'); WeekPlan.tsx:115-120,176-188 activates the second for the quick-log bucket matching `loggedKcal` (the UAT's 'disabled' button — there is no actual `disabled` attribute in the codebase). Default (#ffffff on #1b5e20 = 7.87:1) and hover (#ffffff on #2e7d32 = 5.13:1) states pass."
fix: "DIAGNOSE-ONLY — no source changes made. Direction: add `color: #1b5e20;` to both `[aria-pressed='true']` rules (7.25:1 on #f1f8e9) — or `color: #436b47;` (5.64:1) if the UI-SPEC accent reservation is held strictly. This preserves the existing palette and the tint-based pressed affordance. If a genuine disabled state is later added, define an explicit `button:disabled` pair such as #1b5e20 on #e8f5e9 (7.00:1), never grey-on-grey or opacity-based dimming; WCAG 1.4.3 formally exempts inactive controls, but the UAT requires the informational label to stay legible."
verification: "Not applicable in diagnose-only mode. Regression guard recommendation: add a test that computes the contrast ratio of the pressed-state foreground/background tokens (jsdom does not compute stylesheet cascade) so both call sites are pinned to >=4.5:1."
files_changed: []
