---
schema_version: 1
open_count: 2
waived_count: 0
fixed_count: 1
total_count: 3
last_updated: 2026-12-02T06:31:57.470Z
---

# Broken Windows Ledger

> Cross-phase defect register. With `workflow.windows_enforce` enabled, `/gsd-ship` blocks while `open_count > 0`.
> Waive with `gsd-tools windows waive <id> "<reason>"` (reason required).
> Mark fixed with `gsd-tools windows fixed <id>`.

| id | phase | kind | file | line | description | status | reason | recorded_at | resolved_at |
|----|-------|------|------|------|-------------|--------|--------|-------------|-------------|
| 1 | 02 | todo | src/lib/areas.ts | 80 | Ranked town/district search branches deferred to plan 02-02; tracer wires only the exact-postcode branch | fixed |  | 2026-11-27T06:55:59.078Z | 2026-11-27T07:04:41.390Z |
| 2 | 03 | deviation |  |  | 03-01: updated eight existing Onboarding test renders to supply new required selectedCodes/onSelectionChange props so strict tsc -b stays green | open |  | 2026-11-27T08:09:26.947Z |  |
| 3 | 04 | unrun-verify | src/components/ShoppingList.tsx |  | Held-out 375px visual backstop: narrow-width table containment and long-label wrapping require human check at end of phase | open |  | 2026-12-02T06:31:57.470Z |  |

````json
[
  {
    "id": 1,
    "kind": "todo",
    "phase": "02",
    "file": "src/lib/areas.ts",
    "line": 80,
    "description": "Ranked town/district search branches deferred to plan 02-02; tracer wires only the exact-postcode branch",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-11-27T06:55:59.078Z",
    "resolved_at": "2026-11-27T07:04:41.390Z",
    "milestone": null
  },
  {
    "id": 2,
    "kind": "deviation",
    "phase": "03",
    "file": "",
    "line": null,
    "description": "03-01: updated eight existing Onboarding test renders to supply new required selectedCodes/onSelectionChange props so strict tsc -b stays green",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-11-27T08:09:26.947Z",
    "resolved_at": null,
    "milestone": null
  },
  {
    "id": 3,
    "kind": "unrun-verify",
    "phase": "04",
    "file": "src/components/ShoppingList.tsx",
    "line": null,
    "description": "Held-out 375px visual backstop: narrow-width table containment and long-label wrapping require human check at end of phase",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-12-02T06:31:57.470Z",
    "resolved_at": null,
    "milestone": null
  }
]
````
