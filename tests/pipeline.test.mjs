// tests/pipeline.test.mjs
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test as nodeTest } from 'node:test';
import { it as vitestIt } from 'vitest';
import assert from 'node:assert/strict';
import { parseCsv } from '../scripts/csv.mjs';

// Harness alias: `node --test` uses node:test, while `npm test` (vitest run) also loads this file, so use Vitest's `it` there.
const test = process.env.VITEST ? vitestIt : nodeTest;

const output = '/tmp/opencode/meal-planner-prices-test.json';
const areasOutput = '/tmp/opencode/areas.json';
const cliReport = execFileSync(process.execPath, ['scripts/refresh-data.mjs',
  '--input-dir', 'scripts/fixtures/pricecatcher', '--output', output, '--window-days', '30'],
  { encoding: 'utf8' });
const data = JSON.parse(readFileSync(output, 'utf8'));
const areas = JSON.parse(readFileSync(areasOutput, 'utf8'));

test('drops restaurant premises and haram/prepared items', () => {
  const premises = Object.values(data.states.Selangor).flat();
  assert.ok(!premises.some(p => /Restoran/i.test(p.premiseType)));
  const items = premises.flatMap(p => p.items);
  assert.ok(!items.some(i => /BABI/i.test(i.item)));
  assert.ok(!items.some(i => i.unit === 'sepinggan'));
});
test('uses median of recent window and records asOf', () => {
  const p = Object.values(data.states.Selangor).flat().find(p => /JUSCO|Pasar Raya/i.test(p.premiseType));
  const chicken = p.items.find(i => /AYAM BERSIH/i.test(i.item));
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
