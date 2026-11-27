/**
 * Pure build-time parser for PriceCatcher free-text addresses.
 *
 * Scan standalone 5-digit runs, reject identifier-preceded runs (D-01, incl.
 * company-registration numbers), then choose the last plausible town-adjacent
 * survivor (D-02). State prefix is a soft score only — a cross-border prefix is
 * kept and the source state/district stays authoritative (D-03). Postcodes stay
 * 5-character strings (D-04); towns keep their raw label while the normalized
 * form is used for matching (D-05/D-08). With no validated postcode the last
 * locality before the state is used via a stop-list (D-06). Untrustworthy
 * addresses fail soft with `postcode: null` rather than guessing. No fs/fetch —
 * all I/O lives in refresh-data.mjs.
 */

// Module-level literal regex constants: never build a RegExp from address or
// query text (ASVS V5 / threat T-1-07).
const STANDALONE_FIVE = /\b\d{5}\b/g;
const IDENTIFIER_MARKER = /^(?:LOT|LOTUSS|PTD|PT|TB|NO|LEASE|BOX|CL|NT|LA|CO\.?\s*NO)\b\.?$/i;
const TOWN_WORD = /^[A-Za-z][A-Za-z'.-]*$/;

// Trailing locality suffixes are context, not part of the town label (D-05).
const STATE_TAIL = new Set([
  'JOHOR', 'KEDAH', 'DARUL', 'AMAN', 'KELANTAN', 'MELAKA', 'NEGERI',
  'SEMBILAN', 'PAHANG', 'PERAK', 'PERLIS', 'SELANGOR', 'TERENGGANU',
  'LABUAN', 'WP', 'WILAYAH', 'PERSEKUTUAN',
]);

// Fixed soft prefix table (D-03): agreement adds score, disagreement never
// rejects a candidate. Ranges are deliberately broad because postcode
// boundaries cross state borders; this is a signal, not an authority.
const STATE_PREFIX = {
  Perlis: ['01'],
  Kedah: ['05', '06', '07', '08', '09'],
  Kelantan: ['15', '16', '17', '18'],
  Terengganu: ['20', '21', '22', '23', '24', '50', '51', '52', '53', '54'],
  Pahang: ['25', '26', '27', '28', '29'],
  Perak: ['30', '31', '32', '33', '34', '35', '36'],
  Selangor: ['40', '41', '42', '43', '44', '45', '46', '47', '48', '49', '63', '64', '65', '66', '67', '68'],
  'W.P. Kuala Lumpur': ['50', '51', '52', '53', '54', '55', '56', '57', '58', '59', '60', '61', '62'],
  'W.P. Putrajaya': ['62'],
  'Negeri Sembilan': ['70', '71', '72', '73', '74'],
  Melaka: ['75', '76', '77', '78'],
  Johor: ['79', '80', '81', '82', '83', '86'],
  'W.P. Labuan': ['87'],
  Sabah: ['88', '89'],
  Sarawak: ['93', '94', '95', '96', '97', '98'],
};

// Street/identifier markers that can never be the fallback locality (D-06).
const FALLBACK_STOP = new Set([
  'LOT', 'LOTUSS', 'PTD', 'PT', 'TB', 'NO', 'LEASE', 'BOX', 'CL', 'NT', 'LA',
  'CO', 'JALAN', 'TAMAN', 'PERSIARAN',
]);

/** Previous whitespace-delimited token, with trailing punctuation removed. */
function tokenBefore(text, index) {
  const before = text.slice(0, index).trim();
  const match = /(?:^|\s)([^\s]+)$/.exec(before);
  return match ? match[1].replace(/[.,;:]+$/, '') : '';
}

/** Town words after a postcode, up to the next comma (D-05). */
function townAfter(text, index) {
  // A single comma/whitespace separator may sit between postcode and town
  // (e.g. `68100, BATU CAVES`), so skip exactly one leading separator.
  const rest = text.slice(index + 5).replace(/^\s*,\s*/, '');
  const segment = rest.split(',')[0]?.trim() ?? '';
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

/** Last locality segment before the state, ignoring street markers (D-06). */
function townFallback(address, state) {
  const segments = String(address ?? '').split(',').map((part) => part.trim()).filter(Boolean);
  for (let i = segments.length - 1; i >= 0; i -= 1) {
    const tokens = segments[i]
      .split(/\s+/)
      .filter(Boolean)
      .map((token) => token.replace(/[.,;:]+$/, ''))
      .filter(Boolean);
    if (tokens.length === 0 || FALLBACK_STOP.has(tokens[0].toUpperCase()) || /^\d/.test(tokens[0])) continue;
    const words = tokens.filter((token) => TOWN_WORD.test(token));
    while (words.length > 0 && STATE_TAIL.has(words[words.length - 1].toUpperCase())) words.pop();
    if (words.length === 0) continue;
    const label = words.join(' ');
    if (state && label.toUpperCase() === String(state).toUpperCase()) continue;
    return label;
  }
  return null;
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

/** +1 when the candidate sits in the trailing part of the address. */
function isNearEnd(text, index) {
  return (index + 5) / Math.max(text.length, 1) >= 0.6;
}

/** Soft state-prefix agreement; never a rejection signal (D-03). */
function prefixAgrees(postcode, state) {
  return (STATE_PREFIX[state] ?? []).includes(postcode.slice(0, 2));
}

/**
 * Extract one postcode and its town from an address.
 *
 * Returns nulls when no trustworthy candidate survives — never a guess.
 */
export function parseAddress(address, state) {
  const text = String(address ?? '');
  STANDALONE_FIVE.lastIndex = 0;
  const candidates = [];
  let match;
  while ((match = STANDALONE_FIVE.exec(text)) !== null) {
    if (IDENTIFIER_MARKER.test(tokenBefore(text, match.index))) continue;
    const townRaw = townAfter(text, match.index);
    const townSignal = townRaw !== null && /^[A-Z]/.test(townRaw);
    const score = (townSignal ? 2 : 0) + (prefixAgrees(match[0], state) ? 1 : 0) + (isNearEnd(text, match.index) ? 1 : 0);
    candidates.push({ postcode: match[0], townRaw, townSignal, score });
  }

  // Ambiguous candidates with no positive evidence are not trusted at all.
  const plausible = candidates.filter((candidate) => candidate.score > 0);
  const withTown = plausible.filter((candidate) => candidate.townSignal);
  const chosen = withTown.length > 0 ? withTown[withTown.length - 1] : plausible[plausible.length - 1];

  if (!chosen) {
    const townRaw = townFallback(text, state);
    return {
      postcode: null,
      townRaw,
      townNormalized: townRaw ? normalizeTown(townRaw) : null,
    };
  }
  return {
    postcode: chosen.postcode,
    townRaw: chosen.townRaw,
    townNormalized: chosen.townRaw ? normalizeTown(chosen.townRaw) : null,
  };
}
