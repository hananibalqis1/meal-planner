/**
 * Display-boundary title casing for PriceCatcher-sourced labels.
 *
 * Generated snapshots, `searchAreas()` results and persisted `SelectedArea.label`
 * values stay verbatim — only the text rendered to the user is transformed. In
 * the locked UI decisions "verbatim" means value fidelity with no injected
 * markup (README.md, 03-UI-SPEC.md, Phase 1 D-08), not a lock on uppercase
 * lettering: React text interpolation supplies the casing, never an HTML string.
 *
 * A value with no uppercase ASCII letter is returned unchanged, so numeric
 * postcodes, pack units and already-normal copy are byte-for-byte no-ops.
 * Otherwise every maximal run of letters/digits is lowercased with only its
 * first character capitalised; all separators survive exactly. The transform
 * is deterministic and idempotent.
 */
export function titleCaseLabel(value: string): string {
  if (value === '' || !/[A-Z]/.test(value)) return value;
  return value.replace(/[A-Za-z0-9]+/g, word =>
    word.charAt(0).toUpperCase() + word.slice(1).toLowerCase(),
  );
}
