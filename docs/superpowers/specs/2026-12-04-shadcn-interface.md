# Meal Planner interface — approved design

Use locally bundled shadcn/ui components on the active Health Profile, Meal Planner, and Shopping List screens. Retain the green palette, existing navigation, domain calculations, and saved-state formats. Semantic color tokens, a shared spacing scale and visible keyboard focus apply across all three screens.

Use labelled health fields with inline errors, a compact header, and one primary action per screen. Keep the weekly meal matrix on desktop and day cards on phones. Confirm week replacement with an alert dialog that initially focuses Cancel. On Shopping, support keyboard area selection, explicitly labelled store choices, and text distinguishing complete totals from partial subtotals. Stack comparisons on phones.

**Approach:** Adopt only the shadcn registry primitives used by these screens. A CSS-only restyle would not supply the requested components; importing an entire UI kit would unnecessarily consume offline storage. Preserve the 2 MiB production size gate, printable shopping results, and offline reload.
