import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { checkDraft } from '../../draft.mjs';

const example = new URL('../../examples/maple-desk-draft.json', import.meta.url);
const draft = JSON.parse(readFileSync(example, 'utf8'));
const cli = fileURLToPath(new URL('../../draft.mjs', import.meta.url));
const snapshot = readFileSync(new URL('../fixtures/maple-desk.mmd', import.meta.url), 'utf8');

test('Maple Desk validates without changing the draft and prints the existing diagram', () => {
  const before = structuredClone(draft);
  const result = checkDraft(draft);
  assert.deepEqual(result.errors, []);
  assert.ok(result.output.startsWith(`\`\`\`mermaid\n${snapshot}\`\`\`\n\n`));
  assert.ok(result.output.includes('Weekly drop-in workshops → Residents get help with council forms. Supported.'));
  assert.deepEqual(draft, before);
  assert.ok(!result.output.includes('placeholder.invalid'));
  assert.ok(!result.output.includes('1970-01-01'));
});

test('the fictional unclaimed project draft accepts an inferred theory', () => {
  const input = JSON.parse(readFileSync(new URL('../../examples/alder-tool-library-draft.json', import.meta.url), 'utf8'));
  assert.equal(input.project.unclaimed, true);
  assert.equal(input.theoryOfChange.view, 'inferred');
  const result = checkDraft(input);
  assert.deepEqual(result.errors, []);
  assert.ok(result.output.includes('Lend household tools → Neighbours complete household repairs. Not checked yet.'));
});

test('unclaimed is optional and must be a boolean when supplied', () => {
  assert.deepEqual(checkDraft({ ...draft, project: { ...draft.project, unclaimed: false } }).errors, []);
  for (const unclaimed of ['true', 1, null]) {
    const result = checkDraft({ ...draft, project: { ...draft.project, unclaimed } });
    assert.match(result.errors.join('\n'), /project:.*unclaimed/);
    assert.equal(result.output, '');
  }
});

test('every inline JSON example in the guide is accepted by the real checker', () => {
  const guide = readFileSync(new URL('../../../../references/project-draft-handoff.md', import.meta.url), 'utf8');
  const examples = [...guide.matchAll(/```json\n([\s\S]*?)```/g)];
  assert.ok(examples.length >= 2);
  for (const [, example] of examples) assert.deepEqual(checkDraft(JSON.parse(example)).errors, []);
});

test('either part can stand alone, including an existing project URI', () => {
  for (const part of ['project', 'theoryOfChange']) {
    const result = checkDraft({
      format: draft.format,
      [part]: draft[part],
      projectUri: 'at://did:web:maple-desk.example/org.itfti.project/3mwcj3b6uak2f',
    });
    assert.deepEqual(result.errors, []);
    assert.ok(result.output);
    if (part === 'project') assert.equal(result.output, 'Project draft is valid. No theory of change was supplied.\n');
    else assert.ok(result.output.startsWith('```mermaid\n'));
  }
});

test('missing both parts and unsupported format fail', () => {
  assert.match(checkDraft({ format: draft.format }).errors.join('\n'), /Include project/);
  assert.match(checkDraft({ ...draft, format: 'itf.project-draft/2' }).errors.join('\n'), /format must be/);
});

test('non-object wrappers and parts fail plainly', () => {
  for (const value of [null, [], 'draft']) {
    assert.match(checkDraft(value).errors[0], /JSON object/);
    assert.match(checkDraft({ format: draft.format, project: value }).errors.join('\n'), /project must be a JSON object/);
  }
});

test('bad node references, duplicate IDs and self-links fail', () => {
  for (const [change, expected] of [
    [(record) => { record.links[0].to = 'absent'; }, /missing node absent/],
    [(record) => { record.nodes.push(record.nodes[0]); }, /Duplicate node id/],
    [(record) => { record.links[0].to = record.links[0].from; }, /Self-link/],
  ]) {
    const input = structuredClone(draft);
    change(input.theoryOfChange);
    assert.match(checkDraft(input).errors.join('\n'), expected);
    assert.equal(checkDraft(input).output, '');
  }
});

test('the lexicon rejects oversized labels, uncertainty and assumptions', () => {
  for (const change of [
    (record) => { record.nodes[0].label = 'é'.repeat(121); },
    (record) => { record.uncertainty = 'é'.repeat(301); },
    (record) => { record.links[0].assumptions = ['é'.repeat(201)]; },
  ]) {
    const input = structuredClone(draft);
    change(input.theoryOfChange);
    assert.match(checkDraft(input).errors.join('\n'), /must not be longer/);
  }
});

test('only record-managed required fields are supplied by the checker', () => {
  const input = structuredClone(draft);
  delete input.project.name;
  delete input.theoryOfChange.view;
  const result = checkDraft(input);
  assert.equal(result.errors.length, 2);
  assert.match(result.errors[0], /project:.*name/);
  assert.match(result.errors[1], /theoryOfChange:.*view/);
  assert.equal(result.output, '');
});

