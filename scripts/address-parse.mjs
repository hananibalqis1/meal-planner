/**
 * Pure build-time parser for PriceCatcher free-text addresses.
 *
 * Deliberately thin in this Walking Skeleton: scan standalone 5-digit runs,
 * reject runs immediately preceded by a lot/identifier marker (D-01), then
 * prefer the last town-adjacent survivor (D-02). Postcodes stay 5-character
 * strings (D-04); an untrustworthy address fails soft with `postcode: null`
 * rather than guessing. No fs, no fetch — all I/O lives in refresh-data.mjs.
 */
const STANDALONE_FIVE = /\b\d{5}\b/g;
const IDENTIFIER_MARKER = /^(?:LOT|PTD|PT|TB)\b\.?$/i;
const TOWN_WORD = /^[A-Za-z][A-Za-z'.-]*$/;

// Trailing locality suffixes are context, not part of the town label (D-05).
const STATE_TAIL = new Set([
  'JOHOR', 'KEDAH', 'DARUL', 'AMAN', 'KELANTAN', 'MELAKA', 'NEGERI',
  'SEMBILAN', 'PAHANG', 'PERAK', 'PERLIS', 'SELANGOR', 'TERENGGANU',
  'LABUAN', 'WP', 'WILAYAH', 'PERSEKUTUAN',
]);

/** Previous whitespace-delimited token, with trailing punctuation removed. */
function tokenBefore(text, index) {
  const before = text.slice(0, index).trim();
  const match = /(?:^|\s)([^\s]+)$/.exec(before);
  return match ? match[1].replace(/[.,;:]+$/, '') : '';
}

/** Town words after a postcode, up to the next comma (D-05). */
function townAfter(text, index) {
  const segment = (text.slice(index + 5).split(',')[0] ?? '').trim();
  const tokens = segment.split(/\s+/).filter(Boolean);
  while (tokens.length > 0) {
    const tail = tokens[tokens.length - 1].replace(/[.,;:]+$/, '').toUpperCase();
    if (!STATE_TAIL.has(tail)) break;
    tokens.pop();
  }
  const words = [];
  for (const token of tokens) {
    if (!TOWN_WORD.test(token)) break;
    words.push(token.replace(/[.,;:]+$/, ''));
  }
  return words.length > 0 ? words.join(' ') : null;
}

/** NFKD-folded, case-folded, whitespace-collapsed matching key (D-08). */
export function normalizeTown(raw) {
  return String(raw ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** Numeric query -> 5-character string; 01000 round-trips (D-04). */
export function normalizePostcodeQuery(value) {
  const text = String(value ?? '').trim();
  if (!/^\d{1,5}$/.test(text)) return null;
  return text.padStart(5, '0');
}

/**
 * Extract one postcode and its town from an address.
 *
 * `state` is accepted for the caller's convenience; the soft state-prefix
 * signal is locked for the full parser in Plan 02 and is intentionally not
 * used here. Returns nulls when no trustworthy candidate survives.
 */
export function parseAddress(address, state) {
  void state;
  const text = String(address ?? '');
  STANDALONE_FIVE.lastIndex = 0;
  const candidates = [];
  let match;
  while ((match = STANDALONE_FIVE.exec(text)) !== null) {
    if (IDENTIFIER_MARKER.test(tokenBefore(text, match.index))) continue;
    const townRaw = townAfter(text, match.index);
    candidates.push({ postcode: match[0], townRaw, hasTown: townRaw !== null });
  }
  const withTown = candidates.filter((candidate) => candidate.hasTown);
  const chosen = withTown.length > 0
    ? withTown[withTown.length - 1]
    : candidates[candidates.length - 1];
  if (!chosen) return { postcode: null, townRaw: null, townNormalized: null };
  return {
    postcode: chosen.postcode,
    townRaw: chosen.townRaw,
    townNormalized: chosen.townRaw ? normalizeTown(chosen.townRaw) : null,
  };
}
