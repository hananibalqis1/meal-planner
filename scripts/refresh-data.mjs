#!/usr/bin/env node
/**
 * Build-time PriceCatcher pipeline.
 *
 * Reads the three data.gov.my bulk CSVs from --input-dir, filters them down to
 * halal grocery prices relevant to the recipe catalogue, and writes a compact
 * state -> district -> premise JSON snapshot consumed by the app at build time.
 * Raw CSVs are never committed.
 */
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { parseCsv } from './csv.mjs';
import { deriveAreaIndex, MAX_GENERATED_BYTES } from './area-index.mjs';

const SOURCE_BASE_URL = 'https://storage.data.gov.my/pricecatcher/';
const ITEM_URL = `${SOURCE_BASE_URL}lookup_item.csv`;
const PREMISE_URL = `${SOURCE_BASE_URL}lookup_premise.csv`;

const GROCERY_TYPES = new Set([
  'pasar raya / supermarket',
  'hypermarket',
  'pasar mini',
  'kedai runcit',
  'pasar basah',
  'borong',
  'kedai serbaneka',
]);

const DENIED_ITEM = /BABI|KHINZIR|ARAK|ALKOHOL/i;
const SERVING_UNIT = /sepinggan|semangkuk|sepiring|gelas/i;

// Only grocery items that can appear in a halal recipe template are emitted.
// Deliberately narrow: the full catalogue would produce a ~16 MB snapshot.
const RECIPE_ITEM_PATTERNS = [
  'AYAM BERSIH', 'AYAM HIDUP',
  'TELUR AYAM',
  'IKAN (?:BAWAL|CENCARU|KEMBUNG|SELAYANG|SARDIN|MERAH|GELAMA)', 'SARDIN CAP', 'MACKAREL CAP', 'TUNA CAP',
  'UDANG (?:PUTIH|HARIMAU)',
  'TAUHU', 'TEMPE',
  'DAGING (?:KAMBING|PAHA KAMBING)',
  'SUSU SEGAR', 'YOGURT',
  'BERAS (?:SUPER|CAP|BASMATHI|PULUT)',
  'BIHUN KERING', 'MEE KUNING', 'ROTI SANDWICH',
  'ROTI WHOLEMEAL', 'MENTEGA KACANG', 'CAPATI',
  'UBI KENTANG', 'QUAKER OATS',
  'MINYAK (?:JAGUNG|MASAK|TULEN)',
  'KANGKUNG', 'BAYAM', 'BROKOLI', 'KUBIS', 'LOBAK',
  'KACANG (?:BENDI|PANJANG|BUNCIS)', 'TOMATO', 'CILI (?:HIJAU|MERAH|API)',
  'BAWANG (?:BESAR|KECIL)', 'SANTAN', 'KELAPA',
  'PISANG (?:BERANGAN|EMAS)', 'BETIK', 'TEMBIKAI', 'NENAS', 'ANGGUR',
  'JAMBU BATU', 'DRAGON FRUIT', 'LIMAU NIPIS',
  'GULA (?:PUTIH|MERAH|HALUS)',
];
const RECIPE_ITEM = new RegExp(`^(?:${RECIPE_ITEM_PATTERNS.join('|')})`, 'i');

const DAY_MS = 24 * 60 * 60 * 1000;
const LICENSE = 'CC BY 4.0 — data.gov.my PriceCatcher (Jabatan Perangkaan Malaysia)';

function parseArgs(argv) {
  const options = {
    'input-dir': join(process.cwd(), 'data', 'pricecatcher'),
    output: join(process.cwd(), 'src', 'data', 'generated', 'prices.json'),
    'window-days': '30',
    'max-bytes': String(MAX_GENERATED_BYTES),
    'from-snapshot': '',
  };
  for (let i = 0; i < argv.length; i += 1) {
    const flag = argv[i];
    if (flag === '--help' || flag === '-h') {
      console.log('Usage: node scripts/refresh-data.mjs --input-dir DIR --output FILE --window-days N');
      console.log('  --max-bytes N        Combined prices+areas byte ceiling (default: 2097152)');
      console.log('  --from-snapshot FILE Derive only areas.json from a committed prices.json');
      process.exit(0);
    }
    if (!flag.startsWith('--') || !(flag.slice(2) in options)) {
      throw new Error(`Unknown argument: ${flag}`);
    }
    const value = argv[++i];
    if (value === undefined || value.startsWith('--')) throw new Error(`Missing value for ${flag}`);
    options[flag.slice(2)] = value;
  }
  const windowDays = Number(options['window-days']);
  if (!Number.isInteger(windowDays) || windowDays <= 0) {
    throw new Error(`--window-days must be a positive integer, got: ${options['window-days']}`);
  }
  const maxBytes = Number(options['max-bytes']);
  if (!Number.isInteger(maxBytes) || maxBytes <= 0) {
    throw new Error(`--max-bytes must be a positive integer, got: ${options['max-bytes']}`);
  }
  return {
    inputDir: resolve(options['input-dir']),
    output: resolve(options.output),
    windowDays,
    maxBytes,
    fromSnapshot: options['from-snapshot'] ? resolve(options['from-snapshot']) : null,
  };
}

