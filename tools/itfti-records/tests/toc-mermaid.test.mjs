import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { shortNodeLabel, supportCounts, tocLinks, tocToMermaid, tocToText } from '../toc-mermaid.mjs';

const examples = JSON.parse(readFileSync(new URL('../examples/valid.json', import.meta.url), 'utf8'));
const mapleDesk = examples.find(({ record }) => record.$type === 'org.itfti.theoryOfChange').record;
const snapshot = readFileSync(new URL('./fixtures/maple-desk.mmd', import.meta.url), 'utf8');

test('Maple Desk matches the design snapshot with generated node ids', () => {
  assert.equal(tocToMermaid(mapleDesk), snapshot);
});

test('top-to-bottom direction changes only the header', () => {
  assert.equal(tocToMermaid(mapleDesk, { direction: 'TD' }), snapshot.replace('flowchart LR', 'flowchart TD'));
});

test('directions other than LR or TD are rejected', () => {
  for (const direction of ['TB', 'LR\nflowchart TD', null]) {
    assert.throws(() => tocToMermaid(mapleDesk, { direction }), /expected LR or TD/);
  }
});

test('quotes, brackets, ampersands, hashes, HTML and newlines stay inside the node label', () => {
  const record = structuredClone(mapleDesk);
  record.nodes[0].shortLabel = 'Forms ["A & B"] #quot;\n<img src=x onerror=alert(1)>';
  const diagram = tocToMermaid(record);
  assert.equal(
    diagram.split('\n')[3],
    '  n0["Forms [#34;A #38; B#34;] #35;quot#59; #60;img src=x onerror=alert(1)#62;"]:::activity',
  );
  assert.equal(diagram.split('\n').length, snapshot.split('\n').length);
});

test('the accessible title escapes source delimiters and flattens line breaks', () => {
  const record = {
    ...mapleDesk,
    title: 'Maple & "#1"\r\n<Desk>\rforms\nby\u2028the\u2029council\u0085this\vyear\f; 100%',
  };
  const diagram = tocToMermaid(record);
  assert.equal(
    diagram.split('\n')[1],
    '  accTitle: Maple #38; #34;#35;1#34; #60;Desk#62; forms by the council this year #59; 100#37;',
  );
  assert.equal(diagram.split('\n').slice(2).join('\n'), snapshot.split('\n').slice(2).join('\n'));
});

test('both formats reject author node ids with invalid characters or lengths', () => {
  for (const id of ['bad_id', 'UPPER', 'with spaces', 'trailing\n', '', 'a'.repeat(33)]) {
    const record = structuredClone(mapleDesk);
    record.nodes[0].id = id;
    assert.throws(() => tocToMermaid(record), /Invalid node id/);
    assert.throws(() => tocToText(record), /Invalid node id/);
  }
});

test('both formats reject a duplicate node id', () => {
  const record = { ...mapleDesk, nodes: [...mapleDesk.nodes, mapleDesk.nodes[0]] };
  assert.throws(() => tocToMermaid(record), /Duplicate node id: workshops/);
  assert.throws(() => tocToText(record), /Duplicate node id: workshops/);
});

test('both formats reject links with a missing endpoint', () => {
  for (const endpoint of ['from', 'to']) {
    const record = { ...mapleDesk, links: [{ ...mapleDesk.links[0], [endpoint]: 'absent' }] };
    assert.throws(() => tocToMermaid(record), /missing node absent/);
    assert.throws(() => tocToText(record), /missing node absent/);
  }
});

test('both formats reject links from a node to itself', () => {
  const record = { ...mapleDesk, links: [{ ...mapleDesk.links[0], to: 'workshops' }] };
  assert.throws(() => tocToMermaid(record), /Self-link at node: workshops/);
  assert.throws(() => tocToText(record), /Self-link at node: workshops/);
});

test('unknown support is dotted like not assessed, with words only for a condition', () => {
  const record = structuredClone(mapleDesk);
  record.links[0].support = 'constructor';
  record.links[4].support = 'future-value';
  const diagram = tocToMermaid(record);
  assert.ok(diagram.includes('  n0 -.-> n2\n'));
  assert.ok(diagram.includes('  n3 -.->|"condition"| n4\n'));
  assert.ok(tocToText(record).includes('council forms. Not checked yet.'));
});

test('unknown node kinds use the plain activity style', () => {
  const record = structuredClone(mapleDesk);
  record.nodes[0].kind = 'future-kind';
  assert.equal(tocToMermaid(record), snapshot);
});

