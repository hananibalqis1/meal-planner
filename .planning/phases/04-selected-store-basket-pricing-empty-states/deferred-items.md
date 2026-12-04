# Deferred Items — Phase 04

| Category | Item | Status | Found in | Reason |
|----------|------|--------|----------|--------|
| Test warning | React duplicate-key warning (`1964-oats`) emitted by `tests/shoppinglist.test.tsx` when a fixture gives one store two lines with the same `itemCode` + `ingredient` | resolved | Full-suite baseline `npm test` (2026-12-02), observed before and after 04-01 changes | Out of scope for 04-01: the warning originates in a `tests/shoppinglist.test.tsx` fixture and the row-key in `src/components/ShoppingList.tsx` belongs to the presentation plan (04-04). No test fails; no 04-01 change introduced it. Accepted as known tech debt at v1.0 milestone close — not code-fixed. |
| Build warning | Vite chunk-size warning for the ~1.8 MB bundle that embeds the committed price snapshot | resolved | Full-suite baseline `npm run build` (2026-12-02) | Pre-existing and intrinsic to the offline snapshot; the 2 MiB combined data gate is enforced separately and unchanged. Accepted as known tech debt at v1.0 milestone close — not code-fixed. |
