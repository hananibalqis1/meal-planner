# Phase 1: Build-Time Area Index Pipeline - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-11-27
**Phase:** 1-build-time-area-index-pipeline
**Areas discussed:** Postcode validation, Town extraction

---

## Postcode validation

| Option | Description | Selected |
|--------|-------------|----------|
| Score all candidates with multiple signals | Use state-prefix sets, town adjacency and position; reject LOT/PTD/PT/TB markers | ✓ |
| Prefix table only | Accept a token if its prefix matches the shop's state | |
| Permissive with a low-confidence label | Index every 5-digit token but flag uncertain ones | |

**User's choice:** Score all candidates with multiple signals.
**Notes:** Research cited 147 addresses with a 5-digit run, ~20 lot identifiers and cross-border 68xxx prefixes.

## Postcode candidate conflicts

| Option | Description | Selected |
|--------|-------------|----------|
| Last plausible token adjacent to a town | Prefer the candidate nearest a locality name near the end of the address | ✓ |
| Token whose prefix matches the state | Use state prefix as tie-breaker | |
| Index both tokens | Keep both as searchable entries | |

**User's choice:** Last plausible token adjacent to a town.

## Prefix mismatch

| Option | Description | Selected |
|--------|-------------|----------|
| Keep the postcode, trust state/district | Record postcode; source state/district stays authoritative context | ✓ |
| Reject the postcode and fall back to district | Strict prefix matching | |
| Infer the state from the postcode prefix | Prefix overrides source data | |

**User's choice:** Keep the postcode, trust state/district.

## Leading zeros

| Option | Description | Selected |
|--------|-------------|----------|
| String everywhere; pad numeric input | Keep 5-char strings; pad 1–5 digit queries with `padStart(5,'0')` | ✓ |
| Store as numbers, format for display | Smaller JSON but lossy | |
| Exact 5-digit strings only | No normalization | |

**User's choice:** String everywhere; pad numeric input.

---

## Town extraction

| Option | Description | Selected |
|--------|-------------|----------|
| Token adjacent to the postcode | Locality immediately after/before the validated postcode | ✓ |
| Last uppercase token before the state | Handles no-postcode addresses but may pick a street | |
| Every plausible capitalized token | Broad recall, noisy results | |

**User's choice:** Token adjacent to the postcode.

## Towns without a postcode

| Option | Description | Selected |
|--------|-------------|----------|
| Last locality token before state, excluding street markers | Stop-list for JALAN/LOT/TAMAN/NO | ✓ |
| Use the district as the town | Simple but coarse | |
| No town entry | Reachable only via district fallback | |

**User's choice:** Last locality token before state, excluding street markers.

## Town keys

| Option | Description | Selected |
|--------|-------------|----------|
| (normalized town, state, district) tuple | Stable composite key with full context | ✓ |
| Town + state only | Collapses same-named towns in one state | |
| Town name only | UI must disambiguate every result | |

**User's choice:** (normalized town, state, district) tuple.

## Town display

| Option | Description | Selected |
|--------|-------------|----------|
| Normalize for matching, keep raw for display | Normalized key plus original token | ✓ |
| Store only normalized uppercase | Smallest index, uniform labels | |
| Store raw only, normalize at query time | Recomputes normalization every search | |

**User's choice:** Normalize for matching, keep raw for display.

---

## the agent's Discretion

Index record shape, stable key formatting, shop coverage per area and the exact size-gate threshold were offered but not discussed; planner has discretion within locked constraints.

## Deferred Ideas

None.
