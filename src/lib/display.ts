/**
 * Display-boundary title casing for PriceCatcher-sourced labels.
 *
 * Generated snapshots, `searchAreas()` results and persisted `SelectedArea.label`
 * values stay verbatim — only the text rendered to the user is transformed. In
 * the locked UI decisions "verbatim" means value fidelity with no injected
 * markup (README.md, 03-UI-SPEC.md, Phase 1 D-08), not a lock on uppercase
 * lettering: React text interpolation supplies the casing, never an HTML string.
 *
 * A comma (with any following whitespace) becomes exactly one comma and one
 * space, including on values with no uppercase ASCII letter. Otherwise every
 * maximal run of letters/digits is lowercased with only its first character
 * capitalised; all other separators — digits, hyphens and repeated spaces not
 * after a comma — survive unchanged. Numeric postcodes, pack units and
 * already-normal copy without commas stay byte-for-byte no-ops. The transform
 * is deterministic and idempotent.
 */
const normalizeCommaSpacing = (value: string): string => value.replace(/,\s*/g, ', ');

export function titleCaseLabel(value: string): string {
  const normalized = normalizeCommaSpacing(value);
  if (normalized === '' || !/[A-Z]/.test(normalized)) return normalized;
  return normalized.replace(/[A-Za-z0-9]+/g, word =>
    word.charAt(0).toUpperCase() + word.slice(1).toLowerCase(),
  );
}
