// tests/pipeline.test.mjs
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { test as nodeTest } from 'node:test';
import { it as vitestIt } from 'vitest';
import assert from 'node:assert/strict';
import { parseCsv } from '../scripts/csv.mjs';
import { parseAddress, normalizePostcodeQuery } from '../scripts/address-parse.mjs';

// Harness alias: `node --test` uses node:test, while `npm test` (vitest run) also loads this file, so use Vitest's `it` there.
const test = process.env.VITEST ? vitestIt : nodeTest;

const output = '/tmp/opencode/meal-planner-prices-test.json';
const areasOutput = '/tmp/opencode/areas.json';
const cliReport = execFileSync(process.execPath, ['scripts/refresh-data.mjs',
  '--input-dir', 'scripts/fixtures/pricecatcher', '--output', output, '--window-days', '30'],
  { encoding: 'utf8' });
const data = JSON.parse(readFileSync(output, 'utf8'));
const areas = JSON.parse(readFileSync(areasOutput, 'utf8'));

// Compact-artifact helpers: item names and units live in the global catalog;
// each premise stores only [catalog index, price in sen] pairs.
function premisesIn(state) {
  return data.premises.filter(shop => shop.state === state);
}
function itemsOf(shop) {
  return shop.prices.map(([index, sen]) => {
    const entry = data.catalog[index];
    return { item: entry.item, unit: entry.unit, price: sen / 100 };
  });
}

test('drops restaurant premises and haram/prepared items', () => {
  const premises = premisesIn('Selangor');
  assert.ok(!premises.some(p => /Restoran/i.test(p.premiseType)));
  const items = premises.flatMap(itemsOf);
  assert.ok(!items.some(i => /BABI/i.test(i.item)));
  assert.ok(!items.some(i => i.unit === 'sepinggan'));
});
test('uses median of recent window and records asOf', () => {
  // Anchor to premise 1: new Selangor fixtures sort into earlier districts, so a
  // broad premiseType search would pick a different shop than this median check.
  const p = premisesIn('Selangor').find(shop => shop.premiseCode === 1);
  const chicken = itemsOf(p).find(i => /AYAM BERSIH/i.test(i.item));
  assert.equal(chicken.price, 11.5);
  assert.equal(p.asOf, '2026-11-25');
});
test('emits meta with source URLs and CC BY 4.0', () => {
  assert.match(data.meta.license, /CC BY 4.0/i);
  assert.ok(data.meta.sourceUrls.length === 3);
});
test('selects the expected test function for the active harness', () => {
  assert.equal(test, process.env.VITEST ? vitestIt : nodeTest);
});
test('parseCsv handles quoted commas, doubled quotes, CRLF and a UTF-8 BOM', () => {
  assert.deepEqual(
    parseCsv('\uFEFFa,b\r\n"x,y","he said ""hi"""\r\n1,2\r\n'),
    [{ a: 'x,y', b: 'he said "hi"' }, { a: '1', b: '2' }],
  );
});
test('indexes 81900 KOTA TINGGI for premise 10, never lot 37087', () => {
  assert.ok(areas.postcodes['81900'].premiseCodes.includes(10));
  assert.ok(!('37087' in areas.postcodes));
  assert.equal(areas.towns['kota tinggi|Johor|Kota Tinggi'].raw, 'KOTA TINGGI');
  assert.ok(!('KOTA TINGGI|Johor|Kota Tinggi' in areas.towns));
});
test('CLI report names the sibling areas.json artifact', () => {
  assert.match(cliReport, /wrote .*\/areas\.json \(\d+\.\d+ MB, compact JSON\)/);
});
test('area keys are stable and timestamp-free', () => {
  for (const key of Object.keys(areas.postcodes)) {
    assert.match(key, /^\d{5}$/, `postcode key ${key} must be exactly 5 digits`);
  }
  for (const key of Object.keys(areas.towns)) {
    assert.equal((key.match(/\|/g) ?? []).length, 2,
      `town key ${key} must have exactly 2 | separators (normalizedTown|state|district)`);
  }
  for (const key of Object.keys(areas.districts)) {
    assert.equal((key.match(/\|/g) ?? []).length, 1,
      `district key ${key} must have exactly 1 | separator (state|district)`);
  }
  assert.ok(!('generatedAt' in areas.meta), 'areas.meta must not contain generatedAt');
});

// Messy-fixture coverage for the locked parser decisions (D-01..D-06, D-08).
test('rejects LOT, CO.NO. and P.O. BOX decoys as postcode keys', () => {
  for (const code of ['37087', '81995', '1000', '12345']) {
    assert.ok(!(code in areas.postcodes), `${code} must never be a postcode key`);
  }
  assert.ok(areas.postcodes['81900'].premiseCodes.includes(10));
  assert.ok(areas.postcodes['01000'].premiseCodes.includes(11));
  assert.ok(areas.postcodes['87029'].premiseCodes.includes(12));
  assert.ok(areas.postcodes['68100'].premiseCodes.includes(13));
  assert.ok(areas.postcodes['50000'].premiseCodes.includes(15));
});