function round2(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2;
}

function readCsv(path) {
  return parseCsv(readFileSync(path, 'utf8'));
}

function buildSnapshot({ inputDir, windowDays }) {
  const stats = {
    itemRows: 0, premiseRows: 0, priceRows: 0,
    deniedItems: 0, servingItems: 0, nonRecipeItems: 0, blankItems: 0,
    nonGroceryPremises: 0, blankLocationPremises: 0,
    unknownPremiseRows: 0, unknownItemRows: 0, invalidPriceRows: 0, invalidDateRows: 0,
    outsideWindow: 0, premisesWithPrices: 0,
  };

  const priceFiles = readdirSync(inputDir)
    .filter((name) => /^pricecatcher_.*\.csv$/i.test(name))
    .sort();
  if (priceFiles.length === 0) {
    throw new Error(`No pricecatcher_*.csv files found in ${inputDir}`);
  }

  const items = new Map();
  for (const row of readCsv(join(inputDir, 'lookup_item.csv'))) {
    stats.itemRows += 1;
    const code = (row.item_code ?? '').trim();
    const name = (row.item ?? '').trim();
    const unit = (row.unit ?? '').trim();
    if (!code || code === '-1' || !name || !unit || !Number.isFinite(Number(code))) {
      stats.blankItems += 1;
      continue;
    }
    if (DENIED_ITEM.test(name)) { stats.deniedItems += 1; continue; }
    if (SERVING_UNIT.test(unit) && !/^CAPATI$/i.test(name)) {
      stats.servingItems += 1;
      continue;
    }
    if (!RECIPE_ITEM.test(name)) { stats.nonRecipeItems += 1; continue; }
    items.set(code, { itemCode: Number(code), item: name, unit });
  }

  const premises = new Map();
  for (const row of readCsv(join(inputDir, 'lookup_premise.csv'))) {
    stats.premiseRows += 1;
    const code = (row.premise_code ?? '').trim();
    const type = (row.premise_type ?? '').trim();
    const state = (row.state ?? '').trim();
    const district = (row.district ?? '').trim();
    if (!GROCERY_TYPES.has(type.toLowerCase())) { stats.nonGroceryPremises += 1; continue; }
    if (!code || !state || !district || !Number.isFinite(Number(code))) {
      stats.blankLocationPremises += 1;
      continue;
    }
    premises.set(code, {
      premiseCode: Number(code),
      premise: (row.premise ?? '').trim(),
      address: (row.address ?? '').trim(),
      premiseType: type,
      state,
      district,
    });
  }

  // key -> { premise, item, prices[], dates[] }; one entry per (premise, item).
  const observations = new Map();
  const dates = new Set();
  let newestDate = '';
  for (const file of priceFiles) {
    for (const row of readCsv(join(inputDir, file))) {
      stats.priceRows += 1;
      const date = (row.date ?? '').trim();
      if (!isValidDate(date)) { stats.invalidDateRows += 1; continue; }
      dates.add(date);
      if (date > newestDate) newestDate = date;

      const premise = premises.get((row.premise_code ?? '').trim());
      if (!premise) { stats.unknownPremiseRows += 1; continue; }
      const item = items.get((row.item_code ?? '').trim());
      if (!item) { stats.unknownItemRows += 1; continue; }
      const price = Number(row.price);
      if (!Number.isFinite(price)) { stats.invalidPriceRows += 1; continue; }

      const key = `${premise.premiseCode}\u0000${item.itemCode}`;
      let entry = observations.get(key);
      if (!entry) {
        entry = { premise, item, prices: [], dates: [] };
        observations.set(key, entry);
      }
      entry.prices.push(price);
      entry.dates.push(date);
    }
  }
  if (!newestDate) throw new Error('No dated price observations found in the input CSVs');

  const cutoffDate = new Date(Date.parse(`${newestDate}T00:00:00Z`) - windowDays * DAY_MS)
    .toISOString().slice(0, 10);

  const byLocation = new Map();
  for (const entry of observations.values()) {
    const recentPrices = [];
    let asOf = '';
    for (let i = 0; i < entry.prices.length; i += 1) {
      const date = entry.dates[i];
      if (date < cutoffDate || date > newestDate) continue;
      recentPrices.push(entry.prices[i]);
      if (date > asOf) asOf = date;
    }
    stats.outsideWindow += entry.prices.length - recentPrices.length;
    if (recentPrices.length === 0) continue;

    const { premise } = entry;
    const location = `${premise.state}\u0000${premise.district}`;
    if (!byLocation.has(location)) byLocation.set(location, new Map());
    const shops = byLocation.get(location);
    const key = premise.premiseCode;
    if (!shops.has(key)) {
      shops.set(key, { premise, entries: [] });
    }
    shops.get(key).entries.push({
      ...entry.item,
      price: round2(median(recentPrices)),
      asOf,
    });
  }

  // One global item catalog, emitted once, with prices stored per premise as
  // compact [catalog index, price in sen] pairs so full coverage fits the
  // offline byte budget (G-03-14).
  const catalogByCode = new Map();
  for (const shops of byLocation.values()) {
    for (const shop of shops.values()) {
      for (const entry of shop.entries) {
        if (!catalogByCode.has(entry.itemCode)) {
          catalogByCode.set(entry.itemCode, { code: entry.itemCode, item: entry.item, unit: entry.unit });
        }
      }
    }
  }
  const catalog = [...catalogByCode.values()].sort((a, b) => a.code - b.code);
  const indexByCode = new Map(catalog.map((entry, index) => [entry.code, index]));

  const emittedPremises = [];
  // The area index needs state/district alongside every premise, so keep a flat
  // projection fed by the same uncapped loop that emits the prices.
  const areaPremises = [];
  for (const [location, shops] of byLocation) {
    const [state, district] = location.split('\u0000');
    for (const shop of shops.values()) {
      stats.premisesWithPrices += 1;
      const prices = shop.entries
        .map((entry) => [indexByCode.get(entry.itemCode), Math.round(entry.price * 100)])
        .sort((a, b) => a[0] - b[0]);
      const asOf = shop.entries.reduce((latest, entry) => (entry.asOf > latest ? entry.asOf : latest), '');
      emittedPremises.push({
        premiseCode: shop.premise.premiseCode,
        premise: shop.premise.premise,
        address: shop.premise.address,
        premiseType: shop.premise.premiseType,
        asOf,
        state,
        district,
        prices,
      });
      areaPremises.push({
        premiseCode: shop.premise.premiseCode,
        address: shop.premise.address,
        state,
        district,
      });
    }
  }

  const byText = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
  emittedPremises.sort((a, b) => byText(a.state, b.state) || byText(a.district, b.district)
    || b.prices.length - a.prices.length || a.premiseCode - b.premiseCode);

  const sourceUrls = [ITEM_URL, PREMISE_URL, ...priceFiles.map((file) => `${SOURCE_BASE_URL}${file}`)];
  const payload = {
    meta: {
      generatedAt: new Date().toISOString(),
      sourceDates: [...dates].sort(),
      sourceUrls,
      license: LICENSE,
    },
    catalog,
    premises: emittedPremises,
  };

  const areas = deriveAreaIndex(areaPremises, LICENSE);

  return {
    payload,
    stats,
    newestDate,
    cutoffDate,
    premises: payload.premises,
    areas,
    locationCount: byLocation.size,
  };
}

