/**
 * Small, dependency-free CSV reader for the PriceCatcher source files.
 * Handles quoted commas, escaped quotes ("") and CRLF line endings.
 * Returns an array of objects keyed by the exact header names.
 */
export function parseCsv(text) {
  const rows = [];
  let record = [];
  let field = '';
  let inQuotes = false;
  const input = String(text).replace(/^\uFEFF/, '');

  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];

    if (inQuotes) {
      if (ch === '"') {
        if (input[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"' && field === '') {
      inQuotes = true;
    } else if (ch === ',') {
      record.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && input[i + 1] === '\n') i += 1;
      record.push(field);
      if (record.some((cell) => cell !== '')) rows.push(record);
      record = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field !== '' || record.length > 0) {
    record.push(field);
    if (record.some((cell) => cell !== '')) rows.push(record);
  }

  const [header, ...data] = rows;
  if (!header) return [];

  return data.map((cells) => {
    const row = {};
    header.forEach((name, index) => {
      row[name] = cells[index] ?? '';
    });
    return row;
  });
}