test('text gives one line per link, with optional details and evidence titles', () => {
  const lines = tocToText(mapleDesk).split('\n');
  assert.equal(lines.length, mapleDesk.links.length);
  assert.equal(
    lines[0],
    'Weekly drop-in workshops → Residents get help with council forms. Supported. '
    + 'How: people bring forms and get help on the spot. '
    + 'Assumes: people can reach the workshops; volunteers know the forms. '
    + 'Evidence: Attendance log (January to June), Workshop notes.',
  );
  assert.equal(
    lines[4],
    'Council keeps the same application process → Residents complete applications on their own. Condition, not checked yet.',
  );
});

test('text skips missing and blank details and keeps author text on one line', () => {
  const record = structuredClone(mapleDesk);
  record.nodes[2].label = 'Residents get help\nwith council forms';
  record.links[0].mechanism = ' \r\n ';
  record.links[0].assumptions = [];
  record.links[0].evidence = [{ title: '\u2028 ', url: 'https://example.org/maple-desk' }];
  const lines = tocToText(record).split('\n');
  assert.equal(lines.length, mapleDesk.links.length);
  assert.equal(lines[0], 'Weekly drop-in workshops → Residents get help with council forms. Supported.');
  assert.equal(lines[2], 'Residents get help with council forms → Residents complete applications on their own. Not enough evidence.');
});

test('the diagram uses a node’s shortLabel, or its first clause kept whole up to 60 characters', () => {
  assert.equal(shortNodeLabel({ label: 'Full label, with details', shortLabel: 'Short' }), 'Short');
  assert.equal(shortNodeLabel({ label: 'Residency projects, such as a game jam about hope' }), 'Residency projects');
  assert.equal(shortNodeLabel({ label: 'Solarpunk ideas get tried in a real place: repairable tools' }), 'Solarpunk ideas get tried in a real place');
  assert.equal(shortNodeLabel({ label: 'Residents get the support they are entitled to' }), 'Residents get the support they are entitled to');
  assert.equal(shortNodeLabel({ label: 'The Lab covers its running costs while charging very little for every room in the house' }), 'The Lab covers its running costs while charging very little');
  const long = shortNodeLabel({ label: 'Neighbourhood-wide participatory budgeting assemblies happen monthly everywhere' });
  assert.ok([...long].length <= 60 && long.endsWith('…') && !long.endsWith(' …'));
  const record = structuredClone(mapleDesk);
  record.nodes[2].shortLabel = 'Help with forms';
  assert.match(tocToMermaid(record), /n2\["Help with forms"\]:::output/);
});

test('impact nodes get their own shape, and only assessed links and conditions carry words', () => {
  const diagram = tocToMermaid(mapleDesk);
  assert.match(diagram, /n6\[\["Residents get the support they are entitled to"\]\]:::impact/);
  assert.match(diagram, /n3 -\.->\|"condition"\| n4/);
  assert.match(diagram, /n4 -\.-> n6\n/);
  assert.doesNotMatch(diagram, /not checked yet/);
  assert.match(diagram, /n1 -->\|"partly supported"\| n2/);
});

test('tocLinks gives every link with full labels and its details, and supportCounts counts them in scale order', () => {
  const links = tocLinks(mapleDesk);
  assert.equal(links.length, mapleDesk.links.length);
  assert.deepEqual(Object.keys(links[0]), ['notes', 'from', 'to', 'fromShort', 'toShort', 'support', 'condition', 'mechanism', 'assumptions', 'evidence']);
  assert.equal(links[0].from, mapleDesk.nodes[0].label);
  assert.equal(links[0].support, 'Supported');
  assert.equal(links.find(({ condition }) => condition).support, 'Not checked yet');
  assert.deepEqual(supportCounts(mapleDesk).map(({ label, count }) => `${count} ${label}`),
    ['1 supported', '1 partly supported', '1 not enough evidence', '1 evidence conflicts', '3 not checked yet']);
});


test('tocLinks carries each node’s note once, on the first link that mentions it', () => {
  const record = structuredClone(mapleDesk);
  record.nodes[2].note = 'Counts cover help at the desk.';
  const links = tocLinks(record);
  const withNote = links.filter(({ notes }) => notes.some(({ note }) => note === 'Counts cover help at the desk.'));
  assert.equal(withNote.length, 1);
  assert.equal(withNote[0], links.find(({ from, to }) => [from, to].includes(record.nodes[2].label)));
});
