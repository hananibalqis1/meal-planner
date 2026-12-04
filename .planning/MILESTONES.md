# Milestones

## v1.0 MVP (Shipped: 2026-12-04)

**Phases completed:** 5 phases, 36 plans, 82 tasks

**Key accomplishments:**
- Pure build-time address parser and area-index derivation emitting a keyed `areas.json` artifact, plus the additive `AreaIndex` contract Phase 2 consumes
- Full multi-signal postcode parser rejecting lot/box/company identifiers, paired with a byte-identical, byte-gated area-index CLI that can rebuild from a committed snapshot
- Committed `areas.json` derived from the 325-shop snapshot with 165 district fallbacks, plus data-wide invariants proving reachability, tuple keys and no phantom postcodes
- Offline `01000` postcode search to a labeled Perlis / Kangar picker row, persisted as a version-2 Profile with a lossless v1→v2 area migration
- Ranked offline postcode/town/district search with all 165 districts reachable under an 8-row cap, plus an accessible picker with labeled fallback rows and keyboard selection
- Settings now hosts the same offline area picker as Onboarding with an area-key-aware regeneration dialog, and version-2 profiles restore the chosen area and derived location across reloads
- Premise-code shop resolution plus an inline accessible store chooser wired through Onboarding, with selection kept ephemeral in App state
- Ten-case Vitest contract suite for the inline store chooser plus plain-CSS capped-scroll rows, selected tint and focus rings built only from approved tokens
- Settings hosts the same premise-code store chooser with draft-aware selection reset, backed by App-level tests proving the selection never enters the version-2 localStorage schema or survives a reload
- Enter in the Grocery area search is intercepted at the shared AreaPicker input, so implicit form submission can no longer end onboarding and drop the user's context; both hosts inherit the guard with no host, storage or data changes
- Pure titleCaseLabel formatter applied to chooser, shopping list, accessible names, clipboard and area-picker town rows while generated snapshots and persisted labels stay verbatim
- Semantic seven-row weekly meal table with four column-aligned meal slots, a sticky day column and an intact cheat-day row, closing UAT gap G-03-4
- Visible 'Search by postcode or town' capability with a postcode/town placeholder and a demoted leading-zero tip, locked by DOM-order regression tests and the Phase 2 copy contract
- Single display-boundary comma normalizer in `titleCaseLabel` fixes visual, accessible and clipboard text across all three surfaces while leaving the generated snapshot and storage verbatim
- Shop chooser now appears only after explicit area entry, with one derived select-all/clear toggle whose label, aria-pressed and click payload agree
- Sticky Day header, timed meal-slot labels, a derived selected cheat CTA, a concise kcal cell and a self-explanatory roll-up legend — all five G-03-9 presentation gaps closed without changing domain math
- Chooser now labels rows as unselected options and discloses the up-to-2-per-area offline snapshot, with an explanatory empty state and DATA-03 targeted expansion deferred to v2
- Removed the two-premises-per-district cap by re-serializing prices as a global catalog plus [index, sen] pairs and inflating them to PriceData at module load, keeping all 201 tests and the offline build green
- Confirmed all eleven test suites derive fixtures from the decoded priceData export (already applied in plan 12's deviation) with 201 tests and the strict build green, and no domain test reads the compact artifact directly
- Refreshed the offline snapshot to all 2,137 priced premises in compact columnar JSON under the unchanged 2 MiB gate, removed the two-shop chooser story, and recorded the user override in the planning docs
- Single 'Search your grocery area' title with capability and examples only in the placeholder, no default empty state, and towns ranked ahead of postcodes
- Both pressed button affordances now use #1b5e20 on #f1f8e9 (7.25:1) with a computed-ratio regression guard, one aria-pressed style hook and a recorded Phase 3 accessibility contract
- Seven priceable fruit/yogurt/milk/oats suppers at 114-143 kcal replace the rice-and-protein templates, pinned by an allowlist and 160 kcal data invariant with SUPPER_CAP and plan.ts unchanged
- Four-argument `buildBasket` restricted to ticked premise codes, a render-derived basket in App, and named tests proving one shop's subtotal equals a non-zero grand total
- Reachable D-02 selected-source averages for strict ticked subsets, exact estimate labels in DOM and clipboard, and a neutral label for unknown sources — with the locked arithmetic intact
- STATE_VERSION-backed persistence plus App-level proof that shop toggles write nothing, regeneration preserves meals/cheat/kcal, and area changes clear stale selection
- Exact-copy empty/error states and an approved-typography basket summary with a long-text wrapping backstop, pinned by named component tests
- Start my plan is gated on an explicitly chosen area with a role=status prompt and a "Choose your area" disabled label, under the recorded amend-area-only ruling
- The summary "Estimated: RM 0.00" figure and its note are now hidden on screen and in clipboard text when the basket has no estimated lines, under the recorded amend-hide-zero-estimate ruling
- The basket table now pins its Item column with th[scope=row] rowheaders inside a .basket-table-scroll wrapper at a 44rem min-width, preserving the #f1f8e9 estimated-row tint and text-first label
- The basket Item column now wraps inside a deliberate 10rem pinned width so the price columns are reachable with a short sideways scroll at 375px, while nowrap stays scoped to thead cells and the 44rem min-width, sticky order and #f1f8e9 tint are unchanged
- The recorded `amend-short-estimated-label` ruling replaced the three long provenance strings with one short text-first "estimated" label on both screen and clipboard, with exact dated AM-04-05 amendments in UI-SPEC and CONTEXT
- Wave 0 guard scaffold: zero-network source+spy harness, exact 2 MiB dist/SW freshness gate, and six intentionally RED chooser attribution matchers
- Provenance footers on both shop choosers plus a committed-data offline tracer proving one area, one shop and one priced basket with zero network calls
- Full invariant guard set: 165-district reachability, four-screen attribution, dual 2 MiB byte gates and a zero-network sweep across every data-bearing screen
- Release gate signed off from one green command chain, with four browser-only checks handed off as explicit end-of-phase human verifications

**Closeout type:** `override_closeout`
**Known verification overrides:** 19 newly acknowledged (17 diagnosed debug notes via audit CLI, 2 Phase 4 table warnings edited directly), 0 carried forward from a prior close (see STATE.md Deferred Items). Phases 1–4 had stale verification fingerprints after later edits; their VERIFICATION.md reports remained `passed` and the full 264-test suite was green, so the user explicitly authorized proceeding.
**Milestone audit:** `tech_debt` — 9/9 requirements, 5/5 phases, 9/9 cross-phase links, 4/4 E2E flows. Accepted non-blocking debt and the full closeout record are in `milestones/v1.0-MILESTONE-AUDIT.md`.

---