test('preserves leading-zero 01000 and pads numeric query 1000 back to it', () => {
  assert.equal(normalizePostcodeQuery('1000'), '01000');
  assert.equal(normalizePostcodeQuery('01000'), '01000');
  assert.equal(normalizePostcodeQuery('123456'), null);
  assert.equal(parseAddress('01000 KANGAR, CO.NO. 12345 KANGAR', 'Perlis').postcode, '01000');
});

test('keeps a postcode on state-prefix disagreement (prefix is soft only)', () => {
  assert.equal(parseAddress('50000 KUALA TERENGGANU', 'Perlis').postcode, '50000');
  assert.ok(areas.postcodes['50000'].premiseCodes.includes(15));
});

test('extracts the full town label when a comma separates postcode and town', () => {
  assert.equal(areas.towns['batu caves|Selangor|Gombak'].raw, 'BATU CAVES');
  assert.ok(!('BATU CAVES|Selangor|Gombak' in areas.towns));
});

test('falls back to the last locality label when no postcode exists', () => {
  for (const record of Object.values(areas.postcodes)) {
    assert.ok(!record.premiseCodes.includes(14), 'premise 14 has no postcode');
  }
  assert.equal(areas.towns['batu pahat|Johor|Batu Pahat'].raw, 'BATU PAHAT');
});

test('returns a null postcode for a marker-only address', () => {
  const parsed = parseAddress('LOT 12345, PTD 67890, JALAN KEPONG', 'Selangor');
  assert.equal(parsed.postcode, null);
  assert.equal(parsed.townRaw, null);
});

test('fixtures cover exactly codes 1-4 and 10-15 with recent item-1 prices', () => {
  const premises = parseCsv(readFileSync('scripts/fixtures/pricecatcher/lookup_premise.csv', 'utf8'));
  const codes = premises.map(row => row.premise_code).sort();
  assert.deepEqual(codes, ['1', '10', '11', '12', '13', '14', '15', '2', '3', '4']);
  const prices = parseCsv(readFileSync('scripts/fixtures/pricecatcher/pricecatcher_2026-11.csv', 'utf8'));
  for (const code of ['10', '11', '12', '13', '14', '15']) {
    assert.ok(prices.some(row => row.item_code === '1' && row.date >= '2026-11-20' && row.premise_code === code),
      `premise ${code} needs a recent item_code 1 price row`);
  }
});

// Determinism and the offline byte ceiling (DATA-01).
test('two CLI runs with the same fixtures produce byte-identical areas JSON', () => {
  const first = '/tmp/opencode/meal-planner-det-1/prices.json';
  const second = '/tmp/opencode/meal-planner-det-2/prices.json';
  for (const out of [first, second]) {
    execFileSync(process.execPath, ['scripts/refresh-data.mjs',
      '--input-dir', 'scripts/fixtures/pricecatcher', '--output', out, '--window-days', '30']);
  }
  const firstAreas = readFileSync('/tmp/opencode/meal-planner-det-1/areas.json', 'utf8');
  const secondAreas = readFileSync('/tmp/opencode/meal-planner-det-2/areas.json', 'utf8');
  assert.equal(firstAreas, secondAreas);
});

test('an oversized combined artifact fails loudly with an exceeds message', () => {
  assert.throws(
    () => execFileSync(process.execPath, ['scripts/refresh-data.mjs',
      '--input-dir', 'scripts/fixtures/pricecatcher', '--output', output,
      '--max-bytes', '1', '--window-days', '30'], { stdio: 'pipe' }),
    /exceeds/,
  );
});

test('--from-snapshot regenerates only the areas artifact from committed prices', () => {
  const snapshotOutput = '/tmp/opencode/meal-planner-snapshot/prices.json';
  execFileSync(process.execPath, ['scripts/refresh-data.mjs',
    '--from-snapshot', 'src/data/generated/prices.json',
    '--output', snapshotOutput]);
  const snapshotAreas = JSON.parse(readFileSync('/tmp/opencode/meal-planner-snapshot/areas.json', 'utf8'));
  const committed = JSON.parse(readFileSync('src/data/generated/prices.json', 'utf8'));
  assert.equal(snapshotAreas.meta.counts.premises, committed.premises.length);
  assert.ok(!existsSync(snapshotOutput), 'snapshot mode must not write the prices artifact');
});

test('emits a global catalog with no nested states and stays under the offline byte ceiling', () => {
  const raw = readFileSync(output, 'utf8');
  assert.ok(!/"states"\s*:/.test(raw), 'compact artifact must not carry a nested states key');
  assert.ok(Array.isArray(data.catalog) && Array.isArray(data.premises));
  const combined = statSync(output).size + statSync(areasOutput).size;
  assert.ok(combined <= 2097152, `combined ${combined} bytes exceeds 2097152`);
});
