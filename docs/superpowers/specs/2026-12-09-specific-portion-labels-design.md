# Specific Portion Labels Design

## Intent

Replace vague household fallbacks such as “a small portion of chicken breast”
with useful physical descriptions users can act on while cooking.

## Design

Extend the display-only measurement metadata with ingredient-specific labels:

- chicken breast: `1 palm-sized piece`
- chicken thigh: `1 chicken thigh`
- fish: `1 fish fillet`
- prawns: `a handful of prawns`
- tofu: `2–3 slices tofu`

Countable produce continues using labels such as `1 medium banana` and
`1 medium potato`. “Small” will not be shown as a size label. Existing cups,
spoons, and eggs remain unchanged. Gram calculations remain internal.

## Guardrails

- Keep all calorie, scaling, and shopping calculations unchanged.
- Keep the panel free of gram text.
- Use explicit labels for known irregular ingredients.
- Retain a non-gram fallback for unknown ingredients.
