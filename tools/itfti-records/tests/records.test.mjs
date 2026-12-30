// Structural checks that need no packages. Full validation: `npm run validate`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.join(here, 'lexicons');
const files = readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.json')).sort();
const docs = Object.fromEntries(
  files.map((f) => {
    const doc = JSON.parse(readFileSync(path.join(dir, f), 'utf8'));
    return [doc.id, { file: f, doc }];
  }),
);

test('each lexicon id matches its file name', () => {
  for (const [id, { file }] of Object.entries(docs)) {
    assert.equal(id, file.slice(0, -5).split(path.sep).join('.'));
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
  assert.deepEqual(docs['com.atproto.repo.strongRef'].doc.defs.main.required, ['uri', 'cid']);
});

test('projects and theories have independent tid keys; groups describe guilds', () => {
  for (const id of ['org.itfti.project', 'org.itfti.theoryOfChange']) {
    assert.equal(docs[id].doc.defs.main.key, 'tid');
  }
  assert.deepEqual(docs['org.itfti.group'].doc.defs.main.record.properties.kind.enum, ['guild']);
  const project = docs['org.itfti.project'].doc.defs.main.record;
  assert.deepEqual(project.required, ['name', 'createdAt']);
  assert.equal(project.properties.reports.items.ref, 'org.itfti.defs#reportLink');
  assert.equal(project.properties.contributors.items.format, 'did');
  assert.equal(project.properties.contributors.maxLength, 50);
  assert.equal(project.properties.links.maxLength, 8);
  assert.equal(project.properties.readings.maxLength, 10);
  assert.equal(project.properties.readings.items.ref, 'com.atproto.repo.strongRef');
  assert.equal(docs['org.itfti.project'].doc.defs.link.properties.label.maxGraphemes, 60);
});

test('theory fields keep open vocabularies and the design limits', () => {
  const { main, node, link } = docs['org.itfti.theoryOfChange'].doc.defs;
  assert.deepEqual(main.record.required, ['project', 'view', 'title', 'nodes', 'links', 'createdAt']);
  assert.equal(main.record.properties.project.ref, 'com.atproto.repo.strongRef');
  for (const [property, values] of [
    [main.record.properties.view, ['stated', 'inferred']],
    [node.properties.kind, ['activity', 'output', 'outcome', 'impact', 'condition']],
    [link.properties.support, ['supported', 'partly-supported', 'insufficient', 'conflicting', 'not-assessed']],
    [link.properties.relation, ['causes', 'condition']],
  ]) {
    assert.deepEqual(property.knownValues, values);
    assert.equal(property.enum, undefined);
  }
  assert.equal(main.record.properties.nodes.maxLength, 40);
  assert.equal(main.record.properties.links.maxLength, 80);
  assert.equal(main.record.properties.uncertainty.maxGraphemes, 300);
  assert.equal(main.record.properties.uncertainty.maxLength, 3000);
  assert.equal(node.properties.id.minLength, 1);
  assert.equal(node.properties.id.maxLength, 32);
  assert.equal(node.properties.label.maxGraphemes, 120);
  assert.equal(node.properties.note.maxGraphemes, 300);
  assert.equal(link.properties.mechanism.maxGraphemes, 300);
  assert.equal(link.properties.assumptions.maxLength, 5);
  assert.equal(link.properties.assumptions.items.maxGraphemes, 200);
  assert.equal(link.properties.assumptions.items.maxLength, 2000);
  assert.equal(link.properties.evidence.maxLength, 5);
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

test('funding records point at a project and a funder, with open outcomes and optional details', () => {
  const { main, funder, amount } = docs['org.itfti.funding'].doc.defs;
  assert.equal(main.key, 'tid');
  assert.deepEqual(main.record.required, ['project', 'funder', 'outcome', 'createdAt']);
  assert.equal(main.record.properties.project.format, 'at-uri');
  assert.deepEqual(main.record.properties.outcome.knownValues, ['awarded', 'rejected', 'pending', 'withdrawn']);
  assert.equal(main.record.properties.outcome.enum, undefined, 'outcomes stay an open vocabulary');
  assert.deepEqual(main.record.properties.kind.knownValues,
    ['grant', 'in-kind', 'prize', 'contract', 'equity', 'recoverable-grant', 'donation', 'incubation']);
  assert.deepEqual(funder.required, ['name', 'website']);
  assert.equal(funder.properties.website.format, 'uri');
  assert.deepEqual(amount.required, ['value', 'currency']);
  assert.equal(amount.properties.value.type, 'integer');
});
