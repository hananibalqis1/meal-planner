/**
 * Pure build-time derivation of the area index from selected premises.
 *
 * Keys are stable and wall-clock-free so rebuilds are byte-for-byte
 * deterministic (D-07): postcode = 5-character string, town =
 * `normalizedTown|state|district`, district = `state|district`. Values hold
 * sorted premiseCode references only — never copied address text. No fs/fetch.
 */
import { parseAddress } from './address-parse.mjs';

/** Combined ceiling for prices.json + areas.json (~2 MiB budget). */
export const MAX_GENERATED_BYTES = 2 * 1024 * 1024;

function addPremise(map, key, makeRecord, premiseCode) {
  if (!map[key]) map[key] = makeRecord();
  const codes = map[key].premiseCodes;
  if (!codes.includes(premiseCode)) codes.push(premiseCode);
}

/** Sort keys and premiseCodes so the serialized artifact is deterministic. */
function ordered(map) {
  const result = {};
  for (const key of Object.keys(map).sort()) {
    const record = map[key];
    record.premiseCodes = [...record.premiseCodes].sort((a, b) => a - b);
    result[key] = record;
  }
  return result;
}

/** Derive postcode, town and district indexes from build-time premises. */
export function deriveAreaIndex(premises, license) {
  const postcodes = {};
  const towns = {};
  const districts = {};

  for (const premise of premises) {
    const { premiseCode, address, state, district } = premise;
    const districtKey = `${state}|${district}`;
    addPremise(districts, districtKey, () => ({ state, district, premiseCodes: [] }), premiseCode);

    const { postcode, townRaw, townNormalized } = parseAddress(address, state);
    if (postcode) {
      addPremise(postcodes, postcode, () => ({ premiseCodes: [] }), premiseCode);
    }
    if (townNormalized) {
      const townKey = `${townNormalized}|${state}|${district}`;
      addPremise(towns, townKey, () => ({
        normalized: townNormalized,
        raw: townRaw,
        state,
        district,
        premiseCodes: [],
      }), premiseCode);
    }
  }

  const orderedPostcodes = ordered(postcodes);
  const orderedTowns = ordered(towns);
  const orderedDistricts = ordered(districts);
  return {
    meta: {
      schemaVersion: 1,
      license,
      counts: {
        premises: premises.length,
        postcodes: Object.keys(orderedPostcodes).length,
        towns: Object.keys(orderedTowns).length,
        districts: Object.keys(orderedDistricts).length,
      },
    },
    postcodes: orderedPostcodes,
    towns: orderedTowns,
    districts: orderedDistricts,
  };
}

/** Flatten a price snapshot into premise references for a later snapshot run. */
export function flattenPremises(priceData) {
  const premises = [];
  for (const [state, byDistrict] of Object.entries(priceData.states ?? {})) {
    for (const [district, shops] of Object.entries(byDistrict ?? {})) {
      for (const shop of shops) {
        premises.push({
          premiseCode: shop.premiseCode,
          address: shop.address,
          state,
          district,
        });
      }
    }
  }
  return premises;
}