function printReport({ payload, stats, newestDate, cutoffDate, premises, locationCount, areas }, output, bytes, areasPath, areasBytes, combined, maxBytes) {
  const itemCount = premises.reduce((total, shop) => total + shop.prices.length, 0);
  const stateNames = [...new Set(premises.map((shop) => shop.state))].sort();
  const districtCount = new Set(premises.map((shop) => `${shop.state}|${shop.district}`)).size;
  const top = [...premises]
    .sort((a, b) => b.prices.length - a.prices.length || a.premiseCode - b.premiseCode)
    .slice(0, 10);

  console.log('PriceCatcher build report');
  console.log(`  source rows: items=${stats.itemRows}, premises=${stats.premiseRows}, prices=${stats.priceRows}`);
  console.log(`  dates: newest=${newestDate}, window=${cutoffDate}..${newestDate}, distinct=${payload.meta.sourceDates.length}`);
  console.log(`  dropped rows: non-grocery premises=${stats.nonGroceryPremises}, blank-location premises=${stats.blankLocationPremises},`);
  console.log(`    haram items=${stats.deniedItems}, serving-unit items=${stats.servingItems}, other items=${stats.nonRecipeItems},`);
  console.log(`    blank items=${stats.blankItems}, unknown premise=${stats.unknownPremiseRows}, unknown item=${stats.unknownItemRows},`);
  console.log(`    invalid price=${stats.invalidPriceRows}, invalid date=${stats.invalidDateRows}, outside window=${stats.outsideWindow}`);
  console.log(`  kept: states=${stateNames.length}, districts=${districtCount}, locations=${locationCount},`);
  console.log(`    shops=${premises.length} (all ${stats.premisesWithPrices} premises with prices), prices=${itemCount}`);
  console.log('  top 10 shops by item coverage:');
  for (const shop of top) {
    console.log(`    ${shop.premiseCode} ${shop.premise} (${shop.premiseType}) — ${shop.prices.length} items`);
  }
  const postcodeShops = new Set(Object.values(areas.postcodes).flatMap((record) => record.premiseCodes)).size;
  const fallbackShops = premises.length - postcodeShops;
  console.log(`  parse: postcode shops=${postcodeShops}, fallback shops=${fallbackShops},`);
  console.log(`    distinct postcodes=${areas.meta.counts.postcodes}, towns=${areas.meta.counts.towns}, districts=${areas.meta.counts.districts}`);
  console.log(`  wrote ${output} (${(bytes / 1024 / 1024).toFixed(2)} MB, compact JSON)`);
  console.log(`  wrote ${areasPath} (${(areasBytes / 1024 / 1024).toFixed(2)} MB, compact JSON)`);
  console.log(`  combined generated data: ${(combined / 1024 / 1024).toFixed(2)} MB / ${(maxBytes / 1024 / 1024).toFixed(2)} MB ceiling`);
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  const areasPath = join(dirname(options.output), 'areas.json');

  if (options.fromSnapshot) {
    // Snapshot mode skips CSV reading entirely and regenerates only the index.
    const pricesJson = readFileSync(options.fromSnapshot, 'utf8');
    const compact = JSON.parse(pricesJson);
    const premises = compact.premises.map((shop) => ({
      premiseCode: shop.premiseCode,
      address: shop.address,
      state: shop.state,
      district: shop.district,
    }));
    const areas = deriveAreaIndex(premises, LICENSE);
    const areasJson = JSON.stringify(areas);
    const pricesBytes = Buffer.byteLength(pricesJson, 'utf8');
    const areasBytes = Buffer.byteLength(areasJson, 'utf8');
    const combined = pricesBytes + areasBytes;
    if (combined > options.maxBytes) {
      throw new Error(`generated data ${combined} bytes exceeds the ${options.maxBytes} byte offline budget`);
    }
    mkdirSync(dirname(options.output), { recursive: true });
    writeFileSync(areasPath, areasJson, 'utf8');
    console.log(`  kept: premises=${areas.meta.counts.premises}, districts=${areas.meta.counts.districts}`);
    console.log(`  wrote ${areasPath} (${(areasBytes / 1024 / 1024).toFixed(2)} MB, compact JSON) from snapshot`);
    console.log(`  combined generated data: ${(combined / 1024 / 1024).toFixed(2)} MB / ${(options.maxBytes / 1024 / 1024).toFixed(2)} MB ceiling`);
    return;
  }

  const result = buildSnapshot(options);
  const json = JSON.stringify(result.payload);
  const areasJson = JSON.stringify(result.areas);
  const bytes = Buffer.byteLength(json, 'utf8');
  const areasBytes = Buffer.byteLength(areasJson, 'utf8');
  mkdirSync(dirname(options.output), { recursive: true });
  writeFileSync(options.output, json, 'utf8');
  writeFileSync(areasPath, areasJson, 'utf8');
  const combined = bytes + areasBytes;
  if (combined > options.maxBytes) {
    throw new Error(`generated data ${combined} bytes exceeds the ${options.maxBytes} byte offline budget`);
  }
  printReport(result, options.output, bytes, areasPath, areasBytes, combined, options.maxBytes);
}

try {
  main();
} catch (error) {
  console.error(`refresh-data failed: ${error.message}`);
  process.exitCode = 1;
}