test('wrapper, managed fields and deferred contributor fields are rejected', () => {
  assert.match(checkDraft({ ...draft, credentials: 'not-a-secret' }).errors.join('\n'), /Unknown draft field/);
  for (const [part, keys] of [
    ['project', ['$type', 'createdAt', 'updatedAt', 'movedTo', 'offeredTo', 'contributors']],
    ['theoryOfChange', ['$type', 'project', 'createdAt', 'updatedAt']],
  ]) {
    for (const key of keys) {
      const input = structuredClone(draft);
      input[part][key] = 'not allowed';
      assert.ok(checkDraft(input).errors.some((error) => error.includes(`field "${key}" is not allowed`)));
    }
  }
});

test('projectUri must name one project record', () => {
  for (const projectUri of [null, 1, 'https://example.org', 'at://invalid/org.itfti.project/3mwcj3b6uak2f',
    'at://did:web:maple-desk.example/org.itfti.profile/3mwcj3b6uak2f',
    ...['self', '3jzfcijpj2z21', '3JZFCIJPJ2Z2A', '3jzfcijpj2z2aa', '3jzfcijpj2z2', 'kjzfcijpj2z2a']
      .map((key) => `at://did:web:maple-desk.example/org.itfti.project/${key}`)]) {
    assert.ok(checkDraft({ ...draft, projectUri }).errors.some((error) => error.startsWith('projectUri')));
  }
  for (const key of ['3jzfcijpj2z2a', '7777777777777', '3zzzzzzzzzzzz', '2222222222222']) {
    assert.deepEqual(checkDraft({
      ...draft, projectUri: `at://did:web:maple-desk.example/org.itfti.project/${key}`,
    }).errors, []);
  }
});

test('CLI accepts Maple Desk and leaves the file unchanged', () => {
  const before = readFileSync(example, 'utf8');
  const result = spawnSync(process.execPath, [cli, 'check', fileURLToPath(example)], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, '');
  assert.equal(result.stdout, checkDraft(draft).output);
  assert.equal(readFileSync(example, 'utf8'), before);
});

test('CLI reports bad drafts, JSON, missing files and usage with exit 1', () => {
  const directory = mkdtempSync(path.join(os.tmpdir(), 'itf-draft-test-'));
  try {
    const file = path.join(directory, 'draft.json');
    for (const value of [
      JSON.stringify({ format: draft.format }),
      JSON.stringify({ ...draft, format: 'wrong' }),
      '{"format":',
    ]) {
      writeFileSync(file, value);
      const result = spawnSync(process.execPath, [cli, 'check', file], { encoding: 'utf8' });
      assert.equal(result.status, 1);
      assert.equal(result.stdout, '');
      assert.ok(result.stderr.trim());
    }
    for (const args of [[], ['check', path.join(directory, 'missing.json')], ['publish', file]]) {
      const result = spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' });
      assert.equal(result.status, 1);
      assert.equal(result.stdout, '');
      assert.ok(result.stderr.trim());
    }
  } finally {
    rmSync(directory, { recursive: true });
  }
});

// Fictional funder and amounts.
const grant = {
  funder: { name: 'Riverside Trust', website: 'https://riverside-trust.example' }, outcome: 'awarded',
  programme: 'Open Tools Fund', year: 2025, kind: 'grant', amount: { value: 12000, currency: 'GBP' },
};

test('a draft can carry funding entries, which the checker lists after the project', () => {
  const result = checkDraft({ format: draft.format, project: draft.project, funding: [grant] });
  assert.deepEqual(result.errors, []);
  assert.match(result.output, /Funding, each published as its own record after the project:\n- Riverside Trust · Open Tools Fund · 2025 · grant · 12,000 GBP \(awarded\)\n$/);
  const alone = checkDraft({ format: draft.format, funding: [grant], projectUri: 'at://did:web:maple-desk.example/org.itfti.project/3mwcj3b6uak2f' });
  assert.deepEqual(alone.errors, []);
});

test('funding entries follow the record rules and the draft rules', () => {
  const errors = (funding, project = draft.project) => checkDraft({ format: draft.format, project, funding }).errors.join('\n');
  assert.match(errors([]), /at least one entry/);
  assert.match(errors(Array(21).fill(grant)), /at most 20/);
  assert.match(errors([{ ...grant, project: 'at://x/org.itfti.project/3mwcj3b6uak2f' }]), /funding 1: field "project" is not allowed/);
  assert.match(errors([{ ...grant, outcome: undefined }]), /funding 1:/);
  assert.match(errors([{ ...grant, funder: { name: 'R', website: 'http://riverside-trust.example' } }]), /funder.website must be an https link/);
  assert.match(errors([{ ...grant, amount: { value: 1, currency: 'pounds' } }]), /funding 1:/);
  assert.match(errors([grant], { ...draft.project, unclaimed: true }), /needs an evidence link/);
  assert.deepEqual(checkDraft({ format: draft.format, project: { ...draft.project, unclaimed: true },
    funding: [{ ...grant, evidence: 'https://riverside-trust.example/grants' }] }).errors, []);
});

