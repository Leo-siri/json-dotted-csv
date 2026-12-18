// Self-contained checks: run main.ts in temp dirs, compare bytes exactly.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const cases = [
  ['brief',
    '[{"id":1,"user":{"name":"Ada","age":30}},{"id":2,"user":{"name":"Bob, Jr."},"active":true}]',
    'active,id,user.age,user.name\n,1,30,Ada\ntrue,2,,"Bob, Jr."\n'],
  ['empty array', '[]', '\n'],
  ['no columns', '[{},{"a":{},"b":{"c":{}}}]', '\n\n\n'],
  ['null names a column, empty object does not',
    '[{"a":null,"b":{}},{"a":1}]',
    'a\n\n1\n'],
  ['dotted key shares column with nested path',
    '[{"user":{"name":"Ada"}},{"user.name":"Bob"}]',
    'user.name\nAda\nBob\n'],
  ['arrays stay JSON, empty array unquoted',
    '[{"t":["x","y, z"],"e":[],"o":[{"k":"v"},[true]],"one":[7]}]',
    'e,o,one,t\n[],"[{""k"":""v""},[true]]",[7],"[""x"",""y, z""]"\n'],
  ['quoting only for comma/quote/LF/CR',
    '[{"a":" x ","b":"a\\tb","c":"say \\"hi\\"","d":"one\\ntwo","e":"a\\rb","f":""}]',
    'a,b,c,d,e,f\n x ,a\tb,"say ""hi""","one\ntwo","a\rb",\n'],
  ['header names quoted when needed',
    '[{"say,\\"hi\\"":1,"plain":2}]',
    'plain,"say,""hi"""\n2,1\n'],
  ['JS default sort: caps, digits, punctuation, astral before U+E000',
    '[{"alpha":1,"Zeta":2,"10":3,"2":4,"a-b":5,"a":{"b":6},"a0":7,"é":8,"😀":9,"":10}]',
    '10,2,Zeta,a-b,a.b,a0,alpha,é,😀,\n3,4,2,5,6,7,1,8,9,10\n'],
  ['proto-like keys are data',
    '[{"__proto__":1,"constructor":2,"toString":3},{"__proto__":4}]',
    '__proto__,constructor,toString\n1,2,3\n4,,\n'],
  ['numbers and booleans as JSON.stringify writes them',
    '[{"a":1e+21,"b":0.000001,"c":1e-7,"d":-2.5,"e":9007199254740991,"f":true,"g":false,"h":-0}]',
    'a,b,c,d,e,f,g,h\n1e+21,0.000001,1e-7,-2.5,9007199254740991,true,false,0\n'],
  ['deep nesting and mixed shapes for one key',
    '[{"a":{"b":{"c":{"d":1}}}},{"a":2},{"a":[3]},{"a":null},{}]',
    'a,a.b.c.d\n,1\n2,\n[3],\n,\n,\n'],
  ['escapes decoded',
    '[{"us\\u0065r":"A\\u0064a\\u0020\\u00e9","s":"slash \\/ back \\\\ \\u0001"}]',
    's,user\nslash / back \\ \u0001,Ada é\n'],
];

let failed = 0;
for (const [name, input, expected] of cases) {
  const dir = mkdtempSync(join(tmpdir(), 'json-dotted-csv-'));
  writeFileSync(join(dir, 'case.in'), input);
  execFileSync(process.execPath, [join(root, 'main.ts')], {
    env: { ...process.env, MAKEFUN_INPUT_DIR: dir, MAKEFUN_OUTPUT_DIR: dir },
  });
  const got = readFileSync(join(dir, 'case.out'), 'utf8');
  if (got === expected) {
    console.log('ok   ' + name);
  } else {
    failed++;
    console.log('FAIL ' + name);
    console.log('  expected ' + JSON.stringify(expected));
    console.log('  got      ' + JSON.stringify(got));
  }
}
console.log(failed === 0 ? `all ${cases.length} cases passed` : `${failed} case(s) failed`);
process.exit(failed === 0 ? 0 : 1);
