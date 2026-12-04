// Validates the lexicons and the fictional examples with @atproto/lexicon.
// Run `npm ci` in this folder first. The root test suite doesn't need it.
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Lexicons } from '@atproto/lexicon';
import { tocToMermaid } from './toc-mermaid.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const dir = path.join(here, 'lexicons');
const lex = new Lexicons();
for (const file of readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.json')).sort()) {
  lex.add(JSON.parse(readFileSync(path.join(dir, file), 'utf8')));
}

let failures = 0;
const check = (file, expectValid) => {
  for (const { note, record } of JSON.parse(readFileSync(path.join(here, 'examples', file), 'utf8'))) {
    let error = null;
    try {
      lex.assertValidRecord(record.$type, record);
      if (record.$type === 'org.itfti.theoryOfChange') tocToMermaid(record);
    } catch (e) {
      error = e.message;
    }
    const ok = expectValid ? error === null : error !== null;
    if (!ok) failures += 1;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${expectValid ? 'valid  ' : 'invalid'} ${note}${error && !expectValid ? ` (${error})` : ''}${error && expectValid ? ` (${error})` : ''}`);
  }
};
check('valid.json', true);
check('invalid.json', false);
console.log(failures === 0 ? 'All examples behaved as expected.' : `${failures} example(s) did not.`);
process.exit(failures === 0 ? 0 : 1);
