import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkDrift, differences } from '../check-lexicon-drift.mjs';

async function folder(files) {
  const dir = await mkdtemp(join(tmpdir(), 'lexicon-drift-'));
  for (const [path, json] of Object.entries(files)) {
    await mkdir(join(dir, path, '..'), { recursive: true });
    await writeFile(join(dir, path), JSON.stringify(json));
  }
  return dir;
}

const project = { lexicon: 1, id: 'org.itfti.project', defs: { main: { type: 'record', key: 'tid' } } };
const group = { lexicon: 1, id: 'org.itfti.group', defs: { main: { type: 'record' } } };

test('matching copies pass, including a draft-only lexicon', async () => {
  const ours = await folder({ 'org/itfti/project.json': project, 'org/itfti/group.json': group });
  const theirs = await folder({ 'org.itfti.project.json': project, 'draft/org.itfti.group.json': group });
  assert.deepEqual(await checkDrift(ours, theirs), { checked: 2, problems: [] });
});

test('a changed field and a missing counterpart are both reported', async () => {
  const changed = { ...project, defs: { main: { type: 'record', key: 'any' } } };
  const ours = await folder({ 'org/itfti/project.json': changed, 'org/itfti/group.json': group });
  const theirs = await folder({ 'org.itfti.project.json': project });
  const { checked, problems } = await checkDrift(ours, theirs);
  assert.equal(checked, 2);
  assert.equal(problems.length, 2);
  assert.match(problems.join('\n'), /org\.itfti\.project: differs at defs\.main\.key/);
  assert.match(problems.join('\n'), /org\.itfti\.group: not in itfti-website/);
});

test('key order does not count as a difference', () => {
  assert.deepEqual(differences({ a: 1, b: { c: 2, d: 3 } }, { b: { d: 3, c: 2 }, a: 1 }), []);
});