// Fictional accounts and records.
const offeredUri = 'at://did:plc:fictionalneighbours00000000/org.itfti.project/3mwcj3b6uak2f';
const readingRef = {
  uri: 'at://did:plc:fictionalneighbours00000000/org.itfti.theoryOfChange/3mwcj3b6uak3z',
  cid: 'bafkreifoetmfh2grx6ewkt4yojsikrgywjy3ruhph3hxf5w3bozatxwg3q',
};

test('a page started from an offered one carries movedFrom and can list the old theory as a reading', () => {
  const project = { ...draft.project, movedFrom: offeredUri, readings: [readingRef] };
  const result = checkDraft({ format: draft.format, project, theoryOfChange: draft.theoryOfChange });
  assert.deepEqual(result.errors, []);
  assert.ok(result.output.startsWith('```mermaid\n'));
  assert.deepEqual(checkDraft({ format: draft.format, project: { ...draft.project, movedFrom: offeredUri } }).errors, []);
});

test('movedFrom names one project record and starts a new page, claimed or not', () => {
  const errors = (project, extra = {}) => checkDraft({ format: draft.format, project: { ...draft.project, ...project }, ...extra }).errors.join('\n');
  for (const movedFrom of ['https://app.itfti.org/project/x', 'at://did:plc:fictionalneighbours00000000/org.itfti.theoryOfChange/3mwcj3b6uak2f',
    'at://did:plc:fictionalneighbours00000000/org.itfti.project/self', 7]) {
    assert.match(errors({ movedFrom }), /movedFrom/);
  }
  assert.match(errors({ movedFrom: offeredUri }, { projectUri: 'at://did:web:maple-desk.example/org.itfti.project/3mwcj3b6uak2f' }),
    /movedFrom starts a new page, so leave out projectUri/);
  // A page can also move between two accounts that don't run the project.
  assert.deepEqual(checkDraft({ format: draft.format, project: { ...draft.project, movedFrom: offeredUri, unclaimed: true } }).errors, []);
  assert.deepEqual(checkDraft({ format: draft.format, project: { ...draft.project, movedFrom: offeredUri, unclaimed: false } }).errors, []);
});

test('readings in a draft are exact versions of theory records', () => {
  const errors = (readings) => checkDraft({ format: draft.format, project: { ...draft.project, readings } }).errors.join('\n');
  assert.match(errors([{ uri: readingRef.uri }]), /project:/);
  assert.match(errors([{ ...readingRef, uri: offeredUri }]), /reading 1 must point to one org.itfti.theoryOfChange record/);
  assert.match(errors(Array(11).fill(readingRef)), /project:/);
  assert.equal(errors([readingRef]), '');
});

test('a theory can say how it was made', () => {
  const method = 'Read the project website on 4 December 2026. Drafted by an AI agent with ItF’s reconstruction playbook; checked by a person.';
  assert.deepEqual(checkDraft({ ...draft, theoryOfChange: { ...draft.theoryOfChange, method } }).errors, []);
  assert.match(checkDraft({ ...draft, theoryOfChange: { ...draft.theoryOfChange, method: 'x'.repeat(301) } }).errors.join('\n'), /method/);
});

test('a theory must fit its page: stated only on a claimed page, inferred only on an unclaimed one', () => {
  const alder = JSON.parse(readFileSync(new URL('../../examples/alder-tool-library-draft.json', import.meta.url), 'utf8'));
  // The example is an unclaimed page with a reconstruction: it passes.
  assert.deepEqual(checkDraft(alder).errors, []);
  const stated = { ...alder, theoryOfChange: { ...alder.theoryOfChange, view: 'stated' } };
  assert.match(checkDraft(stated).errors.join('\n'), /must be your reconstruction/);
  const { unclaimed, ...claimedProject } = alder.project;
  assert.match(checkDraft({ ...alder, project: claimedProject }).errors.join('\n'), /use a stated theory of change/);
  // An edit that leaves the flag out keeps the page's value, which the checker can't see.
  const edit = { format: alder.format, projectUri: 'at://did:plc:abcdefghijklmnopqrstuvwx/org.itfti.project/3mwcj3b6uak2f', theoryOfChange: alder.theoryOfChange };
  assert.deepEqual(checkDraft(edit).errors, []);
});

