// Flatten a JSON array of objects into dotted-column CSV.
//
// Speed notes: JSON.parse does the decoding; columns live in a
// null-prototype object (safe for "__proto__"/"constructor" keys and
// faster than a Map here); each row is stored once as flat
// [columnIndex, escapedCell, ...] pairs, then scattered into a sparse
// array whose holes join as empty cells. The whole output is built as
// pieces and joined once.

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

let inName = '';
for (const name of readdirSync(inDir)) {
  if (name.endsWith('.in')) { inName = name; break; }
}

const rows = JSON.parse(readFileSync(inDir + '/' + inName, 'utf8'));

const NEEDS_QUOTES = /[",\n\r]/;

function esc(s) {
  if (!NEEDS_QUOTES.test(s)) return s;
  return '"' + s.replaceAll('"', '""') + '"';
}

// Column name -> first-seen index. Null prototype: every key is data.
const colIndex = Object.create(null);
const colNames = [];
const flatRows = [];

function walk(obj, prefix, flat) {
  const keys = Object.keys(obj);
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    const value = obj[key];
    const name = prefix === '' ? key : prefix + '.' + key;
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      walk(value, name, flat);
      continue;
    }
    let idx = colIndex[name];
    if (idx === undefined) {
      idx = colNames.length;
      colIndex[name] = idx;
      colNames.push(name);
    }
    let cell;
    if (value === null) cell = '';
    else if (typeof value === 'string') cell = esc(value);
    else if (typeof value === 'object') cell = esc(JSON.stringify(value)); // array
    else cell = String(value); // number | boolean: same text as JSON.stringify
    flat.push(idx, cell);
  }
}

for (let r = 0; r < rows.length; r++) {
  const flat = [];
  walk(rows[r], '', flat);
  flatRows.push(flat);
}

// JavaScript default sort: UTF-16 code-unit order, whole names.
const sorted = colNames.slice().sort();
const nCols = sorted.length;

// remap[firstSeenIndex] = position in the sorted header.
const remap = new Array(nCols);
for (let i = 0; i < nCols; i++) remap[colIndex[sorted[i]]] = i;

const parts = new Array(flatRows.length + 1);
const header = new Array(nCols);
for (let i = 0; i < nCols; i++) header[i] = esc(sorted[i]);
parts[0] = header.join(',') + '\n';

for (let r = 0; r < flatRows.length; r++) {
  const flat = flatRows[r];
  const cells = new Array(nCols); // holes join as empty cells
  for (let j = 0; j < flat.length; j += 2) {
    cells[remap[flat[j]]] = flat[j + 1];
  }
  parts[r + 1] = cells.join(',') + '\n';
}

writeFileSync(outDir + '/' + inName.slice(0, -3) + '.out', parts.join(''));
