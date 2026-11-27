---
schema_version: 1
open_count: 0
waived_count: 0
fixed_count: 1
total_count: 1
last_updated: 2026-11-27T07:04:41.390Z
---

# Broken Windows Ledger

> Cross-phase defect register. With `workflow.windows_enforce` enabled, `/gsd-ship` blocks while `open_count > 0`.
> Waive with `gsd-tools windows waive <id> "<reason>"` (reason required).
> Mark fixed with `gsd-tools windows fixed <id>`.

| id | phase | kind | file | line | description | status | reason | recorded_at | resolved_at |
|----|-------|------|------|------|-------------|--------|--------|-------------|-------------|
| 1 | 02 | todo | src/lib/areas.ts | 80 | Ranked town/district search branches deferred to plan 02-02; tracer wires only the exact-postcode branch | fixed |  | 2026-11-27T06:55:59.078Z | 2026-11-27T07:04:41.390Z |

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
  }
]
````