// Flywheels (impact-to-funding#251): a theory with focus "flywheel".
const flywheel = JSON.parse(readFileSync(new URL('../../examples/lantern-desk-flywheel-draft.json', import.meta.url), 'utf8'));
const withTheory = (change) => ({ ...flywheel, theoryOfChange: { ...flywheel.theoryOfChange, ...change } });

test('a flywheel that is one simple loop is accepted and says the app draws a circle', () => {
  const result = checkDraft(flywheel);
  assert.deepEqual(result.errors, []);
  assert.ok(result.output.startsWith('Flywheel: one simple loop, so the app draws it as a circle.\n\n```mermaid\n'));
  assert.ok(result.output.includes('accDescr: A flywheel: each step feeds the next, and the last loops back.'));
});

test('a flywheel with a loop but another shape says the app draws the general diagram', () => {
  const { nodes, links } = flywheel.theoryOfChange;
  const result = checkDraft(withTheory({
    nodes: [...nodes, { id: 'funding', kind: 'outcome', label: 'A local fund covers spare parts' }],
    links: [...links, { from: 'word', to: 'funding', support: 'not-assessed' }],
  }));
  assert.deepEqual(result.errors, []);
  assert.ok(result.output.startsWith('Flywheel: not one simple loop, so the app draws it as a general diagram.\n\n'));
});

test('a flywheel without a loop fails; a condition link doesn’t close one', () => {
  const links = flywheel.theoryOfChange.links.filter(({ from }) => from !== 'volunteers');
  assert.match(checkDraft(withTheory({ links })).errors.join('\n'), /a flywheel needs its links to loop back/);
  const viaCondition = [...links, { from: 'volunteers', to: 'repairs', support: 'not-assessed', relation: 'condition' }];
  assert.match(checkDraft(withTheory({ links: viaCondition })).errors.join('\n'), /no loop/);
});

test('focus accepts impact or nothing, and rejects other values', () => {
  assert.deepEqual(checkDraft({ ...draft, theoryOfChange: { ...draft.theoryOfChange, focus: 'impact' } }).errors, []);
  const result = checkDraft({ ...draft, theoryOfChange: { ...draft.theoryOfChange } });
  assert.ok(!result.output.startsWith('Flywheel'));
  for (const focus of ['sustainability', 'Flywheel', '']) {
    assert.match(checkDraft(withTheory({ focus })).errors.join('\n'), /focus must be "impact" or "flywheel"/);
  }
});

test('an impact theory with a feedback loop needs no focus', () => {
  const { links } = draft.theoryOfChange;
  const back = { from: links.at(-1).to, to: links[0].from, support: 'not-assessed' };
  assert.deepEqual(checkDraft({ ...draft, theoryOfChange: { ...draft.theoryOfChange, links: [...links, back] } }).errors, []);
});

const guildUri = 'at://did:web:lantern-guild.example/org.itfti.group/self';

test('a guild draft holds format, guildUri and a stated theory, including a flywheel', () => {
  const result = checkDraft({ format: draft.format, guildUri, theoryOfChange: draft.theoryOfChange });
  assert.deepEqual(result.errors, []);
  assert.ok(result.output.startsWith('```mermaid\n'));
  const wheel = checkDraft({ format: draft.format, guildUri, theoryOfChange: flywheel.theoryOfChange });
  assert.deepEqual(wheel.errors, []);
  assert.ok(wheel.output.startsWith('Flywheel'));
});

test('guildUri must name the guild record at key self', () => {
  for (const uri of ['at://did:web:lantern-guild.example/org.itfti.group/3mwcj3b6uak2f',
    'at://did:web:lantern-guild.example/org.itfti.project/self', 'https://example.org/guild', 7]) {
    const result = checkDraft({ format: draft.format, guildUri: uri, theoryOfChange: draft.theoryOfChange });
    assert.deepEqual(result.errors, ['guildUri must be an at:// URI for one org.itfti.group record with the key self.']);
  }
});

test('a guild draft leaves out project parts and needs a theory', () => {
  const projectUri = 'at://did:web:maple-desk.example/org.itfti.project/3mwcj3b6uak2f';
  const result = checkDraft({ ...draft, guildUri, projectUri, funding: [{}] });
  for (const name of ['project', 'funding', 'projectUri']) {
    assert.ok(result.errors.includes(`guildUri is for a guild's theory of change, so leave out ${name}.`), name);
  }
  assert.ok(checkDraft({ format: draft.format, guildUri }).errors
    .includes("guildUri is for a guild's theory of change, so include theoryOfChange."));
});

test('a guild draft refuses a reconstruction with the app’s wording', () => {
  const result = checkDraft({ format: draft.format, guildUri, theoryOfChange: { ...draft.theoryOfChange, view: 'inferred' } });
  assert.deepEqual(result.errors, ['theoryOfChange: A guild page shows only the guild’s own theory of change. This draft has a reconstructed theory of change.']);
});
