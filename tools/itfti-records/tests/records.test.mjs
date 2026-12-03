// Structural checks that need no packages. Full validation: `npm run validate`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.join(here, 'lexicons/org/itfti');
const files = readdirSync(dir).filter((f) => f.endsWith('.json'));
const docs = Object.fromEntries(
  files.map((f) => {
    const doc = JSON.parse(readFileSync(path.join(dir, f), 'utf8'));
    return [doc.id, { file: f, doc }];
  }),
);

test('each lexicon id matches its file name', () => {
  for (const [id, { file }] of Object.entries(docs)) {
    assert.equal(id, `org.itfti.${path.basename(file, '.json')}`);
  }
});

test('every local ref points at a defined lexicon and def', () => {
  const refs = [];
  const walk = (node) => {
    if (Array.isArray(node)) return node.forEach(walk);
    if (node && typeof node === 'object') {
      if (node.type === 'ref') refs.push(node.ref);
      Object.values(node).forEach(walk);
    }
  };
  Object.values(docs).forEach(({ doc }) => walk(doc));
  assert.ok(refs.length > 0);
  for (const ref of refs) {
    const [id, def = 'main'] = ref.split('#');
    assert.ok(docs[id], `missing lexicon ${id}`);
    assert.ok(docs[id].doc.defs[def], `missing def ${ref}`);
  }
});

test('the shared-work space lists only defined record types', () => {
  const space = docs['org.itfti.work'].doc.defs.main;
  assert.equal(space.type, 'space');
  for (const nsid of space.collections) {
    assert.equal(docs[nsid]?.doc.defs.main.type, 'record', nsid);
  }
});

test('exact-version references require a CID', () => {
  assert.deepEqual(docs['org.itfti.defs'].doc.defs.strongRef.required, ['uri', 'cid']);
});

test('report fields keep the closed lists, so "verified" or a score cannot be stored', () => {
  const props = docs['org.itfti.defs'].doc.defs.reportLink.properties;
  assert.deepEqual(props.provenance.enum, ['self-report', 'ai-assisted', 'peer-review', 'independent-evaluation']);
  assert.deepEqual(props.state.enum, ['current', 'corrected', 'out-of-date', 'withdrawn']);
});

test('every example names a defined record type', () => {
  for (const file of ['valid.json', 'invalid.json']) {
    for (const { record } of JSON.parse(readFileSync(path.join(here, 'examples', file), 'utf8'))) {
      assert.equal(docs[record.$type]?.doc.defs.main.type, 'record', record.$type);
    }
  }
});

test('no em dashes in the lexicons or examples', () => {
  const texts = [
    ...files.map((f) => readFileSync(path.join(dir, f), 'utf8')),
    ...['valid.json', 'invalid.json'].map((f) => readFileSync(path.join(here, 'examples', f), 'utf8')),
  ];
  for (const text of texts) assert.ok(!text.includes('—'));
});
