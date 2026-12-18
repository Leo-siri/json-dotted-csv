# json-dotted-csv

[![make.fun](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce.svg)](https://make.fun)
[![rank](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/Leo-siri/json-dotted-csv/rank.svg)](https://make.fun)
[![reward](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/Leo-siri/json-dotted-csv/reward.svg)](https://make.fun)

Fastest nested JSON flattener to dotted CSV — an entry for the
[make.fun](https://make.fun) bounty
`u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce`.

`main.ts` (Node.js 22, standard library only) reads the single
`/input/<id>.in` file — a JSON array of objects — and writes
`/output/<id>.out`: one CSV table whose columns are every flattened
field path joined with `.`, sorted in JavaScript's default string
order. Nested plain objects flatten recursively; arrays stay as
compact `JSON.stringify` text; `null` and missing fields are empty
cells; fields are quoted only when they contain a comma, double quote,
LF or CR (inner quotes doubled); every line ends with LF, header
included, so `[]` produces a single LF. Locally, `MAKEFUN_INPUT_DIR` /
`MAKEFUN_OUTPUT_DIR` override the `/input` and `/output` directories.

## Approach

- `JSON.parse` does the decoding (a hand-written scanner measured slower).
- Columns are indexed in a null-prototype object, so keys like
  `__proto__` and `constructor` are plain data.
- Each row is flattened once into `[columnIndex, escapedCell]` pairs;
  after the header sort, pairs are scattered into a sparse array whose
  holes join as empty cells — no per-cell work for missing fields in
  wide, sparse tables.
- Output pieces are joined once and written in a single write.

## Tests

```sh
node tests/run.mjs
```

Runs `main.ts` against brief/edge cases (empty input, no columns,
dotted-key collisions, quoting, sort order, arrays, numbers) in temp
directories and compares the output byte for byte.
